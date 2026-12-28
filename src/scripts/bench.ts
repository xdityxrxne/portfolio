import { MODE_FEATURES, clusterShoppers, generateShoppers, normalise, preprocess, project, type Clustering, type Mode } from '../lib/segments';

const MIN_K = 2;
const MAX_K = 5;
const root = document.getElementById('bench')!;
const canvas = root.querySelector('canvas')!;
const ctx = canvas.getContext('2d')!;
const find = <T extends Element>(s: string) => root.querySelector<T>(s)!;
const still = matchMedia('(prefers-reduced-motion: reduce)');

const styles = getComputedStyle(document.documentElement);
const token = (name: string) => styles.getPropertyValue(`--${name}`).trim();
const NAVY = token('navy');
const WHITE = token('white');
/** Slot 1, shoppers whose spend is falling, is the group that needs action. Its dots are hollow and its centre gets the yellow. */
const BLUE = token('blue');
const SLATE = token('slate');
const colours = ['blue', 'yellow', 'cyan', 'navy', 'border'].map(token);
const numeral = (slot: number) => (slot === 0 || slot === 3 ? WHITE : NAVY);

const { rows, types } = generateShoppers();
const { z } = preprocess(rows);
const layouts: Record<Mode, number[][]> = {
  rfm: normalise(z.map((r) => [-r[0], r[1]])),
  lenses: project(z.map((r) => MODE_FEATURES.lenses.map((j) => r[j]))),
};

let mode: Mode = 'lenses';
let k = 5;
let touched = false;
let frame = 0;
let at = layouts.rfm;
const cache = new Map<string, Clustering>();

const solve = () => {
  const key = `${mode}${k}`;
  if (!cache.has(key)) cache.set(key, clusterShoppers(z, types, mode, k));
  return cache.get(key)!;
};

function draw(result: Clustering) {
  const { width, height } = canvas.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const pad = { x: 26, top: 24, bottom: 40 };
  const px = (p: number[]) => [pad.x + p[0] * (width - pad.x * 2), height - pad.bottom - p[1] * (height - pad.top - pad.bottom)];
  const disc = (x: number, y: number, r: number, fill: string, ring: number, edge = WHITE) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = ring;
    ctx.stroke();
  };
  const radius = width < 480 ? 3.6 : 5;
  at.forEach((p, i) => {
    const [x, y] = px(p);
    const slot = result.slots[i];
    disc(x, y, radius, slot === 1 ? WHITE : colours[slot], slot === 1 ? 1.75 : 1, slot === 1 ? BLUE : slot === 4 ? SLATE : WHITE);
  });
  if (root.dataset.plain !== undefined) return;
  const marked = root.dataset.quiet === undefined ? colours : colours.map((c, i) => (i === 1 ? WHITE : c));
  ctx.font = "700 15px 'Hanken Grotesk Variable', sans-serif";
  ctx.textAlign = 'center';
  result.segments.forEach((s, n) => {
    const members = at.filter((_, i) => result.slots[i] === s.slot);
    const mid = (a: number) => members.map((m) => m[a]).sort((p, q) => p - q)[Math.floor(members.length / 2)];
    const [x, y] = px([mid(0), mid(1)]);
    disc(x, y, 14, marked[s.slot], 3, marked[s.slot] === WHITE ? BLUE : WHITE);
    ctx.fillStyle = numeral(s.slot);
    ctx.fillText(String(n + 1), x, y + 5);
  });
}

function verdict(result: Clustering) {
  if (mode === 'rfm') return 'The score looks fine, but these groups only sort people by how much they buy. Shoppers who behave in opposite ways end up together.';
  if (k < 5) return 'Too few groups. Some shopper types are being merged.';
  return result.recovered > 0.85 ? 'No better on silhouette than RFM, yet now each group is a kind of shopper you could write a brief for.' : '';
}

function report(result: Clustering) {
  find('[data-silhouette]').textContent = result.silhouette.toFixed(2);
  find('[data-recovered]').textContent = `${Math.round(result.recovered * 100)}%`;
  find('[data-verdict]').textContent = verdict(result);
  find('[data-axis]').textContent = mode === 'rfm' ? 'Across: more recent. Up: more frequent.' : 'Nine behaviours, flattened to two dimensions.';
  find('#k-value').textContent = `${k} groups`;
  find<HTMLButtonElement>('[data-step="-1"]').disabled = k === MIN_K;
  find<HTMLButtonElement>('[data-step="1"]').disabled = k === MAX_K;
  find<HTMLInputElement>(`input[value="${mode}"]`).checked = true;
  find('.segments').replaceChildren(
    ...result.segments.map((s, i) => {
      const li = document.createElement('li');
      const dot = document.createElement('i');
      dot.textContent = String(i + 1);
      dot.setAttribute('aria-hidden', 'true');
      dot.style.background = colours[s.slot];
      dot.style.color = numeral(s.slot);
      const size = document.createElement('b');
      size.textContent = String(s.size);
      const unit = document.createElement('span');
      unit.className = 'visually-hidden';
      unit.textContent = ' shoppers';
      size.append(unit);
      li.append(dot, s.description, size);
      return li;
    }),
  );
}

function update() {
  const result = solve();
  report(result);
  cancelAnimationFrame(frame);
  const target = layouts[mode];
  if (still.matches || at === target) {
    at = target;
    draw(result);
    return;
  }
  const from = at;
  const start = performance.now();
  const tick = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - start) / 900));
    const e = 1 - (1 - t) ** 3;
    at = t === 1 ? target : from.map((p, i) => [p[0] + (target[i][0] - p[0]) * e, p[1] + (target[i][1] - p[1]) * e]);
    draw(result);
    if (t < 1) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
}

root.addEventListener('change', (e) => {
  const input = e.target as HTMLInputElement;
  if (input.name !== 'mode') return;
  touched = true;
  mode = input.value as Mode;
  update();
});
root.addEventListener('click', (e) => {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-step]');
  if (!button) return;
  touched = true;
  k = Math.min(MAX_K, Math.max(MIN_K, k + Number(button.dataset.step)));
  update();
});
new ResizeObserver(() => draw(solve())).observe(canvas);
document.fonts?.ready.then(() => draw(solve()));

// Open on RFM's muddle, then resolve once to the five lenses. Any interaction cancels it.
if (still.matches) {
  update();
} else {
  mode = 'rfm';
  update();
  setTimeout(() => {
    if (touched) return;
    mode = 'lenses';
    update();
  }, 2200);
}
