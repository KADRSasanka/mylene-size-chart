import type { BgImage, ChartState } from './types';

type Ctx = CanvasRenderingContext2D & { letterSpacing?: string };

const hasCanvasFilter =
  typeof CanvasRenderingContext2D !== 'undefined' && 'filter' in CanvasRenderingContext2D.prototype;

const fontStr = (s: ChartState, weight: number, px: number): string =>
  `${weight} ${px}px "${s.font}", Arial, sans-serif`;

const rgba = (hex: string, a: number): string => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

export interface Logos {
  icon: BgImage | null;
  wordmark: BgImage | null;
}

export interface Layout {
  W: number; 
  H: number; 
  top: number; 
  x0: number; 
  ty: number;
  tableW: number; 
  tableH: number; 
  rh: number; 
  lw: number; 
  cw: number;
  dy: number; // extra header height when the logo is shown
}

const HEADER = 215; // distance from the top of the header block to the table (was 250)
                    // Don't go much below 190

export function computeLayout(s: ChartState, hasLogo = false): Layout {
  const [W, H] = s.ratio.split('x').map(Number) as [number, number];
  const dy = hasLogo ? 140 : 0;
  const nR = s.rows.length + 1;
  const rh = Math.min(112, (H - 560 - dy) / nR);
  const tableH = nR * rh;
  const tableW = W - 180;
  const blockH = HEADER + dy + tableH + 150;
  const top = Math.max(60, (H - blockH) / 2);
  const nC = s.cols.length;
  const lw = tableW * (nC > 5 ? 0.24 : 0.3);
  return { W, H, top, x0: 90, ty: top + HEADER + dy, tableW, tableH, rh, lw, cw: (tableW - lw) / nC, dy };
}

function drawBackground(c: Ctx, s: ChartState, bg: BgImage | null, W: number, H: number): void {
  c.fillStyle = s.base;
  c.fillRect(0, 0, W, H);
  if (!bg) {
    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#f8d7de');
    g.addColorStop(0.55, '#fbe9e4');
    g.addColorStop(1, '#f3c9d3');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    return;
  }
  const k = Math.max(W / bg.naturalWidth, H / bg.naturalHeight) * s.bgZoom;
  const w = bg.naturalWidth * k;
  const h = bg.naturalHeight * k;
  c.globalAlpha = s.opacity / 100;
  c.drawImage(bg, ((W - w) * s.bgX) / 100, ((H - h) * s.bgY) / 100, w, h);
  c.globalAlpha = 1;
}

/** Blurred copy of the background. Uses ctx.filter, with a down/up-scale fallback for Safari. */
function drawBlurredBackground(
  c: Ctx,
  s: ChartState,
  bg: BgImage | null,
  W: number,
  H: number,
  scale: number,
): void {
  const px = s.blur * scale;
  if (px <= 0) return drawBackground(c, s, bg, W, H);
  if (hasCanvasFilter) {
    c.save();
    c.filter = `blur(${px}px)`;
    drawBackground(c, s, bg, W, H);
    c.restore();
    return;
  }
  const f = Math.max(2, Math.round(px / 2));
  const tmp = document.createElement('canvas');
  tmp.width = Math.max(1, Math.ceil((W * scale) / f));
  tmp.height = Math.max(1, Math.ceil((H * scale) / f));
  const t = tmp.getContext('2d') as Ctx | null;
  if (!t) return drawBackground(c, s, bg, W, H);
  t.scale(scale / f, scale / f);
  drawBackground(t, s, bg, W, H);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(tmp, 0, 0, W, H);
}

function spaced(c: Ctx, text: string, x: number, y: number, ls: number): void {
  if (typeof c.letterSpacing === 'string') {
    c.letterSpacing = `${ls}px`;
    c.fillText(text, x + ls / 2, y);
    c.letterSpacing = '0px';
  } else {
    c.fillText(text, x, y);
  }
}

