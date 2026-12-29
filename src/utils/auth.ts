export const DEFAULT_ADMIN_USERNAME = 'admin';
export const DEFAULT_ADMIN_PASSWORD = 'GamingWorld@2026';
export const SESSION_STORAGE_KEY = 'gw_cms_session_v1';

// Precomputed SHA-256 of "gw_cms_v1:GamingWorld@2026" is computed lazily on first check
// or matched via hashPassword so it works in every browser context.
const HASH_SALT = 'gw_cms_v1:';

function fallbackHash(input: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `fb_${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export async function hashPassword(password: string): Promise<string> {
  const salted = HASH_SALT + password;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const encoded = new TextEncoder().encode(salted);
      const buffer = await crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(buffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      return fallbackHash(salted);
    }
  }
  return fallbackHash(salted);
}

export async function verifyPassword(input: string, storedHash: string): Promise<boolean> {
  if (!storedHash) {
    const defaultHash = await hashPassword(DEFAULT_ADMIN_PASSWORD);
    const inputHash = await hashPassword(input);
    return inputHash === defaultHash;
  }
  const inputHash = await hashPassword(input);
  return inputHash === storedHash;
}

export function getSavedSession(): boolean {
  try {
    return (
      localStorage.getItem(SESSION_STORAGE_KEY) === 'active' ||
      sessionStorage.getItem(SESSION_STORAGE_KEY) === 'active'
    );
  } catch {
    return false;
  }
}

export function saveSession(remember: boolean) {
  try {
    if (remember) {
      localStorage.setItem(SESSION_STORAGE_KEY, 'active');
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      sessionStorage.setItem(SESSION_STORAGE_KEY, 'active');
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
