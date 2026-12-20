import { describe, expect, it } from 'vitest';
import { formatMoney, priceStatus, summarize, weekKey, weekStart, weeklyHistory } from './budget';
import type { Item, Trip } from './types';

const item = (over: Partial<Item>): Item => ({
  id: Math.random().toString(36),
  name: 'Milk',
  quantity: 1,
  unit: 'gal',
  brand: '',
  essential: true,
  store: '',
  price: null,
  priceSource: null,
  priceAt: null,
  priceStore: null,
  barcode: null,
  inCart: false,
  cartPrice: null,
  ...over,
});
const trip = (weekKey: string, receiptTotal: number): Trip => ({
  id: weekKey + receiptTotal, weekKey, date: 0, store: 'Walmart', receiptTotal, itemCount: 1, loggedBy: 'u', loggedByName: 'G',
});

describe('R1 week boundaries', () => {
  it('starts the week on the chosen day', () => {
    // Wed 2026-12-23
    const wed = new Date(2026, 11, 23, 15, 0);
    expect(weekKey(wed, 0)).toBe('2026-12-20'); // Sunday start
    expect(weekKey(wed, 1)).toBe('2026-12-21'); // Monday start
    expect(weekKey(wed, 3)).toBe('2026-12-23'); // Wednesday start = same day
    expect(weekKey(wed, 4)).toBe('2026-12-17'); // Thursday start = previous Thursday
  });
  it('crosses month and year boundaries', () => {
    expect(weekKey(new Date(2027, 0, 2), 0)).toBe('2026-12-27');
    expect(weekStart(new Date(2027, 0, 2), 0).getDay()).toBe(0);
  });
});

describe('R18 price status', () => {
  const now = Date.UTC(2026, 11, 20);
  const day = 86400000;
  it('scanned and typed prices are live for 7 days', () => {
    expect(priceStatus('scan', now - 7 * day, 3, now)).toBe('live');
    expect(priceStatus('manual', now - day, 3, now)).toBe('live');
    expect(priceStatus('scan', now - 8 * day, 3, now)).toBe('estimate');
  });
  it('receipt prices are estimates, missing prices are unpriced', () => {
    expect(priceStatus('receipt', now, 3, now)).toBe('estimate');
    expect(priceStatus(null, null, null, now)).toBe('unpriced');
  });
});

describe('R2/R3 budget summary', () => {
  it('shows budget, list total, spent and remaining', () => {
    const items = [item({ price: 3.49, quantity: 2 }), item({ price: 10 }), item({ price: null })];
    const s = summarize(200, items, [trip('2026-12-20', 50), trip('2026-12-13', 999)], '2026-12-20');
    expect(s.spent).toBe(50);
    expect(s.remaining).toBe(150);
    expect(s.listTotal).toBe(16.98);
    expect(s.unpricedCount).toBe(1);
    expect(s.overUnder).toBe(133.02);
    expect(s.isOver).toBe(false);
  });
  it('flags when the list is over the remaining budget', () => {
    const s = summarize(20, [item({ price: 15 }), item({ price: 10 })], [], 'w');
    expect(s.isOver).toBe(true);
    expect(s.overUnder).toBe(-5);
  });
});

describe('R19/R20 running trip total', () => {
  it('uses the in-store price when it differs from the plan', () => {
    const items = [
      item({ price: 3, cartPrice: 3.5, quantity: 2, inCart: true }),
      item({ price: 5, inCart: true }),
      item({ price: 4 }),
    ];
    const s = summarize(20, items, [], 'w');
    expect(s.cartTotal).toBe(12);
    expect(s.cartCount).toBe(2);
    expect(s.leftAfterCart).toBe(8);
    expect(s.listTotal).toBe(4);
    expect(s.projected).toBe(4);
  });
  it('avoids floating point drift', () => {
    const items = Array.from({ length: 10 }, () => item({ price: 0.1, inCart: true }));
    expect(summarize(1, items, [], 'w').cartTotal).toBe(1);
  });
});

describe('R14 weekly history', () => {
  it('groups trips per week, newest first', () => {
    const h = weeklyHistory([trip('2026-12-06', 100), trip('2026-12-13', 120), trip('2026-12-13', 30.5)], 140);
    expect(h).toEqual([
      { week: '2026-12-13', spent: 150.5, budget: 140, diff: -10.5, underBudget: false },
      { week: '2026-12-06', spent: 100, budget: 140, diff: 40, underBudget: true },
    ]);
  });
});

it('formats money', () => {
  expect(formatMoney(-5)).toBe('-$5.00');
  expect(formatMoney(12.5)).toBe('$12.50');
});
