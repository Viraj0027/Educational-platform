const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const text = { type: String, default: '', trim: true, maxlength: 200 };
const list = {
    type: [{ type: String, trim: true, maxlength: 100 }],
    validate: [items => items.length <= 30, 'Add at most 30 items']
};
// Never loaded unless asked for, so these can't leak through an API response
const secret = type => ({ type, select: false });

const UserSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: {
        type: String,
        enum: ['student', 'ug', 'pg', 'admin'],
        default: 'student'
    },
    firstName: text,
    lastName: text,
    profilePicture: { type: String, default: '' }, // small image as a data URL
    class: { type: String, default: '' }, // For students: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10
    profile: {
        studentId: text,
        course: text,
        department: text,
        year: text,
        semester: text,
        phone: text,
        address: text,
        skills: list,
        interests: list,
        achievements: list
    },
    isActive: { type: Boolean, default: true },
    emailVerified: { type: Boolean, default: false },
    verifyTokenHash: secret(String),
    verifyExpires: secret(Date),
    verifySentAt: secret(Date),
    resetTokenHash: secret(String),
    resetExpires: secret(Date),
    resetSentAt: secret(Date),
    sessionVersion: { type: Number, default: 0 }, // raised on password reset to end older sessions
    lastLogin: { type: Date, default: Date.now },
    createdAt: { type: Date, default: Date.now }
});

UserSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

module.exports = mongoose.model('User', UserSchema);
