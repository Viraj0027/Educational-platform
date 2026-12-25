const mongoose = require('mongoose');

// One finished quiz, mock interview or resume check, always scored out of 100
const ResultSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    kind: { type: String, enum: ['quiz', 'interview', 'resume'], required: true },
    title: { type: String, required: true, maxlength: 300 },
    score: { type: Number, required: true, min: 0, max: 100 },
    // Quizzes only
    subject: String,
    topic: String,
    standard: String,
    correct: Number,
    total: Number,
    retake: { type: Boolean, default: false }, // same questions again, so not counted as progress
    // Missed questions, or the full interview/resume feedback
    details: mongoose.Schema.Types.Mixed,
    createdAt: { type: Date, default: Date.now }
});

ResultSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Result', ResultSchema);
