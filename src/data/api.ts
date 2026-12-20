import {

  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { historyKey, newInviteCode } from '../lib/items';
import type { HistoryEntry, Household, Item, PriceSource, Product } from '../lib/types';

export interface Actor {
  uid: string;
  name: string;
}

const hh = (hid: string) => doc(db, 'households', hid);
const sub = (hid: string, name: string) => collection(db, 'households', hid, name);

export const DEFAULT_STORES = ['Walmart', "Sam's Club"];

// ---------- Household (R1, R30) ----------

export async function createHousehold(actor: Actor, name: string): Promise<string> {
  const ref = doc(collection(db, 'households'));
  const data: Omit<Household, 'id'> = {
    name,
    members: [actor.uid],
    memberNames: { [actor.uid]: actor.name },
    weeklyBudget: 0,
    weekStartDay: 0,
    stores: DEFAULT_STORES,
    createdBy: actor.uid,
  };
  await setDoc(ref, data);
  await setDoc(doc(db, 'users', actor.uid), { householdId: ref.id, name: actor.name });
  return ref.id;
}

export async function createInvite(actor: Actor, hid: string): Promise<string> {
  const code = newInviteCode();
  await setDoc(doc(db, 'invites', code), { householdId: hid, createdBy: actor.uid, createdAt: Date.now() });
  return code;
}

export async function joinHousehold(actor: Actor, code: string): Promise<string> {
  const invite = await getDoc(doc(db, 'invites', code.trim().toUpperCase()));
  if (!invite.exists()) throw new Error('That invite link is not valid. Ask for a new one.');
  const hid = invite.data().householdId as string;
  await updateDoc(hh(hid), {
    members: arrayUnion(actor.uid),
    [`memberNames.${actor.uid}`]: actor.name,
    joinCode: invite.id,
  });
  await setDoc(doc(db, 'users', actor.uid), { householdId: hid, name: actor.name });
  return hid;
}

export function updateHousehold(hid: string, patch: Partial<Pick<Household, 'name' | 'weeklyBudget' | 'weekStartDay' | 'stores'>>) {
  return updateDoc(hh(hid), patch);
}

// ---------- Items (R4, R5, R6, R22) ----------

export type NewItem = Pick<Item, 'name' | 'quantity' | 'unit' | 'brand' | 'essential'> & Partial<Item>;

export function addItem(actor: Actor, hid: string, item: NewItem, history?: HistoryEntry) {
  const ref = doc(sub(hid, 'items'));
  const data: Omit<Item, 'id'> = {
    store: '',
    price: history?.lastPrice ?? null,
    priceSource: history?.lastPrice != null ? 'receipt' : null,
    priceAt: history?.lastPrice != null ? history.lastBoughtAt : null,
    priceStore: history?.lastStore ?? null,
    barcode: history?.barcode ?? null,
    inCart: false,
    cartPrice: null,
    ...item,
    updatedBy: actor.uid,
    updatedAt: Date.now(),
  };
  return { id: ref.id, done: setDoc(ref, data) };
}

export function readdFromHistory(actor: Actor, hid: string, h: HistoryEntry) {
  return addItem(actor, hid, { name: h.name, quantity: h.quantity, unit: h.unit, brand: h.brand, essential: h.essential }, h);
}

export function updateItem(actor: Actor, hid: string, id: string, patch: Partial<Omit<Item, 'id'>>) {
  return updateDoc(doc(sub(hid, 'items'), id), { ...patch, updatedBy: actor.uid, updatedAt: Date.now() });
}

export function deleteItem(hid: string, id: string) {
  return deleteDoc(doc(sub(hid, 'items'), id));
}

// ---------- Prices (R15, R18, R20) ----------

/** Records a price seen in the store (or typed) and applies it to the item. */
export function recordPrice(
  actor: Actor,
  hid: string,
  item: Pick<Item, 'id' | 'name' | 'barcode'>,
  price: number,
  store: string,
  source: PriceSource,
  opts: { putInCart?: boolean } = {},
) {
  const now = Date.now();
  const batch = writeBatch(db);
  batch.set(doc(sub(hid, 'prices')), {
    productKey: item.barcode ?? historyKey(item.name),
    name: item.name,
    store,
    price,
    source,
    capturedAt: now,
    capturedBy: actor.uid,
  });
  const patch: Partial<Item> = { price, priceSource: source, priceAt: now, priceStore: store, updatedBy: actor.uid, updatedAt: now };
  if (opts.putInCart) Object.assign(patch, { inCart: true, cartPrice: price });
  batch.update(doc(sub(hid, 'items'), item.id), patch);
  return batch.commit();
}

export function setInCart(actor: Actor, hid: string, id: string, inCart: boolean) {
  return updateItem(actor, hid, id, inCart ? { inCart } : { inCart, cartPrice: null });
}

// ---------- Products (R16) ----------

export async function getProduct(hid: string, barcode: string): Promise<Product | null> {
  const snap = await getDoc(doc(sub(hid, 'products'), barcode)).catch(() => null);
  return snap?.exists() ? (snap.data() as Product) : null;
}

export function saveProduct(hid: string, product: Product) {
  return setDoc(doc(sub(hid, 'products'), product.barcode), product);
}

// ---------- Trips and receipts (R13, R14) ----------

/** Logs a receipt. Items in the cart move to history and off the list. */
export function finishTrip(
  actor: Actor,
  hid: string,
  opts: { store: string; receiptTotal: number; weekKey: string; cartItems: Item[] },
) {
  const now = Date.now();
  const batch = writeBatch(db);
  batch.set(doc(sub(hid, 'trips')), {
    weekKey: opts.weekKey,
    date: now,
    store: opts.store,
    receiptTotal: opts.receiptTotal,
    itemCount: opts.cartItems.length,
    loggedBy: actor.uid,
    loggedByName: actor.name,
  });
  for (const item of opts.cartItems) {
    batch.set(
      doc(sub(hid, 'history'), historyKey(item.name)),
      {
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        brand: item.brand,
        essential: item.essential,
        timesBought: increment(1),
        lastBoughtAt: now,
        lastPrice: item.cartPrice ?? item.price,
        lastStore: opts.store,
        barcode: item.barcode,
      },
      { merge: true },
    );
    batch.delete(doc(sub(hid, 'items'), item.id));
  }
  return batch.commit();
}

export function deleteTrip(hid: string, id: string) {
  return deleteDoc(doc(sub(hid, 'trips'), id));
}

