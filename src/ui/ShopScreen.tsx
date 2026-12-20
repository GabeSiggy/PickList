import { useState } from 'react';
import type { Item } from '../lib/types';
import { BudgetBar } from './BudgetBar';
import { useHH } from './context';
import { FinishTripSheet } from './FinishTripSheet';
import { ItemEditor } from './ItemEditor';
import { ItemRow } from './ItemRow';
import { PriceSheet } from './PriceSheet';
import { ScanSheet } from './ScanSheet';

/** In the store: R19, R20, R22. */
export function ShopScreen() {
  const { items, household, store, setStore } = useHH();
  const [pricing, setPricing] = useState<{ item: Item; source: 'scan' | 'manual' } | null>(null);
  const [scanning, setScanning] = useState(false);
  const [adding, setAdding] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const toGet = items.filter((i) => !i.inCart);
  const cart = items.filter((i) => i.inCart);

  return (
    <section>
      <label className="store-pick">
        Shopping at
        <select value={store} onChange={(e) => setStore(e.target.value)} aria-label="Store">
          {household.stores.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      <BudgetBar mode="shop" />
      <div className="row">
        <button className="primary grow scan-btn" onClick={() => setScanning(true)}>Scan barcode</button>
        <button className="grow" onClick={() => setAdding(true)}>+ Add item</button>
      </div>

      <h3>To get ({toGet.length})</h3>
      {toGet.length === 0 && <p className="empty">Everything's in the cart.</p>}
      <ul className="items">
        {toGet.map((i) => <ItemRow key={i.id} item={i} onClick={() => setPricing({ item: i, source: 'manual' })} />)}
      </ul>

      {cart.length > 0 && (
        <>
          <h3>In the cart ({cart.length})</h3>
          <ul className="items">
            {cart.map((i) => <ItemRow key={i.id} item={i} onClick={() => setPricing({ item: i, source: 'manual' })} />)}
          </ul>
          <button className="primary wide" onClick={() => setFinishing(true)}>Finish trip and log receipt</button>
        </>
      )}

      {scanning && (
        <ScanSheet
          onClose={() => setScanning(false)}
          onItem={(item) => {
            setScanning(false);
            setPricing({ item, source: 'scan' });
          }}
        />
      )}
      {pricing && <PriceSheet item={items.find((i) => i.id === pricing.item.id) ?? pricing.item} source={pricing.source} onClose={() => setPricing(null)} />}
      {adding && <ItemEditor onClose={() => setAdding(false)} />}
      {finishing && <FinishTripSheet withCart onClose={() => setFinishing(false)} />}
    </section>
  );
}
