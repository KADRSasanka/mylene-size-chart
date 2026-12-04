import { FONTS, RATIOS, type ChartState } from './types';

export const DEFAULTS: ChartState = {
  brand: 'Mylene',
  showLogo: true,
  title: 'Square Neck Top',
  price: 'LKR 1400/-',
  note: 'All measurements in inches',
  font: 'Poppins',
  titleSize: 64,
  textColor: '#443b3f',
  cols: ['S', 'M', 'L', 'XL'],
  rows: [
    ['Bust', '30', '32', '34', '36'],
    ['Length', '14.5', '14.5', '15', '15'],
  ],
  opacity: 50,
  base: '#ffffff',
  bgZoom: 1,
  bgX: 50,
  bgY: 50,
  blur: 5,
  glass: 45,
  glassColor: '#101014',
  radius: 28,
  ratio: '1080x1350',
};

export interface Template {
  label: string;
  cols: string[];
  rows: string[][];
}

export const TEMPLATES: Record<string, Template> = {
  top: {
    label: 'Top / Blouse',
    cols: ['S', 'M', 'L', 'XL'],
    rows: [
      ['Bust', '30', '32', '34', '36'],
      ['Length', '14.5', '14.5', '15', '15'],
    ],
  },
  fulltop: {
    label: 'Top (bust, waist, shoulder, length)',
    cols: ['S', 'M', 'L', 'XL'],
    rows: [
      ['Bust', '32', '34', '36', '38'],
      ['Waist', '26', '28', '30', '32'],
      ['Shoulder', '14', '14.5', '15', '15.5'],
      ['Length', '22', '23', '24', '25'],
    ],
  },
  bottom: {
    label: 'Skirt / Pants',
    cols: ['S', 'M', 'L', 'XL'],
    rows: [
      ['Waist', '26', '28', '30', '32'],
      ['Hip', '34', '36', '38', '40'],
      ['Length', '38', '38.5', '39', '39.5'],
    ],
  },
  dress: {
    label: 'Dress',
    cols: ['S', 'M', 'L', 'XL'],
    rows: [
      ['Bust', '32', '34', '36', '38'],
      ['Waist', '26', '28', '30', '32'],
      ['Hip', '35', '37', '39', '41'],
      ['Length', '38', '39', '40', '41'],
    ],
  },
};

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const KEY = 'mylene-size-chart:v3';

/** Merge untrusted JSON into a valid ChartState (used for localStorage and JSON import). */
export function sanitize(raw: unknown): ChartState {
  const out: ChartState = clone(DEFAULTS);
  if (!raw || typeof raw !== 'object') return out;
  const r = raw as Record<string, unknown>;
  const target = out as unknown as Record<string, unknown>;

  for (const key of Object.keys(DEFAULTS)) {
    if (key === 'cols' || key === 'rows') continue;
    const v = r[key];
    if (v !== undefined && typeof v === typeof target[key]) target[key] = v;
  }
  if (!FONTS.includes(out.font)) out.font = DEFAULTS.font;
  if (!RATIOS.includes(out.ratio)) out.ratio = DEFAULTS.ratio;

  if (Array.isArray(r.cols) && r.cols.length > 0) out.cols = r.cols.slice(0, 8).map(String);
  if (Array.isArray(r.rows) && r.rows.length > 0) {
    out.rows = r.rows
      .filter((row): row is unknown[] => Array.isArray(row))
      .slice(0, 12)
      .map((row) => row.map(String));
  }
  if (out.rows.length === 0) out.rows = clone(DEFAULTS.rows);
  // every row needs a label + one value per column
  out.rows = out.rows.map((row) => {
    const fixed = row.slice(0, out.cols.length + 1);
    while (fixed.length < out.cols.length + 1) fixed.push('');
    return fixed;
  });
  return out;
}

type Listener = (state: ChartState) => void;

/** Tiny observable store that persists to localStorage. */
export class Store {
  private current: ChartState;
  private listeners = new Set<Listener>();

  constructor() {
    let loaded: ChartState | null = null;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) loaded = sanitize(JSON.parse(raw));
    } catch {
      /* storage blocked or corrupt: fall back to defaults */
    }
    this.current = loaded ?? clone(DEFAULTS);
  }

  get state(): ChartState {
    return this.current;
  }

  patch(partial: Partial<ChartState>): void {
    this.current = { ...this.current, ...partial };
    this.emit();
  }

  /** For nested edits (table cells, adding rows/columns). */
  mutate(fn: (state: ChartState) => void): void {
    fn(this.current);
    this.emit();
  }

  replace(next: ChartState): void {
    this.current = next;
    this.emit();
  }

  reset(): void {
    this.replace(clone(DEFAULTS));
  }

  subscribe(listener: Listener): void {
    this.listeners.add(listener);
  }

  private emit(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.current));
    } catch {
      /* ignore quota / privacy-mode errors */
    }
    this.listeners.forEach((l) => l(this.current));
  }
}
