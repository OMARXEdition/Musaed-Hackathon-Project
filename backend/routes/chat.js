const router = require('express').Router();
const { getChatReply } = require('../services/gemini');

router.post('/chat', async (req, res) => {
  const message = req.body?.message;
  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'يرجى كتابة رسالة.' });
  }

  try {
    const reply = await getChatReply(message.trim());
    return res.json({ reply });
  } catch {
    return res.status(503).json({
      error: 'خدمة الذكاء الاصطناعي غير متاحة الآن. حاول مرة أخرى لاحقًا.',
    });
  }
});

module.exports = router;
