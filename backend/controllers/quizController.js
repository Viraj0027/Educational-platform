const { Quiz, Question } = require('../models/Quiz');
const { saveResult } = require('../utils/progress');

// Get all available quizzes with their questions
exports.getQuizzes = async (req, res) => {
    try {
        const quizzes = await Quiz.find();
        const quizzesWithQuestions = await Promise.all(
            quizzes.map(async (quiz) => {
                const questions = await Question.find({ quiz: quiz._id }, '-correctAnswer'); // Exclude correct answers
                return { ...quiz.toObject(), questions };
            })
        );
        res.json(quizzesWithQuestions);
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

// Mark a quiz, save the result and return the score
exports.submitQuiz = async (req, res) => {
    const { quizId, quizData, retake } = req.body;
    const answers = req.body.answers || {};
    try {
        let quiz;
        let questions;
        if (quizData && Array.isArray(quizData.questions)) {
            quiz = quizData; // AI quizzes are not stored, so the page sends the questions back
            questions = quizData.questions.slice(0, 50);
        } else if (quizId) {
            quiz = await Quiz.findById(String(quizId)).lean();
            questions = quiz ? await Question.find({ quiz: quiz._id }).lean() : [];
        }
        if (!questions || questions.length === 0) {
            return res.status(400).json({ error: 'Quiz ID or quiz data required' });
        }

        // Saved questions are keyed by _id, AI questions by their text
        const missed = questions
            .map(q => ({ question: String(q.question || q.text), chosen: answers[q._id || q.question], correctAnswer: q.correctAnswer }))
            .filter(q => q.chosen !== q.correctAnswer);

        const totalQuestions = questions.length;
        const correctAnswers = totalQuestions - missed.length;
        const percentage = Math.round((correctAnswers / totalQuestions) * 100);
        const text = (value, max = 200) => String(value || '').trim().slice(0, max);

        const saved = await saveResult({
            user: req.user.id,
            kind: 'quiz',
            title: text(quiz.title) || 'Quiz',
            subject: text(quiz.subject),
            topic: text(quiz.topic || quiz.title),
            standard: text(quiz.standard || req.user.class),
            score: percentage,
            correct: correctAnswers,
            total: totalQuestions,
            retake: !!retake,
            details: { missed: missed.map(q => ({ question: q.question.slice(0, 1000), chosen: text(q.chosen, 500), correctAnswer: text(q.correctAnswer, 500) })) }
        });

        res.json({ score: percentage, percentage, correctAnswers, totalQuestions, saved });
    } catch (err) {
        console.error('Submit quiz error:', err);
        res.status(500).json({ error: 'Your answers could not be submitted. Please try again.' });
    }
};
