import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import * as db from "../db";
import multer from "multer";
import { storagePut } from "../storage";
import { startEmailQueueProcessor } from "../emailQueueProcessor";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  // OAuth callback under /api/oauth/callback
  registerOAuthRoutes(app);
  
  // Configure multer for handling multipart form data (attachments)
  const upload = multer({ 
    storage: multer.memoryStorage(),
    limits: { fileSize: 25 * 1024 * 1024 } // 25MB limit per file
  });

  // Mailgun Inbound Routes Webhook - receives multipart/form-data with attachments
  app.post('/api/webhook/inbound-email', upload.any(), async (req, res) => {
    try {
      console.log('[Webhook] Received inbound email from Mailgun');
      
      // Mailgun sends data in multipart/form-data format
      const { 
        recipient, 
        sender, 
        from, 
        subject, 
        'body-plain': bodyPlain, 
        'body-html': bodyHtml,
        'stripped-text': strippedText,
        'attachment-count': attachmentCount,
        'Message-Id': messageId,
        'In-Reply-To': inReplyTo,
        'References': references,
        timestamp,
        token,
        signature
      } = req.body;
      
      // Log threading headers for debugging
      if (inReplyTo || references) {
        console.log('[Webhook] Threading headers detected:', { inReplyTo, references });
      }
      
      // Process attachments if any
      const files = req.files as Express.Multer.File[] || [];
      const attachmentData: Array<{ fileName: string; fileType: string; fileSize: number; fileUrl: string; fileKey: string }> = [];
      
      if (files.length > 0) {
        console.log(`[Webhook] Processing ${files.length} attachments`);
        
        for (const file of files) {
          try {
            // Generate unique key for S3
            const timestamp = Date.now();
            const randomSuffix = Math.random().toString(36).substring(2, 8);
            const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
            const fileKey = `email-attachments/${timestamp}-${randomSuffix}-${sanitizedName}`;
            
            // Upload to S3
            const { url } = await storagePut(fileKey, file.buffer, file.mimetype);
            
            attachmentData.push({
              fileName: file.originalname,
              fileType: file.mimetype,
              fileSize: file.size,
              fileUrl: url,
              fileKey: fileKey
            });
            
            console.log(`[Webhook] Uploaded attachment: ${file.originalname} -> ${url}`);
          } catch (uploadError) {
            console.error(`[Webhook] Failed to upload attachment ${file.originalname}:`, uploadError);
          }
        }
      }
      
      // Import the webhook handler from routers
      const { appRouter } = await import('../routers');
      const caller = appRouter.createCaller({ user: null, req, res } as any);
      
      const result = await caller.webhook.inboundEmail({
        to: recipient || '',
        from: sender || from || '',
        subject: subject || '',
        text: strippedText || bodyPlain || '',
        html: bodyHtml || '',
        sender_ip: '',
        attachments: parseInt(attachmentCount) || 0,
        envelope: JSON.stringify({ from: sender, to: recipient }),
        attachmentData: attachmentData.length > 0 ? JSON.stringify(attachmentData) : undefined,
        'Message-Id': messageId || undefined,
        'In-Reply-To': inReplyTo || undefined,
        'References': references || undefined
      });
      
      // Mailgun expects a 200 response to confirm receipt
      res.status(200).json(result);
    } catch (error) {
      console.error('[Webhook] Error processing inbound email:', error);
      // Return 200 anyway to prevent Mailgun from retrying
      res.status(200).json({ success: false, error: 'Internal server error' });
    }
  });
  // Upload attachment endpoint for email replies
  app.post('/api/upload-attachment', upload.single('file'), async (req, res) => {
    try {
      const file = req.file;
      if (!file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }
      
      // Generate unique file key
      const timestamp = Date.now();
      const randomSuffix = Math.random().toString(36).substring(2, 8);
      const sanitizedFileName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
      const fileKey = `attachments/${timestamp}-${randomSuffix}-${sanitizedFileName}`;
      
      // Upload to S3
      const { url } = await storagePut(fileKey, file.buffer, file.mimetype);
      
      res.json({
        success: true,
        url,
        fileKey,
        fileName: file.originalname,
        fileType: file.mimetype,
        fileSize: file.size
      });
    } catch (error) {
      console.error('[Upload] Error uploading attachment:', error);
      res.status(500).json({ error: 'Failed to upload file' });
    }
  });
  
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
    
    // Iniciar processador de fila de emails
    startEmailQueueProcessor();
  });

  // Cron job para limpeza automática de emails antigos (executa diariamente às 3h da manhã)
  setupEmailCleanupCron();
}

// Função para configurar o cron job de limpeza de emails
function setupEmailCleanupCron() {
  const CLEANUP_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 horas em milissegundos
  const DAYS_TO_KEEP = 60;

  // Função de limpeza
  const cleanupOldEmails = async () => {
    try {
      console.log('[Cron] Iniciando limpeza de emails antigos...');
      const deletedCount = await db.deleteOldArchivedEmails(DAYS_TO_KEEP);
      console.log(`[Cron] Limpeza concluída: ${deletedCount} emails excluídos`);
    } catch (error) {
      console.error('[Cron] Erro na limpeza de emails:', error);
    }
  };

  // Executa a limpeza uma vez na inicialização (após 1 minuto)
  setTimeout(cleanupOldEmails, 60 * 1000);

  // Configura execução diária
  setInterval(cleanupOldEmails, CLEANUP_INTERVAL_MS);

  console.log('[Cron] Job de limpeza de emails configurado (execução diária)');
}

startServer().catch(console.error);
