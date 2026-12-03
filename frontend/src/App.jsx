import React, { useCallback, useEffect, useState } from 'react';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import LessonPage from './pages/LessonPage.jsx';
import CompletionPage from './pages/CompletionPage.jsx';
import { ApiError, checkHealth, getCurrentUser } from './services/api.js';

function BackendStatus() {
  const [status, setStatus] = useState('لم يتم الفحص بعد');
  async function testConnection() {
    setStatus('جارٍ الفحص…');
    try { await checkHealth(); setStatus('الخادم يعمل.'); }
    catch { setStatus('تعذّر الاتصال بالخادم.'); }
  }
  return <main className="health-page" lang="ar" dir="rtl"><div className="health-card">
    <span className="health-eyebrow">أدوات المطوّر</span><h1>سند</h1><p>منصة تعلّم الذكاء الاصطناعي.</p>
    <button onClick={testConnection}>اختبار اتصال الخادم</button><p role="status" aria-live="polite">{status}</p>
  </div></main>;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [bootstrapError, setBootstrapError] = useState('');
  const [route, setRoute] = useState(() => window.location.hash.slice(1) || 'dashboard');
  const navigate = useCallback((destination) => { window.location.hash = destination; }, []);
  useEffect(() => {
    const update = () => { setRoute(window.location.hash.slice(1) || 'dashboard'); window.scrollTo(0, 0); };
    const expire = () => { setUser(null); setBootstrapError('انتهت الجلسة. يرجى تسجيل الدخول مجددًا.'); navigate('login'); };
    window.addEventListener('hashchange', update);
    window.addEventListener('session-expired', expire);
    return () => { window.removeEventListener('hashchange', update); window.removeEventListener('session-expired', expire); };
  }, [navigate]);

  const restoreSession = useCallback(async () => {
    setBootstrapError('');
    try { setUser(await getCurrentUser()); }
    catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) setBootstrapError(error.message);
      setUser(null);
    } finally { setSessionChecked(true); }
  }, []);

  useEffect(() => { restoreSession(); }, [restoreSession]);
  useEffect(() => {
    const target = document.querySelector('main h1, main');
    if (target) { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
  }, [route, user, sessionChecked]);

  if (!sessionChecked) return <main className="session-loading" lang="ar" dir="rtl" role="status">جارٍ التحقق من الجلسة…</main>;

  const lessonMatch = /^lessons\/([1-3])$/.exec(route);
  return <>
    {route === 'health' ? <BackendStatus /> : user
      ? lessonMatch
        ? <LessonPage key={lessonMatch[1]} lessonId={lessonMatch[1]} navigate={navigate} />
        : route === 'complete' ? <CompletionPage navigate={navigate} />
          : <DashboardPage user={user} onLogout={() => { setUser(null); navigate('login'); }} onOpenLesson={id => navigate(`lessons/${id}`)} onOpenCompletion={() => navigate('complete')} />
      : <LoginPage onAuthenticated={(authenticatedUser) => { setUser(authenticatedUser); setBootstrapError(''); if (!lessonMatch && route !== 'complete') navigate('dashboard'); }} bootstrapError={bootstrapError} onRetryBootstrap={restoreSession} />}
    <button className="utility-link" type="button" onClick={() => navigate(route === 'health' ? 'dashboard' : 'health')}>
      {route === 'health' ? 'العودة إلى سند' : 'فحص الخادم'}
    </button>
  </>;
}
