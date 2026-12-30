import { getServerConfig } from './config.ts';

export type EntityName = 'projects' | 'assets' | 'notes';
export type ActionName = 'list' | 'save' | 'delete' | 'resync';

const ALLOWED_ENTITIES: ReadonlySet<string> = new Set(['projects', 'assets', 'notes']);
const ALLOWED_PROJECT_STATUSES: ReadonlySet<string> = new Set([
  'prospek',
  'dikerjakan',
  'live',
  'maintenance',
  'selesai',
]);
const ALLOWED_ASSET_TYPES: ReadonlySet<string> = new Set(['domain', 'server', 'ssl', 'lainnya']);
const ALLOWED_BILLING_CYCLES: ReadonlySet<string> = new Set(['bulanan', 'tahunan']);
const ALLOWED_SYNC_STATUSES: ReadonlySet<string> = new Set(['synced', 'pending', 'error']);

export class ProxyError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = 'PROXY_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function asString(value: unknown, maxLen = 5000): string {
  if (typeof value === 'string') return value.slice(0, maxLen);
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function asBoolean(value: unknown): boolean {
  if (value === true) return true;
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase();
    return lower === 'true' || lower === 'ya' || lower === '1';
  }
  return false;
}

function asNumber(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, value);
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^\d.-]/g, '');
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
  }
  return 0;
}

function sanitizeOptionalUrl(raw: unknown, fieldLabel: string): string {
  const str = asString(raw, 1000).trim();
  if (!str) return '';
  let parsed: URL;
  try {
    parsed = new URL(str);
  } catch {
    throw new ProxyError(`${fieldLabel} harus berupa URL lengkap (diawali https:// atau http://).`, 400, 'VALIDATION_ERROR');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new ProxyError(`${fieldLabel} hanya mendukung protokol http:// atau https://.`, 400, 'VALIDATION_ERROR');
  }
  return parsed.toString();
}

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function assertEntity(entity: unknown): EntityName {
  if (typeof entity !== 'string' || !ALLOWED_ENTITIES.has(entity)) {
    throw new ProxyError('Entity tidak dikenal.', 400, 'VALIDATION_ERROR');
  }
  return entity as EntityName;
}

export function sanitizeSavePayload(entity: EntityName, raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ProxyError('Data yang dikirim tidak valid.', 400, 'VALIDATION_ERROR');
  }
  const input = raw as Record<string, unknown>;
  const id = typeof input.id === 'string' && input.id.trim() ? input.id.trim().slice(0, 128) : undefined;

  if (entity === 'projects') {
    const name = asString(input.name, 200).trim();
    if (!name) throw new ProxyError('Nama proyek wajib diisi.', 400, 'VALIDATION_ERROR');

    const statusRaw = asString(input.status, 32).trim();
    const status = ALLOWED_PROJECT_STATUSES.has(statusRaw) ? statusRaw : 'prospek';

    return {
      ...(id ? { id } : {}),
      name,
      clientName: asString(input.clientName, 200).trim(),
      clientContact: asString(input.clientContact, 200).trim(),
      status,
      url: sanitizeOptionalUrl(input.url, 'URL Website'),
      repoUrl: sanitizeOptionalUrl(input.repoUrl, 'URL Repository'),
    };
  }

  if (entity === 'assets') {
    const name = asString(input.name, 200).trim();
    const typeRaw = asString(input.type, 32).trim();
    const expiryDate = asString(input.expiryDate, 20).trim();

    if (!name) throw new ProxyError('Nama aset wajib diisi.', 400, 'VALIDATION_ERROR');
    if (!ALLOWED_ASSET_TYPES.has(typeRaw)) {
      throw new ProxyError('Tipe aset tidak valid (pilih domain, server, ssl, atau lainnya).', 400, 'VALIDATION_ERROR');
    }
    if (!isValidIsoDate(expiryDate)) {
      throw new ProxyError('Tanggal habis tidak valid (gunakan format YYYY-MM-DD).', 400, 'VALIDATION_ERROR');
    }

    const cycleRaw = asString(input.billingCycle, 32).trim();
    const billingCycle = ALLOWED_BILLING_CYCLES.has(cycleRaw) ? cycleRaw : 'tahunan';

    return {
      ...(id ? { id } : {}),
      projectId: asString(input.projectId, 128).trim(),
      type: typeRaw,
      name,
      provider: asString(input.provider, 200).trim(),
      expiryDate,
      renewalCost: asNumber(input.renewalCost),
      billingCycle,
      autoRenew: asBoolean(input.autoRenew),
    };
  }

  // notes
  const title = asString(input.title, 250).trim();
  if (!title) throw new ProxyError('Judul catatan wajib diisi.', 400, 'VALIDATION_ERROR');
  return {
    ...(id ? { id } : {}),
    projectId: asString(input.projectId, 128).trim(),
    title,
    content: asString(input.content, 50000),
    pinned: asBoolean(input.pinned),
  };
}

