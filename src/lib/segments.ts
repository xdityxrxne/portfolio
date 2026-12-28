/**
 * Segmentation bench: simulated shoppers, data-triggered preprocessing, k-means and scoring.
 * Runs at build time (preprocessing table) and in the browser (hero), always from the same seed.
 * The method follows Aditya's published series on commerce audience clustering.
 */

export const FEATURES = [
  { key: 'recency', label: 'Recency', lens: 'RFM', high: 'lapsed', low: 'bought recently' },
  { key: 'frequency', label: 'Frequency', lens: 'RFM', high: 'buys often', low: 'buys rarely' },
  { key: 'monetary', label: 'Total spend', lens: 'RFM', high: 'spends most', low: 'spends least' },
  { key: 'wallet', label: 'Share of wallet', lens: 'Loyalty', high: 'loyal to the brand', low: 'mostly buys rivals' },
  { key: 'visitRatio', label: 'Brand-to-rival visits', lens: 'Loyalty', high: 'rarely visits rivals', low: 'often visits rivals' },
  { key: 'slope', label: 'Spend trend', lens: 'Time', high: 'spend rising', low: 'spend falling' },
  { key: 'gapCv', label: 'Purchase regularity', lens: 'Time', high: 'erratic timing', low: 'steady routine' },
  { key: 'volatility', label: 'Spend volatility', lens: 'Time', high: 'uneven months', low: 'even months' },
  { key: 'basket', label: 'Basket size', lens: 'Basket', high: 'large baskets', low: 'small baskets' },
  { key: 'online', label: 'Online-to-store ratio', lens: 'Channel', high: 'shops online', low: 'shops in store' },
] as const;

export type Mode = 'rfm' | 'lenses';

/** Total spend is dropped from the lens set: frequency and basket size already carry it. */
export const MODE_FEATURES: Record<Mode, number[]> = {
  rfm: [0, 1, 2],
  lenses: [0, 1, 3, 4, 5, 6, 7, 8, 9],
};

export const TYPE_COUNT = 5;
export const SHOPPERS = 600;

/** Features that say nearly the same thing, so a description uses at most one of each group. */
const DESCRIPTION_GROUP = [0, 1, 2, 3, 3, 4, 5, 5, 6, 7];

