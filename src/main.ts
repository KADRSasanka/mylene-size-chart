import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/montserrat/latin-400.css';
import '@fontsource/montserrat/latin-600.css';
import '@fontsource/playfair-display/latin-400.css';
import '@fontsource/playfair-display/latin-600.css';
import './style.css';

import defaultBgUrl from './assets/default-bg.png';
import iconUrl from './assets/logoIcon.png';
import wordmarkUrl from './assets/wordmark.png';

import { forgetImage, imageFromFile, loadImage, restoreImage, trimImage } from './bg';
import { createEditor } from './editor';
import { renderChart, type Logos } from './render';
import { sanitize, Store } from './state';
import type { BgImage } from './types';

const $ = <T extends HTMLElement>(sel: string): T => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`Missing element: ${sel}`);
  return el;
};

const store = new Store();
const canvas = $<HTMLCanvasElement>('#preview');
let bg: BgImage | null = null;
const logos: Logos = { icon: null, wordmark: null };

// ---------- rendering ----------
const fontsRequested = new Set<string>();
let frame = 0;

function draw(): void {
  frame = 0;
  const { font } = store.state;
  renderChart(canvas, store.state, bg, 1, logos);      // inside draw()
  if (!fontsRequested.has(font)) {
    // draw once with the fallback, then redraw as soon as the web font is ready
    fontsRequested.add(font);
    void Promise.all([
      document.fonts.load(`400 24px "${font}"`),
      document.fonts.load(`600 24px "${font}"`),
    ]).then(schedule, () => undefined);
  }
}

function schedule(): void {
  if (!frame) frame = requestAnimationFrame(draw);
}
store.subscribe(schedule);

// ---------- helpers ----------
let toastTimer = 0;
function toast(msg: string): void {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t.classList.remove('show'), 2400);
}

function saveBlob(blob: Blob, filename: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

const slug = (t: string): string =>
  t.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'size-chart';

function exportPng(): Promise<Blob> {
  const scale = Number($<HTMLSelectElement>('#scale').value) || 1;
  const off = document.createElement('canvas');
  renderChart(off, store.state, bg, scale, logos);     // inside exportPng()
  return new Promise((resolve, reject) =>
    off.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png'),
  );
}

async function setBackground(file: File | undefined): Promise<void> {
  if (!file || !file.type.startsWith('image/')) return;
  try {
    bg = await imageFromFile(file);
    schedule();
  } catch {
    toast('Could not read that image');
  }
}

// ---------- wiring ----------
const editor = createEditor(store);

const fileInput = $<HTMLInputElement>('#bg-file');
$('#bg-pick').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  void setBackground(fileInput.files?.[0]);
  fileInput.value = '';
});
$('#bg-clear').addEventListener('click', () => {
  bg = null;
  forgetImage();
  schedule();
});

const stage = $('#stage');
stage.addEventListener('dragover', (e) => {
  e.preventDefault();
  stage.classList.add('drag');
});
stage.addEventListener('dragleave', () => stage.classList.remove('drag'));
stage.addEventListener('drop', (e) => {
  e.preventDefault();
  stage.classList.remove('drag');
  void setBackground(e.dataTransfer?.files[0]);
});

$('#download').addEventListener('click', async () => {
  try {
    saveBlob(await exportPng(), `mylene-${slug(store.state.title)}-size-chart.png`);
    toast('PNG downloaded');
  } catch {
    toast('Export failed');
  }
});

$('#copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': await exportPng() })]);
    toast('Copied to clipboard');
  } catch {
    toast('Copy not supported here. Use Download.');
  }
});

$('#json-save').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(store.state, null, 2)], { type: 'application/json' });
  saveBlob(blob, `mylene-${slug(store.state.title)}.json`);
});
const jsonInput = $<HTMLInputElement>('#json-file');
$('#json-load').addEventListener('click', () => jsonInput.click());
jsonInput.addEventListener('change', async () => {
  const f = jsonInput.files?.[0];
  jsonInput.value = '';
  if (!f) return;
  try {
    store.replace(sanitize(JSON.parse(await f.text())));
    editor.syncAll();
    toast('Chart loaded');
  } catch {
    toast('That file is not a valid chart');
  }
});

$('#reset').addEventListener('click', () => {
  if (!confirm('Reset everything to the defaults?')) return;
  store.reset();
  forgetImage();
  void useDefaultBg();
  editor.syncAll();
});

// ---------- boot ----------
function useDefaultBg(): Promise<void> {
  bg = null;
  if (!defaultBgUrl) return Promise.resolve(schedule());
  return loadImage(defaultBgUrl).then(
    (img) => { bg = img; schedule(); },
    () => schedule(),
  );
}

void loadImage(iconUrl)
  .then(trimImage)
  .then((img) => { logos.icon = img; schedule(); }, () => undefined);
void loadImage(wordmarkUrl)
  .then(trimImage)
  .then((img) => { logos.wordmark = img; schedule(); }, () => undefined);
void restoreImage().then((img) => (img ? ((bg = img), schedule()) : useDefaultBg()));
schedule();
