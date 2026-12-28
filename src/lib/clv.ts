/**
 * Customer lifetime value prototype. Every guest and figure is invented.
 * BG/NBD predicts how often a guest returns; Gamma-Gamma predicts what they spend per stay.
 */
import { mulberry32 } from './segments';

export const GUESTS = 1000;
const HISTORY = 24;
const HORIZON = 12;

export interface Guest {
  /** Repeat stays, months from first to last stay, months since first stay. */
  x: number;
  tx: number;
  age: number;
  pastSpend: number;
  spendPerStay: number;
  nextYear: number;
}

export function generateGuests(seed = 7): Guest[] {
  const random = mulberry32(seed);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const gamma = (shape: number): number => {
    if (shape < 1) return gamma(shape + 1) * random() ** (1 / shape);
    const d = shape - 1 / 3;
    const c = 1 / Math.sqrt(9 * d);
    for (;;) {
      const n = gauss();
      const v = (1 + c * n) ** 3;
      if (v > 0 && Math.log(1 - random()) < 0.5 * n * n + d - d * v + d * Math.log(v)) return d * v;
    }
  };
  return Array.from({ length: GUESTS }, () => {
    const age = 1 + random() * (HISTORY - 1);
    const rate = gamma(1.1) / 3.2;
    const u = gamma(1.3);
    const leaves = u / (u + gamma(5));
    const typical = 180 * Math.exp(0.45 * gauss());
    const stay = () => typical * Math.exp(0.3 * gauss());
    const guest = { x: 0, tx: 0, age, pastSpend: stay(), spendPerStay: 0, nextYear: 0 };
    let t = 0;
    for (;;) {
      t += -Math.log(1 - random()) / rate;
      if (t > age + HORIZON) break;
      if (t <= age) {
        guest.x++;
        guest.tx = t;
        guest.pastSpend += stay();
      } else guest.nextYear += stay();
      if (random() < leaves) break;
    }
    guest.spendPerStay = guest.pastSpend / (guest.x + 1);
    return guest;
  });
}

function lgamma(z: number): number {
  const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953];
  const t = z + 5.5 - (z + 0.5) * Math.log(z + 5.5);
  let s = 1.000000000190015;
  g.forEach((c, i) => (s += c / (z + 1 + i)));
  return -t + Math.log((2.5066282746310005 * s) / z);
}

export interface Params { r: number; alpha: number; a: number; b: number }

function logLikelihood(guests: Guest[], { r, alpha, a, b }: Params) {
  let total = 0;
  for (const { x, tx, age } of guests) {
    const common = lgamma(r + x) - lgamma(r) + r * Math.log(alpha) + lgamma(a + b) + lgamma(b + x) - lgamma(b) - lgamma(a + b + x);
    const active = -(r + x) * Math.log(alpha + age);
    const lapsed = x > 0 ? Math.log(a) - Math.log(b + x - 1) - (r + x) * Math.log(alpha + tx) : -Infinity;
    const top = Math.max(active, lapsed);
    total += common + top + Math.log(Math.exp(active - top) + Math.exp(lapsed - top));
  }
  return total;
}

/** Nelder-Mead on log parameters. */
function minimise(cost: (p: number[]) => number, start: number[]) {
  const n = start.length;
  const guard = (p: number[]) => (p.some((v) => Math.abs(v) > 7) ? 1e12 : cost(p));
  let simplex = [start, ...start.map((_, i) => start.map((v, d) => v + (d === i ? 0.6 : 0)))].map((p) => ({ p, f: guard(p) }));
  for (let i = 0; i < 500; i++) {
    simplex.sort((m, k) => m.f - k.f);
    const worst = simplex[n];
    if (worst.f - simplex[0].f < 1e-7) break;
    const centre = start.map((_, d) => simplex.slice(0, n).reduce((t, v) => t + v.p[d], 0) / n);
    const move = (k: number) => {
      const p = centre.map((c, d) => c + k * (worst.p[d] - c));
      return { p, f: guard(p) };
    };
    const reflected = move(-1);
    if (reflected.f < simplex[0].f) {
      const further = move(-2);
      simplex[n] = further.f < reflected.f ? further : reflected;
    } else if (reflected.f < simplex[n - 1].f) simplex[n] = reflected;
    else {
      const inside = move(0.5);
      if (inside.f < worst.f) simplex[n] = inside;
      else {
        const best = simplex[0].p;
        simplex = simplex.map((v, k) => {
          const p = k ? v.p.map((q, d) => (q + best[d]) / 2) : v.p;
          return { p, f: guard(p) };
        });
      }
    }
  }
  return simplex[0].p.map(Math.exp);
}

export function fitReturns(guests: Guest[]): Params {
  const read = ([r, alpha, a, b]: number[]): Params => ({ r, alpha, a, b });
  return read(minimise((p) => -logLikelihood(guests, read(p.map(Math.exp))), [0, 1, 0.1, 1]));
}

export interface SpendParams { p: number; q: number; v: number }
const UNIT = 100;