export function mulberry32(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
export const std = (a: number[]) => {
  const m = mean(a);
  return Math.sqrt(mean(a.map((v) => (v - m) ** 2)));
};
const moment = (a: number[], p: number) => {
  const m = mean(a);
  const s = std(a);
  return mean(a.map((v) => ((v - m) / s) ** p));
};
export const skewness = (a: number[]) => moment(a, 3);
export const excessKurtosis = (a: number[]) => moment(a, 4) - 3;
const quantile = (a: number[], p: number) => [...a].sort((x, y) => x - y)[Math.floor(p * (a.length - 1))];
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
export const pearson = (a: number[], b: number[]) => {
  const ma = mean(a);
  const mb = mean(b);
  return mean(a.map((v, i) => (v - ma) * (b[i] - mb))) / (std(a) * std(b));
};

/**
 * Five planted shopper types. Recency and frequency overlap heavily on purpose:
 * the types differ in loyalty, trend, cadence, basket and channel.
 */
const TYPES = [
  { share: 0.24, recency: 24, freq: 14, wallet: 0.78, visits: 3, slope: 0, gap: 0.38, basket: 18, online: 0.17 },
  { share: 0.2, recency: 30, freq: 13, wallet: 0.46, visits: 0.95, slope: -6, gap: 0.7, basket: 18, online: 0.35 },
  { share: 0.2, recency: 20, freq: 14, wallet: 0.5, visits: 1.1, slope: 6, gap: 0.6, basket: 20, online: 2.2 },
  { share: 0.16, recency: 38, freq: 5, wallet: 0.45, visits: 0.9, slope: 0, gap: 1.1, basket: 75, online: 0.35 },
  { share: 0.2, recency: 26, freq: 13, wallet: 0.2, visits: 0.3, slope: 0, gap: 0.7, basket: 16, online: 0.4 },
];

export function generateShoppers(seed = 42) {
  const random = mulberry32(seed);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const logNormal = (median: number, sigma: number) => Math.exp(Math.log(median) + sigma * gauss());
  const rows: number[][] = [];
  const types: number[] = [];
  TYPES.forEach((t, type) => {
    const n = Math.round(SHOPPERS * t.share);
    for (let i = 0; i < n; i++) {
      const recency = clamp(logNormal(t.recency, 0.55), 1, 180);
      const frequency = Math.max(3, Math.round(logNormal(t.freq, 0.35)));
      const basket = logNormal(t.basket, 0.34);
      const wallet = clamp(t.wallet + 0.12 * gauss(), 0.03, 1);
      const visitRatio = logNormal(t.visits, 0.5);
      const slope = t.slope + 2.8 * gauss();
      const gapCv = logNormal(t.gap, 0.3);
      const monetary = frequency * basket * logNormal(1, 0.08);
      const volatility = logNormal((monetary / 12) * (0.4 + gapCv * 0.5) + Math.abs(slope) * 1.2, 0.25);
      const online = logNormal(t.online, 0.6);
      rows.push([recency, frequency, monetary, wallet, visitRatio, slope, gapCv, volatility, basket, online]);
      types.push(type);
    }
  });
  return { rows, types };
}

export interface GateReport {
  kurtosis: number;
  winsorised: boolean;
  skew: number;
  canLog: boolean;
  logged: boolean;
  dropped: boolean;
}

/** Winsorise if excess kurtosis > 3, then log1p if skew > 1.5 and non-negative, then z-score. */
export function preprocess(rows: number[][]) {
  const report: GateReport[] = [];
  const columns = FEATURES.map((_, j) => {
    let col = rows.map((r) => r[j]);
    const kurtosis = excessKurtosis(col);
    const winsorised = kurtosis > 3;
    if (winsorised) {
      const lo = quantile(col, 0.01);
      const hi = quantile(col, 0.99);
      col = col.map((v) => clamp(v, lo, hi));
    }
    const skew = skewness(col);
    const canLog = Math.min(...col) >= 0;
    const logged = skew > 1.5 && canLog;
    if (logged) col = col.map(Math.log1p);
    report.push({ kurtosis, winsorised, skew, canLog, logged, dropped: !MODE_FEATURES.lenses.includes(j) });
    const m = mean(col);
    const s = std(col);
    return col.map((v) => (v - m) / s);
  });
  return { z: rows.map((_, i) => columns.map((c) => c[i])), report };
}

const dist2 = (a: number[], b: number[]) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
  return s;
};

/** Lloyd's algorithm with k-means++ starts; keeps the lowest-inertia run. */
export function kmeans(points: number[][], k: number, seed = 42, restarts = 12) {
  const random = mulberry32(seed);
  let best = { inertia: Infinity, labels: [] as number[] };
  for (let run = 0; run < restarts; run++) {
    let centres = [points[Math.floor(random() * points.length)]];
    while (centres.length < k) {
      const d = points.map((p) => Math.min(...centres.map((c) => dist2(p, c))));
      let u = random() * d.reduce((a, b) => a + b, 0);
      let i = 0;
      while ((u -= d[i]) > 0 && i < d.length - 1) i++;
      centres.push(points[i]);
    }
    let labels: number[] = [];
    for (let step = 0; step < 60; step++) {
      const next = points.map((p) => {
        let at = 0;
        let min = Infinity;
        centres.forEach((c, i) => {
          const d = dist2(p, c);
          if (d < min) {
            min = d;
            at = i;
          }
        });
        return at;
      });
      const settled = next.every((v, i) => v === labels[i]);
      labels = next;
      if (settled) break;
      centres = centres.map((c, i) => {
        const members = points.filter((_, p) => labels[p] === i);
        return members.length ? c.map((_, j) => mean(members.map((m) => m[j]))) : c;
      });
    }
    const inertia = points.reduce((s, p, i) => s + dist2(p, centres[labels[i]]), 0);
    if (inertia < best.inertia) best = { inertia, labels };
  }
  return best;
}

export function silhouette(points: number[][], labels: number[], k: number) {
  let total = 0;
  points.forEach((p, i) => {
    const sum = new Array(k).fill(0);
    const count = new Array(k).fill(0);
    points.forEach((q, j) => {
      if (i === j) return;
      sum[labels[j]] += Math.sqrt(dist2(p, q));
      count[labels[j]]++;
    });
    const own = labels[i];
    if (!count[own]) return;
    const a = sum[own] / count[own];
    const b = Math.min(...sum.map((s, c) => (c === own || !count[c] ? Infinity : s / count[c])));
    total += (b - a) / Math.max(a, b);
  });
  return total / points.length;
}

