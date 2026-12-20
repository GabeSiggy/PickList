import { useState } from 'react';
import { addItem, deleteItem, recordPrice, updateItem } from '../data/api';
import { historyKey, parsePrice, parseQuantity } from '../lib/items';
import type { Item } from '../lib/types';
import { useHH } from './context';
import { Sheet } from './Sheet';

/** R4: add or edit an item. Typing a price at home records a manual price (R15 source=manual). */
export function ItemEditor({ item, onClose, initialName = '' }: { item?: Item; onClose: () => void; initialName?: string }) {
  const { actor, household, history, store, fire } = useHH();
  const [name, setName] = useState(item?.name ?? initialName);
  const [qty, setQty] = useState(String(item?.quantity ?? 1));
  const [unit, setUnit] = useState(item?.unit ?? 'each');
  const [brand, setBrand] = useState(item?.brand ?? '');
  const [essential, setEssential] = useState(item?.essential ?? true);
  const [priceText, setPriceText] = useState(item?.price != null ? item.price.toFixed(2) : '');
  const price = priceText.trim() ? parsePrice(priceText) : null;
  const priceInvalid = priceText.trim() !== '' && price == null;

  const submit = () => {
    const clean = name.trim();
    if (!clean || priceInvalid) return;
    const fields = { name: clean, quantity: parseQuantity(qty), unit: unit.trim(), brand: brand.trim(), essential };
    if (item) {
      fire(updateItem(actor, household.id, item.id, fields));
      if (price != null && price !== item.price) fire(recordPrice(actor, household.id, { ...item, name: clean }, price, store, 'manual'));
    } else {
      const past = history.find((h) => h.id === historyKey(clean));
      const { id, done } = addItem(actor, household.id, fields, past);
      fire(done);
      if (price != null) fire(recordPrice(actor, household.id, { id, name: clean, barcode: past?.barcode ?? null }, price, store, 'manual'));
    }
    onClose();
  };

  return (
    <Sheet title={item ? 'Edit item' : 'Add item'} onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label>
          Item
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Whole milk" required list="history-names" />
          <datalist id="history-names">
            {history.map((h) => (
              <option key={h.id} value={h.name} />
            ))}
          </datalist>
        </label>
        <div className="row">
          <label className="grow">
            Quantity
            <input inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} />
          </label>
          <label className="grow">
            Unit
            <input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="each, lb, gal, box" />
          </label>
        </div>
        <label>
          Brand preference
          <input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Any" />
        </label>
        <label>
          Price for one {unit || 'unit'} (optional)
          <input inputMode="decimal" aria-label="Price" value={priceText} onChange={(e) => setPriceText(e.target.value)} placeholder="3.49" />
        </label>
        {priceInvalid && <p className="error">Type a price like 3.49</p>}
        <div className="segmented" role="group" aria-label="Essential or optional">
          <button type="button" className={essential ? 'on' : ''} onClick={() => setEssential(true)}>Essential</button>
          <button type="button" className={!essential ? 'on' : ''} onClick={() => setEssential(false)}>Optional</button>
        </div>
        <div className="row">
          <button type="submit" className="primary">{item ? 'Save' : 'Add to list'}</button>
          {item && (
            <button
              type="button"
              className="danger"
              onClick={() => {
                fire(deleteItem(household.id, item.id));
                onClose();
              }}
            >
              Remove
            </button>
          )}
        </div>
      </form>
    </Sheet>
  );
}
