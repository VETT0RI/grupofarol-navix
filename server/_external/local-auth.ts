/**
 * Adaptador de Autenticação Local - Substitui o OAuth do Manus
 * 
 * Este projeto já usa autenticação local com email/senha (localAuth.ts),
 * então este arquivo documenta como configurar para deploy externo.
 * 
 * O sistema atual já funciona sem dependência do Manus OAuth porque:
 * 1. Usa bcrypt para hash de senhas
 * 2. Usa jose para JWT tokens
 * 3. Armazena usuários no banco de dados local
 * 
 * Para deploy externo, você só precisa:
 * 1. Configurar JWT_SECRET com uma chave segura
 * 2. Garantir que o banco de dados está configurado
 * 
 * Variáveis de ambiente necessárias:
 * - JWT_SECRET: Chave secreta para assinar tokens JWT (mínimo 32 caracteres)
 * - DATABASE_URL: URL de conexão com o banco de dados
 */

import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';

// Configuração
const getJwtSecret = (): Uint8Array => {
  const secret = process.env.JWT_SECRET;
  
  if (!secret || secret.length < 32) {
    throw new Error(
      "JWT_SECRET não está configurado ou é muito curto. " +
      "Configure uma chave secreta com pelo menos 32 caracteres."
    );
  }
  
  return new TextEncoder().encode(secret);
};

// Duração do token: 1 ano
const TOKEN_EXPIRY_MS = 365 * 24 * 60 * 60 * 1000;

export type SessionPayload = {
  userId: number;
  email: string;
  name: string;
  role: string;
};

/**
 * Cria um hash seguro da senha
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12;
  return bcrypt.hash(password, saltRounds);
}

/**
 * Verifica se a senha corresponde ao hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Cria um token JWT de sessão
 */
export async function createSessionToken(payload: SessionPayload): Promise<string> {
  const secretKey = getJwtSecret();
  const expirationTime = Math.floor((Date.now() + TOKEN_EXPIRY_MS) / 1000);
  
  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    name: payload.name,
    role: payload.role,
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setExpirationTime(expirationTime)
    .setIssuedAt()
    .sign(secretKey);
}

/**
 * Verifica e decodifica um token JWT de sessão
 */
export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  if (!token) {
    return null;
  }
  
  try {
    const secretKey = getJwtSecret();
    const { payload } = await jwtVerify(token, secretKey, {
      algorithms: ['HS256'],
    });
    
    const { userId, email, name, role } = payload as Record<string, unknown>;
    
    if (
      typeof userId !== 'number' ||
      typeof email !== 'string' ||
      typeof name !== 'string' ||
      typeof role !== 'string'
    ) {
      console.warn('[Auth] Token payload inválido');
      return null;
    }
    
    return { userId, email, name, role };
  } catch (error) {
    console.warn('[Auth] Falha na verificação do token:', String(error));
    return null;
  }
}

/**
 * Gera uma senha temporária aleatória
 */
export function generateTemporaryPassword(length = 12): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let password = '';
  
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  return password;
}

/**
 * Configuração de cookies de sessão
 */
export function getSessionCookieOptions(isProduction: boolean) {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: TOKEN_EXPIRY_MS,
  };
}

export default {
  hashPassword,
  verifyPassword,
  createSessionToken,
  verifySessionToken,
  generateTemporaryPassword,
  getSessionCookieOptions,
};
