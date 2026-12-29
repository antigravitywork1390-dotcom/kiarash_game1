import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response, type NextFunction } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Load projectId & admin email safely (public identifiers only, no private keys)
const FIREBASE_CONFIG_PATH = path.resolve(__dirname, 'firebase-applet-config.json');
let PROJECT_ID = 'gen-lang-client-0690200510';
try {
  const cfg = JSON.parse(fs.readFileSync(FIREBASE_CONFIG_PATH, 'utf8')) as { projectId?: string };
  if (cfg.projectId) PROJECT_ID = cfg.projectId;
} catch {
  // fallback to default project id
}

const BOOTSTRAPPED_ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL || 'kiarashpouyafard0@gmail.com'
).toLowerCase();

const UPLOADS_DIR = path.resolve(__dirname, 'uploads');
const INDEX_FILE = path.resolve(UPLOADS_DIR, 'index.json');
const MAX_VIDEO_BYTES = 120 * 1024 * 1024; // 120 MB
const MAX_IMAGE_BYTES = 12 * 1024 * 1024; // 12 MB

const ALLOWED_VIDEO_TYPES: Record<string, string> = {
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/x-m4v': '.m4v',
  'video/ogg': '.ogv',
};

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const EXT_TO_MIME: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.m4v': 'video/x-m4v',
  '.ogv': 'video/ogg',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

const SAFE_FILENAME_RE = /^[a-zA-Z0-9-]{8,64}\.(mp4|webm|mov|m4v|ogv|jpg|jpeg|png|webp|gif)$/;
const SAFE_ID_RE = /^[a-zA-Z0-9-]{8,64}$/;

type HostedMediaRecord = {
  id: string;
  filename: string;
  name: string;
  type: 'image' | 'video';
  source: 'host';
  url: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
};

function ensureUploadsDir(): void {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function readMediaIndex(): HostedMediaRecord[] {
  ensureUploadsDir();
  if (!fs.existsSync(INDEX_FILE)) return [];
  try {
    const raw = fs.readFileSync(INDEX_FILE, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as HostedMediaRecord[]) : [];
  } catch {
    return [];
  }
}

function writeMediaIndex(records: HostedMediaRecord[]): void {
  ensureUploadsDir();
  const tmpFile = path.resolve(UPLOADS_DIR, `index.${crypto.randomBytes(6).toString('hex')}.tmp`);
  fs.writeFileSync(tmpFile, JSON.stringify(records, null, 2), 'utf8');
  fs.renameSync(tmpFile, INDEX_FILE);
}

// --- Google Public X.509 Certificate Cache for Firebase ID Token Verification ---
let cachedCerts: Record<string, string> = {};
let certsExpireAt = 0;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  if (Date.now() < certsExpireAt && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',
  );
  if (!resp.ok) {
    throw new Error('Failed to fetch public verification certificates');
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const maxAgeMs = maxAgeMatch ? Math.min(Number(maxAgeMatch[1]) * 1000, 6 * 3600 * 1000) : 3600 * 1000;
  cachedCerts = (await resp.json()) as Record<string, string>;
  certsExpireAt = Date.now() + maxAgeMs;
  return cachedCerts;
}

function base64UrlDecode(segment: string): Buffer {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

async function verifyAdminFirebaseToken(token: string): Promise<boolean> {
  const parts = token.split('.');
  if (parts.length !== 3) return false;

  let header: { alg?: string; kid?: string };
  let payload: {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  };
  try {
    header = JSON.parse(base64UrlDecode(parts[0]).toString('utf8')) as typeof header;
    payload = JSON.parse(base64UrlDecode(parts[1]).toString('utf8')) as typeof payload;
  } catch {
    return false;
  }

  if (header.alg !== 'RS256' || !header.kid) return false;

  const certs = await getGooglePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) return false;

  const signingInput = `${parts[0]}.${parts[1]}`;
  const signature = base64UrlDecode(parts[2]);
  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(signingInput);
  verifier.end();
  if (!verifier.verify(certPem, signature)) return false;

  const nowSec = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp <= nowSec) return false;
  if (payload.iat && payload.iat > nowSec + 300) return false;
  if (payload.aud !== PROJECT_ID) return false;
  if (payload.iss !== `https://securetoken.google.com/${PROJECT_ID}`) return false;
  if (!payload.sub) return false;
  if (!payload.email_verified) return false;
  if ((payload.email || '').toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL) return false;

  return true;
}

