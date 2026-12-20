import { useState } from 'react';
import { recordPrice, setInCart } from '../data/api';
import { formatMoney } from '../lib/budget';
import { parsePrice } from '../lib/items';
import type { Item } from '../lib/types';
import { useHH } from './context';
import { Sheet } from './Sheet';

/** R15/R20: one step to confirm or correct the shelf price. Enter = add to cart. */
export function PriceSheet({ item, source, onClose }: { item: Item; source: 'scan' | 'manual'; onClose: () => void }) {
  const { actor, household, store, fire, toast } = useHH();
  const planned = item.cartPrice ?? item.price;
  const [text, setText] = useState(planned != null ? planned.toFixed(2) : '');
  const price = parsePrice(text);

  const save = (putInCart: boolean) => {
    if (price == null) return;
    fire(recordPrice(actor, household.id, item, price, store, source, { putInCart }));
    if (planned != null && price !== planned) toast(`${item.name}: ${formatMoney(planned)} → ${formatMoney(price)}`);
    onClose();
  };

  return (
    <Sheet title={item.name} onClose={onClose}>
      <p className="muted">
        {item.quantity} {item.unit} · price for one {item.unit || 'item'} at {store || 'this store'}
        {planned != null && <> · planned {formatMoney(planned)}</>}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(true);
        }}
      >
        <label className="price-input">
          <span>$</span>
          <input
            autoFocus
            inputMode="decimal"
            enterKeyHint="done"
            aria-label="Shelf price"
            value={text}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        {text && price == null && <p className="error">Type a price like 3.49</p>}
        <div className="row">
          <button type="submit" className="primary" disabled={price == null}>
            {item.inCart ? 'Update cart price' : 'Add to cart'}
          </button>
          <button type="button" disabled={price == null} onClick={() => save(false)}>
            Save price only
          </button>
        </div>
        {item.inCart && (
          <button
            type="button"
            className="link"
            onClick={() => {
              fire(setInCart(actor, household.id, item.id, false));
              onClose();
            }}
          >
            Take out of cart
          </button>
        )}
      </form>
    </Sheet>
  );
}
