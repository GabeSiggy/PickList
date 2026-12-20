import { useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  isSignInWithEmailLink,
  sendSignInLinkToEmail,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signInWithPopup,
} from 'firebase/auth';
import { auth, useEmulators } from '../data/firebase';

const EMAIL_KEY = 'gb.signInEmail';

/** Completes an emailed sign-in link if the page was opened from one. */
export async function completeEmailLink() {
  if (!isSignInWithEmailLink(auth, location.href)) return;
  let email = localStorage.getItem(EMAIL_KEY);
  if (!email) email = prompt('Confirm your email to finish signing in');
  if (!email) return;
  await signInWithEmailLink(auth, email, location.href);
  localStorage.removeItem(EMAIL_KEY);
  const url = new URL(location.href);
  const join = url.searchParams.get('join');
  history.replaceState(null, '', join ? `/?join=${join}` : '/');
}

/** R30: each person signs in with Google or an emailed link. */
export function SignIn() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    completeEmailLink().catch((e) => setError(e.message));
  }, []);

  const google = () => signInWithPopup(auth, new GoogleAuthProvider()).catch((e) => setError(e.message));
  const sendLink = async () => {
    setError(null);
    try {
      await sendSignInLinkToEmail(auth, email, { url: location.href, handleCodeInApp: true });
      localStorage.setItem(EMAIL_KEY, email);
      setSent(true);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  // Emulator only: password sign-in so automated tests can sign in two people.
  const testSignIn = async () => {
    try {
      await signInWithEmailAndPassword(auth, email, 'test-password');
    } catch {
      await createUserWithEmailAndPassword(auth, email, 'test-password');
    }
  };

  return (
    <main className="center">
      <h1>🛒 Grocery Bot</h1>
      <p className="muted">Plan the week's groceries and stay on budget, together.</p>
      <button className="primary wide" onClick={google}>Sign in with Google</button>
      <p className="muted">or</p>
      {sent ? (
        <p>Check {email} for a sign-in link. Open it on this phone.</p>
      ) : (
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            void sendLink();
          }}
        >
          <input type="email" required aria-label="Email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button type="submit" className="wide">Email me a sign-in link</button>
          {useEmulators && <button type="button" className="wide" onClick={testSignIn}>Test sign-in (emulator)</button>}
        </form>
      )}
      {error && <p className="error">{error}</p>}
    </main>
  );
}
