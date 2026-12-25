const Result = require('../models/Result');

const PASS = 70;
const RECENT = 3; // attempts per topic that decide whether it is still weak

// A failed save must not cost the student the feedback they just earned
const saveResult = async data => {
    try {
        await Result.create(data);
        return true;
    } catch (err) {
        console.error('Could not save result:', err.message);
        return false;
    }
};

const topicKey = r => `${r.subject}|${r.topic}`.trim().toLowerCase();

// Topics where the latest attempts together are below the pass mark. `results` is newest first.
const findWeakTopics = results => {
    const topics = new Map();
    for (const r of results) {
        if (r.kind !== 'quiz' || r.retake || !r.topic || !r.total) continue;
        const key = topicKey(r);
        const recent = topics.get(key) || [];
        if (recent.length < RECENT) topics.set(key, [...recent, r]);
    }
    return [...topics.values()]
        .map(recent => {
            const correct = recent.reduce((sum, r) => sum + r.correct, 0);
            const total = recent.reduce((sum, r) => sum + r.total, 0);
            const { subject, topic, standard } = recent[0];
            return { subject, topic, standard, correct, total, percentage: Math.round((correct / total) * 100) };
        })
        .filter(t => t.percentage < PASS)
        .sort((a, b) => a.percentage - b.percentage);
};

// Questions this student recently got wrong on one topic
const findMissed = async (user, subject, topic) => {
    const results = await Result.find({ user, kind: 'quiz', retake: false }).sort({ createdAt: -1 }).limit(100).lean();
    return results
        .filter(r => topicKey(r) === topicKey({ subject, topic }))
        .slice(0, RECENT)
        .flatMap(r => r.details?.missed || [])
        .slice(0, 8);
};

module.exports = { saveResult, findWeakTopics, findMissed };
