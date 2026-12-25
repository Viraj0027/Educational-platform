import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import AuthLayout from './AuthLayout.jsx';
import PasswordInput from './PasswordInput.jsx';
import { Loading, Notice, Spinner } from '../ui/index.jsx';
import { getUser, signOut } from '../ui/session.js';

const errorText = err => (err.response ? err.response.data?.msg || 'Something went wrong. Please try again.' : 'Cannot reach the server. Check that the backend is running.');
const linkToken = () => window.location.hash.slice(1);

export const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const [sent, setSent] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const onSubmit = async e => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await api.post('/auth/forgot-password', { email });
            setSent(true);
        } catch (err) {
            setError(errorText(err));
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout title={sent ? 'Check your email' : 'Reset your password'} lead={sent ? '' : 'We’ll email you a link to choose a new one.'} aside="Forgetting is part of learning.">
            {sent ? (
                <>
                    <p>If <strong>{email}</strong> has an account, a reset link is on its way. It works for 1 hour.</p>
                    <p className="muted">Nothing after a few minutes? Check your spam folder.</p>
                    <div className="auth-switch"><button className="btn btn-secondary" onClick={() => setSent(false)}>Try another address</button></div>
                </>
            ) : (
                <form onSubmit={onSubmit}>
                    {error && <Notice bad>{error}</Notice>}
                    <div className="field"><label htmlFor="email">Email</label><input className="input" type="email" id="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>
                    <button className="btn btn-primary btn-lg btn-block" disabled={loading}>{loading ? <><Spinner /> Sending…</> : 'Send reset link'}</button>
                </form>
            )}
            <p className="auth-switch"><Link to="/login">Back to log in</Link></p>
        </AuthLayout>
    );
};

export const ResetPassword = () => {
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(linkToken() ? '' : 'This link is incomplete. Open it again from your email.');
    const navigate = useNavigate();

    const onSubmit = async e => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await api.post('/auth/reset-password', { token: linkToken(), password });
            signOut();
            navigate('/login', { replace: true, state: { notice: 'Password changed. Log in with your new one.' } });
        } catch (err) {
            setError(errorText(err));
            setLoading(false);
        }
    };

    return (
        <AuthLayout title="Choose a new password" lead="This logs you out on every device." aside="Forgetting is part of learning.">
            <form onSubmit={onSubmit}>
                {error && <Notice bad>{error}</Notice>}
                <div className="field">
                    <label htmlFor="password">New password</label>
                    <PasswordInput id="password" autoComplete="new-password" minLength={6} value={password} onChange={e => setPassword(e.target.value)} required />
                    <span className="hint">At least 6 characters</span>
                </div>
                <button className="btn btn-primary btn-lg btn-block" disabled={loading || !linkToken()}>{loading ? <><Spinner /> Saving…</> : 'Save new password'}</button>
            </form>
            <p className="auth-switch"><Link to="/forgot-password">Send a new link</Link></p>
        </AuthLayout>
    );
};

export const VerifyEmail = () => {
    const [state, setState] = useState({ loading: true });

    useEffect(() => {
        api.post('/auth/verify-email', { token: linkToken() })
            .then(() => setState({ ok: true }))
            .catch(err => setState({ error: errorText(err) }));
    }, []);

    return (
        <AuthLayout title={state.ok ? 'Email verified' : state.error ? 'Link not accepted' : 'Verifying your email'} lead="" aside="One more question, then we'll call it a day.">
            {state.loading && <Loading>One moment…</Loading>}
            {state.ok && <p>Thanks. We can now help you back in if you forget your password.</p>}
            {state.error && <><Notice bad>{state.error}</Notice><p>Log in and choose “Resend link” to get a new one.</p></>}
            {!state.loading && <div className="auth-switch"><Link className="btn btn-primary" to={getUser() ? '/dashboard' : '/login'}>{getUser() ? 'Open dashboard' : 'Log in'}</Link></div>}
        </AuthLayout>
    );
};
