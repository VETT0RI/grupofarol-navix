import FormData from 'form-data';
import Mailgun from 'mailgun.js';

// Mailgun client singleton
let mailgunClient: ReturnType<InstanceType<typeof Mailgun>['client']> | null = null;

interface MailgunConfig {
  apiKey: string;
  domain: string;
}

interface EmailAttachment {
  filename: string;
  data: Buffer | string;
  contentType?: string;
}

interface SendEmailParams {
  from: string;
  to: string | string[];
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  inReplyTo?: string;
  references?: string;
  attachments?: EmailAttachment[];
}

interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Inicializa o cliente do Mailgun
 */
export function initMailgun(config: MailgunConfig) {
  const mailgun = new Mailgun(FormData);
  mailgunClient = mailgun.client({
    username: 'api',
    key: config.apiKey,
  });
  return mailgunClient;
}

/**
 * Obtém o cliente do Mailgun (inicializa se necessário)
 */
export function getMailgunClient() {
  if (!mailgunClient) {
    const apiKey = process.env.MAILGUN_API_KEY;
    const domain = process.env.MAILGUN_DOMAIN;
    
    if (!apiKey || !domain) {
      throw new Error('Mailgun não configurado. Configure MAILGUN_API_KEY e MAILGUN_DOMAIN nas variáveis de ambiente.');
    }
    
    initMailgun({ apiKey, domain });
  }
  return mailgunClient!;
}

/**
 * Envia um email usando o Mailgun
 */
export async function sendEmail(params: SendEmailParams): Promise<SendEmailResult> {
  try {
    const domain = process.env.MAILGUN_DOMAIN;
    
    if (!domain) {
      return {
        success: false,
        error: 'MAILGUN_DOMAIN não configurado'
      };
    }

    const client = getMailgunClient();
    
    const messageData: any = {
      from: params.from,
      to: Array.isArray(params.to) ? params.to : [params.to],
      subject: params.subject,
      text: params.text,
    };

    if (params.html) {
      messageData.html = params.html;
    }

    if (params.replyTo) {
      messageData['h:Reply-To'] = params.replyTo;
    }

    // Headers para threading de email (resposta em thread)
    if (params.inReplyTo) {
      messageData['h:In-Reply-To'] = params.inReplyTo;
    }

    if (params.references) {
      messageData['h:References'] = params.references;
    }
    
    // Adicionar anexos se houver
    if (params.attachments && params.attachments.length > 0) {
      messageData.attachment = params.attachments.map(att => ({
        filename: att.filename,
        data: att.data,
        contentType: att.contentType
      }));
    }

    const result = await client.messages.create(domain, messageData);

    return {
      success: true,
      messageId: result.id
    };
  } catch (error: any) {
    console.error('[Mailgun] Erro ao enviar email:', error);
    return {
      success: false,
      error: error.message || 'Erro desconhecido ao enviar email'
    };
  }
}

/**
 * Verifica se o Mailgun está configurado
 */
export function isMailgunConfigured(): boolean {
  return !!(process.env.MAILGUN_API_KEY && process.env.MAILGUN_DOMAIN);
}
