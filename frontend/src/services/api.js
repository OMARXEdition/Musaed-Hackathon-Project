const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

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
  } catch {
    throw new ApiError('تعذّر الاتصال بالخادم. تحقّق من اتصالك ثم أعد المحاولة.', { retryable: true });
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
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
export const getLesson = (id) => request(`/lessons/${encodeURIComponent(id)}`);
export const sendChat = (lessonId, message, context = '') => request('/chat', {
  method: 'POST', body: { lessonId, message, context },
});
export const getProgress = () => request('/progress');
export const checkHealth = () => request('/health');
