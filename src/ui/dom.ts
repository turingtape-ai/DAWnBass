// Minimal DOM helpers. No framework: views rebuild their subtree from state.

type Child = Node | string | number | null | undefined | false | Child[];

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, unknown> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') node.className = String(v);
    else if (k === 'style' && typeof v === 'object') {
      for (const [prop, val] of Object.entries(v as Record<string, string>)) {
        if (prop.startsWith('--')) node.style.setProperty(prop, val);
        else (node.style as unknown as Record<string, string>)[prop] = val;
      }
    }
    else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
    } else if (k === 'dataset' && typeof v === 'object') {
      Object.assign(node.dataset, v as Record<string, string>);
    } else if (v === true) node.setAttribute(k, '');
    else node.setAttribute(k, String(v));
  }
  append(node, children);
  return node;
}

function append(parent: Node, children: Child[]) {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(parent, c);
    else if (c instanceof Node) parent.appendChild(c);
    else parent.appendChild(document.createTextNode(String(c)));
  }
}

export function clear(node: Element): void {
  while (node.firstChild) node.removeChild(node.firstChild);
}

export interface SliderOpts {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  format?: (v: number) => string;
  /** Fired continuously while dragging. */
  onInput: (v: number) => void;
  /** Fired once at the end of a drag (commit point). */
  onChange?: (v: number) => void;
  log?: boolean;
  vertical?: boolean;
  compact?: boolean;
}

/** A labelled range slider with a live value readout. */
export function slider(o: SliderOpts): HTMLElement {
  const fmt = o.format ?? ((v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(2)));
  const toPos = (v: number) => (o.log ? Math.log(v / o.min) / Math.log(o.max / o.min) : (v - o.min) / (o.max - o.min));
  const fromPos = (p: number) => (o.log ? o.min * Math.pow(o.max / o.min, p) : o.min + p * (o.max - o.min));
  const input = el('input', {
    type: 'range',
    min: 0,
    max: 1000,
    step: 1,
    value: Math.round(toPos(o.value) * 1000),
    'aria-label': o.label,
  }) as HTMLInputElement;
  const readout = el('span', { class: 'readout' }, fmt(o.value));
  const current = () => {
    let v = fromPos(Number(input.value) / 1000);
    if (o.step && !o.log) v = Math.round(v / o.step) * o.step;
    return v;
  };
  input.addEventListener('input', () => {
    const v = current();
    readout.textContent = fmt(v);
    o.onInput(v);
  });
  input.addEventListener('change', () => (o.onChange ?? o.onInput)(current()));
  // double-tap/click resets to the initial value
  input.addEventListener('dblclick', () => {
    input.value = String(Math.round(toPos(o.value) * 1000));
    readout.textContent = fmt(o.value);
    (o.onChange ?? o.onInput)(o.value);
  });
  return el(
    'label',
    { class: `slider${o.vertical ? ' vertical' : ''}${o.compact ? ' compact' : ''}` },
    el('span', { class: 'slider-head' }, el('span', { class: 'slider-label' }, o.label), readout),
    input,
  );
}

export function button(label: Child, onClick: (e: MouseEvent) => void, attrs: Record<string, unknown> = {}): HTMLButtonElement {
  return el('button', { type: 'button', ...attrs, onClick }, label);
}

export function toggle(label: string, on: boolean, onClick: () => void, cls = ''): HTMLButtonElement {
  return button(label, onClick, { class: `tgl ${cls}${on ? ' on' : ''}`, 'aria-pressed': on ? 'true' : 'false' });
}

export function select<T extends string>(
  value: T,
  options: { value: T; label: string }[],
  onChange: (v: T) => void,
  attrs: Record<string, unknown> = {},
): HTMLSelectElement {
  const s = el(
    'select',
    attrs,
    options.map((o) => el('option', { value: o.value, selected: o.value === value }, o.label)),
  );
  s.addEventListener('change', () => onChange(s.value as T));
  return s;
}

/** Very small markdown: paragraphs, "- " bullets, **bold**, `code`. */
export function md(src: string): HTMLElement {
  const root = el('div', { class: 'md' });
  const lines = src.split('\n');
  let para: string[] = [];
  let list: HTMLUListElement | null = null;
  const flush = () => {
    if (para.length) {
      root.appendChild(el('p', {}, ...inline(para.join(' '))));
      para = [];
    }
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith('- ')) {
      flush();
      if (!list) {
        list = el('ul');
        root.appendChild(list);
      }
      list.appendChild(el('li', {}, ...inline(line.slice(2))));
      continue;
    }
    list = null;
    if (!line) flush();
    else para.push(line);
  }
  flush();
  return root;
}

function inline(text: string): Child[] {
  const out: Child[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index! > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith('**')) out.push(el('strong', {}, tok.slice(2, -2)));
    else out.push(el('code', {}, tok.slice(1, -1)));
    last = m.index! + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export const icons = {
  play: '▶',
  stop: '■',
  undo: '↶',
  redo: '↷',
  plus: '+',
  minus: '−',
  close: '✕',
  left: '‹',
  right: '›',
  trash: '🗑',
  copy: '⧉',
};
