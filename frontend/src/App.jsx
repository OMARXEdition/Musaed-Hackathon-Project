import React, { useCallback, useEffect, useState } from 'react';
import HomePage from './pages/HomePage.jsx';
import ChatPage from './pages/ChatPage.jsx';
import AppHeader from './components/AppHeader.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import LessonPage from './pages/LessonPage.jsx';
import CompletionPage from './pages/CompletionPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import { ApiError, checkHealth, getCurrentUser, getAdminDashboard, logoutUser } from './services/api.js';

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
  const [adminUserId, setAdminUserId] = useState(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [bootstrapError, setBootstrapError] = useState('');
  const [route, setRoute] = useState(() => window.location.hash.slice(1) || (/^\/chat\/?$/.test(window.location.pathname) ? 'chat' : 'home'));
  const navigate = useCallback((destination) => { window.location.hash = destination; }, []);
  useEffect(() => {
    const update = () => {
      const destination = window.location.hash.slice(1) || (/^\/chat\/?$/.test(window.location.pathname) ? 'chat' : 'home');
      setRoute(destination);
      requestAnimationFrame(() => {
        const section = ['top', 'journeys', 'how-it-works', 'why-us'].includes(destination) && document.getElementById(destination);
        if (section) section.scrollIntoView();
        else window.scrollTo(0, 0);
      });
    };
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
    let active = true;
    setAdminUserId(null);
    if (user) getAdminDashboard().then(() => { if (active) setAdminUserId(user.id); }).catch(() => {});
    return () => { active = false; };
  }, [user]);
  useEffect(() => {
    const target = document.querySelector('main h1, main');
    if (target) { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
  }, [route, user, sessionChecked]);

  if (!sessionChecked) return <main className="session-loading" lang="ar" dir="rtl" role="status">جارٍ التحقق من الجلسة…</main>;

  const lessonMatch = /^lessons\/([1-3])$/.exec(route);
  return <>
    {user && <AppHeader route={route} isAdmin={adminUserId !== null && adminUserId === user.id} onLogout={async () => { await logoutUser(); setUser(null); navigate('login'); }} />}
    {route === 'health' ? <BackendStatus /> : user
      ? route === 'admin' ? <AdminPage /> : ['home', 'login', 'top', 'journeys', 'how-it-works', 'why-us'].includes(route) ? <HomePage /> : route === 'chat' ? <ChatPage /> : lessonMatch
        ? <LessonPage key={lessonMatch[1]} lessonId={lessonMatch[1]} navigate={navigate} />
        : route === 'complete' ? <CompletionPage navigate={navigate} />
          : <DashboardPage user={user} onLogout={() => { setUser(null); navigate('login'); }} onOpenLesson={id => navigate(`lessons/${id}`)} onOpenCompletion={() => navigate('complete')} />
      : <LoginPage onAuthenticated={(authenticatedUser) => { setUser(authenticatedUser); setBootstrapError(''); if (!lessonMatch && route !== 'complete' && route !== 'admin') navigate('home'); }} bootstrapError={bootstrapError} onRetryBootstrap={restoreSession} />}
    <button className="utility-link" type="button" onClick={() => navigate(route === 'health' ? 'home' : 'health')}>
      {route === 'health' ? 'العودة إلى سند' : 'فحص الخادم'}
    </button>
  </>;
}
