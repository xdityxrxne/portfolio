/**
 * Prospect ranking prototype. The advertisers, signals and scores are invented,
 * and the signals are generic ones chosen for the demo.
 */
export const SIGNALS = [
  { key: 'growth', label: 'Ad spend is growing', short: 'growing spend' },
  { key: 'fit', label: 'Buys the channels we sell', short: 'channel fit' },
  { key: 'open', label: 'No long-term partner yet', short: 'open to a partner' },
] as const;

/** Scores from 0 to 100, in the order of SIGNALS. */
export const PROSPECTS: { name: string; scores: [number, number, number] }[] = [
  { name: 'Trail running shoe brand', scores: [92, 48, 61] },
  { name: 'Oat drink maker', scores: [71, 83, 38] },
  { name: 'Budget airline', scores: [34, 95, 22] },
  { name: 'Home fitness app', scores: [88, 30, 79] },
  { name: 'Garden furniture retailer', scores: [45, 72, 84] },
  { name: 'Pet insurance start-up', scores: [79, 57, 90] },
  { name: 'Regional supermarket', scores: [28, 88, 64] },
  { name: 'Electric bike maker', scores: [95, 62, 25] },
  { name: 'Meal kit service', scores: [22, 79, 47] },
  { name: 'Language learning app', scores: [66, 26, 93] },
  { name: 'Mattress company', scores: [51, 68, 55] },
  { name: 'Contact lens subscription', scores: [60, 41, 72] },
];

export interface Ranked { index: number; score: number; parts: number[] }

export function rankProspects(weights: number[]): Ranked[] {
  const total = weights.reduce((a, b) => a + b, 0);
  const share = weights.map((w) => (total ? w / total : 1 / weights.length));
  return PROSPECTS.map((p, index) => {
    const parts = p.scores.map((s, i) => s * share[i]);
    return { index, parts, score: parts.reduce((a, b) => a + b, 0) };
  }).sort((m, n) => n.score - m.score || m.index - n.index);
}
