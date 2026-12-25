const express = require('express');
const { rateLimit } = require('express-rate-limit');
const router = express.Router();
const auth = require('../controllers/authController');
const { checkAuth } = require('../middleware/auth');

const limit = (max, options) => rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { msg: 'Too many attempts. Wait 15 minutes and try again.' },
    ...options
});

router.post('/register', limit(50), auth.register);
router.post('/login', limit(30, { skipSuccessfulRequests: true }), auth.login);
router.get('/me', checkAuth, auth.getMe);
router.put('/me', checkAuth, auth.updateMe);
router.post('/resend-verification', limit(10), checkAuth, auth.resendVerification);
router.post('/verify-email', limit(30), auth.verifyEmail);
router.post('/forgot-password', limit(10), auth.forgotPassword);
router.post('/reset-password', limit(10), auth.resetPassword);

module.exports = router;
