const nodemailer = require('nodemailer');

const appUrl = () => {
    const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    return (process.env.APP_URL || (vercel ? `https://${vercel}` : 'http://localhost:5173')).replace(/\/$/, '');
};

// On a live site without SMTP settings, email features say so instead of pretending
exports.canSend = () => !!process.env.SMTP_HOST || process.env.NODE_ENV !== 'production';

const escapeHtml = text => text.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// Without SMTP settings, emails are printed in this terminal so the links can be used in development
async function sendMail({ to, subject, message, button, link }) {
    const text = `${message}\n\n${button}: ${link}\n`;
    if (!process.env.SMTP_HOST) {
        if (!exports.canSend()) throw new Error('Email is not set up: SMTP_HOST is missing');
        console.log(`\n--- Email (not sent, SMTP is not set up) ---\nTo: ${to}\nSubject: ${subject}\n\n${text}---\n`);
        return;
    }
    const port = Number(process.env.SMTP_PORT) || 587;
    const transport = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
    });
    await transport.sendMail({
        from: process.env.MAIL_FROM || process.env.SMTP_USER,
        to,
        subject,
        text,
        html: `<div style="font:16px/1.6 Arial,sans-serif;color:#2a2022;max-width:480px">
<p>${escapeHtml(message)}</p>
<p><a href="${link}" style="display:inline-block;padding:12px 22px;background:#a84f5b;color:#fff;border-radius:8px;text-decoration:none;font-weight:bold">${button}</a></p>
<p style="color:#6b5b5d;font-size:14px">If the button doesn't work, open this link:<br>${link}</p></div>`
    });
}

// The token sits after "#", so it is never sent to a web server or written to its logs
exports.sendVerifyEmail = (user, token) => sendMail({
    to: user.email,
    subject: 'Verify your EduPlatform email',
    message: `Hello ${user.firstName || 'there'}, confirm this is your email address. The link works for 24 hours.`,
    button: 'Verify email',
    link: `${appUrl()}/verify-email#${token}`
});

exports.sendResetEmail = (user, token) => sendMail({
    to: user.email,
    subject: 'Reset your EduPlatform password',
    message: `Hello ${user.firstName || 'there'}, use this link to choose a new password. It works once, for 1 hour. If you didn't ask for it, you can ignore this email.`,
    button: 'Choose a new password',
    link: `${appUrl()}/reset-password#${token}`
});
