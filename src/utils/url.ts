export function isSafeHttpUrl(raw: string): boolean {
  if (!raw || !raw.trim()) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getDisplayHost(raw: string): string {
  try {
    const parsed = new URL(raw.trim());
    return parsed.host + (parsed.pathname !== '/' ? parsed.pathname : '');
  } catch {
    return raw;
  }
}
