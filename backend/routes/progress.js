const express = require('express');
const progressController = require('../controllers/progressController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(requireAuth);
router.get('/', progressController.getProgress);
router.post('/', progressController.saveProgress);

module.exports = router;