function normalizeProject(raw: Record<string, unknown>) {
  const statusRaw = asString(raw.status, 32).trim();
  return {
    id: asString(raw.id, 128),
    name: asString(raw.name, 200),
    clientName: asString(raw.clientName, 200),
    clientContact: asString(raw.clientContact, 200),
    status: ALLOWED_PROJECT_STATUSES.has(statusRaw) ? statusRaw : 'prospek',
    url: asString(raw.url, 1000),
    repoUrl: asString(raw.repoUrl, 1000),
    createdAt: asString(raw.createdAt, 64),
    updatedAt: asString(raw.updatedAt, 64),
  };
}

function normalizeAsset(raw: Record<string, unknown>) {
  const typeRaw = asString(raw.type, 32).trim();
  const cycleRaw = asString(raw.billingCycle, 32).trim();
  const syncRaw = asString(raw.syncStatus, 32).trim();
  return {
    id: asString(raw.id, 128),
    projectId: asString(raw.projectId, 128),
    type: ALLOWED_ASSET_TYPES.has(typeRaw) ? typeRaw : 'lainnya',
    name: asString(raw.name, 200),
    provider: asString(raw.provider, 200),
    expiryDate: asString(raw.expiryDate, 20).slice(0, 10),
    renewalCost: asNumber(raw.renewalCost),
    billingCycle: ALLOWED_BILLING_CYCLES.has(cycleRaw) ? cycleRaw : 'tahunan',
    autoRenew: asBoolean(raw.autoRenew),
    calendarEventId: asString(raw.calendarEventId, 300),
    syncStatus: ALLOWED_SYNC_STATUSES.has(syncRaw) ? syncRaw : 'pending',
    updatedAt: asString(raw.updatedAt, 64),
  };
}

function normalizeNote(raw: Record<string, unknown>) {
  return {
    id: asString(raw.id, 128),
    projectId: asString(raw.projectId, 128),
    title: asString(raw.title, 250),
    content: asString(raw.content, 50000),
    pinned: asBoolean(raw.pinned),
    updatedAt: asString(raw.updatedAt, 64),
  };
}

function normalizeEntityRecord(entity: EntityName, raw: unknown) {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  if (entity === 'projects') return normalizeProject(obj);
  if (entity === 'assets') return normalizeAsset(obj);
  return normalizeNote(obj);
}

export async function callAppsScript(
  action: ActionName,
  params: { entity?: EntityName; id?: string; data?: Record<string, unknown> } = {}
): Promise<unknown> {
  const config = getServerConfig();
  if (!config.isAppsScriptConfigured) {
    throw new ProxyError(
      config.configError ?? 'Koneksi Google Apps Script belum dikonfigurasi.',
      503,
      'NOT_CONFIGURED'
    );
  }

  const requestBody: Record<string, unknown> = {
    action,
    token: config.appsScriptToken,
  };
  if (params.entity) requestBody.entity = params.entity;
  if (params.id) requestBody.id = params.id;
  if (params.data) requestBody.data = params.data;

  let response: Response;
  try {
    response = await fetch(config.appsScriptUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(45000),
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    throw new ProxyError(
      isTimeout
        ? 'Permintaan ke Google Apps Script terlalu lama (timeout). Coba muat ulang beberapa saat lagi.'
        : 'Gagal menghubungi Google Apps Script. Periksa koneksi internet dan konfigurasi server.',
      502,
      isTimeout ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNREACHABLE'
    );
  }

  const text = await response.text();
  let parsed: { ok?: boolean; data?: unknown; error?: unknown };
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new ProxyError(
      'Respons dari Google Apps Script bukan JSON valid. Pastikan deployment Web App disetel ke "Anyone" dan URL berakhiran /exec.',
      502,
      'UPSTREAM_INVALID_RESPONSE'
    );
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new ProxyError('Format respons Google Apps Script tidak dikenali.', 502, 'UPSTREAM_INVALID_RESPONSE');
  }

  if (parsed.ok !== true) {
    const message = typeof parsed.error === 'string' && parsed.error.trim()
      ? parsed.error.trim().slice(0, 300)
      : 'Terjadi kesalahan di backend Google Apps Script.';
    throw new ProxyError(message, 400, 'APPS_SCRIPT_ERROR');
  }

  if (action === 'list') {
    const data = (parsed.data && typeof parsed.data === 'object' ? parsed.data : {}) as Record<string, unknown>;
    const projects = Array.isArray(data.projects)
      ? data.projects.map((p) => normalizeProject(p as Record<string, unknown>))
      : [];
    const assets = Array.isArray(data.assets)
      ? data.assets.map((a) => normalizeAsset(a as Record<string, unknown>))
      : [];
    const notes = Array.isArray(data.notes)
      ? data.notes.map((n) => normalizeNote(n as Record<string, unknown>))
      : [];
    return { projects, assets, notes };
  }

  if (action === 'save' && params.entity) {
    return normalizeEntityRecord(params.entity, parsed.data);
  }

  if (action === 'resync') {
    return normalizeAsset((parsed.data ?? {}) as Record<string, unknown>);
  }

  return parsed.data;
}
