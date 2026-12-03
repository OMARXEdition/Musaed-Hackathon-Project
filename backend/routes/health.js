const router = require('express').Router();
router.get('/health', (req, res) => res.json({ message: 'Backend is working!' }));
module.exports = router;
