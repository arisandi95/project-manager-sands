import type {
  AppData,
  Asset,
  AssetInput,
  EntityName,
  Note,
  NoteInput,
  Project,
  ProjectInput,
  ServerStatus,
} from '../types';

interface ApiEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: string;
  code?: string;
  retryAfterSeconds?: number;
  remainingAttempts?: number;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  retryAfterSeconds?: number;
  remainingAttempts?: number;

  constructor(
    message: string,
    status: number,
    options?: { code?: string; retryAfterSeconds?: number; remainingAttempts?: number }
  ) {
    super(message);
    this.status = status;
    this.code = options?.code;
    this.retryAfterSeconds = options?.retryAfterSeconds;
    this.remainingAttempts = options?.remainingAttempts;
  }
}

// Token sesi PIN hanya disimpan di memori JS (bukan localStorage / sessionStorage)
let sessionToken = '';

export function setSessionToken(token: string): void {
  sessionToken = token;
}

export function clearSessionToken(): void {
  sessionToken = '';
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init?.headers as Record<string, string> | undefined),
  };

  if (sessionToken) {
    headers.Authorization = `Bearer ${sessionToken}`;
  }

  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      headers,
    });
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server aplikasi. Periksa koneksi Anda.', 0, {
      code: 'NETWORK_ERROR',
    });
  }

  let payload: ApiEnvelope<T>;
  try {
    payload = (await res.json()) as ApiEnvelope<T>;
  } catch {
    throw new ApiError('Respons server tidak valid.', res.status, { code: 'INVALID_RESPONSE' });
  }

  if (!res.ok || !payload.ok) {
    throw new ApiError(
      payload.error || 'Terjadi kesalahan saat memproses permintaan.',
      res.status,
      {
        code: payload.code,
        retryAfterSeconds: payload.retryAfterSeconds,
        remainingAttempts: payload.remainingAttempts,
      }
    );
  }

  return payload.data as T;
}

export function getServerStatus(): Promise<ServerStatus> {
  return request<ServerStatus>('/api/status', { method: 'GET' });
}

export async function verifyPin(pin: string): Promise<string> {
  const data = await request<{ token: string }>('/api/auth/verify', {
    method: 'POST',
    body: JSON.stringify({ pin }),
  });
  setSessionToken(data.token || '');
  return data.token || '';
}

export function fetchAllData(): Promise<AppData> {
  return request<AppData>('/api/data', { method: 'GET' });
}

export function saveProject(data: ProjectInput): Promise<Project> {
  return request<Project>('/api/data/save', {
    method: 'POST',
    body: JSON.stringify({ entity: 'projects', data }),
  });
}

export function saveAsset(data: AssetInput): Promise<Asset> {
  return request<Asset>('/api/data/save', {
    method: 'POST',
    body: JSON.stringify({ entity: 'assets', data }),
  });
}

export function saveNote(data: NoteInput): Promise<Note> {
  return request<Note>('/api/data/save', {
    method: 'POST',
    body: JSON.stringify({ entity: 'notes', data }),
  });
}

export function deleteEntity(entity: EntityName, id: string): Promise<{ id: string }> {
  return request<{ id: string }>('/api/data/delete', {
    method: 'POST',
    body: JSON.stringify({ entity, id }),
  });
}

export function resyncAsset(id: string): Promise<Asset> {
  return request<Asset>('/api/data/resync', {
    method: 'POST',
    body: JSON.stringify({ id }),
  });
}