/** Draw the whole chart into `canvas`. `scale` multiplies the pixel size (1 = 1080 wide). */
export function renderChart(
  canvas: HTMLCanvasElement,
  s: ChartState,
  bg: BgImage | null,
  scale = 1,
  logos: Logos = { icon: null, wordmark: null },
): void {
  const showIcon = s.showLogo && logos.icon !== null;
  const L = computeLayout(s, showIcon);
  canvas.width = Math.round(L.W * scale);
  canvas.height = Math.round(L.H * scale);
  const c = canvas.getContext('2d') as Ctx | null;
  if (!c) return;
  c.setTransform(scale, 0, 0, scale, 0, 0);
  const { W, H, top, x0, ty, tableW, tableH, rh, lw, cw, dy } = L;

  drawBackground(c, s, bg, W, H);

    // ---- heading: logo + wordmark + cloth name ----
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillStyle = s.textColor;
  if (showIcon && logos.icon) {
    // transparent icon logo: no ring, no background
    const R = 50; // half of the icon box (120px)
    const fit = Math.min((R * 2) / logos.icon.naturalWidth, (R * 2) / logos.icon.naturalHeight);
    const iw = logos.icon.naturalWidth * fit;
    const ih = logos.icon.naturalHeight * fit;
    c.drawImage(logos.icon, (W - iw) / 2, top + R - ih / 2, iw, ih);

    // wordmark image under the icon (falls back to the brand text)
    if (logos.wordmark) {
      const h = 46;
      const w = (logos.wordmark.naturalWidth / logos.wordmark.naturalHeight) * h;
      c.drawImage(logos.wordmark, (W - w) / 2, top + 2 * R + 20, w, h);
    } else {
      c.font = fontStr(s, 400, 28);
      spaced(c, s.brand.toUpperCase(), W / 2, top + 2 * R + 50, 10);
    }
  } else {
    c.globalAlpha = 0.75;
    c.font = fontStr(s, 400, 28);
    spaced(c, s.brand.toUpperCase(), W / 2, top + 40, 10);
    c.globalAlpha = 1;
  }

  const title = s.title.toUpperCase();
  let fs = s.titleSize;
  c.font = fontStr(s, 600, fs);
  while (c.measureText(title).width > W - 160 && fs > 20) {
    fs -= 2;
    c.font = fontStr(s, 600, fs);
  }
  spaced(c, title, W / 2, top + 140 + dy + fs * 0.2, 3);

  // ---- glass panel ----
  c.save();
  c.shadowColor = 'rgba(0,0,0,.28)';
  c.shadowBlur = 50 * scale;
  c.shadowOffsetY = 22 * scale;
  c.beginPath();
  c.roundRect(x0, ty, tableW, tableH, s.radius);
  c.fillStyle = '#000';
  c.fill();
  c.restore();

  c.save();
  c.beginPath();
  c.roundRect(x0, ty, tableW, tableH, s.radius);
  c.clip();
  drawBlurredBackground(c, s, bg, W, H, scale);
  c.fillStyle = rgba(s.glassColor, s.glass / 100);
  c.fillRect(x0, ty, tableW, tableH);
  const hl = c.createLinearGradient(0, ty, 0, ty + tableH);
  hl.addColorStop(0, 'rgba(255,255,255,.20)');
  hl.addColorStop(0.5, 'rgba(255,255,255,.04)');
  hl.addColorStop(1, 'rgba(255,255,255,.10)');
  c.fillStyle = hl;
  c.fillRect(x0, ty, tableW, tableH);

  const nR = s.rows.length + 1;
  c.strokeStyle = 'rgba(255,255,255,.25)';
  c.lineWidth = 2;
  c.beginPath();
  for (let i = 1; i < nR; i++) {
    c.moveTo(x0, ty + i * rh);
    c.lineTo(x0 + tableW, ty + i * rh);
  }
  for (let j = 0; j < s.cols.length; j++) {
    const xx = x0 + lw + j * cw;
    c.moveTo(xx, ty);
    c.lineTo(xx, ty + tableH);
  }
  c.stroke();
  c.restore();

  c.beginPath();
  c.roundRect(x0, ty, tableW, tableH, s.radius);
  c.strokeStyle = 'rgba(255,255,255,.5)';
  c.lineWidth = 2.5;
  c.stroke();

  // ---- cell text ----
  c.fillStyle = '#fff';
  c.textBaseline = 'middle';
  const cellPx = Math.min(46, rh * 0.42);
  c.font = fontStr(s, 600, cellPx);
  s.cols.forEach((h, j) => c.fillText(h, x0 + lw + j * cw + cw / 2, ty + rh / 2 + 2));
  s.rows.forEach((row, i) => {
    const y = ty + (i + 1) * rh + rh / 2 + 2;
    c.font = fontStr(s, 600, cellPx * 0.86);
    c.fillText((row[0] ?? '').toUpperCase(), x0 + lw / 2, y);
    c.font = fontStr(s, 400, cellPx);
    for (let j = 0; j < s.cols.length; j++) {
      c.fillText(row[j + 1] ?? '', x0 + lw + j * cw + cw / 2, y);
    }
  });

  // ---- footer: note (left) + price (right) ----
  c.textBaseline = 'alphabetic';
  c.fillStyle = s.textColor;
  const fy = ty + tableH + 80;
  if (s.note) {
    c.globalAlpha = 0.7;
    c.font = fontStr(s, 400, 24);
    c.textAlign = 'left';
    c.fillText(s.note, x0 + 6, fy);
    c.globalAlpha = 1;
  }
  if (s.price) {
    c.font = fontStr(s, 600, 44);
    c.textAlign = 'right';
    c.fillText(s.price, x0 + tableW, fy);
  }
}
