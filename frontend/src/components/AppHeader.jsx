import React, { useState } from 'react';
import './AppHeader.css';
import logo from '../assets/sanad-logo.png';

export default function AppHeader({ route, onLogout, isAdmin = false }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const activeRoute = ['dashboard', 'complete'].includes(route) || route.startsWith('lessons/')
    ? 'dashboard' : route === 'admin' ? 'admin' : route === 'chat' ? 'chat' : 'home';

  async function signOut() {
    setBusy(true);
    setError('');
    try { await onLogout(); }
    catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  }

  return <header className="app-header" lang="ar" dir="rtl">
    <a className="app-brand" href="#home" aria-label="سند، الصفحة الرئيسية"><img src={logo} alt="سند" width="96" height="47" /></a>
    <nav aria-label="التنقّل الرئيسي">
      {[['home', 'الرئيسية'], ['dashboard', 'الدروس والتقدّم'], ['chat', 'المحادثة']].map(([destination, label]) =>
        <a key={destination} href={`#${destination}`} aria-current={activeRoute === destination ? 'page' : undefined}>{label}</a>)}
      {isAdmin && <a href="#admin" aria-current={route === 'admin' ? 'page' : undefined}>الإدارة</a>}
    </nav>
    <button type="button" onClick={signOut} disabled={busy}>{busy ? 'جارٍ الخروج…' : 'تسجيل الخروج'}</button>
    {error && <p role="alert">{error}</p>}
  </header>;
}
