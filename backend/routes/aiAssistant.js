const express = require('express');
const router = express.Router();
const { askQuestion } = require('../controllers/aiAssistantController');
const { checkAuth } = require('../middleware/auth');

// Ask the AI assistant a question (login required)
router.post('/ask', checkAuth, askQuestion);

module.exports = router;

