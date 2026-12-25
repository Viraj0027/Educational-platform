import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api';
import AuthLayout from './AuthLayout.jsx';
import PasswordInput from './PasswordInput.jsx';
import { Notice, Spinner } from '../ui/index.jsx';

const ROLES = [['student', 'School'], ['ug', 'Undergrad'], ['pg', 'Postgrad']];

const validate = f => {
    const errors = {};
    if (!f.firstName.trim()) errors.firstName = 'Enter your first name';
    if (!f.lastName.trim()) errors.lastName = 'Enter your last name';
    if (!/\S+@\S+\.\S+/.test(f.email)) errors.email = 'Enter a valid email address';
    if (f.password.length < 6) errors.password = 'Use at least 6 characters';
    if (f.role === 'student' && !f.class) errors.class = 'Choose your class';
    return errors;
};

const Register = () => {
    const [form, setForm] = useState({ email: '', password: '', role: 'student', firstName: '', lastName: '', class: '' });
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const navigate = useNavigate();

    const onChange = e => {
        setForm({ ...form, [e.target.name]: e.target.value });
        setErrors({ ...errors, [e.target.name]: '', submit: '' });
    };

    const onSubmit = async e => {
        e.preventDefault();
        const found = validate(form);
        setErrors(found);
        const first = Object.keys(found)[0];
        if (first) return document.getElementById(first)?.focus();

        setLoading(true);
        try {
            const res = await api.post('/auth/register', { ...form, class: form.role === 'student' ? form.class : '' });
            localStorage.setItem('token', res.data.token);
            navigate('/dashboard');
        } catch (err) {
            const msg = err.response?.data?.msg;
            setErrors({
                submit: !err.response
                    ? 'Cannot reach the server. Check that the backend is running.'
                    : msg === 'User already exists' ? 'An account with this email already exists. Try logging in.' : msg || 'Sign-up failed. Please try again.'
            });
        } finally {
            setLoading(false);
        }
    };

    const props = name => ({
        id: name, name, value: form[name], onChange,
        'aria-invalid': !!errors[name], 'aria-describedby': errors[name] ? `${name}-error` : undefined
    });
    const error = name => errors[name] && <span className="field-error" id={`${name}-error`}>{errors[name]}</span>;

    return (
        <AuthLayout title="Create your account" lead="Your stage decides which tools you see." aside="Tell us where you are. We'll bring the questions.">
            <form onSubmit={onSubmit} noValidate>
                {errors.submit && <Notice bad>{errors.submit}</Notice>}
                <fieldset className="roles">
                    <legend>I'm studying at</legend>
                    {ROLES.map(([id, label]) => (
                        <label key={id}>
                            <input type="radio" name="role" value={id} checked={form.role === id} onChange={onChange} />{label}
                        </label>
                    ))}
                </fieldset>
                {form.role === 'student' && (
                    <div className="field">
                        <label htmlFor="class">Class</label>
                        <select className="input" {...props('class')}>
                            <option value="">Choose your class</option>
                            {Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>Class {i + 1}</option>)}
                        </select>
                        {error('class')}
                    </div>
                )}
                <div className="form-grid">
                    <div className="field"><label htmlFor="firstName">First name</label><input className="input" autoComplete="given-name" {...props('firstName')} />{error('firstName')}</div>
                    <div className="field"><label htmlFor="lastName">Last name</label><input className="input" autoComplete="family-name" {...props('lastName')} />{error('lastName')}</div>
                </div>
                <div className="field"><label htmlFor="email">Email</label><input className="input" type="email" autoComplete="email" {...props('email')} />{error('email')}</div>
                <div className="field">
                    <label htmlFor="password">Password</label>
                    <PasswordInput autoComplete="new-password" {...props('password')} />
                    {error('password') || <span className="hint">At least 6 characters</span>}
                </div>
                <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
                    {loading ? <><Spinner /> Creating account…</> : 'Create account'}
                </button>
            </form>
            <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
        </AuthLayout>
    );
};

export default Register;
