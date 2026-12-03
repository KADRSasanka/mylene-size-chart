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
