import React, { useEffect, useState } from 'react';
import { getLesson, logoutUser, sendChat } from '../services/api.js';
import './ChatPage.css';

export default function ChatPage({ lessonId = 1, user, onDashboard, onLogout }) {
  const [lesson, setLesson] = useState(null);
  const [lessonError, setLessonError] = useState('');
  const [message, setMessage] = useState('');
  const [context, setContext] = useState('');
  const [conversation, setConversation] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let current = true;
    setLesson(null);
    setLessonError('');
    setConversation([]);
    getLesson(lessonId).then((data) => {
      if (current) setLesson(data);
    }).catch((reason) => {
      if (current) setLessonError(reason.message);
    });
    return () => { current = false; };
  }, [lessonId]);

  async function submit(event) {
    event.preventDefault();
    const prompt = message.trim();
    if (!prompt || sending) return;
    setSending(true);
    setError('');
    try {
      const answer = await sendChat(lessonId, prompt, context.trim());
      setConversation((items) => [...items, { prompt, ...answer }]);
      setMessage('');
    } catch (reason) {
      setError(reason.message || 'تعذر إرسال الرسالة. حاول مرة أخرى.');
    } finally {
      setSending(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    setError('');
    try {
      await logoutUser();
      onLogout();
    } catch (reason) {
      setError(reason.message || 'تعذر تسجيل الخروج.');
    } finally {
      setLoggingOut(false);
    }
  }

  return <main className="chat-page" lang="ar" dir="rtl">
    <header className="chat-header">
      <strong>سند</strong>
      <div className="chat-header-actions">
        <span className="chat-email">{user?.email}</span>
        <button type="button" onClick={onDashboard}>المهام</button>
        <button type="button" onClick={handleLogout} disabled={loggingOut}>تسجيل الخروج</button>
      </div>
    </header>
    <div className="chat-layout">
      <section className="chat-lesson" aria-labelledby="lesson-title">
        <p className="chat-eyebrow">الدرس {lessonId}</p>
        <h1 id="lesson-title">{lesson?.title || 'تعلّم استخدام الذكاء الاصطناعي'}</h1>
        {lessonError ? <p role="alert">{lessonError}</p> : lesson ? <>
          <p>{lesson.objective}</p>
          <details><summary>تعليمات الدرس</summary><p className="chat-instructions">{lesson.instructions}</p></details>
          <details><summary>مثال وتلميح</summary><p>{lesson.example}</p><p>{lesson.hint}</p></details>
        </> : <p role="status">جارٍ تحميل الدرس…</p>}
        <p className="chat-note">المحادثة للتدرب. إكمال الدرس يتطلب اجتياز التقييم لاحقًا.</p>
      </section>
      <section className="chat-panel" aria-label="المساعد التعليمي">
        <div className="chat-transcript" aria-live="polite">
          {conversation.length === 0 && <div className="chat-welcome">
            <h2>مرحبًا! أنا مساعدك في التعلم.</h2>
            <p>اسألني عن الذكاء الاصطناعي، وسأساعدك على كتابة سؤال أوضح وفهم الإجابة.</p>
          </div>}
          {conversation.map((item, index) => <div className="chat-exchange" key={index}>
            <p className="chat-question"><strong>أنت:</strong> {item.prompt}</p>
            <div className="chat-answer"><strong>المساعد:</strong><p>{item.reply}</p>
              <button type="button" onClick={() => navigator.clipboard?.writeText(item.reply)}>نسخ الإجابة</button>
              <p className="chat-tip"><strong>نصيحة:</strong> {item.learningTip}</p>
              <div className="chat-suggestions">{item.suggestedActions?.map((action) =>
                <button type="button" key={action} onClick={() => setMessage(action)}>{action}</button>)}</div>
            </div>
          </div>)}
        </div>
        <form className="chat-form" onSubmit={submit}>
          <label htmlFor="chat-context">سياق إضافي (اختياري)</label>
          <textarea id="chat-context" value={context} onChange={(event) => setContext(event.target.value)} maxLength={2000} rows={2} placeholder="أضف معلومات تساعد المساعد على فهم سؤالك" />
          <label htmlFor="chat-message">سؤالك للمساعد</label>
          <textarea id="chat-message" value={message} onChange={(event) => setMessage(event.target.value)} maxLength={2000} rows={3} required placeholder="مثال: اشرح لي كيف أكتب سؤالًا واضحًا" />
          {error && <p className="chat-error" role="alert">{error}</p>}
          <button className="chat-send" type="submit" disabled={sending || !message.trim()}>{sending ? 'جارٍ الرد…' : 'إرسال السؤال'}</button>
        </form>
      </section>
    </div>
  </main>;
}
