/**
 * Utilitário para compressão de imagens no cliente
 * Reduz o tamanho de imagens antes do upload mantendo qualidade aceitável
 */

interface CompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  maxSizeMB?: number;
}

const DEFAULT_OPTIONS: CompressionOptions = {
  maxWidth: 1920,
  maxHeight: 1920,
  quality: 0.8,
  maxSizeMB: 2,
};

/**
 * Verifica se o arquivo é uma imagem
 */
export function isImage(file: File): boolean {
  return file.type.startsWith('image/');
}

/**
 * Comprime uma imagem mantendo a proporção
 */
export async function compressImage(
  file: File,
  options: CompressionOptions = {}
): Promise<File> {
  // Se não for imagem, retorna o arquivo original
  if (!isImage(file)) {
    return file;
  }

  // Se for GIF ou SVG, não comprimir (pode perder animação ou qualidade vetorial)
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return file;
  }

  const opts = { ...DEFAULT_OPTIONS, ...options };
  const maxSizeBytes = (opts.maxSizeMB || 2) * 1024 * 1024;

  // Se o arquivo já é pequeno o suficiente, retorna sem comprimir
  if (file.size <= maxSizeBytes) {
    return file;
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      
      img.onload = () => {
        // Calcular novas dimensões mantendo proporção
        let { width, height } = img;
        const maxW = opts.maxWidth || 1920;
        const maxH = opts.maxHeight || 1920;

        if (width > maxW) {
          height = Math.round((height * maxW) / width);
          width = maxW;
        }
        if (height > maxH) {
          width = Math.round((width * maxH) / height);
          height = maxH;
        }

        // Criar canvas para redimensionar
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Não foi possível criar contexto do canvas'));
          return;
        }

        // Desenhar imagem redimensionada
        ctx.drawImage(img, 0, 0, width, height);

        // Converter para blob com qualidade reduzida
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        let quality = opts.quality || 0.8;

        const tryCompress = (q: number) => {
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                reject(new Error('Falha ao comprimir imagem'));
                return;
              }

              // Se ainda está muito grande e qualidade > 0.3, tentar novamente
              if (blob.size > maxSizeBytes && q > 0.3) {
                tryCompress(q - 0.1);
                return;
              }

              // Criar novo arquivo com o blob comprimido
              const compressedFile = new File([blob], file.name, {
                type: outputType,
                lastModified: Date.now(),
              });

              console.log(
                `[Compressão] ${file.name}: ${formatSize(file.size)} → ${formatSize(compressedFile.size)} (${Math.round((1 - compressedFile.size / file.size) * 100)}% redução)`
              );

              resolve(compressedFile);
            },
            outputType,
            q
          );
        };

        tryCompress(quality);
      };

      img.onerror = () => {
        reject(new Error('Falha ao carregar imagem'));
      };
    };

    reader.onerror = () => {
      reject(new Error('Falha ao ler arquivo'));
    };
  });
}

/**
 * Comprime múltiplas imagens
 */
export async function compressImages(
  files: File[],
  options: CompressionOptions = {}
): Promise<File[]> {
  const results: File[] = [];
  
  for (const file of files) {
    try {
      const compressed = await compressImage(file, options);
      results.push(compressed);
    } catch (error) {
      console.error(`Erro ao comprimir ${file.name}:`, error);
      // Em caso de erro, usa o arquivo original
      results.push(file);
    }
  }
  
  return results;
}

/**
 * Formata tamanho de arquivo para exibição
 */
function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Obtém dimensões de uma imagem
 */
export function getImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    if (!isImage(file)) {
      reject(new Error('Arquivo não é uma imagem'));
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      
      img.onload = () => {
        resolve({ width: img.width, height: img.height });
      };
      
      img.onerror = () => {
        reject(new Error('Falha ao carregar imagem'));
      };
    };
    
    reader.onerror = () => {
      reject(new Error('Falha ao ler arquivo'));
    };
  });
}
