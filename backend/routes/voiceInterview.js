const express = require('express');
const router = express.Router();
const { analyzeResume, generateFeedback, upload } = require('../controllers/voiceInterviewController');
const { checkAuth } = require('../middleware/auth');

// Analyze resume and generate interview questions
router.post('/analyze-resume', checkAuth, upload.single('resume'), analyzeResume);

// Generate feedback based on interview responses
router.post('/feedback', checkAuth, generateFeedback);

module.exports = router;



