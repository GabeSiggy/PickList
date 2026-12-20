import { formatMoney } from '../lib/budget';
import { useHH } from './context';

/** R2/R3 on the list, R19 in the store. */
export function BudgetBar({ mode }: { mode: 'plan' | 'shop' }) {
  const { summary: s, household } = useHH();
  if (!household.weeklyBudget) {
    return <div className="budget-bar warn" data-testid="budget-bar">Set your weekly budget in Settings to see where you stand.</div>;
  }
  const used = mode === 'shop' ? s.spent + s.cartTotal : s.spent + s.cartTotal + s.listTotal;
  const pct = Math.min(100, Math.round((used / s.budget) * 100));
  return (
    <div className={`budget-bar ${s.isOver ? 'over' : ''}`} data-testid="budget-bar">
      <div className="budget-headline">
        {s.isOver ? (
          <strong data-testid="over-under">{formatMoney(-s.overUnder)} over budget</strong>
        ) : (
          <strong data-testid="over-under">{formatMoney(s.overUnder)} under budget</strong>
        )}
        {s.unpricedCount > 0 && <span className="muted"> · {s.unpricedCount} unpriced</span>}
      </div>
      <div className="meter" aria-hidden>
        <div className="meter-fill" style={{ width: `${pct}%` }} />
      </div>
      {mode === 'plan' ? (
        <div className="budget-grid">
          <span>Budget <b>{formatMoney(s.budget)}</b></span>
          <span>Spent <b>{formatMoney(s.spent)}</b></span>
          <span>Remaining <b>{formatMoney(s.remaining)}</b></span>
          <span>List <b data-testid="list-total">{formatMoney(s.listTotal + s.cartTotal)}</b></span>
        </div>
      ) : (
        <div className="budget-grid">
          <span>In cart <b data-testid="cart-total">{formatMoney(s.cartTotal)}</b> ({s.cartCount})</span>
          <span>Left after cart <b data-testid="left-after-cart">{formatMoney(s.leftAfterCart)}</b></span>
          <span>Still to get <b>{formatMoney(s.listTotal)}</b></span>
        </div>
      )}
    </div>
  );
}
