import * as db from "./db";
import { sendEmail, isMailgunConfigured } from "./mailgun";

// Intervalo de verificação da fila (em ms)
const CHECK_INTERVAL = 2000; // 2 segundos

let isProcessing = false;

export async function processEmailQueue(): Promise<void> {
  if (isProcessing) return;
  isProcessing = true;

  try {
    // Buscar emails pendentes que já passaram do tempo de delay
    const pendingEmails = await db.getPendingEmailsToSend();

    for (const queuedEmail of pendingEmails) {
      try {
        // IMPORTANTE: Marcar como 'processing' ANTES de começar a processar
        // para evitar que outra execução do processador pegue o mesmo email
        const claimed = await db.claimEmailForProcessing(queuedEmail.id);
        if (!claimed) {
          console.log(`[EmailQueue] Email ${queuedEmail.id} já está sendo processado por outra instância`);
          continue;
        }

        console.log(`[EmailQueue] Processando email ${queuedEmail.id} para ${queuedEmail.toEmail}`);

        // Verificar se Mailgun está configurado
        if (!isMailgunConfigured()) {
          console.warn(`[EmailQueue] Mailgun não configurado. Email ${queuedEmail.id} não será enviado.`);
          await db.markEmailAsSent(queuedEmail.id);
          continue;
        }

        // Preparar anexos se houver
        let mailgunAttachments: { filename: string; data: Buffer; contentType?: string }[] = [];
        
        if (queuedEmail.attachments) {
          const attachments = JSON.parse(queuedEmail.attachments) as Array<{
            fileName: string;
            fileUrl: string;
            fileType: string;
            fileSize: number;
          }>;

          for (const att of attachments) {
            try {
              const response = await fetch(att.fileUrl);
              if (response.ok) {
                const arrayBuffer = await response.arrayBuffer();
                mailgunAttachments.push({
                  filename: att.fileName,
                  data: Buffer.from(arrayBuffer),
                  contentType: att.fileType
                });
              }
            } catch (err) {
              console.error(`[EmailQueue] Erro ao baixar anexo: ${att.fileName}`, err);
            }
          }
        }

        // Gerar um Message-ID para este email
        const domain = process.env.MAILGUN_DOMAIN || 'farol.local';
        const newMessageId = `<${Date.now()}.${Math.random().toString(36).substring(2)}@${domain}>`;

        // Registrar a mensagem enviada no histórico
        const emailMessageId = await db.createEmailMessage({
          proposalId: queuedEmail.proposalId,
          direction: 'outbound',
          fromEmail: queuedEmail.fromEmail,
          fromName: queuedEmail.fromName || 'Equipe',
          toEmail: queuedEmail.toEmail,
          subject: queuedEmail.subject,
          bodyText: queuedEmail.bodyText,
          bodyHtml: queuedEmail.bodyHtml || queuedEmail.bodyText,
          messageId: newMessageId,
          inReplyTo: queuedEmail.inReplyTo || undefined,
          references: queuedEmail.references || undefined,
          sentByUserId: queuedEmail.queuedByUserId,
          sentAt: new Date()
        });

        // Salvar anexos se houver
        if (queuedEmail.attachments) {
          const attachments = JSON.parse(queuedEmail.attachments) as Array<{
            fileName: string;
            fileUrl: string;
            fileType: string;
            fileSize: number;
          }>;

          if (attachments.length > 0) {
            await db.createEmailAttachments(
              attachments.map(att => ({
                proposalId: queuedEmail.proposalId,
                emailMessageId: emailMessageId,
                fileName: att.fileName,
                fileType: att.fileType,
                fileSize: att.fileSize,
                fileUrl: att.fileUrl,
                fileKey: att.fileUrl.split('/').pop() || att.fileName,
                direction: 'outbound' as const
              }))
            );
          }
        }

        // Registrar interação
        await db.createProposalInteraction({
          proposalId: queuedEmail.proposalId,
          userId: queuedEmail.queuedByUserId,
          type: 'email_sent',
          description: `Email enviado para ${queuedEmail.toEmail}: "${queuedEmail.subject}"`
        });

        // Atualizar status da proposta
        const proposal = await db.getProposalById(queuedEmail.proposalId);
        if (proposal && proposal.status !== 'fechada' && proposal.status !== 'recusada' && proposal.status !== 'arquivada') {
          await db.updateProposal(queuedEmail.proposalId, { status: 'aguardando_resposta' });
          await db.createProposalInteraction({
            proposalId: queuedEmail.proposalId,
            userId: queuedEmail.queuedByUserId,
            type: 'status_change',
            description: 'Status alterado automaticamente para "Aguardando resposta"',
            metadata: { from: proposal.status, to: 'aguardando_resposta', automatic: true }
          });
        }

        // Enviar email via Mailgun
        const result = await sendEmail({
          from: `${queuedEmail.fromName || 'Equipe'} <${queuedEmail.fromEmail}>`,
          to: queuedEmail.toEmail,
          subject: queuedEmail.subject,
          text: queuedEmail.bodyText,
          html: queuedEmail.bodyHtml || `<p>${queuedEmail.bodyText.replace(/\n/g, '<br>')}</p>`,
          inReplyTo: queuedEmail.inReplyTo || undefined,
          references: queuedEmail.references || undefined,
          attachments: mailgunAttachments.length > 0 ? mailgunAttachments : undefined,
        });

        if (result.success) {
          console.log(`[EmailQueue] Email ${queuedEmail.id} enviado com sucesso`);
          await db.markEmailAsSent(queuedEmail.id, newMessageId);
        } else {
          console.error(`[EmailQueue] Erro ao enviar email ${queuedEmail.id}: ${result.error}`);
          // Ainda marca como enviado para não ficar em loop infinito
          // Em produção, poderia implementar retry com backoff
          await db.markEmailAsSent(queuedEmail.id);
        }

      } catch (error) {
        console.error(`[EmailQueue] Erro ao processar email ${queuedEmail.id}:`, error);
        // Marca como enviado para evitar loop infinito
        await db.markEmailAsSent(queuedEmail.id);
      }
    }
  } catch (error) {
    console.error('[EmailQueue] Erro ao processar fila:', error);
  } finally {
    isProcessing = false;
  }
}

// Iniciar processamento da fila
let intervalId: NodeJS.Timeout | null = null;

export function startEmailQueueProcessor(): void {
  if (intervalId) return;
  
  console.log('[EmailQueue] Iniciando processador de fila de emails');
  intervalId = setInterval(processEmailQueue, CHECK_INTERVAL);
  
  // Processar imediatamente na inicialização
  processEmailQueue();
}

export function stopEmailQueueProcessor(): void {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
    console.log('[EmailQueue] Processador de fila de emails parado');
  }
}
