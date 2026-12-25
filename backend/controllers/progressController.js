const mongoose = require('mongoose');
const Result = require('../models/Result');
const { findWeakTopics } = require('../utils/progress');

exports.getProgress = async (req, res) => {
    try {
        const results = await Result.find({ user: req.user.id })
            .select('-details -user -__v')
            .sort({ createdAt: -1 })
            .limit(200)
            .lean();
        res.json({ results, weakTopics: findWeakTopics(results) });
    } catch (err) {
        console.error('Progress error:', err.message);
        res.status(500).json({ error: 'Your progress could not be loaded.' });
    }
};

// Results are always looked up together with their owner, so nobody can open someone else's
const ownResult = req => ({ _id: req.params.id, user: req.user.id });

exports.getResult = async (req, res) => {
    try {
        const result = mongoose.isValidObjectId(req.params.id) && await Result.findOne(ownResult(req)).lean();
        if (!result) return res.status(404).json({ error: 'Result not found' });
        res.json(result);
    } catch (err) {
        console.error('Result error:', err.message);
        res.status(500).json({ error: 'This result could not be loaded.' });
    }
};

exports.deleteResult = async (req, res) => {
    try {
        const result = mongoose.isValidObjectId(req.params.id) && await Result.findOneAndDelete(ownResult(req));
        if (!result) return res.status(404).json({ error: 'Result not found' });
        res.json({ deleted: true });
    } catch (err) {
        console.error('Delete result error:', err.message);
        res.status(500).json({ error: 'This result could not be deleted.' });
    }
};
