import { describe, expect, it } from 'vitest';
import { compareRankings, expectedSpend, expectedStays, fitReturns, fitSpend, generateGuests, planActions, predictValue } from '../src/lib/clv';
import { PROSPECTS, rankProspects } from '../src/lib/prospects';

const guests = generateGuests();
const params = fitReturns(guests);
const spend = fitSpend(guests);
const predicted = predictValue(guests, params, spend);
const steps = compareRankings(guests, predicted);

describe('lifetime value prototype', () => {
  it('invents the same guests every time', () => expect(generateGuests()).toEqual(guests));
  it('recovers the return rate it was simulated with', () => expect(params.r / params.alpha).toBeCloseTo(1.1 / 3.2, 1));
  it('predicts next year in total to within 15%', () => {
    const actual = guests.reduce((s, g) => s + g.nextYear, 0);
    expect(Math.abs(predicted.reduce((a, b) => a + b, 0) / actual - 1)).toBeLessThan(0.15);
  });
  it('expects less from a guest who has gone quiet', () => {
    const base = { x: 8, age: 24, pastSpend: 0, spendPerStay: 0, nextYear: 0 };
    expect(expectedStays({ ...base, tx: 8 }, params)).toBeLessThan(expectedStays({ ...base, tx: 23 }, params) / 3);
  });
  it('pulls a one-off big spender towards the average', () => {
    const one = expectedSpend({ x: 0, tx: 0, age: 5, pastSpend: 900, spendPerStay: 900, nextYear: 0 }, spend);
    const many = expectedSpend({ x: 9, tx: 20, age: 24, pastSpend: 9000, spendPerStay: 900, nextYear: 0 }, spend);
    expect(one).toBeLessThan(many);
    expect(many).toBeLessThan(900);
  });
  it('gives every guest exactly one action', () => {
    const plan = planActions(guests, params, predicted);
    expect(plan.reduce((t, a) => t + a.guests, 0)).toBeCloseTo(1);
    expect(plan.reduce((t, a) => t + a.value, 0)).toBeCloseTo(1);
  });
  it('gives finite, growing shares', () => {
    steps.forEach((s, i) => {
      expect([s.past, s.predicted, s.onlyPast.quiet, s.onlyPredicted.next].every(Number.isFinite)).toBe(true);
      if (i) expect(s.predicted).toBeGreaterThanOrEqual(steps[i - 1].predicted);
    });
  });
});

describe('prospect ranking prototype', () => {
  it('follows a single signal when the others are off', () => {
    const top = rankProspects([100, 0, 0])[0];
    expect(PROSPECTS[top.index].scores[0]).toBe(Math.max(...PROSPECTS.map((p) => p.scores[0])));
  });
  it('treats all-zero weights as equal weights', () => expect(rankProspects([0, 0, 0])).toEqual(rankProspects([50, 50, 50])));
  it('changes the order when priorities change', () => expect(rankProspects([90, 20, 20]).map((r) => r.index)).not.toEqual(rankProspects([20, 90, 20]).map((r) => r.index)));
});

describe('tabla', () => {
  it('writes teentaal as 16 playable beats in four groups', async () => {
    const { STROKES, TEENTAAL } = await import('../src/lib/tabla');
    expect(TEENTAAL.map((b) => b.length)).toEqual([4, 4, 4, 4]);
    expect(TEENTAAL.flat().every((b) => STROKES[b]?.length)).toBe(true);
  });
});
