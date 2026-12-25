const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { waitUntil } = require('@vercel/functions');
const { canSend, sendVerifyEmail, sendResetEmail } = require('../utils/mailer');

// Admins can't sign up here: use "npm run create-admin"
const SIGNUP_ROLES = ['student', 'ug', 'pg'];
const MIN_PASSWORD = 6;
const MINUTE = 60 * 1000;
const PROFILE_TEXT = ['studentId', 'course', 'department', 'year', 'semester', 'phone', 'address'];
const PROFILE_LISTS = ['skills', 'interests', 'achievements'];
const PICTURE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_PICTURE = 200 * 1000;

const isPassword = value => typeof value === 'string' && value.length >= MIN_PASSWORD;
const hash = token => crypto.createHash('sha256').update(String(token)).digest('hex');
const newToken = () => crypto.randomBytes(32).toString('hex');

// Older accounts may contain capitals, so try the exact address first
const findByEmail = async (value, fields = '') => {
    const email = String(value || '').trim();
    return await User.findOne({ email }).select(fields) || User.findOne({ email: email.toLowerCase() }).select(fields);
};

const createSession = user => jwt.sign({
    user: {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
        class: user.class,
        v: user.sessionVersion || 0
    }
}, process.env.JWT_SECRET, { expiresIn: '5h' });

const publicUser = user => ({
    id: user.id,
    email: user.email,
    emailVerified: user.emailVerified,
    canVerify: canSend(),
    role: user.role,
    firstName: user.firstName,
    lastName: user.lastName,
    class: user.class,
    profilePicture: user.profilePicture,
    profile: user.toObject().profile || {}
});

// Finish after the response is sent. waitUntil stops Vercel from freezing the work half way.
const inBackground = (work, label) => waitUntil(work.catch(err => console.error(label, err.message)));

const serverError = (res, err) => {
    console.error(err.message);
    res.status(500).json({ msg: 'Something went wrong. Please try again.' });
};

// Only a hash of the token is stored: a leaked database can't be used to verify or reset
const startVerification = async user => {
    const token = newToken();
    user.verifyTokenHash = hash(token);
    user.verifyExpires = new Date(Date.now() + 24 * 60 * MINUTE);
    user.verifySentAt = new Date();
    await user.save();
    await sendVerifyEmail(user, token);
};

exports.register = async (req, res) => {
    const { password, role = 'student', firstName, lastName, class: userClass } = req.body;
    const email = String(req.body.email || '').trim().toLowerCase();
    try {
        if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ msg: 'Enter a valid email address' });
        if (!isPassword(password)) return res.status(400).json({ msg: `Password must be at least ${MIN_PASSWORD} characters` });
        if (!SIGNUP_ROLES.includes(role)) return res.status(403).json({ msg: 'You cannot sign up with this role' });
        if (await findByEmail(req.body.email)) return res.status(400).json({ msg: 'User already exists' });

        const user = await User.create({ email, password, role, firstName, lastName, class: userClass });
        if (canSend()) inBackground(startVerification(user), 'Verification email failed:');
        res.json({ token: createSession(user) });
    } catch (err) {
        if (err.code === 11000) return res.status(400).json({ msg: 'User already exists' });
        serverError(res, err);
    }
};

exports.login = async (req, res) => {
    try {
        const user = await findByEmail(req.body.email);
        const isMatch = user && await bcrypt.compare(String(req.body.password || ''), user.password);
        if (!isMatch) return res.status(400).json({ msg: 'Invalid Credentials' });
        if (!user.isActive) return res.status(403).json({ msg: 'This account has been deactivated' });

        user.lastLogin = new Date();
        await user.save();
        res.json({ token: createSession(user) });
    } catch (err) {
        serverError(res, err);
    }
};

exports.getMe = async (req, res) => {
    try {
        res.json(publicUser(await User.findById(req.user.id)));
    } catch (err) {
        serverError(res, err);
    }
};

