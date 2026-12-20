import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, doc, onSnapshot, orderBy, query, type QueryConstraint } from 'firebase/firestore';
import { auth, db } from './firebase';

export function useAuthUser() {
  const [state, setState] = useState<{ user: User | null; loading: boolean }>({ user: auth.currentUser, loading: true });
  useEffect(() => onAuthStateChanged(auth, (user) => setState({ user, loading: false })), []);
  return state;
}

export function useDoc<T>(path: string | null) {
  const [state, setState] = useState<{ data: (T & { id: string }) | null; loading: boolean; error?: Error }>({ data: null, loading: !!path });
  useEffect(() => {
    if (!path) {
      setState({ data: null, loading: false });
      return;
    }
    setState((s) => ({ ...s, loading: true }));
    return onSnapshot(
      doc(db, path),
      (snap) => setState({ data: snap.exists() ? ({ id: snap.id, ...snap.data() } as T & { id: string }) : null, loading: false }),
      (error) => setState({ data: null, loading: false, error }),
    );
  }, [path]);
  return state;
}

export function useCollection<T>(path: string | null, order?: string, dir: 'asc' | 'desc' = 'asc') {
  const [items, setItems] = useState<(T & { id: string })[]>([]);
  useEffect(() => {
    if (!path) return;
    const constraints: QueryConstraint[] = order ? [orderBy(order, dir)] : [];
    return onSnapshot(
      query(collection(db, path), ...constraints),
      (snap) => setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T & { id: string })),
      (err) => console.error('subscription failed', path, err),
    );
  }, [path, order, dir]);
  return items;
}
