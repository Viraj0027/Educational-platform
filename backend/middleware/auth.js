const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Checks if user is logged in, and that the account still allows this session
const checkAuth = async (req, res, next) => {
    const token = req.header('x-auth-token');
    if (!token) return res.status(401).json({ msg: 'No token, authorization denied' });

    let session;
    try {
        session = jwt.verify(token, process.env.JWT_SECRET).user;
    } catch (err) {
        return res.status(401).json({ msg: 'Token is not valid' });
    }

    try {
        const user = await User.findById(session.id).select('role isActive sessionVersion').lean();
        if (!user || !user.isActive || (user.sessionVersion || 0) !== (session.v || 0)) {
            return res.status(401).json({ msg: 'Please log in again' });
        }
        req.user = { ...session, role: user.role };
        next();
    } catch (err) {
        next(err);
    }
};

// Checks if user has the required role
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ msg: 'Forbidden: You do not have the required role.' });
        }
        next();
    };
};

module.exports = { checkAuth, authorize };
