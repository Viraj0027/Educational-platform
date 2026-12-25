import React, { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import api from '../api';
import AuthLayout from './AuthLayout.jsx';
import PasswordInput from './PasswordInput.jsx';
import { Notice, Spinner } from '../ui/index.jsx';

const Login = () => {
    const [form, setForm] = useState({ email: '', password: '' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();
    const location = useLocation();
    const notice = location.state?.notice || (location.search.includes('expired') && 'Your session ended. Please log in again.');

    const onChange = e => {
        setForm({ ...form, [e.target.name]: e.target.value });
        setError('');
    };

    const onSubmit = async e => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const res = await api.post('/auth/login', form);
            localStorage.setItem('token', res.data.token);
            navigate('/dashboard');
        } catch (err) {
            const msg = err.response?.data?.msg;
            setError(!err.response
                ? 'Cannot reach the server. Check that the backend is running.'
                : msg === 'Invalid Credentials' ? 'That email and password don’t match.' : msg || 'Login failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout title="Log in" lead="Pick up where you left off." aside="One more question, then we'll call it a day.">
            <form onSubmit={onSubmit}>
                {error ? <Notice bad>{error}</Notice> : notice && <Notice>{notice}</Notice>}
                <div className="field">
                    <label htmlFor="email">Email</label>
                    <input className="input" type="email" id="email" name="email" autoComplete="email" value={form.email} onChange={onChange} required />
                </div>
                <div className="field">
                    <div className="field-row"><label htmlFor="password">Password</label><Link to="/forgot-password">Forgot password?</Link></div>
                    <PasswordInput id="password" name="password" autoComplete="current-password" value={form.password} onChange={onChange} required />
                </div>
                <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
                    {loading ? <><Spinner /> Logging in…</> : 'Log in'}
                </button>
            </form>
            <p className="auth-switch">New here? <Link to="/register">Create an account</Link></p>
        </AuthLayout>
    );
};

export default Login;
