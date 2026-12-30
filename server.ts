import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getServerConfig } from './server/config.ts';
import {
  isRequestAuthenticated,
  requirePin,
  verifyPinAttempt,
  getRateLimitStatus,
} from './server/pinAuth.ts';
import {
  assertEntity,
  callAppsScript,
  ProxyError,
  sanitizeSavePayload,
} from './server/appsScript.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Security headers (tanpa X-Frame-Options agar preview iframe tetap berjalan normal)
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Status konfigurasi dan PIN (tidak pernah membocorkan URL, token, atau nilai PIN)
app.get('/api/status', (req: Request, res: Response) => {
  const config = getServerConfig();
  const limit = getRateLimitStatus(req);
  res.json({
    ok: true,
    data: {
      pinRequired: config.isPinRequired,
      authenticated: isRequestAuthenticated(req),
      configured: config.isAppsScriptConfigured,
      configMessage: config.isAppsScriptConfigured ? null : config.configError,
      rateLimited: config.isPinRequired ? limit.blocked : false,
      retryAfterSeconds: config.isPinRequired ? limit.retryAfterSeconds : 0,
    },
  });
});

// Verifikasi PIN opsional dengan pembatasan percobaan
app.post('/api/auth/verify', (req: Request, res: Response) => {
  const candidate = typeof req.body?.pin === 'string' ? req.body.pin : '';
  const result = verifyPinAttempt(req, candidate);
  if (!result.ok) {
    res.status(result.status).json({
      ok: false,
      error: result.error,
      retryAfterSeconds: result.retryAfterSeconds,
      remainingAttempts: result.remainingAttempts,
    });
    return;
  }
  res.json({ ok: true, data: { token: result.token } });
});

function handleProxyError(err: unknown, res: Response): void {
  if (err instanceof ProxyError) {
    res.status(err.status).json({
      ok: false,
      code: err.code,
      error: err.message,
    });
    return;
  }
  res.status(500).json({
    ok: false,
    code: 'INTERNAL_ERROR',
    error: 'Terjadi kesalahan internal pada server.',
  });
}

// Semua endpoint data dilindungi PIN jika APP_PIN diaktifkan
app.get('/api/data', requirePin, async (_req: Request, res: Response) => {
  try {
    const data = await callAppsScript('list');
    res.json({ ok: true, data });
  } catch (err) {
    handleProxyError(err, res);
  }
});

app.post('/api/data/save', requirePin, async (req: Request, res: Response) => {
  try {
    const entity = assertEntity(req.body?.entity);
    const data = sanitizeSavePayload(entity, req.body?.data);
    const saved = await callAppsScript('save', { entity, data });
    res.json({ ok: true, data: saved });
  } catch (err) {
    handleProxyError(err, res);
  }
});

app.post('/api/data/delete', requirePin, async (req: Request, res: Response) => {
  try {
    const entity = assertEntity(req.body?.entity);
    const id = typeof req.body?.id === 'string' ? req.body.id.trim().slice(0, 128) : '';
    if (!id) {
      throw new ProxyError('ID data wajib diisi.', 400, 'VALIDATION_ERROR');
    }
    const deleted = await callAppsScript('delete', { entity, id });
    res.json({ ok: true, data: deleted });
  } catch (err) {
    handleProxyError(err, res);
  }
});

app.post('/api/data/resync', requirePin, async (req: Request, res: Response) => {
  try {
    const id = typeof req.body?.id === 'string' ? req.body.id.trim().slice(0, 128) : '';
    if (!id) {
      throw new ProxyError('ID aset wajib diisi.', 400, 'VALIDATION_ERROR');
    }
    const asset = await callAppsScript('resync', { id });
    res.json({ ok: true, data: asset });
  } catch (err) {
    handleProxyError(err, res);
  }
});

// Fallback 404 untuk endpoint /api/* yang tidak ada
app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ ok: false, error: 'Endpoint API tidak ditemukan.' });
});

async function startServer(): Promise<void> {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build frontend tidak ditemukan.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Project Manager Sands berjalan di port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server:', err);
  process.exit(1);
});
