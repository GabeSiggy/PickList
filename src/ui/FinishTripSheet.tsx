import { useState } from 'react';
import { finishTrip } from '../data/api';
import { formatMoney } from '../lib/budget';
import { parsePrice } from '../lib/items';
import { useHH } from './context';
import { Sheet } from './Sheet';

/** R13: log the receipt total per store. Cart items move to "buy again" history. */
export function FinishTripSheet({ onClose, withCart }: { onClose: () => void; withCart: boolean }) {
  const { actor, household, items, summary, store, currentWeek, fire, toast } = useHH();
  const cartItems = withCart ? items.filter((i) => i.inCart) : [];
  const [storeName, setStoreName] = useState(store);
  const [text, setText] = useState(withCart && summary.cartTotal > 0 ? summary.cartTotal.toFixed(2) : '');
  const total = parsePrice(text);

  return (
    <Sheet title={withCart ? 'Finish trip' : 'Log a receipt'} onClose={onClose}>
      {withCart && <p className="muted">{cartItems.length} items in the cart, estimated {formatMoney(summary.cartTotal)}. Type the total from your receipt.</p>}
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (total == null || !storeName) return;
          fire(finishTrip(actor, household.id, { store: storeName, receiptTotal: total, weekKey: currentWeek, cartItems }));
          toast(`Logged ${formatMoney(total)} at ${storeName}`);
          onClose();
        }}
      >
        <label>
          Store
          <select value={storeName} onChange={(e) => setStoreName(e.target.value)}>
            {household.stores.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>
          Receipt total
          <input autoFocus inputMode="decimal" aria-label="Receipt total" value={text} onChange={(e) => setText(e.target.value)} placeholder="0.00" />
        </label>
        {text && total == null && <p className="error">Type an amount like 84.37</p>}
        <button className="primary" type="submit" disabled={total == null}>Log receipt</button>
      </form>
    </Sheet>
  );
}
