import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import logo from '../assets/sanad-logo.png';
import ChatRobotMascot from '../components/ChatRobotMascot.jsx';
import WelcomeTip from '../components/WelcomeTip.jsx';
import { sendChat } from '../services/api.js';
import './ChatPage.css';

const composerLabel = 'ماذا تريد أن تتعلّم اليوم؟';

function ChatCircuits() {
  return (
    <div className="chat-circuits" aria-hidden="true">
      {['start', 'end'].map(side => (
        <div className={`chat-circuit-edge chat-circuit-edge--${side}`} key={side}>
          <span className="chat-circuit-trace"><span className="chat-circuit-dot" /></span>
          <span className="chat-circuit-trace"><span className="chat-circuit-dot" /></span>
          <span className="chat-circuit-trace" />
        </div>
      ))}
    </div>
  );
}

function isNearBottom(log) {
  return log.scrollHeight - log.scrollTop - log.clientHeight < 24;
}

export default function ChatPage() {
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState([]);
  const shell = useRef(null);
  const thread = useRef(null);
  const composer = useRef(null);
  const sending = useRef(false);
  const requestController = useRef(null);
  const followThread = useRef(true);
  const isActive = turns.length > 0;
  const isSending = turns.some(turn => turn.status === 'sending');

  useEffect(() => () => requestController.current?.abort(), []);

  useLayoutEffect(() => {
    const log = thread.current;
    if (log && followThread.current) log.scrollTop = log.scrollHeight;
  }, [turns]);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;

    const page = shell.current;

    function resizeForKeyboard() {
      if (viewport.scale !== 1) return;

      const log = thread.current;
      page.style.setProperty('--viewport-height', `${viewport.height}px`);
      if (log && followThread.current) log.scrollTop = log.scrollHeight;
    }

    resizeForKeyboard();
    viewport.addEventListener('resize', resizeForKeyboard);
    return () => viewport.removeEventListener('resize', resizeForKeyboard);
  }, []);

  function updateTurn(index, update) {
    setTurns(current => current.map((turn, position) => (
      position === index ? { ...turn, ...update } : turn
    )));
  }

  async function requestReply(index, message) {
    sending.current = true;
    const controller = new AbortController();
    requestController.current = controller;

    try {
      const data = await sendChat(1, message, '', { signal: controller.signal });
      if (typeof data.reply !== 'string' || !data.reply.trim()) throw new Error('لم يصل رد من المساعد. حاول مرة أخرى.');
      if (!controller.signal.aborted) updateTurn(index, { status: 'answered', reply: data.reply });
    } catch (error) {
      if (!controller.signal.aborted) updateTurn(index, { status: 'failed', error: error.message });
    } finally {
      sending.current = false;
    }
  }

  function submitMessage(event) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || sending.current) return;

    followThread.current = true;
    setTurns(current => [...current, { message, status: 'sending' }]);
    setDraft('');
    requestReply(turns.length, message);
  }

  function retryMessage(event, index, message) {
    if (sending.current) return;

    if (event.detail === 0) composer.current.focus({ preventScroll: true });
    updateTurn(index, { status: 'sending', error: '' });
    requestReply(index, message);
  }

  function handleComposerKeyDown(event) {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    event.preventDefault();
    event.currentTarget.form.requestSubmit();
  }

  return (
    <main className={isActive ? 'chat-shell chat-shell--active' : 'chat-shell'} ref={shell} lang="ar" dir="rtl">
      {!isActive && <ChatCircuits />}
      <header className="chat-masthead">
        <h1 className="chat-logo">
          <img src={logo} alt="سند" width="844" height="417" fetchPriority="high" />
        </h1>
        <div className="chat-mascot">
          <ChatRobotMascot />
          {!isActive && <WelcomeTip isTyping={draft.length > 0} />}
        </div>
      </header>

      {isActive && (
        <div
          className="chat-thread"
          role="log"
          aria-label="المحادثة"
          tabIndex={0}
          ref={thread}
          onScroll={event => { followThread.current = isNearBottom(event.currentTarget); }}
        >
          {turns.map(({ message, status, reply, error }, index) => (
            <div className="chat-turn" key={index}>
              <span className="visually-hidden">رسالتك</span>
              <p className="chat-message chat-message--user">{message}</p>
              {status === 'sending' && <p className="chat-status" role="status">سند يكتب…</p>}
              {status === 'answered' && (
                <div className="chat-message chat-message--reply">
                  <p className="chat-reply-label">رد سند</p>
                  <p>{reply}</p>
                </div>
              )}
              {status === 'failed' && (
                <div className="chat-status chat-error">
                  <p role="alert">{error || 'تعذّر إرسال الرسالة.'}</p>
                  <button
                    type="button"
                    disabled={isSending}
                    onClick={event => retryMessage(event, index, message)}
                  >
                    إعادة المحاولة
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="chat-controls">
        {!isActive && <h2 className="chat-welcome-title">أهلًا وسهلًا بك</h2>}
        <form className="chat-composer" onSubmit={submitMessage}>
          <textarea
            ref={composer}
            rows={1}
            maxLength={4000}
            aria-label={composerLabel}
            placeholder={composerLabel}
            value={draft}
            enterKeyHint="send"
            onChange={event => setDraft(event.target.value)}
            onKeyDown={handleComposerKeyDown}
          />
          <button
            className="chat-send"
            type="submit"
            aria-label="إرسال"
            disabled={!draft.trim() || isSending}
            onPointerDown={event => {
              if (document.activeElement === composer.current) event.preventDefault();
            }}
            onClick={event => {
              if (event.detail === 0) composer.current.focus({ preventScroll: true });
            }}
          >
            <span aria-hidden="true" />
          </button>
        </form>
        <p className="chat-mode">قد يخطئ الذكاء الاصطناعي. تحقّق من المعلومات المهمة.</p>
      </div>
    </main>
  );
}
