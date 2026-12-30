import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { getServerConfig } from './config.ts';

const SESSION_SECRET = crypto.randomBytes(32);
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 jam
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 menit

interface AttemptRecord {
  count: number;
  resetAt: number;
}

const attemptMap = new Map<string, AttemptRecord>();

function pruneAttempts(now: number): void {
  if (attemptMap.size < 200) return;
  for (const [key, rec] of attemptMap.entries()) {
    if (rec.resetAt <= now) {
      attemptMap.delete(key);
    }
  }
}

function sha256(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function safeEqualText(a: string, b: string): boolean {
  const hashA = sha256(a);
  const hashB = sha256(b);
  return crypto.timingSafeEqual(hashA, hashB);
}

function getClientKey(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export function getRateLimitStatus(req: Request): { blocked: boolean; retryAfterSeconds: number; remainingAttempts: number } {
  const now = Date.now();
  pruneAttempts(now);
  const key = getClientKey(req);
  const rec = attemptMap.get(key);
  if (!rec || rec.resetAt <= now) {
    return { blocked: false, retryAfterSeconds: 0, remainingAttempts: MAX_FAILED_ATTEMPTS };
  }
  if (rec.count >= MAX_FAILED_ATTEMPTS) {
    return {
      blocked: true,
      retryAfterSeconds: Math.max(1, Math.ceil((rec.resetAt - now) / 1000)),
      remainingAttempts: 0,
    };
  }
  return {
    blocked: false,
    retryAfterSeconds: 0,
    remainingAttempts: MAX_FAILED_ATTEMPTS - rec.count,
  };
}

function recordFailedAttempt(req: Request): { blocked: boolean; retryAfterSeconds: number; remainingAttempts: number } {
  const now = Date.now();
  const key = getClientKey(req);
  const existing = attemptMap.get(key);
  if (!existing || existing.resetAt <= now) {
    attemptMap.set(key, { count: 1, resetAt: now + LOCKOUT_WINDOW_MS });
    return { blocked: false, retryAfterSeconds: 0, remainingAttempts: MAX_FAILED_ATTEMPTS - 1 };
  }
  existing.count += 1;
  if (existing.count >= MAX_FAILED_ATTEMPTS) {
    return {
      blocked: true,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      remainingAttempts: 0,
    };
  }
  return {
    blocked: false,
    retryAfterSeconds: 0,
    remainingAttempts: MAX_FAILED_ATTEMPTS - existing.count,
  };
}

function clearAttempts(req: Request): void {
  attemptMap.delete(getClientKey(req));
}

function createSessionToken(pin: string): string {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const pinDigestPrefix = sha256(pin).toString('hex').slice(0, 16);
  const payload = `${expiresAt}.${pinDigestPrefix}`;
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string, pin: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [expiresRaw, pinDigestPrefix, providedSig] = parts;
  const expiresAt = Number(expiresRaw);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return false;
  if (!/^[0-9a-f]{64}$/.test(providedSig)) return false;

  const expectedPinPrefix = sha256(pin).toString('hex').slice(0, 16);
  if (!safeEqualText(pinDigestPrefix, expectedPinPrefix)) return false;

  const payload = `${expiresRaw}.${pinDigestPrefix}`;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(providedSig, 'hex'), Buffer.from(expectedSig, 'hex'));
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    return token.length > 0 ? token : null;
  }
  return null;
}

export function verifyPinAttempt(req: Request, candidatePin: string):
  | { ok: true; token: string }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number; remainingAttempts?: number } {
  const config = getServerConfig();
  if (!config.isPinRequired) {
    return { ok: true, token: '' };
  }

  const limit = getRateLimitStatus(req);
  if (limit.blocked) {
    return {
      ok: false,
      status: 429,
      error: `Terlalu banyak percobaan PIN gagal. Silakan tunggu ${Math.ceil(limit.retryAfterSeconds / 60)} menit.`,
      retryAfterSeconds: limit.retryAfterSeconds,
      remainingAttempts: 0,
    };
  }

  const normalizedInput = typeof candidatePin === 'string' ? candidatePin.trim() : '';
  if (!normalizedInput) {
    return {
      ok: false,
      status: 400,
      error: 'PIN wajib diisi.',
      remainingAttempts: limit.remainingAttempts,
    };
  }

  if (!safeEqualText(normalizedInput, config.appPin)) {
    const nextLimit = recordFailedAttempt(req);
    if (nextLimit.blocked) {
      return {
        ok: false,
        status: 429,
        error: `PIN salah. Akses dikunci sementara selama ${Math.ceil(nextLimit.retryAfterSeconds / 60)} menit.`,
        retryAfterSeconds: nextLimit.retryAfterSeconds,
        remainingAttempts: 0,
      };
    }
    return {
      ok: false,
      status: 401,
      error: `PIN salah. Sisa percobaan: ${nextLimit.remainingAttempts}.`,
      remainingAttempts: nextLimit.remainingAttempts,
    };
  }

  clearAttempts(req);
  return { ok: true, token: createSessionToken(config.appPin) };
}

export function isRequestAuthenticated(req: Request): boolean {
  const config = getServerConfig();
  if (!config.isPinRequired) return true;
  const token = extractBearerToken(req);
  if (!token) return false;
  return verifySessionToken(token, config.appPin);
}

export function requirePin(req: Request, res: Response, next: NextFunction): void {
  const config = getServerConfig();
  if (!config.isPinRequired) {
    next();
    return;
  }

  if (!isRequestAuthenticated(req)) {
    res.status(401).json({
      ok: false,
      code: 'PIN_REQUIRED',
      error: 'Sesi terkunci. Silakan masukkan PIN untuk melanjutkan.',
    });
    return;
  }
  next();
}
