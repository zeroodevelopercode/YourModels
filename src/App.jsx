import React, { useEffect, useState } from 'react';
import Dashboard from './Dashboard.jsx';
import { supabase } from './supabase.js';

function DiscordIcon() {
  return <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M19.7 5.3a18.6 18.6 0 0 0-4.6-1.4l-.6 1.2a17 17 0 0 0-5 0l-.6-1.2a18.6 18.6 0 0 0-4.6 1.4C1.4 9.6.6 13.8 1 17.9a19 19 0 0 0 5.7 2.9l1.2-1.9-1.8-.9.4-.3a13.8 13.8 0 0 0 11 0l.4.3-1.8.9 1.2 1.9a19 19 0 0 0 5.7-2.9c.5-4.8-.8-9-3.3-12.6ZM8.6 15.3c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2Zm6.8 0c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2Z"/></svg>;
}

export default function App() {
  const [session, setSession] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setError(error.message);
      setSession(data.session);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);
  async function signIn() {
    setBusy(true);
    setError('');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'discord',
      options: { redirectTo: window.location.origin }
    });
    if (error) { setError(error.message); setBusy(false); }
  }
  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) setError(error.message);
  }
  if (session) return <Dashboard />;
  return <main className="app">
    <section className="welcome" aria-label="Welcome">
      <h1><span>Welcome sir</span></h1>
    </section>
    <div className="auth-area">
      {error && <p role="alert" className="error">{error}</p>}
      {session ? <button className="discord-button" onClick={signOut}>Sign out</button> :
        <button className="discord-button" onClick={signIn} disabled={busy}><DiscordIcon/>{busy ? 'Connecting…' : 'Continue with Discord'}</button>}
    </div>
  </main>;
}
