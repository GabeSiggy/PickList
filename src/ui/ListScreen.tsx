import { useState } from 'react';
import { readdFromHistory } from '../data/api';
import { historyKey } from '../lib/items';
import type { Item } from '../lib/types';
import { BudgetBar } from './BudgetBar';
import { useHH } from './context';
import { ItemEditor } from './ItemEditor';
import { ItemRow } from './ItemRow';

/** Plan at home: R2–R6. */
export function ListScreen() {
  const { items, history, actor, household, fire } = useHH();
  const [editing, setEditing] = useState<Item | 'new' | null>(null);
  const onList = new Set(items.map((i) => historyKey(i.name)));
  const suggestions = history.filter((h) => !onList.has(h.id)).slice(0, 12);
  const essentials = items.filter((i) => i.essential);
  const optionals = items.filter((i) => !i.essential);

  return (
    <section>
      <BudgetBar mode="plan" />
      <button className="primary wide" onClick={() => setEditing('new')}>+ Add item</button>

      {suggestions.length > 0 && (
        <div className="chips" aria-label="Buy again">
          <span className="muted">Buy again:</span>
          {suggestions.map((h) => (
            <button key={h.id} className="chip" onClick={() => fire(readdFromHistory(actor, household.id, h).done)}>
              + {h.name}
            </button>
          ))}
        </div>
      )}

      {items.length === 0 && <p className="empty">The list is empty. Add what you need this week.</p>}
      {essentials.length > 0 && (
        <>
          <h3>Essentials</h3>
          <ul className="items">{essentials.map((i) => <ItemRow key={i.id} item={i} onClick={() => setEditing(i)} />)}</ul>
        </>
      )}
      {optionals.length > 0 && (
        <>
          <h3>Optional</h3>
          <ul className="items">{optionals.map((i) => <ItemRow key={i.id} item={i} onClick={() => setEditing(i)} />)}</ul>
        </>
      )}
      {editing && <ItemEditor item={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </section>
  );
}
