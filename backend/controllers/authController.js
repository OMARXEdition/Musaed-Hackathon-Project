const authService = require('../services/authService');

async function register(req, res) {
  try {
    const { name, email, password } = req.body || {};
    const result = await authService.registerUser({ name, email, password });
    return res.status(201).json(result);
  } catch (err) {
    const status = err.statusCode || 500;
    const message = err.statusCode ? err.message : 'حدث خطأ أثناء إنشاء الحساب';
    return res.status(status).json({ error: message });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body || {};
    const result = await authService.loginUser({ email, password });
    return res.status(200).json(result);
  } catch (err) {
    const status = err.statusCode || 500;
    const message = err.statusCode ? err.message : 'حدث خطأ أثناء تسجيل الدخول';
    return res.status(status).json({ error: message });
  }
}

function logout(_req, res) {
  return res.status(200).json({ message: 'تم تسجيل الخروج بنجاح' });
}

function me(req, res) {
  const user = authService.getUserById(req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'المستخدم غير موجود' });
  }
  return res.status(200).json({ user });
}

module.exports = {
  register,
  login,
  logout,
  me,
};
