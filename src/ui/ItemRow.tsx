import { formatMoney, lineTotal, cartLineTotal, priceStatus } from '../lib/budget';
import type { Item } from '../lib/types';

export function PriceBadge({ item }: { item: Item }) {
  const status = priceStatus(item.priceSource, item.priceAt, item.price, Date.now());
  const label = status === 'live' ? 'checked' : status === 'estimate' ? 'estimate' : 'no price';
  const where = item.priceStore ? ` · ${item.priceStore}` : '';
  return <span className={`badge ${status}`} title={item.priceAt ? new Date(item.priceAt).toLocaleString() : ''}>{label}{status !== 'unpriced' ? where : ''}</span>;
}

export function ItemRow({ item, onClick, right }: { item: Item; onClick: () => void; right?: React.ReactNode }) {
  const total = item.inCart ? cartLineTotal(item) : lineTotal(item);
  const changed = item.inCart && item.cartPrice != null && item.price != null && item.cartPrice !== item.price;
  return (
    <li className={`item-row ${item.inCart ? 'in-cart' : ''}`} data-testid="item-row">
      <button className="item-main" onClick={onClick}>
        <span className="item-name">
          {item.name}
          {!item.essential && <span className="badge optional">optional</span>}
        </span>
        <span className="item-sub">
          {item.quantity} {item.unit}
          {item.brand ? ` · ${item.brand}` : ''} · <PriceBadge item={item} />
        </span>
      </button>
      <span className="item-price">
        {item.price == null && !item.inCart ? '—' : formatMoney(total)}
        {changed && <small className="muted"> was {formatMoney(lineTotal(item))}</small>}
      </span>
      {right}
    </li>
  );
}
