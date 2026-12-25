const { generateJson } = require('../utils/gemini');
const extractText = require('../utils/extractText');
const { saveResult } = require('../utils/progress');

const MIN_LENGTH = 50;
const toList = value => (Array.isArray(value) ? value.map(String) : []);

exports.analyzeResume = async (req, res) => {
    let text = '';
    try {
        text = req.file
            ? await extractText(req.file.buffer, req.file.originalname)
            : String(req.body.resumeText || '').trim();
    } catch (err) {
        console.error('Resume text extraction error:', err.message);
        return res.status(400).json({ error: err.status === 400 ? err.message : 'This file could not be read. Try pasting the text instead.' });
    }

    if (req.file && !text) {
        return res.status(400).json({ error: 'No text was found in this file. If it is a scan, paste the text instead.' });
    }
    if (text.length < MIN_LENGTH) {
        return res.status(400).json({ error: `A resume needs at least ${MIN_LENGTH} characters of text.` });
    }

    try {
        const result = await generateJson(`You are a careers adviser reviewing a student's resume. Speak to them as "you".

Score it out of 100 by adding these up, and mark consistently:
- Clear structure and complete sections: 25
- Experience and projects described with specific results: 35
- Skills relevant to their field, backed by evidence: 25
- Clear, correct writing: 15

Resume:
${text.slice(0, 20000)}

Return only JSON: {"score": <0-100>, "strengths": [], "weaknesses": [], "nextSteps": [], "skillRecommendations": []}
Each list holds 2-4 short strings.`);

        const score = Math.round(Number(result.score));
        if (!(score >= 0 && score <= 100)) throw new Error('AI returned no usable score');

        const feedback = {
            strengths: toList(result.strengths),
            improvements: toList(result.weaknesses),
            nextSteps: toList(result.nextSteps),
            skills: toList(result.skillRecommendations)
        };
        // The resume itself is not stored, only the feedback on it
        const saved = await saveResult({
            user: req.user.id,
            kind: 'resume',
            title: req.file ? req.file.originalname.slice(0, 200) : 'Pasted resume',
            score,
            details: feedback
        });
        res.json({ score, ...feedback, saved });
    } catch (err) {
        console.error('Resume analysis error:', err.message);
        res.status(503).json({ error: 'Your resume could not be analyzed right now. Please try again in a minute.' });
    }
};
