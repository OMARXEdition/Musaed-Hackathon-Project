const express = require('express');
const aiController = require('../controllers/aiController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

// Why: API.md v1.1 requires authentication for all AI interactions and prompt evaluations.
router.post('/chat', requireAuth, aiController.handleChat);
router.post('/evaluate', requireAuth, aiController.handleEvaluate);

module.exports = router;
