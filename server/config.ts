export interface ServerConfig {
  appsScriptUrl: string;
  appsScriptToken: string;
  appPin: string;
  isAppsScriptConfigured: boolean;
  isPinRequired: boolean;
  configError: string | null;
}

const ALLOWED_APPS_SCRIPT_HOST = 'script.google.com';

export function validateAppsScriptUrl(rawUrl: string): { valid: boolean; reason?: string } {
  if (!rawUrl) {
    return { valid: false, reason: 'APPS_SCRIPT_URL belum dikonfigurasi di Secrets.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { valid: false, reason: 'Format APPS_SCRIPT_URL tidak valid.' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'APPS_SCRIPT_URL wajib menggunakan HTTPS.' };
  }
  if (parsed.hostname !== ALLOWED_APPS_SCRIPT_HOST) {
    return { valid: false, reason: 'APPS_SCRIPT_URL harus mengarah ke domain script.google.com.' };
  }
  if (!parsed.pathname.startsWith('/macros/s/')) {
    return { valid: false, reason: 'APPS_SCRIPT_URL harus berupa URL Web App (/macros/s/.../exec).' };
  }
  return { valid: true };
}

export function getServerConfig(): ServerConfig {
  const appsScriptUrl = (process.env.APPS_SCRIPT_URL ?? '').trim();
  const appsScriptToken = (process.env.APPS_SCRIPT_TOKEN ?? '').trim();
  const appPin = (process.env.APP_PIN ?? '').trim();

  let configError: string | null = null;
  if (!appsScriptUrl && !appsScriptToken) {
    configError = 'APPS_SCRIPT_URL dan APPS_SCRIPT_TOKEN belum diatur di environment server.';
  } else {
    const urlCheck = validateAppsScriptUrl(appsScriptUrl);
    if (!urlCheck.valid) {
      configError = urlCheck.reason ?? 'APPS_SCRIPT_URL tidak valid.';
    } else if (!appsScriptToken) {
      configError = 'APPS_SCRIPT_TOKEN belum diatur di environment server.';
    }
  }

  return {
    appsScriptUrl,
    appsScriptToken,
    appPin,
    isAppsScriptConfigured: configError === null,
    isPinRequired: appPin.length > 0,
    configError,
  };
}
