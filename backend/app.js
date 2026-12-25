const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = express();

// Behind Vercel's proxy, the visitor's address is in a header it sets. Rate limits need it.
if (process.env.VERCEL) app.set('trust proxy', 1);

// Connect once and share it. On Vercel this runs on the first request to each new instance.
let ready;
const connect = () => {
    ready = ready || (async () => {
        if (!process.env.MONGO_URI || !process.env.JWT_SECRET) throw new Error('MONGO_URI or JWT_SECRET is not set');
        await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000, socketTimeoutMS: 120000 });
        console.log('MongoDB connected successfully');
        await require('./models/Course').seed();
        await require('./models/Internship').seed();
    })().catch(err => {
        ready = null; // try again on the next request
        throw err;
    });
    return ready;
};

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Answers without the database, to check that the backend itself is running
app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api', async (req, res, next) => {
    try {
        await connect();
        next();
    } catch (err) {
        console.error('Database not available:', err.message);
        const msg = 'The site can’t reach its database right now. Please try again later.';
        res.status(503).json({ msg, error: msg });
    }
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/ai-quiz', require('./routes/aiQuiz'));
app.use('/api/ai-assistant', require('./routes/aiAssistant'));
app.use('/api/ai/voice-interview', require('./routes/voiceInterview'));
app.use('/api/ai/mock-interview', require('./routes/mockInterview'));
app.use('/api/publications', require('./routes/publications'));
app.use('/api/courses', require('./routes/courses'));
app.use('/api/subjects', require('./routes/subjects'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/quizzes', require('./routes/quizzes'));
app.use('/api/progress', require('./routes/progress'));
app.use('/api/resources', require('./routes/resources'));
app.use('/api/internships', require('./routes/internships'));
app.use('/api/resume', require('./routes/resume'));
app.use('/api/youtube', require('./routes/youtube'));
app.use('/api/plagiarism', require('./routes/plagiarism'));
app.use('/api/career-path', require('./routes/careerPath'));
app.use('/api/admin', require('./routes/admin'));

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// Return errors (such as rejected uploads) as JSON so the frontend can show them
app.use((err, req, res, next) => {
    console.error('Request error:', err.message);
    const status = err.status || (err.name === 'MulterError' ? 400 : 500);
    res.status(status).json({ error: status < 500 ? err.message : 'Server error' });
});

module.exports = { app, connect };