/** Gamma-Gamma, fitted on each guest's average spend per stay. */
export function fitSpend(guests: Guest[]): SpendParams {
  const cost = (logs: number[]) => {
    const [p, q, v] = logs.map(Math.exp);
    return -guests.reduce((t, g) => {
      const n = g.x + 1;
      const m = g.spendPerStay / UNIT;
      return t + lgamma(p * n + q) - lgamma(p * n) - lgamma(q) + q * Math.log(v) + (p * n - 1) * Math.log(m) + p * n * Math.log(n) - (p * n + q) * Math.log(v + m * n);
    }, 0);
  };
  const [p, q, v] = minimise(cost, [1.5, 1.5, 1]);
  return { p, q, v };
}

export function expectedSpend(g: Guest, { p, q, v }: SpendParams) {
  const n = g.x + 1;
  return (UNIT * p * (v + (g.spendPerStay / UNIT) * n)) / (p * n + q - 1);
}

function hyp2f1(a: number, b: number, c: number, z: number) {
  let term = 1;
  let sum = 1;
  for (let n = 0; n < 2000; n++) {
    term *= (((a + n) * (b + n)) / ((c + n) * (n + 1))) * z;
    sum += term;
    if (Math.abs(term) < 1e-10 * Math.abs(sum)) break;
  }
  return sum;
}

/** Chance a guest has not left for good. */
export function chanceActive({ x, tx, age }: Guest, { r, alpha, a, b }: Params) {
  return x > 0 ? 1 / (1 + (a / (b + x - 1)) * ((alpha + age) / (alpha + tx)) ** (r + x)) : 1;
}

/** Expected stays over the next `t` months, given what we have seen of a guest. */
export function expectedStays(g: Guest, params: Params, t = HORIZON) {
  const { r, alpha, a, b } = params;
  const { x, age } = g;
  const growth = 1 - ((alpha + age) / (alpha + age + t)) ** (r + x) * hyp2f1(r + x, b + x, a + b + x - 1, t / (alpha + age + t));
  return ((a + b + x - 1) / (a - 1)) * growth * chanceActive(g, params);
}

export function predictValue(guests: Guest[], returns: Params, spend: SpendParams) {
  return guests.map((g) => expectedStays(g, returns) * expectedSpend(g, spend));
}

export interface Action { name: string; who: string; guests: number; value: number }

/** Turns predicted value into who gets what. Shares are of all guests and of all predicted value. */
export function planActions(guests: Guest[], returns: Params, value: number[]): Action[] {
  const active = guests.map((g) => chanceActive(g, returns));
  const worth = guests.map((_, i) => value[i] / active[i]);
  const cut = [...worth].sort((m, n) => n - m)[Math.floor(guests.length * 0.3)];
  const total = value.reduce((m, n) => m + n, 0);
  const group = (name: string, who: string, test: (i: number) => boolean): Action => {
    const ids = guests.map((_, i) => i).filter(test);
    return { name, who, guests: ids.length / guests.length, value: ids.reduce((t, i) => t + value[i], 0) / total };
  };
  const quiet = (i: number) => active[i] < 0.6;
  const high = (i: number) => worth[i] >= cut;
  return [
    group('Reward', 'High value and staying often', (i) => high(i) && !quiet(i)),
    group('Win back', 'High value but going quiet', (i) => high(i) && quiet(i)),
    group('Keep in touch', 'Lower value, still active', (i) => !high(i) && !quiet(i)),
    group('Save the budget', 'Lower value and probably gone', (i) => !high(i) && quiet(i)),
  ];
}

export interface Step {
  percent: number;
  past: number;
  predicted: number;
  onlyPast: { quiet: number; next: number };
  onlyPredicted: { quiet: number; next: number };
}

/** Share of next year's revenue captured when inviting the top N% by each ranking. */
export function compareRankings(guests: Guest[], predicted: number[]): Step[] {
  const total = guests.reduce((s, g) => s + g.nextYear, 0);
  const order = (score: (i: number) => number) => guests.map((_, i) => i).sort((m, n) => score(n) - score(m));
  const byPast = order((i) => guests[i].pastSpend);
  const byModel = order((i) => predicted[i]);
  const describe = (ids: number[]) => ({
    quiet: ids.reduce((s, i) => s + guests[i].age - guests[i].tx, 0) / ids.length,
    next: ids.reduce((s, i) => s + guests[i].nextYear, 0) / ids.length,
  });
  return Array.from({ length: 10 }, (_, k) => (k + 1) * 5).map((percent) => {
    const n = (guests.length * percent) / 100;
    const past = byPast.slice(0, n);
    const model = byModel.slice(0, n);
    const share = (ids: number[]) => ids.reduce((s, i) => s + guests[i].nextYear, 0) / total;
    return {
      percent,
      past: share(past),
      predicted: share(model),
      onlyPast: describe(past.filter((i) => !model.includes(i))),
      onlyPredicted: describe(model.filter((i) => !past.includes(i))),
    };
  });
}
