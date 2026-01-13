import { describe, it, expect, beforeAll } from 'vitest';
import { isMailgunConfigured, getMailgunClient } from './mailgun';

describe('Mailgun Configuration', () => {
  it('should have Mailgun API key configured', () => {
    expect(process.env.MAILGUN_API_KEY).toBeDefined();
    expect(process.env.MAILGUN_API_KEY).not.toBe('');
  });

  it('should have Mailgun domain configured', () => {
    expect(process.env.MAILGUN_DOMAIN).toBeDefined();
    expect(process.env.MAILGUN_DOMAIN).not.toBe('');
  });

  it('should report Mailgun as configured', () => {
    expect(isMailgunConfigured()).toBe(true);
  });

  it('should be able to initialize Mailgun client', () => {
    const client = getMailgunClient();
    expect(client).toBeDefined();
    expect(client.messages).toBeDefined();
  });

  it('should be able to validate domain with Mailgun API', async () => {
    const client = getMailgunClient();
    const domain = process.env.MAILGUN_DOMAIN!;
    
    // Try to get domain info - this validates the API key
    try {
      const domainInfo = await client.domains.get(domain);
      expect(domainInfo).toBeDefined();
      console.log('Domain info:', domainInfo);
    } catch (error: any) {
      // If we get a 404, the domain doesn't exist but the API key is valid
      // If we get a 401, the API key is invalid
      if (error.status === 401) {
        throw new Error('Invalid Mailgun API key');
      }
      // 404 means domain not found but API key is valid
      if (error.status === 404) {
        console.log('Domain not found in Mailgun, but API key is valid');
        return;
      }
      throw error;
    }
  });

  it('should be able to send email via sendEmail function', async () => {
    const { sendEmail } = await import('./mailgun');
    
    // Send a test email to a test address
    const result = await sendEmail({
      from: `Teste <teste@${process.env.MAILGUN_DOMAIN}>`,
      to: 'julio@vettori.dev', // Email de teste
      subject: '[TESTE] Validação do Mailgun - Farol Propostas',
      text: 'Este é um email de teste para validar a integração do Mailgun.',
      html: '<h1>Teste de Integração</h1><p>Este é um email de teste para validar a integração do Mailgun com o Farol Propostas.</p>'
    });
    
    console.log('Send email result:', result);
    expect(result.success).toBe(true);
    expect(result.messageId).toBeDefined();
  });
});
