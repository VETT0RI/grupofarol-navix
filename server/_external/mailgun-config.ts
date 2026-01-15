/**
 * Configuração do Mailgun para Deploy Externo
 * 
 * O projeto já usa Mailgun para envio de emails (server/mailgun.ts).
 * Este arquivo documenta como configurar para deploy externo.
 * 
 * ============================================
 * CONFIGURAÇÃO DO MAILGUN
 * ============================================
 * 
 * 1. Crie uma conta no Mailgun: https://www.mailgun.com/
 * 
 * 2. Adicione e verifique seu domínio:
 *    - Vá em "Sending" > "Domains"
 *    - Clique em "Add New Domain"
 *    - Siga as instruções para verificar DNS
 *    - Ou use o domínio sandbox para testes
 * 
 * 3. Obtenha sua API Key:
 *    - Vá em "Settings" > "API Keys"
 *    - Copie a "Private API Key"
 * 
 * 4. Configure as variáveis de ambiente:
 *    - MAILGUN_API_KEY: Sua chave de API privada
 *    - MAILGUN_DOMAIN: Seu domínio verificado (ex: mail.seudominio.com)
 * 
 * ============================================
 * VARIÁVEIS DE AMBIENTE
 * ============================================
 * 
 * MAILGUN_API_KEY=key-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
 * MAILGUN_DOMAIN=mail.seudominio.com
 * 
 * ============================================
 * CUSTOS ESTIMADOS
 * ============================================
 * 
 * Plano Flex (Pay as you go):
 * - Primeiros 1.000 emails/mês: GRÁTIS
 * - Emails adicionais: $0.80 por 1.000 emails
 * 
 * Plano Foundation ($15/mês):
 * - 10.000 emails/mês incluídos
 * - Emails adicionais: $1.00 por 1.000 emails
 * 
 * ============================================
 * CONFIGURAÇÃO DE DNS (EXEMPLO)
 * ============================================
 * 
 * Para enviar emails do domínio mail.seudominio.com, adicione:
 * 
 * TXT  mail._domainkey.seudominio.com  k=rsa; p=MIGfMA0GCS...
 * TXT  seudominio.com                   v=spf1 include:mailgun.org ~all
 * MX   mail.seudominio.com              mxa.mailgun.org (priority 10)
 * MX   mail.seudominio.com              mxb.mailgun.org (priority 10)
 * CNAME email.seudominio.com            mailgun.org
 * 
 * ============================================
 * TESTANDO A CONFIGURAÇÃO
 * ============================================
 * 
 * Execute este código para testar:
 * 
 * ```typescript
 * import { sendEmail, isMailgunConfigured } from './mailgun';
 * 
 * if (isMailgunConfigured()) {
 *   const result = await sendEmail({
 *     from: 'Farol Propostas <noreply@mail.seudominio.com>',
 *     to: 'seu-email@exemplo.com',
 *     subject: 'Teste de Email',
 *     text: 'Este é um email de teste do sistema Farol Propostas.',
 *   });
 *   
 *   console.log('Resultado:', result);
 * } else {
 *   console.log('Mailgun não está configurado');
 * }
 * ```
 */

// Re-exporta as funções do mailgun.ts original
export { sendEmail, isMailgunConfigured, initMailgun, getMailgunClient } from '../mailgun';

// Tipos exportados para uso externo
export interface MailgunConfig {
  apiKey: string;
  domain: string;
}

export interface EmailAttachment {
  filename: string;
  data: Buffer | string;
  contentType?: string;
}

export interface SendEmailParams {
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

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Verifica se todas as configurações necessárias estão presentes
 */
export function validateMailgunConfig(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (!process.env.MAILGUN_API_KEY) {
    errors.push('MAILGUN_API_KEY não está configurado');
  }
  
  if (!process.env.MAILGUN_DOMAIN) {
    errors.push('MAILGUN_DOMAIN não está configurado');
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}
