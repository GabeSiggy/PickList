import { useEffect, useRef, useState } from 'react';
import { addItem, getProduct, saveProduct, updateItem } from '../data/api';
import { normalizeBarcode } from '../lib/items';
import type { Item } from '../lib/types';
import { useHH } from './context';
import { Sheet } from './Sheet';

interface DetectedBarcode { rawValue: string }
interface BarcodeDetectorLike { detect(source: CanvasImageSource): Promise<DetectedBarcode[]> }
declare global {
  interface Window {
    BarcodeDetector?: new (opts?: { formats: string[] }) => BarcodeDetectorLike;
  }
}

const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'];

/** R15/R16: scan a barcode, then hand off to the price pad. */
export function ScanSheet({ onClose, onItem }: { onClose: () => void; onItem: (item: Item) => void }) {
  const { items, actor, household, fire } = useHH();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [code, setCode] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [camError, setCamError] = useState<string | null>(window.BarcodeDetector ? null : 'This browser has no built-in barcode reader. Type the number under the barcode instead.');
  const [newName, setNewName] = useState('');
  const [newSize, setNewSize] = useState('');
  const handled = useRef(false);

  const handleCode = async (raw: string) => {
    const bc = normalizeBarcode(raw);
    if (!bc || handled.current) return;
    handled.current = true;
    navigator.vibrate?.(40);
    const onList = items.find((i) => i.barcode === bc);
    if (onList) return onItem(onList);
    const product = await getProduct(household.id, bc);
    if (product) return onItem(createItem(product.name, product.size, bc));
    setCode(bc); // unknown: ask once (R16)
  };

  const createItem = (name: string, size: string, bc: string): Item => {
    const { id, done } = addItem(actor, household.id, { name, quantity: 1, unit: size || 'each', brand: '', essential: true, barcode: bc });
    fire(done);
    return { id, name, quantity: 1, unit: size || 'each', brand: '', essential: true, store: '', price: null, priceSource: null, priceAt: null, priceStore: null, barcode: bc, inCart: false, cartPrice: null };
  };

  useEffect(() => {
    if (!window.BarcodeDetector || code) return;
    let stream: MediaStream | null = null;
    let timer = 0;
    let stopped = false;
    const detector = new window.BarcodeDetector({ formats: FORMATS });
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
        if (stopped) return stream.getTracks().forEach((t) => t.stop());
        const video = videoRef.current!;
        video.srcObject = stream;
        await video.play();
        const tick = async () => {
          if (stopped) return;
          try {
            const found = await detector.detect(video);
            if (found[0]?.rawValue) return void handleCode(found[0].rawValue);
          } catch { /* frame not ready */ }
          timer = window.setTimeout(tick, 120);
        };
        tick();
      } catch (e) {
        setCamError(`Camera unavailable (${(e as Error).message}). Type the barcode number instead.`);
      }
    })();
    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  if (code) {
    const unlinked = items.filter((i) => !i.barcode && !i.inCart);
    const link = (item: Item) => {
      fire(saveProduct(household.id, { barcode: code, name: item.name, size: item.unit }));
      fire(updateItem(actor, household.id, item.id, { barcode: code }));
      onItem({ ...item, barcode: code });
    };
    return (
      <Sheet title="New barcode" onClose={onClose}>
        <p className="muted">First time scanning {code}. Tell me what it is once and I'll remember it.</p>
        {unlinked.length > 0 && (
          <>
            <h3>Is it on your list?</h3>
            <div className="chips">
              {unlinked.map((i) => (
                <button key={i.id} className="chip" onClick={() => link(i)}>{i.name}</button>
              ))}
            </div>
          </>
        )}
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            const name = newName.trim();
            if (!name) return;
            fire(saveProduct(household.id, { barcode: code, name, size: newSize.trim() }));
            onItem(createItem(name, newSize.trim(), code));
          }}
        >
          <h3>Or add it as a new item</h3>
          <label>Name<input autoFocus={unlinked.length === 0} value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Great Value 2% milk" /></label>
          <label>Size<input value={newSize} onChange={(e) => setNewSize(e.target.value)} placeholder="1 gal" /></label>
          <button className="primary" type="submit">Next: price</button>
        </form>
      </Sheet>
    );
  }

  return (
    <Sheet title="Scan barcode" onClose={onClose}>
      {!camError && <video ref={videoRef} className="scanner" playsInline muted />}
      {camError && <p className="muted">{camError}</p>}
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          handled.current = false;
          if (!normalizeBarcode(typed)) return;
          void handleCode(typed);
        }}
      >
        <input className="grow" inputMode="numeric" aria-label="Barcode number" placeholder="Or type the barcode number" value={typed} onChange={(e) => setTyped(e.target.value)} />
        <button type="submit">Go</button>
      </form>
    </Sheet>
  );
}
