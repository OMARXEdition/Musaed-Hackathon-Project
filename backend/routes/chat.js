const express = require('express');
const { getChatReply } = require('../services/gemini');

const guidance = {
  1: {
    learningTip: 'كلما أوضحت سؤالك وأضفت السياق المناسب، أصبحت الإجابة أكثر فائدة. تحقق دائمًا من المعلومات المهمة.',
    suggestedActions: ['اطلب شرحًا أبسط', 'أضف مثالًا من حياتك اليومية'],
  },
  2: {
    learningTip: 'جرّب أن تذكر الهدف والجمهور والأسلوب المطلوب في سؤالك، ثم حسّن الطلب بناءً على النتيجة.',
    suggestedActions: ['حدد أسلوب الرد', 'أضف تفاصيل أكثر إلى طلبك'],
  },
};

function createChatRouter(db, frontendOrigin) {
  const router = express.Router();
  router.post('/', async (req, res) => {
    const origin = req.get('origin');
    if (req.get('sec-fetch-site') === 'cross-site' ||
        (origin && origin !== frontendOrigin && origin !== `${req.protocol}://${req.get('host')}`)) {
      return res.status(403).json({ error: 'هذا الطلب غير مسموح.' });
    }
    const userId = req.session?.userId;
    if (!userId || !db.prepare('SELECT id FROM users WHERE id = ?').get(userId)) {
      return res.status(401).json({ error: 'يرجى تسجيل الدخول.' });
    }

    const { lessonId, message, context } = req.body || {};
    if (!Number.isInteger(lessonId) || !Object.hasOwn(guidance, lessonId) || typeof message !== 'string' ||
        !message.trim() || message.length > 2000 ||
        (context !== undefined && (typeof context !== 'string' || context.length > 2000))) {
      return res.status(400).json({ error: 'يرجى اختيار درس صالح وكتابة رسالة قصيرة.' });
    }

    try {
      const reply = await getChatReply(message.trim(), { lessonId, context: context?.trim() });
      return res.json({ reply, ...guidance[lessonId] });
    } catch {
      return res.status(503).json({ error: 'خدمة الذكاء الاصطناعي غير متاحة الآن. حاول مرة أخرى لاحقًا.' });
    }
  });
  return router;
}

module.exports = { createChatRouter };
