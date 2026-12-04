import { TEMPLATES, type Store } from './state';
import type { ChartState, FieldKey } from './types';

type Field = HTMLInputElement | HTMLSelectElement;

const NUMERIC: ReadonlySet<string> = new Set([
  'titleSize', 'opacity', 'bgZoom', 'bgX', 'bgY', 'blur', 'glass', 'radius',
]);
const MAX_COLS = 8;
const MAX_ROWS = 12;

function $<T extends HTMLElement>(sel: string): T {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`Missing element: ${sel}`);
  return el;
}

function textInput(value: string, label: string, onInput: (v: string) => void): HTMLTableCellElement {
  const td = document.createElement('td');
  const input = document.createElement('input');
  input.type = 'text';
  input.value = value;
  input.setAttribute('aria-label', label);
  input.addEventListener('input', () => onInput(input.value));
  td.appendChild(input);
  return td;
}

function removeButton(label: string, onClick: () => void): HTMLTableCellElement {
  const td = document.createElement('td');
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'x';
  b.textContent = '✕';
  b.title = label;
  b.setAttribute('aria-label', label);
  b.addEventListener('click', onClick);
  td.appendChild(b);
  return td;
}

/** Binds every [data-k] control + the table editor to the store. */
export function createEditor(store: Store): { syncAll: () => void } {
  const fields = [...document.querySelectorAll<Field>('[data-k]')];
  const outputs = [...document.querySelectorAll<HTMLOutputElement>('output[data-for]')];
  const grid = $<HTMLTableElement>('#grid');

  function syncFields(): void {
    const s = store.state as unknown as Record<string, unknown>;
    for (const el of fields) {
      const v = s[el.dataset.k ?? ''];
      if (el instanceof HTMLInputElement && el.type === 'checkbox') el.checked = Boolean(v);
      else el.value = String(v);
    }
    for (const o of outputs) o.textContent = String(s[o.dataset.for ?? '']);
  }

  for (const el of fields) {
    el.addEventListener('input', () => {
      const key = el.dataset.k as FieldKey;
      const value =
        el instanceof HTMLInputElement && el.type === 'checkbox'
          ? el.checked
          : NUMERIC.has(key) ? Number(el.value) : el.value;
      store.patch({ [key]: value } as Partial<ChartState>);
      const out = outputs.find((o) => o.dataset.for === key);
      if (out) out.textContent = el.value;
    });
  }

  function rebuildTable(): void {
    const s = store.state;
    grid.replaceChildren();

    const head = document.createElement('tr');
    head.appendChild(document.createElement('td'));
    s.cols.forEach((h, j) =>
      head.appendChild(textInput(h, `Size ${j + 1}`, (v) => store.mutate((st) => void (st.cols[j] = v)))),
    );
    grid.appendChild(head);

    const rm = document.createElement('tr');
    rm.appendChild(document.createElement('td'));
    s.cols.forEach((_, j) =>
      rm.appendChild(
        removeButton('Remove this size column', () => {
          if (store.state.cols.length < 2) return;
          store.mutate((st) => {
            st.cols.splice(j, 1);
            st.rows.forEach((r) => r.splice(j + 1, 1));
          });
          rebuildTable();
        }),
      ),
    );
    grid.appendChild(rm);

    s.rows.forEach((row, i) => {
      const tr = document.createElement('tr');
      tr.appendChild(textInput(row[0] ?? '', `Row ${i + 1} label`, (v) => store.mutate((st) => void (st.rows[i]![0] = v))));
      s.cols.forEach((_, j) =>
        tr.appendChild(
          textInput(row[j + 1] ?? '', `Row ${i + 1}, column ${j + 1}`, (v) =>
            store.mutate((st) => void (st.rows[i]![j + 1] = v)),
          ),
        ),
      );
      tr.appendChild(
        removeButton('Remove this row', () => {
          if (store.state.rows.length < 2) return;
          store.mutate((st) => void st.rows.splice(i, 1));
          rebuildTable();
        }),
      );
      grid.appendChild(tr);
    });
  }

  $('#add-row').addEventListener('click', () => {
    if (store.state.rows.length >= MAX_ROWS) return;
    store.mutate((st) => void st.rows.push(['Measure', ...st.cols.map(() => '')]));
    rebuildTable();
  });
  $('#add-col').addEventListener('click', () => {
    if (store.state.cols.length >= MAX_COLS) return;
    store.mutate((st) => {
      st.cols.push('Size');
      st.rows.forEach((r) => r.push(''));
    });
    rebuildTable();
  });

  const tpl = $<HTMLSelectElement>('#template');
  for (const [key, t] of Object.entries(TEMPLATES)) tpl.add(new Option(t.label, key));
  tpl.addEventListener('change', () => {
    const t = TEMPLATES[tpl.value];
    tpl.value = '';
    if (!t) return;
    store.mutate((st) => {
      st.cols = [...t.cols];
      st.rows = t.rows.map((r) => [...r]);
    });
    rebuildTable();
  });

  function syncAll(): void {
    syncFields();
    rebuildTable();
  }
  syncAll();
  return { syncAll };
}
