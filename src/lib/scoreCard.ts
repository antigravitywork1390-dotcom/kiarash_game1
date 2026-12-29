export interface ScoreCardPayload {
  title: string;
  subtitle?: string;
  score: number;
  verdict?: string;
  genreLabel?: string;
  platformText?: string;
  imageUrl?: string;
  brandName?: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

async function loadImageSafe(url?: string): Promise<HTMLImageElement | null> {
  if (!url) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    const timer = window.setTimeout(() => resolve(null), 4000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

/**
 * Renders a crisp high-resolution shareable PNG score card and triggers browser download.
 */
export async function downloadScoreCard(payload: ScoreCardPayload): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const W = 1200;
  const H = 675;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const computed = getComputedStyle(document.documentElement);
  const accent = computed.getPropertyValue('--color-dark-primary').trim() || '#60a5fa';
  const fontStack =
    computed.getPropertyValue('--font-headline').trim() || 'Vazirmatn, system-ui, sans-serif';

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#090d16');
  bg.addColorStop(0.55, '#111827');
  bg.addColorStop(1, '#070a12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient radial glow
  const glow = ctx.createRadialGradient(260, 320, 20, 260, 320, 420);
  glow.addColorStop(0, `${accent}44`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Try drawing artwork cleanly (full right-hand panel or subtle backdrop)
  const img = await loadImageSafe(payload.imageUrl);
  if (img) {
    ctx.save();
    ctx.globalAlpha = 0.3;
    const scale = Math.max(W / img.width, H / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    ctx.restore();

    const scrim = ctx.createLinearGradient(0, 0, W, 0);
    scrim.addColorStop(0, 'rgba(7,10,18,0.88)');
    scrim.addColorStop(0.45, 'rgba(7,10,18,0.75)');
    scrim.addColorStop(1, 'rgba(7,10,18,0.92)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, H);

    // Framed sharp cover artwork
    ctx.save();
    drawRoundedRect(ctx, 74, 118, 430, 300, 26);
    ctx.clip();
    const cs = Math.max(430 / img.width, 300 / img.height);
    const cw = img.width * cs;
    const ch = img.height * cs;
    ctx.drawImage(img, 74 + (430 - cw) / 2, 118 + (300 - ch) / 2, cw, ch);
    ctx.restore();

    ctx.strokeStyle = `${accent}88`;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 74, 118, 430, 300, 26);
    ctx.stroke();
  }

  // Outer card frame
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 32, 32, W - 64, H - 64, 34);
  ctx.stroke();

  // Brand label top-right
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = accent;
  ctx.font = `700 28px ${fontStack}`;
  ctx.fillText(payload.brandName || 'دنیای بازی', W - 78, 98);

  if (payload.genreLabel) {
    ctx.fillStyle = 'rgba(226,232,240,0.82)';
    ctx.font = `500 22px ${fontStack}`;
    ctx.fillText(payload.genreLabel, W - 78, 154);
  }

  // Main title
  ctx.fillStyle = '#f8fafc';
  ctx.font = `800 50px ${fontStack}`;
  const titleLines = wrapTextLines(ctx, payload.title, 580, 2);
  let y = 228;
  for (const line of titleLines) {
    ctx.fillText(line, W - 78, y);
    y += 66;
  }

  if (payload.platformText) {
    ctx.fillStyle = 'rgba(203,213,225,0.86)';
    ctx.font = `500 22px ${fontStack}`;
    ctx.fillText(payload.platformText, W - 78, y + 18);
  }

  if (payload.verdict) {
    ctx.fillStyle = accent;
    ctx.font = `700 28px ${fontStack}`;
    ctx.fillText(payload.verdict, W - 78, y + 72);
  }

  if (payload.subtitle) {
    ctx.fillStyle = 'rgba(203,213,225,0.75)';
    ctx.font = `400 22px ${fontStack}`;
    const subLines = wrapTextLines(ctx, payload.subtitle, 580, 2);
    let sy = y + 118;
    for (const line of subLines) {
      ctx.fillText(line, W - 78, sy);
      sy += 34;
    }
  }

  // Score Ring bottom-left under artwork
  const cx = 186;
  const cy = 532;
  const radius = 64;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15,23,42,0.92)';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.stroke();

  const pct = Math.max(0, Math.min(1, payload.score / 10));
  ctx.beginPath();
  ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
  ctx.strokeStyle = accent;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 38px ${fontStack}`;
  ctx.fillText(payload.score.toFixed(1), cx, cy + 12);

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f8fafc';
  ctx.font = `700 26px ${fontStack}`;
  ctx.fillText('امتیاز تحریریه', 442, 524);
  ctx.fillStyle = 'rgba(203,213,225,0.8)';
  ctx.font = `400 20px ${fontStack}`;
  ctx.fillText('از ۱۰ در مجله دنیای بازی', 442, 560);

  // Subtle footer line
  ctx.fillStyle = 'rgba(148,163,184,0.72)';
  ctx.font = `400 18px ${fontStack}`;
  ctx.textAlign = 'right';
  ctx.fillText('کارت اختصاصی امتیاز • دنیای بازی', W - 78, H - 64);

  try {
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `score-card-${payload.title.replace(/[^\w\u0600-\u06ff]+/g, '-').slice(0, 40)}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}
