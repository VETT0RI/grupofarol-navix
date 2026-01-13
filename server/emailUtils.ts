/**
 * Utilitários para processamento de emails
 */

/**
 * Padrões comuns de início de assinatura de email
 * Suporta português, inglês e espanhol
 */
const SIGNATURE_PATTERNS = [
  // Português
  /^atenciosamente[,.]?\s*$/im,
  /^att[,.]?\s*$/im,
  /^attn[,.]?\s*$/im,
  /^cordialmente[,.]?\s*$/im,
  /^abraços?[,.]?\s*$/im,
  /^saudações[,.]?\s*$/im,
  /^grato[,.]?\s*$/im,
  /^obrigad[oa][,.]?\s*$/im,
  /^desde já agradeço[,.]?\s*$/im,
  /^fico à disposição[,.]?\s*$/im,
  /^aguardo retorno[,.]?\s*$/im,
  
  // Inglês
  /^best regards[,.]?\s*$/im,
  /^kind regards[,.]?\s*$/im,
  /^regards[,.]?\s*$/im,
  /^sincerely[,.]?\s*$/im,
  /^cheers[,.]?\s*$/im,
  /^thanks[,.]?\s*$/im,
  /^thank you[,.]?\s*$/im,
  /^best[,.]?\s*$/im,
  /^warm regards[,.]?\s*$/im,
  /^yours truly[,.]?\s*$/im,
  /^yours sincerely[,.]?\s*$/im,
  /^with best wishes[,.]?\s*$/im,
  /^looking forward[,.]?\s*$/im,
  
  // Espanhol
  /^saludos[,.]?\s*$/im,
  /^un saludo[,.]?\s*$/im,
  /^atentamente[,.]?\s*$/im,
  /^cordiales saludos[,.]?\s*$/im,
  /^gracias[,.]?\s*$/im,
  
  // Padrões de assinatura visual
  /^--\s*$/m,  // Separador comum de assinatura
  /^___+\s*$/m, // Linha de underscores
  /^---+\s*$/m, // Linha de hífens
  /^═+\s*$/m,  // Linha decorativa
  
  // Padrões de rodapé corporativo
  /^sent from my iphone/im,
  /^sent from my android/im,
  /^enviado do meu iphone/im,
  /^enviado do meu android/im,
  /^get outlook for/im,
  /^baixe o outlook/im,
];

/**
 * Remove assinatura de email do texto
 * @param text Texto do email
 * @returns Texto sem a assinatura
 */
export function removeEmailSignature(text: string): string {
  if (!text) return text;
  
  const lines = text.split('\n');
  let signatureStartIndex = -1;
  
  // Procurar pelo início da assinatura
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Verificar se a linha corresponde a algum padrão de assinatura
    for (const pattern of SIGNATURE_PATTERNS) {
      if (pattern.test(line)) {
        signatureStartIndex = i;
        break;
      }
    }
    
    if (signatureStartIndex !== -1) break;
  }
  
  // Se encontrou assinatura, retornar apenas o conteúdo antes dela
  if (signatureStartIndex !== -1) {
    const contentLines = lines.slice(0, signatureStartIndex);
    // Remover linhas vazias no final
    while (contentLines.length > 0 && contentLines[contentLines.length - 1].trim() === '') {
      contentLines.pop();
    }
    return contentLines.join('\n');
  }
  
  return text;
}

/**
 * Remove assinatura de email do HTML
 * @param html HTML do email
 * @returns HTML sem a assinatura
 */
export function removeEmailSignatureFromHtml(html: string): string {
  if (!html) return html;
  
  // Primeiro, extrair texto do HTML para encontrar a assinatura
  const textContent = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
  
  // Encontrar onde começa a assinatura no texto
  const lines = textContent.split('\n');
  let signatureStartText = '';
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    for (const pattern of SIGNATURE_PATTERNS) {
      if (pattern.test(line)) {
        signatureStartText = line;
        break;
      }
    }
    
    if (signatureStartText) break;
  }
  
  // Se encontrou texto de início de assinatura, tentar remover do HTML
  if (signatureStartText) {
    // Escapar caracteres especiais para regex
    const escapedText = signatureStartText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    
    // Tentar encontrar e remover a partir desse ponto
    const signatureRegex = new RegExp(`(${escapedText})[\\s\\S]*$`, 'i');
    const cleanedHtml = html.replace(signatureRegex, '');
    
    // Limpar tags vazias no final
    return cleanedHtml
      .replace(/<(p|div|span|br)[^>]*>\s*<\/\1>\s*$/gi, '')
      .replace(/<br\s*\/?>\s*$/gi, '')
      .trim();
  }
  
  return html;
}

/**
 * Limpa o conteúdo do email removendo assinatura
 * @param bodyText Texto do email
 * @param bodyHtml HTML do email (opcional)
 * @returns Objeto com texto e HTML limpos
 */
export function cleanEmailContent(bodyText: string, bodyHtml?: string): { bodyText: string; bodyHtml?: string } {
  return {
    bodyText: removeEmailSignature(bodyText),
    bodyHtml: bodyHtml ? removeEmailSignatureFromHtml(bodyHtml) : undefined
  };
}
