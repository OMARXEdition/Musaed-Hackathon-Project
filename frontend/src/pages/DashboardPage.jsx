import React, { useCallback, useEffect, useState } from 'react';
import { getLessons, getProgress, logoutUser } from '../services/api.js';
import './DashboardPage.css';

function SectionState({ loading, error, empty, onRetry }) {
  if (loading) return <p className="dashboard-message" role="status">جارٍ تحميل البيانات…</p>;
  if (error) return <div className="dashboard-message" role="alert"><p>{error}</p><button className="text-button" type="button" onClick={onRetry}>إعادة المحاولة</button></div>;
  if (empty) return <p className="dashboard-message">لا توجد مهام تعليمية متاحة حالياً.</p>;
  return null;
}

export default function DashboardPage({ user, onLogout, onOpenLesson, onOpenCompletion }) {
  const [lessons, setLessons] = useState([]);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lessonError, setLessonError] = useState('');
  const [progressError, setProgressError] = useState('');
  const [logoutError, setLogoutError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLessonError('');
    setProgressError('');
    setProgress(null);
    const [lessonResult, progressResult] = await Promise.allSettled([getLessons(), getProgress()]);
    if (lessonResult.status === 'fulfilled') {
      const data = lessonResult.value;
      setLessons(Array.isArray(data) ? data : data.lessons ?? []);
    } else setLessonError(lessonResult.reason.message);
    if (progressResult.status === 'fulfilled') setProgress(progressResult.value);
    else setProgressError(progressResult.reason.message);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const completedIds = Array.isArray(progress?.completedLessons) ? progress.completedLessons.map(Number) : [];
  const completed = Array.isArray(progress?.completedLessons) ? completedIds.length : (progress?.completedLessons ?? 0);
  const total = progress?.totalLessons ?? lessons.length;
  const remaining = Math.max(0, total - completed);
  const percentage = Math.max(0, Math.min(100, Number(progress?.completionPercentage ?? 0)));

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError('');
    try { await logoutUser(); onLogout(); }
    catch (reason) { setLogoutError(reason.message); }
    finally { setLoggingOut(false); }
  }

  return (
    <main className="dashboard-page" lang="ar" dir="rtl">
      <header className="dashboard-header">
        <a className="brand-mark" href="#dashboard" aria-label="سند، الصفحة الرئيسية">سند</a>
        <div className="dashboard-user">
          <span>{user?.email ?? 'مرحباً بك'}</span>
          <button className="outline-button" type="button" onClick={handleLogout} disabled={loggingOut}>{loggingOut ? 'جارٍ تسجيل الخروج…' : 'تسجيل الخروج'}</button>
        </div>
      </header>
      <section className="dashboard-content" aria-labelledby="dashboard-title">
        <p className="dashboard-kicker">مسارك للتعلّم</p>
        <h1 id="dashboard-title">أهلاً بك في سند</h1>
        <p className="dashboard-intro">تعلّم استخدام الذكاء الاصطناعي خطوة بخطوة.</p>
        <div className="progress-card" aria-label="تقدّمك">
          {progress ? <><div className="progress-heading"><strong>تقدّمك</strong><span>{percentage}%</span></div>
            <div className="progress-track" role="progressbar" aria-label="نسبة الإنجاز" aria-valuemin="0" aria-valuemax="100" aria-valuenow={percentage}><span style={{ width: `${percentage}%` }} /></div>
            <p>أكملت {completed} من {total} مهام · متبقٍ {remaining}</p></>
            : loading ? <p className="dashboard-message" role="status">جارٍ تحميل تقدّمك…</p>
              : <p className="dashboard-message">لم تتوفر بيانات التقدّم بعد.</p>}
          {progress?.currentLesson === null && percentage === 100 && <button className="text-button" onClick={onOpenCompletion}>عرض إكمال المسار</button>}
        </div>
        {logoutError && <p className="dashboard-error" role="alert">{logoutError}</p>}
        {progressError && <SectionState loading={false} error={progressError} onRetry={load} />}
        {lessonError && <SectionState loading={false} error={lessonError} onRetry={load} />}
        {!lessonError && <SectionState loading={loading} empty={!lessons.length} />}
        {!loading && !lessonError && lessons.length > 0 && (
          <div className="lesson-list" aria-label="المهام التعليمية">
            {lessons.map((lesson, index) => {
              const lessonId = String(lesson.id);
              const isComplete = completedIds.length ? completedIds.includes(Number(lesson.id)) : Number(lesson.id) <= completed;
              return <article className="lesson-card" key={lesson.id}>
                <div className="lesson-number" aria-hidden="true">{index + 1}</div>
                <div className="lesson-copy"><h2>{lesson.title}</h2>{lesson.description && <p>{lesson.description}</p>}<span className="lesson-status">{isComplete ? 'مكتملة' : 'جاهزة للبدء'}</span></div>
                <button className="lesson-action" type="button" onClick={() => onOpenLesson?.(lessonId, lesson)}>{isComplete ? 'مراجعة' : Number(lesson.id) === Number(progress?.currentLesson) ? 'استئناف التعلّم' : 'ابدأ التعلّم'}</button>
              </article>;
            })}
          </div>
        )}
      </section>
    </main>
  );
}