function isSameOrigin(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true; // Non-browser / direct same-origin request
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const forwardedHost = String(req.headers['x-forwarded-host'] || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const host = String(req.headers.host || '').trim().toLowerCase();
    return originHost === host || (Boolean(forwardedHost) && originHost === forwardedHost);
  } catch {
    return false;
  }
}

async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!isSameOrigin(req)) {
    res.status(403).json({ error: 'درخواست غیرمجاز (عدم تطابق مبدا).' });
    return;
  }
  const authHeader = String(req.headers.authorization || '');
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'برای آپلود دائمی روی هاست سایت، ابتدا با حساب Google مدیر وارد پنل شوید.',
    });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  try {
    const valid = await verifyAdminFirebaseToken(token);
    if (!valid) {
      res.status(403).json({ error: 'دسترسی غیرمجاز: فقط مدیر تاییدشده اجازه آپلود دارد.' });
      return;
    }
    next();
  } catch {
    res.status(401).json({ error: 'اعتبارسنجی نشست انجام نشد. دوباره با Google وارد شوید.' });
  }
}

function sanitizeDisplayName(rawName: string): string {
  try {
    const decoded = decodeURIComponent(rawName);
    return path.basename(decoded).replace(/[\r\n\t<>:"/\\|?*]/g, '').trim().slice(0, 100) || 'media';
  } catch {
    return 'media';
  }
}

function resolveUploadFilePath(filename: string): string | null {
  if (!SAFE_FILENAME_RE.test(filename)) return null;
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) return null;
  return resolved;
}

async function startServer() {
  ensureUploadsDir();
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Security headers for uploaded media serving & API
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Public list of hosted media assets
  app.get('/api/media', (_req, res) => {
    const records = readMediaIndex().filter((item) => {
      const fp = resolveUploadFilePath(item.filename);
      return fp !== null && fs.existsSync(fp);
    });
    res.json({ items: records });
  });

  // Stream real raw binary upload directly to disk (admin Firebase ID token required)
  app.post('/api/media/upload', requireAdmin, (req, res) => {
    const contentType = String(req.headers['content-type'] || '')
      .split(';')[0]
      .trim()
      .toLowerCase();

    const isVideo = contentType in ALLOWED_VIDEO_TYPES;
    const isImage = contentType in ALLOWED_IMAGE_TYPES;
    if (!isVideo && !isImage) {
      res.status(415).json({
        error: 'فرمت فایل پشتیبانی نمی‌شود. فقط ویدیو (MP4, WebM, MOV) یا تصویر (JPG, PNG, WebP, GIF) مجاز است.',
      });
      return;
    }

    const ext = isVideo ? ALLOWED_VIDEO_TYPES[contentType] : ALLOWED_IMAGE_TYPES[contentType];
    const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    const declaredLen = Number(req.headers['content-length'] || 0);
    if (declaredLen > maxBytes) {
      res.status(413).json({
        error: isVideo
          ? 'حجم ویدیو نباید بیشتر از ۱۲۰ مگابایت باشد.'
          : 'حجم تصویر نباید بیشتر از ۱۲ مگابایت باشد.',
      });
      return;
    }

    const id = crypto.randomUUID();
    const filename = `${id}${ext}`;
    const targetPath = resolveUploadFilePath(filename);
    if (!targetPath) {
      res.status(400).json({ error: 'نام فایل نامعتبر است.' });
      return;
    }

    const displayName = sanitizeDisplayName(String(req.headers['x-file-name'] || filename));
    const writeStream = fs.createWriteStream(targetPath, { flags: 'wx' });
    let bytesWritten = 0;
    let aborted = false;

    const cleanupPartial = () => {
      if (aborted) return;
      aborted = true;
      writeStream.destroy();
      try {
        if (fs.existsSync(targetPath)) fs.unlinkSync(targetPath);
      } catch {
        // ignore cleanup error
      }
    };

    req.on('data', (chunk: Buffer) => {
      if (aborted) return;
      bytesWritten += chunk.length;
      if (bytesWritten > maxBytes) {
        cleanupPartial();
        if (!res.headersSent) {
          res.status(413).json({
            error: isVideo
              ? 'حجم ویدیو از سقف ۱۲۰ مگابایت عبور کرد.'
              : 'حجم تصویر از سقف ۱۲ مگابایت عبور کرد.',
          });
        }
        req.destroy();
        return;
      }
      if (!writeStream.write(chunk)) {
        req.pause();
      }
    });

    writeStream.on('drain', () => {
      if (!aborted) req.resume();
    });

    req.on('aborted', () => {
      cleanupPartial();
    });

    req.on('error', () => {
      cleanupPartial();
      if (!res.headersSent) {
        res.status(500).json({ error: 'خطا در دریافت فایل روی سرور.' });
      }
    });

    writeStream.on('error', () => {
      cleanupPartial();
      if (!res.headersSent) {
        res.status(500).json({ error: 'خطا در ذخیره‌سازی فایل روی هاست.' });
      }
    });

    req.on('end', () => {
      if (aborted) return;
      writeStream.end(() => {
        if (bytesWritten === 0) {
          try {
            if (fs.existsSync(targetPath)) fs.unlinkSync(targetPath);
          } catch {
            // ignore
          }
          if (!res.headersSent) {
            res.status(400).json({ error: 'فایل ارسالی خالی است.' });
          }
          return;
        }
        const record: HostedMediaRecord = {
          id,
          filename,
          name: displayName,
          type: isVideo ? 'video' : 'image',
          source: 'host',
          url: `/uploads/${filename}`,
          mimeType: contentType,
          sizeBytes: bytesWritten,
          createdAt: new Date().toLocaleDateString('fa-IR'),
        };
        const current = readMediaIndex();
        writeMediaIndex([record, ...current]);
        if (!res.headersSent) {
          res.status(201).json({ item: record });
        }
      });
    });
  });

  // Delete hosted media item (admin only)
  app.delete('/api/media/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    if (!SAFE_ID_RE.test(id)) {
      res.status(400).json({ error: 'شناسه رسانه نامعتبر است.' });
      return;
    }
    const records = readMediaIndex();
    const target = records.find((r) => r.id === id);
    if (!target) {
      res.status(404).json({ error: 'فایل مورد نظر یافت نشد.' });
      return;
    }
    const fp = resolveUploadFilePath(target.filename);
    if (fp && fs.existsSync(fp)) {
      try {
        fs.unlinkSync(fp);
      } catch {
        // ignore if already removed
      }
    }
    writeMediaIndex(records.filter((r) => r.id !== id));
    res.json({ ok: true });
  });

  // Serve hosted media files with HTTP Range (206) support for smooth video seeking
  app.get('/uploads/:filename', (req, res) => {
    const filename = String(req.params.filename || '');
    const filePath = resolveUploadFilePath(filename);
    if (!filePath || !fs.existsSync(filePath)) {
      res.status(404).end('Not Found');
      return;
    }
    const stat = fs.statSync(filePath);
    const ext = path.extname(filename).toLowerCase();
    const mimeType = EXT_TO_MIME[ext] || 'application/octet-stream';

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const range = req.headers.range;
    if (range) {
      const match = /bytes=(\d*)-(\d*)/.exec(range);
      if (!match) {
        res.status(416).setHeader('Content-Range', `bytes */${stat.size}`).end();
        return;
      }
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= stat.size) {
        res.status(416).setHeader('Content-Range', `bytes */${stat.size}`).end();
        return;
      }
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
      res.setHeader('Content-Length', String(end - start + 1));
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    res.setHeader('Content-Length', String(stat.size));
    fs.createReadStream(filePath).pipe(res);
  });

  // Unknown API route handler
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not Found' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use('/assets', express.static(path.resolve(distDir, 'assets'), { maxAge: '1y', immutable: true }));
    app.use(express.static(distDir, { index: false, maxAge: '1h' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Gaming World server listening on http://localhost:${PORT}`);
  });
}

void startServer();
