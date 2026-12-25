const express = require('express');
const multer = require('multer');
const router = express.Router();
const { generateQuestions, evaluateAnswer, generateReport } = require('../controllers/mockInterviewController');
const { checkAuth } = require('../middleware/auth');

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }
});

router.post('/generate-questions', checkAuth, upload.single('resume'), generateQuestions);
router.post('/evaluate-answer', checkAuth, evaluateAnswer);
router.post('/generate-report', checkAuth, generateReport);

module.exports = router;
