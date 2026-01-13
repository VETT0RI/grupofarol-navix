import { describe, it, expect } from 'vitest';
import { removeEmailSignature, removeEmailSignatureFromHtml, cleanEmailContent } from './emailUtils';

describe('Email Utils - Signature Removal', () => {
  describe('removeEmailSignature', () => {
    it('should remove signature after "Atenciosamente"', () => {
      const text = `Olá, gostaria de fazer uma parceria.

Atenciosamente,
João Silva
CEO - Empresa XYZ
Tel: (11) 99999-9999`;
      
      const result = removeEmailSignature(text);
      expect(result).toBe('Olá, gostaria de fazer uma parceria.');
    });

    it('should remove signature after "Att"', () => {
      const text = `Segue proposta comercial.

Att,
Maria Santos`;
      
      const result = removeEmailSignature(text);
      expect(result).toBe('Segue proposta comercial.');
    });

    it('should remove signature after "Best regards"', () => {
      const text = `Hello, I would like to discuss a partnership.

Best regards,
John Smith
Marketing Director`;
      
      const result = removeEmailSignature(text);
      expect(result).toBe('Hello, I would like to discuss a partnership.');
    });

    it('should remove signature after "Thanks"', () => {
      const text = `Please find attached the proposal.

Thanks,
Sarah`;
      
      const result = removeEmailSignature(text);
      expect(result).toBe('Please find attached the proposal.');
    });

    it('should remove signature after "--" separator', () => {
      const text = `This is the main content.

--
John Doe
Company Name`;
      
      const result = removeEmailSignature(text);
      expect(result).toBe('This is the main content.');
    });

    it('should remove "Sent from my iPhone" footer', () => {
      const text = `Quick message here.

Sent from my iPhone`;
      
      const result = removeEmailSignature(text);
      expect(result).toBe('Quick message here.');
    });

    it('should handle text without signature', () => {
      const text = 'Simple message without signature.';
      
      const result = removeEmailSignature(text);
      expect(result).toBe('Simple message without signature.');
    });

    it('should handle empty text', () => {
      const result = removeEmailSignature('');
      expect(result).toBe('');
    });

    it('should handle null/undefined', () => {
      const result = removeEmailSignature(null as any);
      expect(result).toBe(null);
    });
  });

  describe('removeEmailSignatureFromHtml', () => {
    it('should remove signature from HTML', () => {
      const html = `<p>Olá, gostaria de fazer uma parceria.</p>
<p>Atenciosamente,</p>
<p>João Silva<br>CEO - Empresa XYZ</p>`;
      
      const result = removeEmailSignatureFromHtml(html);
      expect(result).toContain('Olá, gostaria de fazer uma parceria');
      expect(result).not.toContain('João Silva');
    });

    it('should handle empty HTML', () => {
      const result = removeEmailSignatureFromHtml('');
      expect(result).toBe('');
    });
  });

  describe('cleanEmailContent', () => {
    it('should clean both text and HTML', () => {
      const bodyText = `Proposta comercial.

Att,
Nome`;
      const bodyHtml = `<p>Proposta comercial.</p><p>Att,</p><p>Nome</p>`;
      
      const result = cleanEmailContent(bodyText, bodyHtml);
      
      expect(result.bodyText).toBe('Proposta comercial.');
      expect(result.bodyHtml).not.toContain('Nome');
    });

    it('should handle text only', () => {
      const bodyText = `Mensagem simples.

Atenciosamente,
Fulano`;
      
      const result = cleanEmailContent(bodyText);
      
      expect(result.bodyText).toBe('Mensagem simples.');
      expect(result.bodyHtml).toBeUndefined();
    });
  });
});
