import { useEffect, useState } from 'react';

const DB_NAME = 'gw_media_library_v1';
const STORE_NAME = 'blobs';
const DB_VERSION = 1;

const objectUrlCache = new Map<string, string>();

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB.'));
  });
}

export async function saveMediaBlob(id: string, blob: Blob): Promise<string> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to save media blob.'));
  });
  const url = URL.createObjectURL(blob);
  objectUrlCache.set(id, url);
  return `idb://${id}`;
}

export async function getMediaBlobUrl(id: string): Promise<string | null> {
  const cached = objectUrlCache.get(id);
  if (cached) return cached;
  try {
    const db = await openDb();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    if (!blob) return null;
    const url = URL.createObjectURL(blob);
    objectUrlCache.set(id, url);
    return url;
  } catch {
    return null;
  }
}

export async function deleteMediaBlob(id: string): Promise<void> {
  const cached = objectUrlCache.get(id);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(id);
  }
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore cleanup failures
  }
}

export function extractIdbId(url?: string): string | null {
  if (!url || !url.startsWith('idb://')) return null;
  return url.slice('idb://'.length);
}

/**
 * Resolves `idb://...` media references into live blob object URLs.
 * Standard URLs (https, data, relative assets) pass through immediately.
 */
export function useResolvedMedia(url?: string): string {
  const idbId = extractIdbId(url);
  const [resolved, setResolved] = useState<string>(() => {
    if (!url) return '';
    if (!idbId) return url;
    return objectUrlCache.get(idbId) || '';
  });

  useEffect(() => {
    if (!url) {
      setResolved('');
      return;
    }
    if (!idbId) {
      setResolved(url);
      return;
    }
    const cached = objectUrlCache.get(idbId);
    if (cached) {
      setResolved(cached);
      return;
    }
    let active = true;
    void getMediaBlobUrl(idbId).then((blobUrl) => {
      if (active) setResolved(blobUrl || '');
    });
    return () => {
      active = false;
    };
  }, [url, idbId]);

  return resolved;
}

/**
 * Compresses an uploaded image file cleanly to max 1400px WebP/JPEG data URL
 * so it can also persist nicely inside local state or IndexedDB.
 */
export async function compressImageFile(file: File, maxWidth = 1400, quality = 0.86): Promise<Blob> {
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
    return file;
  }
  return new Promise((resolve) => {
    const img = new Image();
    const tmpUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(tmpUrl);
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const outType = file.type === 'image/png' ? 'image/png' : 'image/webp';
      canvas.toBlob(
        (blob) => resolve(blob || file),
        outType,
        outType === 'image/png' ? undefined : quality,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(tmpUrl);
      resolve(file);
    };
    img.src = tmpUrl;
  });
}

export type ParsedVideoSource =
  | { kind: 'youtube'; embedUrl: string }
  | { kind: 'aparat'; embedUrl: string }
  | { kind: 'direct'; src: string }
  | { kind: 'none' };

export function parseVideoSource(rawUrl?: string): ParsedVideoSource {
  const url = (rawUrl || '').trim();
  if (!url) return { kind: 'none' };

  // YouTube formats
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/,
  );
  if (ytMatch?.[1]) {
    return {
      kind: 'youtube',
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?autoplay=1&rel=0&modestbranding=1`,
    };
  }

  // Aparat formats
  const aparatMatch = url.match(/aparat\.com\/(?:v\/|video\/video\/embed\/videohash\/)([a-zA-Z0-9_-]+)/);
  if (aparatMatch?.[1]) {
    return {
      kind: 'aparat',
      embedUrl: `https://www.aparat.com/video/video/embed/videohash/${aparatMatch[1]}/vt/frame`,
    };
  }

  // Direct video URL, server-hosted /uploads/ path, blob URL, data URL, or idb:// reference
  if (
    url.startsWith('/uploads/') ||
    url.startsWith('idb://') ||
    url.startsWith('blob:') ||
    url.startsWith('data:video/') ||
    /^https?:\/\//i.test(url)
  ) {
    return { kind: 'direct', src: url };
  }

  return { kind: 'none' };
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export interface HostedMediaItem {
  id: string;
  name: string;
  type: 'image' | 'video';
  source: 'host';
  url: string;
  mimeType?: string;
  sizeBytes?: number;
  createdAt: string;
}

export async function fetchHostedMedia(): Promise<HostedMediaItem[]> {
  try {
    const resp = await fetch('/api/media');
    if (!resp.ok) return [];
    const json = (await resp.json()) as { items?: HostedMediaItem[] };
    return Array.isArray(json.items) ? json.items : [];
  } catch {
    return [];
  }
}

export async function uploadMediaToHost(
  file: Blob,
  filename: string,
  idToken: string,
  onProgress?: (pct: number) => void,
): Promise<HostedMediaItem> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/media/upload', true);
    xhr.setRequestHeader('Authorization', `Bearer ${idToken}`);
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.setRequestHeader('X-File-Name', encodeURIComponent(filename));

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && onProgress) {
        onProgress(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
      }
    };

    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText || '{}') as {
          item?: HostedMediaItem;
          error?: string;
        };
        if (xhr.status >= 200 && xhr.status < 300 && json.item) {
          onProgress?.(100);
          resolve(json.item);
        } else {
          reject(new Error(json.error || `خطای آپلود (${xhr.status})`));
        }
      } catch {
        reject(new Error(`خطای پاسخ سرور (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error('ارتباط با سرور برای آپلود برقرار نشد.'));
    xhr.send(file);
  });
}

export async function deleteHostedMedia(id: string, idToken: string): Promise<boolean> {
  try {
    const resp = await fetch(`/api/media/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    return resp.ok;
  } catch {
    return false;
  }
}

