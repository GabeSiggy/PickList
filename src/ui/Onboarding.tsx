import { useState } from 'react';
import { signOut } from 'firebase/auth';
import { createHousehold, joinHousehold, type Actor } from '../data/api';
import { auth } from '../data/firebase';

/** R30: create the household, or join one from an invite link. */
export function Onboarding({ actor, joinCode, onDone }: { actor: Actor; joinCode: string | null; onDone: () => void }) {
  const [name, setName] = useState(`${actor.name.split(' ').slice(-1)[0] || 'Our'} household`);
  const [code, setCode] = useState(joinCode ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      history.replaceState(null, '', '/');
      onDone();
    } catch (e) {
      setError((e as Error).message.includes('permission') ? 'That invite link is not valid. Ask for a new one.' : (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="center form">
      <h1>Welcome, {actor.name.split(' ')[0]}</h1>
      {joinCode ? (
        <>
          <p>You've been invited to share a household's grocery list and budget.</p>
          <button className="primary wide" disabled={busy} onClick={() => run(() => joinHousehold(actor, code))}>Join household</button>
        </>
      ) : (
        <>
          <h3>Start a household</h3>
          <input aria-label="Household name" value={name} onChange={(e) => setName(e.target.value)} />
          <button className="primary wide" disabled={busy || !name.trim()} onClick={() => run(() => createHousehold(actor, name.trim()))}>Create household</button>
          <h3>Or join one</h3>
          <div className="row">
            <input className="grow" aria-label="Invite code" placeholder="Invite code" value={code} onChange={(e) => setCode(e.target.value)} />
            <button disabled={busy || !code.trim()} onClick={() => run(() => joinHousehold(actor, code))}>Join</button>
          </div>
        </>
      )}
      {error && <p className="error">{error}</p>}
      <button className="link" onClick={() => signOut(auth)}>Sign out</button>
    </main>
  );
}
