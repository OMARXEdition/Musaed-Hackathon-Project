import React, { useCallback, useEffect, useState } from 'react';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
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

function MissionHandoff({ lesson, onBack }) {
  return <main className="dashboard-page" lang="ar" dir="rtl"><section className="dashboard-content mission-handoff">
    <p className="dashboard-kicker">{lesson?.title ?? 'المهمة التعليمية'}</p>
    <h1>المهمة جاهزة للفتح</h1>
    <p>ستظهر تجربة التعلّم التفاعلية عند دمج واجهة المهام.</p>
    <button className="lesson-action" type="button" onClick={onBack}>العودة إلى لوحة التعلّم</button>
  </section></main>;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [bootstrapError, setBootstrapError] = useState('');
  const [showHealth, setShowHealth] = useState(false);
  const [activeLesson, setActiveLesson] = useState(null);

  const restoreSession = useCallback(async () => {
    setBootstrapError('');
    try { setUser(await getCurrentUser()); }
    catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) setBootstrapError(error.message);
      setUser(null);
    } finally { setSessionChecked(true); }
  }, []);

  useEffect(() => { restoreSession(); }, [restoreSession]);

  if (!sessionChecked) return <main className="session-loading" lang="ar" dir="rtl" role="status">جارٍ التحقق من الجلسة…</main>;

  return <>
    {showHealth ? <BackendStatus /> : user
      ? activeLesson
        ? <MissionHandoff lesson={activeLesson} onBack={() => setActiveLesson(null)} />
        : <DashboardPage user={user} onLogout={() => { setUser(null); setActiveLesson(null); }} onOpenLesson={(id, lesson) => setActiveLesson(lesson ?? { id })} />
      : <LoginPage onAuthenticated={(authenticatedUser) => { setUser(authenticatedUser); setBootstrapError(''); }} bootstrapError={bootstrapError} onRetryBootstrap={restoreSession} />}
    <button className="utility-link" type="button" onClick={() => setShowHealth((value) => !value)}>
      {showHealth ? 'العودة إلى سند' : 'فحص الخادم'}
    </button>
  </>;
}
