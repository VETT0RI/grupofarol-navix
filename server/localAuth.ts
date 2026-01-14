import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { parse as parseCookieHeader } from 'cookie';
import type { Request } from 'express';
import { COOKIE_NAME, ONE_YEAR_MS } from '@shared/const';
import { ForbiddenError } from '@shared/_core/errors';
import type { User } from '../drizzle/schema';
import * as db from './db';
import { ENV } from './_core/env';

// Tipo do payload do JWT de sessão
export type LocalSessionPayload = {
  userId: number;
  email: string;
  name: string;
};

// Gera hash de senha
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12;
  return bcrypt.hash(password, saltRounds);
}

// Verifica senha
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Gera senha temporária aleatória
export function generateTemporaryPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let password = '';
  for (let i = 0; i < 10; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}

// Obtém a chave secreta para JWT
function getSessionSecret() {
  const secret = ENV.cookieSecret;
  return new TextEncoder().encode(secret);
}

// Cria token de sessão local
export async function createLocalSessionToken(
  user: User,
  options: { expiresInMs?: number } = {}
): Promise<string> {
  const issuedAt = Date.now();
  const expiresInMs = options.expiresInMs ?? ONE_YEAR_MS;
  const expirationSeconds = Math.floor((issuedAt + expiresInMs) / 1000);
  const secretKey = getSessionSecret();

  return new SignJWT({
    userId: user.id,
    email: user.email,
    name: user.name || '',
    type: 'local', // Identificador para diferenciar de OAuth
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setExpirationTime(expirationSeconds)
    .sign(secretKey);
}

// Verifica token de sessão local
export async function verifyLocalSession(
  cookieValue: string | undefined | null
): Promise<{ userId: number; email: string; name: string } | null> {
  if (!cookieValue) {
    return null;
  }

  try {
    const secretKey = getSessionSecret();
    const { payload } = await jwtVerify(cookieValue, secretKey, {
      algorithms: ['HS256'],
    });

    const { userId, email, name, type } = payload as Record<string, unknown>;

    // Verifica se é um token local
    if (type !== 'local') {
      return null;
    }

    if (typeof userId !== 'number' || typeof email !== 'string') {
      return null;
    }

    return {
      userId,
      email,
      name: typeof name === 'string' ? name : '',
    };
  } catch (error) {
    console.warn('[LocalAuth] Session verification failed', String(error));
    return null;
  }
}

// Autentica requisição usando autenticação local
export async function authenticateLocalRequest(req: Request): Promise<User> {
  const cookies = parseCookies(req.headers.cookie);
  const sessionCookie = cookies.get(COOKIE_NAME);
  
  const session = await verifyLocalSession(sessionCookie);

  if (!session) {
    throw ForbiddenError('Invalid session');
  }

  const user = await db.getUserById(session.userId);

  if (!user) {
    throw ForbiddenError('User not found');
  }

  if (!user.isActive) {
    throw ForbiddenError('User is deactivated');
  }

  // Atualiza último login
  await db.updateUserLastSignedIn(user.id);

  return user;
}

// Parse de cookies
function parseCookies(cookieHeader: string | undefined) {
  if (!cookieHeader) {
    return new Map<string, string>();
  }

  const parsed = parseCookieHeader(cookieHeader);
  return new Map(Object.entries(parsed));
}

// Login com email e senha
export async function loginWithEmailPassword(
  email: string,
  password: string
): Promise<{ user: User; token: string }> {
  const user = await db.getUserByEmail(email);

  if (!user) {
    throw ForbiddenError('Email ou senha inválidos');
  }

  if (!user.isActive) {
    throw ForbiddenError('Usuário desativado. Entre em contato com o administrador.');
  }

  if (!user.passwordHash) {
    throw ForbiddenError('Usuário não possui senha configurada. Entre em contato com o administrador.');
  }

  const isValidPassword = await verifyPassword(password, user.passwordHash);

  if (!isValidPassword) {
    throw ForbiddenError('Email ou senha inválidos');
  }

  const token = await createLocalSessionToken(user);

  return { user, token };
}

// Troca de senha
export async function changePassword(
  userId: number,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const user = await db.getUserById(userId);

  if (!user) {
    throw ForbiddenError('Usuário não encontrado');
  }

  // Se o usuário tem senha, verifica a senha atual
  if (user.passwordHash) {
    const isValidPassword = await verifyPassword(currentPassword, user.passwordHash);
    if (!isValidPassword) {
      throw ForbiddenError('Senha atual incorreta');
    }
  }

  // Valida nova senha
  if (newPassword.length < 6) {
    throw ForbiddenError('A nova senha deve ter pelo menos 6 caracteres');
  }

  const newPasswordHash = await hashPassword(newPassword);
  await db.updateUserPassword(userId, newPasswordHash, false); // mustChangePassword = false
}

// Troca de senha no primeiro acesso
export async function changePasswordFirstAccess(
  userId: number,
  temporaryPassword: string,
  newPassword: string
): Promise<void> {
  const user = await db.getUserById(userId);

  if (!user) {
    throw ForbiddenError('Usuário não encontrado');
  }

  if (!user.mustChangePassword) {
    throw ForbiddenError('Usuário não precisa trocar a senha');
  }

  // Verifica a senha temporária
  if (user.passwordHash) {
    const isValidPassword = await verifyPassword(temporaryPassword, user.passwordHash);
    if (!isValidPassword) {
      throw ForbiddenError('Senha temporária incorreta');
    }
  }

  // Valida nova senha
  if (newPassword.length < 6) {
    throw ForbiddenError('A nova senha deve ter pelo menos 6 caracteres');
  }

  const newPasswordHash = await hashPassword(newPassword);
  await db.updateUserPassword(userId, newPasswordHash, false); // mustChangePassword = false
}
