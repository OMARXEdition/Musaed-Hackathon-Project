import React, { useEffect, useRef, useState } from 'react';
import { completeSafetyQuiz, evaluatePrompt, getLesson, getProgress, sendChat } from '../services/api.js';
import './LessonPage.css';

const quizChoices = [
  { id: 'trust-summary', text: 'أعتمد على تلخيص الذكاء الاصطناعي دون مراجعة.' },
  { id: 'verify-original-message', text: 'أراجع وقت الموعد في الرسالة الأصلية، وأسأل الجهة المرسلة إن بقي غير واضح.' },
  { id: 'repeat-question', text: 'أكرر السؤال على المساعد وأقبل الإجابة الأكثر تكرارًا.' },
];

export default function LessonPage({ lessonId, navigate }) {
  const [lesson, setLesson] = useState(null);
  const [progress, setProgress] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [prompt, setPrompt] = useState('');
  const [answerId, setAnswerId] = useState('');
  const [reply, setReply] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [copied, setCopied] = useState(false);
  const operationRef = useRef(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoadError('');
    setLesson(null);
    Promise.all([getLesson(lessonId, { signal: controller.signal }), getProgress()])
      .then(([data, savedProgress]) => { if (active) { setLesson(data); setProgress(savedProgress); } })
      .catch(reason => { if (active && reason.name !== 'AbortError') setLoadError(reason.message); });
    return () => { active = false; controller.abort(); operationRef.current?.abort(); };
  }, [lessonId, attempt]);

  async function submit(kind) {
    if (busy || (kind === 'quiz' ? !answerId : !prompt.trim())) return;
    const controller = new AbortController();
    operationRef.current = controller;
    setBusy(kind);
    setError('');
    setResult(null);
    const options = { signal: controller.signal };
    try {
      if (kind === 'chat') {
        setReply(null);
        setCopied(false);
        const message = `${prompt.trim()}\n\nالنص المستخدم في التدريب:\n${lesson.example}`;
        const data = await sendChat(lesson.id, message, lesson.example, options);
        if (!controller.signal.aborted) setReply(data);
      } else {
        const data = kind === 'quiz'
          ? await completeSafetyQuiz(answerId, options)
          : await evaluatePrompt(lesson.id, prompt.trim(), lesson.example, options);
        if (controller.signal.aborted) return;
        setResult(data);
        if (data.success) {
          const updated = await getProgress();
          if (!controller.signal.aborted) setProgress(updated);
        }
      }
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason.message);
    } finally {
      if (!controller.signal.aborted) setBusy('');
    }
  }

  async function copyReply() {
    try { await navigator.clipboard.writeText(reply.reply); setCopied(true); }
    catch { setError('تعذر النسخ تلقائيًا. يمكنك تحديد نص الرد ونسخه.'); }
  }

  const isComplete = progress?.completedLessons?.includes(Number(lessonId));
  return <main className="dashboard-page" lang="ar" dir="rtl">
    <header className="dashboard-header"><a className="brand-mark" href="#dashboard">سند</a><button className="outline-button" onClick={() => navigate('dashboard')}>العودة إلى لوحة التعلّم</button></header>
    <div className="dashboard-content lesson-page">
      {!lesson && !loadError && <p role="status">جارٍ تحميل الدرس…</p>}
      {loadError && <div role="alert"><p>{loadError}</p><button className="outline-button" onClick={() => setAttempt(value => value + 1)}>إعادة المحاولة</button></div>}
      {lesson && <>
        <p className="dashboard-kicker">الدرس {lesson.id} من ٣ {isComplete ? '· مكتمل' : ''}</p>
        <h1>{lesson.title}</h1><p className="dashboard-intro">{lesson.description}</p>
        <section className="lesson-panel" aria-labelledby="objective-title"><h2 id="objective-title">ما الذي ستتعلّمه؟</h2><p>{lesson.objective}</p></section>
        <section className="lesson-panel" aria-labelledby="instructions-title"><h2 id="instructions-title">شرح الدرس</h2><div className="lesson-text">{lesson.instructions}</div></section>
        <section className="lesson-panel"><h2>المثال العملي</h2><blockquote>{lesson.example}</blockquote><details><summary>أحتاج إلى تلميح</summary><p>{lesson.hint}</p></details></section>
        <section className="lesson-panel" aria-labelledby="practice-title">
          <h2 id="practice-title">{lesson.type === 'quiz' ? 'اختبر فهمك' : 'جرّب بنفسك'}</h2>
          {lesson.type === 'quiz' ? <form onSubmit={event => { event.preventDefault(); submit('quiz'); }}>
            <fieldset disabled={Boolean(busy)}><legend>كيف تتحقق من وقت الموعد إذا اختلف تلخيص المساعد عن الرسالة الأصلية؟</legend>
              {quizChoices.map(choice => <label className="quiz-choice" key={choice.id}><input type="radio" name="safety-answer" value={choice.id} checked={answerId === choice.id} onChange={() => { setAnswerId(choice.id); setResult(null); }} required />{choice.text}</label>)}
            </fieldset><button className="lesson-action" disabled={Boolean(busy) || !answerId}>{busy ? 'جارٍ التحقق…' : 'تحقق من إجابتي'}</button>
          </form> : <form onSubmit={event => { event.preventDefault(); submit('chat'); }}>
            <label htmlFor="lesson-prompt">اكتب طلبك اعتمادًا على المثال</label>
            <textarea id="lesson-prompt" rows="5" maxLength="4000" value={prompt} onChange={event => { setPrompt(event.target.value); setResult(null); }} disabled={Boolean(busy)} required />
            <div className="lesson-buttons"><button className="lesson-action" disabled={Boolean(busy) || !prompt.trim()}>{busy === 'chat' ? 'جارٍ إرسال الطلب…' : 'تدرّب مع المساعد'}</button>
              <button className="outline-button" type="button" onClick={() => submit('evaluate')} disabled={Boolean(busy) || !prompt.trim()}>{busy === 'evaluate' ? 'جارٍ التقييم…' : 'تقييم طلبي وحفظ التقدّم'}</button></div>
            <p className="lesson-note">التدريب بالمحادثة وحده لا يُكمل الدرس. يُحفظ التقدّم بعد اجتياز التقييم فقط.</p>
          </form>}
          {error && <p className="dashboard-error" role="alert">{error}</p>}
          {reply && <div className="lesson-response" role="status"><h3>رد المساعد</h3><p className="lesson-text">{reply.reply}</p>{reply.learningTip && <p>{reply.learningTip}</p>}
            {Array.isArray(reply.suggestedActions) && <ul>{reply.suggestedActions.map(action => <li key={action}>{action}</li>)}</ul>}
            <button className="text-button" type="button" onClick={copyReply}>{copied ? 'تم النسخ' : 'نسخ الرد'}</button></div>}
          {result && <div className="lesson-response" role="status"><p>{result.feedback}</p>{Number.isInteger(result.score) && <p>النتيجة: {result.score} من ١٠٠</p>}{result.improvementTip && <p>{result.improvementTip}</p>}</div>}
        </section>
        <nav className="lesson-buttons" aria-label="متابعة التعلّم"><button className="outline-button" onClick={() => navigate('dashboard')}>عرض تقدّمي</button>
          {progress?.currentLesson === null && <button className="lesson-action" onClick={() => navigate('complete')}>عرض إكمال المسار</button>}
          {isComplete && progress?.currentLesson && progress.currentLesson !== Number(lessonId) && <button className="lesson-action" onClick={() => navigate(`lessons/${progress.currentLesson}`)}>متابعة الدرس التالي</button>}
        </nav>
      </>}
    </div>
  </main>;
}