exports.updateMe = async (req, res) => {
    try {
        const { firstName, lastName, class: userClass, profilePicture, profile = {} } = req.body;
        const user = await User.findById(req.user.id);

        if (firstName !== undefined) {
            if (!String(firstName).trim()) return res.status(400).json({ msg: 'Enter your first name' });
            user.firstName = firstName;
        }
        if (lastName !== undefined) user.lastName = lastName;
        if (userClass !== undefined && user.role === 'student') {
            if (!(Number(userClass) >= 1 && Number(userClass) <= 10)) return res.status(400).json({ msg: 'Choose your class' });
            user.class = userClass;
        }
        if (profilePicture !== undefined) {
            const valid = profilePicture === '' || (typeof profilePicture === 'string' && profilePicture.length <= MAX_PICTURE && PICTURE.test(profilePicture));
            if (!valid) return res.status(400).json({ msg: 'Choose a smaller JPG, PNG or WebP photo' });
            user.profilePicture = profilePicture;
        }
        for (const key of PROFILE_TEXT) if (profile[key] !== undefined) user.set(`profile.${key}`, profile[key]);
        for (const key of PROFILE_LISTS) if (Array.isArray(profile[key])) user.set(`profile.${key}`, profile[key]);

        await user.save();
        // The name and class are part of the session, so send a fresh one
        res.json({ user: publicUser(user), token: createSession(user) });
    } catch (err) {
        if (err.name === 'ValidationError') return res.status(400).json({ msg: 'One of the fields is too long.' });
        serverError(res, err);
    }
};

exports.resendVerification = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('+verifySentAt');
        if (user.emailVerified) return res.json({ msg: 'Your email is already verified.' });
        if (user.verifySentAt && Date.now() - user.verifySentAt < MINUTE) {
            return res.status(429).json({ msg: 'We just sent one. Wait a minute before asking again.' });
        }
        await startVerification(user);
        res.json({ msg: `Verification link sent to ${user.email}` });
    } catch (err) {
        console.error('Verification email failed:', err.message);
        res.status(502).json({ msg: 'The email could not be sent. Please try again later.' });
    }
};

exports.verifyEmail = async (req, res) => {
    try {
        // The token keeps working until it expires, so opening the link twice is harmless
        const user = await User.findOneAndUpdate(
            { verifyTokenHash: hash(req.body.token), verifyExpires: { $gt: new Date() } },
            { emailVerified: true }
        );
        if (!user) return res.status(400).json({ msg: 'This link has expired or is not valid.' });
        res.json({ msg: 'Your email is verified.' });
    } catch (err) {
        serverError(res, err);
    }
};

const sendReset = async email => {
    const user = await findByEmail(email, '+resetSentAt');
    if (!user || !user.isActive || (user.resetSentAt && Date.now() - user.resetSentAt < MINUTE)) return;
    const token = newToken();
    user.resetTokenHash = hash(token);
    user.resetExpires = new Date(Date.now() + 60 * MINUTE);
    user.resetSentAt = new Date();
    await user.save();
    await sendResetEmail(user, token);
};

exports.forgotPassword = (req, res) => {
    if (!req.body.email) return res.status(400).json({ msg: 'Enter your email address' });
    if (!canSend()) return res.status(503).json({ msg: 'Password reset isn’t available yet. Please contact the site owner.' });
    // Same answer, just as fast, whether or not the account exists
    inBackground(sendReset(req.body.email), 'Reset email failed:');
    res.json({ msg: 'If that address has an account, a reset link is on its way.' });
};

exports.resetPassword = async (req, res) => {
    try {
        if (!isPassword(req.body.password)) return res.status(400).json({ msg: `Password must be at least ${MIN_PASSWORD} characters` });
        // Clearing the token while finding it means a link can only ever be used once
        const user = await User.findOneAndUpdate(
            { resetTokenHash: hash(req.body.token), resetExpires: { $gt: new Date() } },
            { $unset: { resetTokenHash: 1, resetExpires: 1 }, $inc: { sessionVersion: 1 } },
            { new: true }
        );
        if (!user) return res.status(400).json({ msg: 'This link has expired or was already used.' });
        user.password = req.body.password;
        user.emailVerified = true; // they opened a link sent to this address
        await user.save();
        res.json({ msg: 'Password changed. Log in with your new one.' });
    } catch (err) {
        serverError(res, err);
    }
};
