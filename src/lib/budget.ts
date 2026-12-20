import type { Item, PriceSource, PriceStatus, Trip } from './types';

export const LIVE_DAYS = 7; // R18
const DAY = 24 * 60 * 60 * 1000;

/** The local date (midnight) the budget week containing `date` began. R1 */
export function weekStart(date: Date, weekStartDay: number): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diff = (d.getDay() - weekStartDay + 7) % 7;
  d.setDate(d.getDate() - diff);
  return d;
}

export function weekKey(date: Date, weekStartDay: number): string {
  const d = weekStart(date, weekStartDay);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** R18 / R8: in-store or typed prices are live for 7 days, receipts are estimates. */
export function priceStatus(
  source: PriceSource | null,
  at: number | null,
  price: number | null,
  now: number,
): PriceStatus {
  if (price == null) return 'unpriced';
  if ((source === 'scan' || source === 'manual') && at != null && now - at <= LIVE_DAYS * DAY) return 'live';
  return 'estimate';
}

export function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

export function lineTotal(item: Pick<Item, 'quantity' | 'price'>, price = item.price): number {
  return price == null ? 0 : roundMoney(item.quantity * price);
}

export function cartLineTotal(item: Pick<Item, 'quantity' | 'price' | 'cartPrice'>): number {
  return lineTotal(item, item.cartPrice ?? item.price);
}

export interface BudgetSummary {
  budget: number;
  spent: number; // receipts logged this week
  remaining: number; // budget - spent
  listTotal: number; // items still to buy
  unpricedCount: number;
  overUnder: number; // remaining - listTotal; negative = over budget (R3)
  isOver: boolean;
  cartTotal: number; // R19
  cartCount: number;
  leftAfterCart: number;
  projected: number; // leftAfterCart - rest of list
}

/** R2, R3, R19, R20 */
export function summarize(
  budget: number,
  items: Item[],
  trips: Trip[],
  currentWeekKey: string,
): BudgetSummary {
  const spent = roundMoney(trips.filter((t) => t.weekKey === currentWeekKey).reduce((s, t) => s + t.receiptTotal, 0));
  const remaining = roundMoney(budget - spent);
  const toBuy = items.filter((i) => !i.inCart);
  const cart = items.filter((i) => i.inCart);
  const listTotal = roundMoney(toBuy.reduce((s, i) => s + lineTotal(i), 0));
  const unpricedCount = toBuy.filter((i) => i.price == null).length;
  const cartTotal = roundMoney(cart.reduce((s, i) => s + cartLineTotal(i), 0));
  const leftAfterCart = roundMoney(remaining - cartTotal);
  const overUnder = roundMoney(remaining - listTotal - cartTotal);
  return {
    budget,
    spent,
    remaining,
    listTotal,
    unpricedCount,
    overUnder,
    isOver: overUnder < 0,
    cartTotal,
    cartCount: cart.length,
    leftAfterCart,
    projected: overUnder,
  };
}

/** R14: budget vs actual per week, newest first. */
export function weeklyHistory(trips: Trip[], budget: number) {
  const byWeek = new Map<string, number>();
  for (const t of trips) byWeek.set(t.weekKey, roundMoney((byWeek.get(t.weekKey) ?? 0) + t.receiptTotal));
  return [...byWeek.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([week, spent]) => ({ week, spent, budget, diff: roundMoney(budget - spent), underBudget: spent <= budget }));
}

export function formatMoney(n: number): string {
  const sign = n < 0 ? '-' : '';
  return `${sign}$${Math.abs(n).toFixed(2)}`;
}
