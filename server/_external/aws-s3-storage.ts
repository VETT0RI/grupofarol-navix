/**
 * Adaptador para Amazon S3 - Substitui o storage.ts do Manus
 * 
 * Para usar em deploy externo (Railway, Vercel, etc):
 * 1. Instale os pacotes: pnpm add @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
 * 2. Configure as variáveis de ambiente:
 *    - AWS_ACCESS_KEY_ID
 *    - AWS_SECRET_ACCESS_KEY
 *    - AWS_REGION (ex: us-east-1)
 *    - AWS_S3_BUCKET (nome do bucket)
 * 3. Substitua os imports de "./storage" por "./_external/aws-s3-storage"
 */

import { 
  S3Client, 
  PutObjectCommand, 
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

// Configuração do cliente S3
const getS3Client = () => {
  const region = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION;
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  
  if (!region || !accessKeyId || !secretAccessKey) {
    throw new Error(
      "Configuração AWS S3 incompleta. Configure as variáveis de ambiente: " +
      "AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY"
    );
  }
  
  return new S3Client({
    region,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
};

const getBucketName = (): string => {
  const bucket = process.env.AWS_S3_BUCKET;
  
  if (!bucket) {
    throw new Error(
      "AWS_S3_BUCKET não está configurado. " +
      "Configure a variável de ambiente com o nome do seu bucket S3."
    );
  }
  
  return bucket;
};

// Normaliza a chave do arquivo (remove barras iniciais)
const normalizeKey = (relKey: string): string => {
  return relKey.replace(/^\/+/, "");
};

// Gera URL pública do objeto (se o bucket for público)
const getPublicUrl = (key: string): string => {
  const bucket = getBucketName();
  const region = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION;
  
  // URL padrão do S3
  return `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
};

/**
 * Faz upload de um arquivo para o S3
 * 
 * @param relKey - Caminho/chave do arquivo no S3
 * @param data - Dados do arquivo (Buffer, Uint8Array ou string)
 * @param contentType - Tipo MIME do arquivo (padrão: application/octet-stream)
 * @returns Objeto com key e url do arquivo
 * 
 * @example
 * const { url } = await storagePut(
 *   "uploads/imagem.png",
 *   imageBuffer,
 *   "image/png"
 * );
 */
export async function storagePut(
  relKey: string,
  data: Buffer | Uint8Array | string,
  contentType = "application/octet-stream"
): Promise<{ key: string; url: string }> {
  const client = getS3Client();
  const bucket = getBucketName();
  const key = normalizeKey(relKey);
  
  // Converte string para Buffer se necessário
  const body = typeof data === "string" ? Buffer.from(data) : data;
  
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: body,
    ContentType: contentType,
    // ACL público para acesso direto (opcional - depende da config do bucket)
    // ACL: "public-read",
  });
  
  try {
    await client.send(command);
    
    // Retorna URL pública ou gera URL assinada
    const url = getPublicUrl(key);
    
    return { key, url };
  } catch (error: any) {
    console.error("[S3 Storage] Erro no upload:", error.message);
    throw new Error(`Falha no upload para S3: ${error.message}`);
  }
}

/**
 * Obtém URL de download de um arquivo do S3
 * 
 * @param relKey - Caminho/chave do arquivo no S3
 * @param expiresIn - Tempo de expiração da URL em segundos (padrão: 3600 = 1 hora)
 * @returns Objeto com key e url assinada do arquivo
 * 
 * @example
 * const { url } = await storageGet("uploads/documento.pdf", 7200);
 */
export async function storageGet(
  relKey: string,
  expiresIn = 3600
): Promise<{ key: string; url: string }> {
  const client = getS3Client();
  const bucket = getBucketName();
  const key = normalizeKey(relKey);
  
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
  });
  
  try {
    // Gera URL assinada para download
    const url = await getSignedUrl(client, command, { expiresIn });
    
    return { key, url };
  } catch (error: any) {
    console.error("[S3 Storage] Erro ao gerar URL:", error.message);
    throw new Error(`Falha ao gerar URL do S3: ${error.message}`);
  }
}

/**
 * Deleta um arquivo do S3
 * 
 * @param relKey - Caminho/chave do arquivo no S3
 * @returns true se deletado com sucesso
 * 
 * @example
 * await storageDelete("uploads/arquivo-antigo.pdf");
 */
export async function storageDelete(relKey: string): Promise<boolean> {
  const client = getS3Client();
  const bucket = getBucketName();
  const key = normalizeKey(relKey);
  
  const command = new DeleteObjectCommand({
    Bucket: bucket,
    Key: key,
  });
  
  try {
    await client.send(command);
    return true;
  } catch (error: any) {
    console.error("[S3 Storage] Erro ao deletar:", error.message);
    throw new Error(`Falha ao deletar do S3: ${error.message}`);
  }
}

/**
 * Verifica se um arquivo existe no S3
 * 
 * @param relKey - Caminho/chave do arquivo no S3
 * @returns true se o arquivo existe
 * 
 * @example
 * const exists = await storageExists("uploads/imagem.png");
 */
export async function storageExists(relKey: string): Promise<boolean> {
  const client = getS3Client();
  const bucket = getBucketName();
  const key = normalizeKey(relKey);
  
  const command = new HeadObjectCommand({
    Bucket: bucket,
    Key: key,
  });
  
  try {
    await client.send(command);
    return true;
  } catch (error: any) {
    if (error.name === "NotFound" || error.$metadata?.httpStatusCode === 404) {
      return false;
    }
    throw error;
  }
}

/**
 * Gera uma URL pré-assinada para upload direto do cliente
 * Útil para uploads grandes sem passar pelo servidor
 * 
 * @param relKey - Caminho/chave do arquivo no S3
 * @param contentType - Tipo MIME do arquivo
 * @param expiresIn - Tempo de expiração da URL em segundos (padrão: 3600)
 * @returns URL pré-assinada para upload
 * 
 * @example
 * const uploadUrl = await getPresignedUploadUrl(
 *   "uploads/video.mp4",
 *   "video/mp4",
 *   600
 * );
 */
export async function getPresignedUploadUrl(
  relKey: string,
  contentType: string,
  expiresIn = 3600
): Promise<string> {
  const client = getS3Client();
  const bucket = getBucketName();
  const key = normalizeKey(relKey);
  
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType,
  });
  
  try {
    const url = await getSignedUrl(client, command, { expiresIn });
    return url;
  } catch (error: any) {
    console.error("[S3 Storage] Erro ao gerar URL de upload:", error.message);
    throw new Error(`Falha ao gerar URL de upload: ${error.message}`);
  }
}

export default {
  storagePut,
  storageGet,
  storageDelete,
  storageExists,
  getPresignedUploadUrl,
};
