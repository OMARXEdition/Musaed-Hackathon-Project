import React, { useEffect, useMemo, useRef, useState } from 'react';
import RobotMascot from '../components/RobotMascot.jsx';
import sanadLogo from '../assets/sanad-logo.png';
import { loginUser, registerUser } from '../services/api.js';
import './LoginPage.css';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage({ onAuthenticated, bootstrapError = '', onRetryBootstrap }) {
  const [mode, setMode] = useState('login');
  const [values, setValues] = useState({ email: '', password: '' });
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [passwordRevealed, setPasswordRevealed] = useState(false);
  const [touched, setTouched] = useState({});
  const [attempted, setAttempted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const passwordRef = useRef(null);

  const errors = useMemo(() => ({
    email: emailPattern.test(values.email.trim()) ? '' : 'أدخل بريداً إلكترونياً صحيحاً.',
    password: values.password.length >= 8 ? '' : 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.',
  }), [values]);
  useEffect(() => {
    if (passwordRevealed) passwordRef.current?.focus();
  }, [passwordRevealed]);

  function update(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
    setError('');
  }

  function revealPassword() {
    setTouched((current) => ({ ...current, email: true }));
    if (!emailPattern.test(values.email.trim())) return;
    setPasswordRevealed(true);
  }

  function advanceOnEnter(event) {
    if (event.key === 'Enter' && !passwordRevealed) {
      event.preventDefault();
      revealPassword();
    }
  }

  function submitOnEnter(event) {
    if (event.key === 'Enter' && passwordRevealed) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (!passwordRevealed) { revealPassword(); return; }
    setAttempted(true);
    setTouched({ email: true, password: true });
    if (errors.email || errors.password || loading) return;
    setLoading(true);
    setError('');
    try {
      const result = mode === 'login'
        ? await loginUser(values.email.trim(), values.password)
        : await registerUser(values.email.trim(), values.password);
      setCelebrating(true);
      window.setTimeout(() => onAuthenticated?.(result.user ?? result), 700);
    } catch (reason) {
      setError(reason.message || 'تعذّر إكمال الطلب. يرجى المحاولة مرة أخرى.');
    } finally {
      setLoading(false);
    }
  }

  function switchMode() {
    setMode((current) => current === 'login' ? 'register' : 'login');
    setValues({ email: '', password: '' });
    setPasswordRevealed(false);
    setTouched({});
    setAttempted(false);
    setError('');
  }

  const showEmailError = (touched.email || attempted) && errors.email;
  const showPasswordError = (touched.password || attempted) && errors.password;

  return (
    <main className="login-page" lang="ar" dir="rtl">
      <button className="auth-mode-toggle" type="button" onClick={switchMode} disabled={loading}>
        {mode === 'login' ? 'إنشاء حساب' : 'تسجيل الدخول'}
      </button>
      <RobotMascot passwordFocused={passwordFocused} celebrating={celebrating} />
      <section className={`login-card${passwordRevealed ? ' has-password' : ''}`} aria-labelledby="login-title">
        <div className="form-heading">
          <img className="brand-logo" src={sanadLogo} alt="سند" />
          <h1 id="login-title">{mode === 'login' ? 'تسجيل الدخول إلى سند' : 'إنشاء حساب في سند'}</h1>
          <p>{mode === 'login' ? 'تابع رحلتك في تعلّم الذكاء الاصطناعي.' : 'أنشئ حسابك وابدأ رحلتك في التعلّم.'}</p>
        </div>

        {bootstrapError && <div className="form-alert" role="alert"><span>{bootstrapError}</span><button type="button" onClick={onRetryBootstrap}>إعادة المحاولة</button></div>}
        <form className="login-form" onSubmit={submit} noValidate>
          <div className="field-group">
            <label htmlFor="email">البريد الإلكتروني</label>
            <div className={`input-shell${showEmailError ? ' has-error' : ''}`}>
              <input id="email" name="email" type="email" dir="ltr" autoComplete="email" placeholder="name@example.com" value={values.email} onChange={update} onKeyDown={advanceOnEnter} onBlur={() => setTouched((current) => ({ ...current, email: true }))} aria-invalid={Boolean(showEmailError)} aria-describedby={showEmailError ? 'email-error' : undefined} />
            </div>
            {showEmailError && <span className="field-error" id="email-error">{errors.email}</span>}
          </div>

          <div className={`password-reveal${passwordRevealed ? ' is-open' : ''}`} aria-hidden={!passwordRevealed}>
            <div className="password-reveal-inner" inert={!passwordRevealed}>
              <div className="field-group">
                <label htmlFor="password">كلمة المرور</label>
                <div className={`input-shell${showPasswordError ? ' has-error' : ''}`}>
                  <input ref={passwordRef} id="password" name="password" type={passwordVisible ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="٨ أحرف على الأقل" value={values.password} onChange={update} onKeyDown={submitOnEnter} onFocus={() => setPasswordFocused(true)} onBlur={() => { setPasswordFocused(false); setTouched((current) => ({ ...current, password: true })); }} aria-invalid={Boolean(showPasswordError)} aria-describedby={showPasswordError ? 'password-error' : 'password-hint'} tabIndex={passwordRevealed ? 0 : -1} />
                  <button className="password-toggle" type="button" onClick={() => setPasswordVisible((value) => !value)} aria-label={passwordVisible ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'} aria-pressed={passwordVisible}>{passwordVisible ? 'إخفاء' : 'إظهار'}</button>
                </div>
                {showPasswordError ? <span className="field-error" id="password-error">{errors.password}</span> : <span className="field-hint" id="password-hint">استخدم ٨ أحرف على الأقل.</span>}
              </div>
            </div>
          </div>

          <button className="continue-button" type={passwordRevealed ? 'submit' : 'button'} onClick={!passwordRevealed ? revealPassword : undefined} disabled={loading || celebrating}>
            <span>{loading ? 'جارٍ الإرسال…' : passwordRevealed ? (mode === 'login' ? 'تسجيل الدخول' : 'إنشاء الحساب') : 'التالي'}</span>
          </button>
          <div className="form-feedback" role={error ? 'alert' : 'status'} aria-live="polite">
            {error && <><span>{error}</span>{(error.includes('الاتصال') || error.includes('غير متاح')) && <button type="button" onClick={submit} disabled={loading}>إعادة المحاولة</button>}</>}
            {!error && celebrating && 'تم التحقق من الحساب بنجاح.'}
          </div>
        </form>
      </section>
    </main>
  );
}