/**
 * Best one-to-one assignment of clusters to planted types.
 * Returns the share of shoppers matched and each cluster's type (-1 when unmatched).
 */
export function matchTypes(labels: number[], types: number[], k: number) {
  const overlap = Array.from({ length: k }, () => new Array(TYPE_COUNT).fill(0));
  labels.forEach((c, i) => overlap[c][types[i]]++);
  let best = { hits: -1, typeOf: [] as number[] };
  const search = (type: number, typeOf: number[], hits: number) => {
    if (type === TYPE_COUNT) {
      if (hits > best.hits) best = { hits, typeOf: [...typeOf] };
      return;
    }
    search(type + 1, typeOf, hits);
    for (let c = 0; c < k; c++) {
      if (typeOf[c] !== -1) continue;
      typeOf[c] = type;
      search(type + 1, typeOf, hits + overlap[c][type]);
      typeOf[c] = -1;
    }
  };
  search(0, new Array(k).fill(-1), 0);
  return { recovered: best.hits / labels.length, typeOf: best.typeOf };
}

/** First two principal components by power iteration, scaled to unit spread. */
export function project(points: number[][]) {
  const d = points[0].length;
  const cov = Array.from({ length: d }, (_, a) =>
    Array.from({ length: d }, (_, b) => mean(points.map((p) => p[a] * p[b]))),
  );
  const axes: number[][] = [];
  for (let c = 0; c < 2; c++) {
    let v = Array.from({ length: d }, (_, i) => 1 + i * 0.1 * (c + 1));
    for (let it = 0; it < 200; it++) {
      let w = cov.map((row) => row.reduce((s, x, i) => s + x * v[i], 0));
      for (const a of axes) {
        const dot = w.reduce((s, x, i) => s + x * a[i], 0);
        w = w.map((x, i) => x - dot * a[i]);
      }
      const n = Math.hypot(...w);
      v = w.map((x) => x / n);
    }
    axes.push(v);
  }
  return normalise(points.map((p) => axes.map((a) => p.reduce((s, x, i) => s + x * a[i], 0))));
}

/** Scale each axis so its 1st–99th percentile range fills 0..1. */
export function normalise(xy: number[][]) {
  const bounds = [0, 1].map((a) => {
    const col = xy.map((p) => p[a]);
    return [quantile(col, 0.005), quantile(col, 0.995)];
  });
  return xy.map((p) => p.map((v, a) => clamp((v - bounds[a][0]) / (bounds[a][1] - bounds[a][0]), 0, 1)));
}

export interface Segment {
  slot: number;
  size: number;
  description: string;
}

export interface Clustering {
  /** Colour slot per shopper. Slots follow the planted type, so colours stay put as K changes. */
  slots: number[];
  silhouette: number;
  recovered: number;
  segments: Segment[];
}

export function clusterShoppers(z: number[][], types: number[], mode: Mode, k: number): Clustering {
  const use = MODE_FEATURES[mode];
  const points = z.map((r) => use.map((j) => r[j]));
  const { labels } = kmeans(points, k);
  const { recovered, typeOf } = matchTypes(labels, types, k);
  let spare = 0;
  const free = Array.from({ length: Math.max(k, TYPE_COUNT) + 1 }, (_, i) => i).filter((i) => !typeOf.includes(i));
  const slotOf = typeOf.map((t) => (t === -1 ? free[spare++] : t));
  const segments = slotOf
    .map((slot, c) => {
      const members = z.filter((_, i) => labels[i] === c);
      const ranked = use
        .map((j) => ({ j, m: mean(members.map((r) => r[j])) }))
        .sort((a, b) => Math.abs(b.m) - Math.abs(a.m));
      const picked: typeof ranked = [];
      for (const f of ranked) {
        if (picked.length === 2) break;
        if (picked.some((p) => DESCRIPTION_GROUP[p.j] === DESCRIPTION_GROUP[f.j])) continue;
        picked.push(f);
      }
      const text = picked.map(({ j, m }) => (m > 0 ? FEATURES[j].high : FEATURES[j].low)).join(', ');
      return { slot, size: members.length, description: text[0].toUpperCase() + text.slice(1) };
    })
    .sort((a, b) => a.slot - b.slot);
  return { slots: labels.map((c) => slotOf[c]), silhouette: silhouette(points, labels, k), recovered, segments };
}
