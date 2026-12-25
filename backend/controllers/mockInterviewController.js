const { generateJson } = require('../utils/gemini');
const extractText = require('../utils/extractText');
const { saveResult } = require('../utils/progress');

const clamp = (value, max) => Math.min(max, Math.max(0, Math.round(Number(value) || 0)));
const toList = value => (Array.isArray(value) ? value.map(String) : []);

const describeRole = ({ jobRole, companyName, experienceLevel, technicalSkills }) =>
    `Role: ${jobRole}
Company: ${companyName}
Experience level: ${experienceLevel || 'entry'}
Technical skills: ${technicalSkills || 'not specified'}`;

exports.generateQuestions = async (req, res) => {
    try {
        const { jobRole, companyName } = req.body;
        if (!jobRole || !companyName) {
            return res.status(400).json({ error: 'Job role and company name are required' });
        }
        const count = Math.min(15, Math.max(1, parseInt(req.body.numberOfQuestions, 10) || 7));
        const resumeText = req.file ? await extractText(req.file.buffer, req.file.originalname) : '';

        const { questions } = await generateJson(`You are interviewing a candidate.
${describeRole(req.body)}
${resumeText ? `\nCandidate resume:\n${resumeText.slice(0, 15000)}\n` : ''}
Write exactly ${count} interview questions, mixing technical and behavioural, suited to the role and experience level. They will be read aloud, so keep each one short and plain.
Return only JSON: {"questions": ["question 1", "question 2"]}`);

        const list = toList(questions).slice(0, count);
        if (list.length === 0) throw new Error('AI returned no questions');
        res.json({ questions: list });
    } catch (err) {
        console.error('Mock interview questions error:', err.message);
        res.status(err.status === 400 ? 400 : 502).json({ error: 'Failed to generate interview questions' });
    }
};

exports.evaluateAnswer = async (req, res) => {
    try {
        const { question, answer } = req.body;
        if (!question || !answer) {
            return res.status(400).json({ error: 'Question and answer are required' });
        }

        const result = await generateJson(`You are an interview coach scoring one practice answer. Speak directly to the student as "you".
${describeRole(req.body)}

Question: ${question}
Answer: ${answer}

Return only JSON: {"score": <0-10>, "feedback": "one or two sentences", "suggestions": "one or two sentences"}`);

        res.json({
            score: clamp(result.score, 10),
            feedback: String(result.feedback || ''),
            suggestions: String(result.suggestions || '')
        });
    } catch (err) {
        console.error('Mock interview evaluation error:', err.message);
        res.status(502).json({ error: 'Failed to evaluate answer' });
    }
};

exports.generateReport = async (req, res) => {
    try {
        const { questions, answers } = req.body;
        if (!Array.isArray(questions) || !Array.isArray(answers) || questions.length === 0) {
            return res.status(400).json({ error: 'Questions and answers are required' });
        }

        const transcript = questions
            .map((q, i) => `Q${i + 1}: ${q}\nA${i + 1}: ${answers[i] || 'Skipped'}`)
            .join('\n\n');

        const report = await generateJson(`You are an interview coach writing a practice report for the student who gave these answers. Speak to them as "you", be honest and encouraging, and only suggest things the student can do. This is practice, not a hiring decision. Score skipped questions as 0.
${describeRole(req.body)}

${transcript}

Return only JSON: {"overallScore": <0-100>, "strengths": [], "improvements": [], "recommendations": [], "nextSteps": []}
Each list holds 2-4 short strings.`);

        const overallScore = clamp(report.overallScore, 100);
        const feedback = {
            strengths: toList(report.strengths),
            improvements: toList(report.improvements),
            recommendations: toList(report.recommendations),
            nextSteps: toList(report.nextSteps)
        };
        const saved = await saveResult({
            user: req.user.id,
            kind: 'interview',
            title: `${req.body.jobRole || 'Practice interview'}${req.body.companyName ? ` at ${req.body.companyName}` : ''}`.slice(0, 300),
            score: overallScore,
            details: { ...feedback, answers: questions.map((q, i) => ({ question: String(q), answer: String(answers[i] || '') })) }
        });
        res.json({ overallScore, ...feedback, saved });
    } catch (err) {
        console.error('Mock interview report error:', err.message);
        res.status(502).json({ error: 'Failed to generate interview report' });
    }
};
