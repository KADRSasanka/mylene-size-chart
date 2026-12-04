import type { BgImage } from './types';

const KEY = 'mylene-size-chart:bg';
const MAX_SIDE = 2000;

export function loadImage(src: string): Promise<BgImage> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image'));
    img.src = src;
  });
}

/** Crop transparent padding off a PNG so logos can be sized and centred exactly. */
export async function trimImage(img: BgImage): Promise<BgImage> {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d', { willReadFrequently: true });
  if (!c) return img;
  c.drawImage(img, 0, 0);
  const { data } = c.getImageData(0, 0, w, h);
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if ((data[(y * w + x) * 4 + 3] ?? 0) > 40) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < x0 || y1 < y0) return img; // fully transparent: leave as is
  const out = document.createElement('canvas');
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out.getContext('2d')?.drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return loadImage(out.toDataURL('image/png'));
}

/** Decode an uploaded file, downscale it, and remember it (best effort) for next visit. */
export async function imageFromFile(file: File): Promise<BgImage> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(img.naturalWidth * k));
    cv.height = Math.max(1, Math.round(img.naturalHeight * k));
    const c = cv.getContext('2d');
    if (!c) return img;
    c.fillStyle = '#fff';
    c.fillRect(0, 0, cv.width, cv.height);
    c.drawImage(img, 0, 0, cv.width, cv.height);
    const data = cv.toDataURL('image/jpeg', 0.88);
    try {
      localStorage.setItem(KEY, data);
    } catch {
      /* too large for storage: still usable this session */
    }
    return await loadImage(data);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function restoreImage(): Promise<BgImage | null> {
  try {
    const data = localStorage.getItem(KEY);
    return data ? await loadImage(data) : null;
  } catch {
    return null;
  }
}

export function forgetImage(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
