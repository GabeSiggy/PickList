import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Actor } from '../data/api';
import { useCollection } from '../data/hooks';
import { summarize, weekKey, type BudgetSummary } from '../lib/budget';
import type { HistoryEntry, Household, Item, Trip } from '../lib/types';

interface Ctx {
  actor: Actor;
  household: Household;
  items: Item[];
  trips: Trip[];
  history: HistoryEntry[];
  currentWeek: string;
  summary: BudgetSummary;
  store: string;
  setStore: (s: string) => void;
  /** Fire-and-forget a write: offline writes resolve only after sync, so never block the UI on them. */
  fire: (p: Promise<unknown>) => void;
  toast: (msg: string) => void;
  toastMsg: string | null;
}

const HouseholdCtx = createContext<Ctx | null>(null);

export function useHH(): Ctx {
  const c = useContext(HouseholdCtx);
  if (!c) throw new Error('useHH outside provider');
  return c;
}

export function HouseholdProvider({ actor, household, children }: { actor: Actor; household: Household; children: ReactNode }) {
  const base = `households/${household.id}`;
  const items = useCollection<Item>(`${base}/items`, 'name');
  const trips = useCollection<Trip>(`${base}/trips`, 'date', 'desc');
  const history = useCollection<HistoryEntry>(`${base}/history`, 'timesBought', 'desc');
  const [store, setStoreState] = useState(() => localStorage.getItem('gb.store') || household.stores[0] || '');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const setStore = useCallback((s: string) => {
    localStorage.setItem('gb.store', s);
    setStoreState(s);
  }, []);
  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((m) => (m === msg ? null : m)), 3500);
  }, []);
  const fire = useCallback(
    (p: Promise<unknown>) => {
      p.catch((e: Error) => {
        console.error(e);
        toast(`Couldn't save: ${e.message}`);
      });
    },
    [toast],
  );

  const currentWeek = weekKey(new Date(), household.weekStartDay ?? 0);
  const summary = useMemo(
    () => summarize(household.weeklyBudget ?? 0, items, trips, currentWeek),
    [household.weeklyBudget, items, trips, currentWeek],
  );
  const validStore = household.stores.includes(store) ? store : household.stores[0] || '';

  return (
    <HouseholdCtx.Provider
      value={{ actor, household, items, trips, history, currentWeek, summary, store: validStore, setStore, fire, toast, toastMsg }}
    >
      {children}
    </HouseholdCtx.Provider>
  );
}
