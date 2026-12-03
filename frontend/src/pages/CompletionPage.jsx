import React, { useEffect, useState } from 'react';
import { getProgress } from '../services/api.js';

export default function CompletionPage({ navigate }) {
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setError('');
    getProgress().then(data => { if (active) setProgress(data); }).catch(reason => { if (active) setError(reason.message); });
    return () => { active = false; };
  }, [attempt]);
  const complete = progress?.currentLesson === null && progress?.completionPercentage === 100;
  return <main className="dashboard-page" lang="ar" dir="rtl"><section className="dashboard-content progress-card">
    <h1>{complete ? 'أحسنت! أكملت مسار التعلّم' : 'رحلتك في التعلّم'}</h1>
    {error ? <div role="alert"><p>{error}</p><button className="outline-button" onClick={() => setAttempt(value => value + 1)}>إعادة المحاولة</button></div>
      : !progress ? <p role="status">جارٍ التحقق من تقدّمك…</p>
        : <p>{complete ? 'أكملت الدروس الثلاثة، وحُفظ تقدّمك في حسابك. يمكنك العودة لمراجعتها في أي وقت.' : `أكملت ${progress.completedLessons.length} من ${progress.totalLessons} دروس. تابع مسارك لإكمال المهام المتبقية.`}</p>}
    <div className="lesson-buttons"><button className="outline-button" onClick={() => navigate('dashboard')}>العودة إلى لوحة التعلّم</button>
      {progress?.currentLesson && <button className="lesson-action" onClick={() => navigate(`lessons/${progress.currentLesson}`)}>متابعة التعلّم</button>}</div>
  </section></main>;
}
