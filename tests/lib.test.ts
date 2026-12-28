import { describe, expect, it } from 'vitest';
import { FEATURES, MODE_FEATURES, clusterShoppers, generateShoppers, kmeans, matchTypes, pearson, preprocess, project, silhouette } from '../src/lib/segments';
import { buildDistricts, chooseCreative, HOURS } from '../src/lib/weather';

const { rows, types } = generateShoppers();
const { z, report } = preprocess(rows);

describe('segments', () => {
  it('generates the same 600 shoppers every time', () => {
    expect(rows).toHaveLength(600);
    expect(generateShoppers().rows).toEqual(rows);
  });
  it('never log-transforms a feature that can be negative', () => {
    const slope = report[FEATURES.findIndex((f) => f.key === 'slope')];
    expect(slope.canLog).toBe(false);
    expect(slope.logged).toBe(false);
  });
  it('fires each gate only past its threshold', () => {
    for (const r of report) {
      expect(r.winsorised).toBe(r.kurtosis > 3);
      expect(r.logged).toBe(r.skew > 1.5 && r.canLog);
    }
  });
  it('separates two obvious blobs', () => {
    const pts = [...Array(20)].map((_, i) => [i < 10 ? 0 + i * 0.01 : 10 + i * 0.01, 0]);
    const { labels } = kmeans(pts, 2);
    expect(new Set(labels.slice(0, 10)).size).toBe(1);
    expect(labels[0]).not.toBe(labels[19]);
    expect(silhouette(pts, labels, 2)).toBeGreaterThan(0.9);
  });
  it('matches relabelled clusters back to their types', () => {
    const relabelled = types.map((t) => (t + 2) % 5);
    expect(matchTypes(relabelled, types, 5).recovered).toBe(1);
  });
  it('recovers far more planted types with five lenses than with RFM, at a similar silhouette', () => {
    const rfm = clusterShoppers(z, types, 'rfm', 5);
    const lenses = clusterShoppers(z, types, 'lenses', 5);
    expect(lenses.recovered).toBeGreaterThan(0.85);
    expect(rfm.recovered).toBeLessThan(0.5);
    expect(Math.abs(rfm.silhouette - lenses.silhouette)).toBeLessThan(0.1);
  });
  it('gives every segment its own colour slot for every K', () => {
    for (const mode of ['rfm', 'lenses'] as const)
      for (let k = 2; k <= 5; k++) {
        const c = clusterShoppers(z, types, mode, k);
        expect(new Set(c.segments.map((s) => s.slot)).size).toBe(k);
        expect(Math.max(...c.slots)).toBeLessThan(5);
        expect(c.segments.reduce((s, x) => s + x.size, 0)).toBe(600);
      }
  });
  it('projects into the unit square', () => {
    const xy = project(z.map((r) => MODE_FEATURES.lenses.map((j) => r[j])));
    expect(xy.flat().every((v) => v >= 0 && v <= 1)).toBe(true);
  });
  it('correlates a series with itself', () => expect(pearson([1, 2, 3], [1, 2, 3])).toBeCloseTo(1));
});

describe('weather triggers', () => {
  it('follows the published rules', () => {
    expect(chooseCreative(17, 'Sunny')).toBe('sun');
    expect(chooseCreative(16, 'Sunny')).toBe('off');
    expect(chooseCreative(9, 'Light rain')).toBe('rain');
    expect(chooseCreative(20, 'Heavy rain')).toBe('off');
  });
  it('has every district report at every update', () => {
    const { districts } = buildDistricts();
    expect(districts.every((d) => d.states.length === HOURS.length)).toBe(true);
  });
});
