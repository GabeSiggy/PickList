import { useState } from 'react';
import { deleteTrip } from '../data/api';
import { formatMoney, weeklyHistory } from '../lib/budget';
import { useHH } from './context';
import { FinishTripSheet } from './FinishTripSheet';

/** R13 log receipts, R14 budget vs actual by week. */
export function ReceiptsScreen() {
  const { trips, household, fire, currentWeek } = useHH();
  const [logging, setLogging] = useState(false);
  const weeks = weeklyHistory(trips, household.weeklyBudget);
  const fmtWeek = (k: string) => new Date(`${k}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  return (
    <section>
      <button className="primary wide" onClick={() => setLogging(true)}>+ Log a receipt</button>
      <h3>Budget vs actual</h3>
      {weeks.length === 0 && <p className="empty">No receipts yet. Log one after each trip.</p>}
      <table className="history" data-testid="weekly-history">
        <tbody>
          {weeks.map((w) => (
            <tr key={w.week} className={w.underBudget ? 'under' : 'over'}>
              <td>Week of {fmtWeek(w.week)}{w.week === currentWeek ? ' (this week)' : ''}</td>
              <td>{formatMoney(w.spent)}</td>
              <td>{w.underBudget ? `${formatMoney(w.diff)} under` : `${formatMoney(-w.diff)} over`}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>Receipts</h3>
      <ul className="items">
        {trips.map((t) => (
          <li key={t.id} className="item-row">
            <span className="item-main static">
              <span className="item-name">{t.store}</span>
              <span className="item-sub">{new Date(t.date).toLocaleDateString()} · {t.itemCount} items · by {t.loggedByName}</span>
            </span>
            <span className="item-price">{formatMoney(t.receiptTotal)}</span>
            <button className="icon-btn" aria-label={`Delete receipt ${t.store}`} onClick={() => confirm('Delete this receipt?') && fire(deleteTrip(household.id, t.id))}>🗑</button>
          </li>
        ))}
      </ul>
      {logging && <FinishTripSheet withCart={false} onClose={() => setLogging(false)} />}
    </section>
  );
}
