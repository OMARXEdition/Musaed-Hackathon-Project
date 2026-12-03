const API_BASE = (import.meta.env?.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, { status = 0, code = '', retryable = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.retryable = retryable;
  }
}

async function request(path, { method = 'GET', body, ...options } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}/api${path}`, {
      method,
      credentials: 'include',
      headers: body === undefined ? options.headers : { 'Content-Type': 'application/json', ...options.headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      ...options,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('تعذّر الاتصال بالخادم. تحقّق من اتصالك ثم أعد المحاولة.', { retryable: true });
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/') && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('session-expired'));
    }
    const fallback = response.status === 404 || response.status >= 500
      ? 'الخادم غير متاح حالياً، يرجى المحاولة لاحقاً.'
      : response.status === 401
        ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
        : response.status === 409
          ? 'هذا البريد الإلكتروني مسجّل بالفعل.'
          : 'تعذّر إكمال الطلب. يرجى المحاولة مرة أخرى.';
    throw new ApiError(payload.message || payload.error || fallback, {
      status: response.status,
      code: payload.code || '',
      retryable: response.status >= 500 || response.status === 404,
    });
  }
  return payload;
}

export const registerUser = (email, password) => request('/auth/register', { method: 'POST', body: { email, password } });
export const loginUser = (email, password) => request('/auth/login', { method: 'POST', body: { email, password } });
export const logoutUser = () => request('/auth/logout', { method: 'POST' });
export const getCurrentUser = () => request('/auth/me');
export const getLessons = () => request('/lessons');
export const getProgress = () => request('/progress');
export const getAdminDashboard = () => request('/admin/dashboard');
export const checkHealth = () => request('/health');
export const getLesson = (id, options) => request(`/lessons/${encodeURIComponent(id)}`, options);
export const sendChat = (lessonId, message, context, options) => request('/chat', { ...options, method: 'POST', body: { lessonId, message, context } });
export const evaluatePrompt = async (lessonId, prompt, context, options) => {
  try { return await request('/evaluate', { ...options, method: 'POST', body: { lessonId, prompt, context } }); }
  catch (error) {
    if (error.status === 404) throw new ApiError('خدمة تقييم هذا الدرس غير متاحة حاليًا. يمكنك متابعة التدريب والعودة للتقييم لاحقًا. لم يتم تسجيل إكمال الدرس.', { status: 404, retryable: true });
    throw error;
  }
};
export const completeSafetyQuiz = (answerId, options) => request('/progress/complete', { ...options, method: 'POST', body: { lessonId: 3, answerId } });
