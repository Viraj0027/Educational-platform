const { generateJson } = require('../utils/gemini');
const { findMissed } = require('../utils/progress');

const LETTER = /^\(?([A-D])[).:]\s+/;

const shuffle = list => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
};

// The AI tends to put the right answer first and sometimes adds "A)" to options.
// Remove the letters, shuffle, and return null when the answer matches no option.
const cleanQuestion = q => {
    if (!q || !q.question || !Array.isArray(q.options) || q.options.length < 2) return null;
    let options = q.options.map(o => String(o).trim());
    let answer = String(q.correctAnswer ?? '').trim();

    if (!options.includes(answer)) {
        const letter = answer.match(/^\(?([A-D])(?:[).:]|$)/);
        const byLetter = letter && options[letter[1].charCodeAt(0) - 65];
        answer = options.find(o => o.replace(LETTER, '') === answer) || byLetter;
        if (!answer) return null;
    }
    if (options.every(o => LETTER.test(o))) {
        options = options.map(o => o.replace(LETTER, ''));
        answer = answer.replace(LETTER, '');
    }
    return {
        question: String(q.question),
        options: shuffle([...new Set(options)]),
        correctAnswer: answer,
        explanation: String(q.explanation || '')
    };
};

exports.generateQuiz = async (req, res) => {
    const { standard, subject, topic, difficulty = 'medium', practice } = req.body;
    const count = Math.min(20, Math.max(1, parseInt(req.body.numQuestions, 10) || 5));

    if (!standard || !subject || !topic) {
        return res.status(400).json({ error: 'Level, subject and topic are required' });
    }

    const audience = /^\d+$/.test(standard) ? `Class ${standard}` : standard;

    try {
        const missed = practice ? await findMissed(req.user.id, subject, topic) : [];
        const focus = missed.length > 0
            ? `\nThis student recently got these questions wrong:\n${missed.map(q => `- ${q.question} (correct answer: ${q.correctAnswer})`).join('\n')}\nWrite new questions that practise the same ideas in a different way. Do not repeat the questions above. Explain each answer clearly.\n`
            : '';
        const quiz = await generateJson(`Write a ${difficulty} multiple choice quiz for ${audience} students.
Subject: ${subject}
Topic: ${topic}
${focus}
Write exactly ${count} questions, each with 4 different options and one correct answer. Suit the wording and depth to the level.
Do not number or letter the options, and do not refer to options by letter in the explanation.
Return only JSON:
{"title": "short title", "description": "one sentence", "questions": [{"question": "", "options": ["", "", "", ""], "correctAnswer": "exact text of the correct option", "explanation": "one or two sentences"}]}`);

        const questions = (Array.isArray(quiz.questions) ? quiz.questions : []).map(cleanQuestion).filter(Boolean).slice(0, count);
        if (questions.length === 0) throw new Error('AI returned no usable questions');

        res.json({
            title: String(quiz.title || `${subject}: ${topic}`),
            description: String(quiz.description || ''),
            questions,
            standard,
            subject,
            topic,
            difficulty,
            createdAt: new Date()
        });
    } catch (err) {
        console.error('Quiz generation error:', err.message);
        res.status(503).json({ error: 'The quiz could not be created right now. Please try again in a minute.' });
    }
};
