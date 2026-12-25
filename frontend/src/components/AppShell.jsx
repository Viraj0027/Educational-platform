import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { Brand, toast } from '../ui/index.jsx';
import api from '../api';
import { useAccount } from '../ui/account.js';
import { getUser, signOut } from '../ui/session.js';
import './app.css';

const STAGES = { student: 'School', ug: 'Undergraduate', pg: 'Postgraduate', admin: 'Administrator' };

// The open tool lives in the URL (?view=quiz), so refresh and the back button work
export const useView = views => {
    const [params, setParams] = useSearchParams();
    const view = views.some(v => v.id === params.get('view')) ? params.get('view') : views[0].id;
    return [view, id => setParams(id === views[0].id ? {} : { view: id })];
};

const VerifyBanner = () => {
    const [sending, setSending] = useState(false);
    const resend = async () => {
        setSending(true);
        try {
            toast((await api.post('/auth/resend-verification')).data.msg);
        } catch (err) {
            toast(err.response?.data?.msg || 'The email could not be sent. Please try again later.', 'bad');
        } finally {
            setSending(false);
        }
    };
    return (
        <div className="verify">
            <span>Verify your email so you can get back in if you forget your password.</span>
            <button className="btn btn-secondary btn-sm" disabled={sending} onClick={resend}>Resend link</button>
        </div>
    );
};

const AppShell = ({ views, view, onView, children }) => {
    const user = getUser();
    const { account } = useAccount();
    const photo = account?.profilePicture;
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);

    useEffect(() => {
        window.scrollTo(0, 0);
        setOpen(false);
    }, [view]);

    useEffect(() => {
        const close = e => e.key === 'Escape' && setOpen(false);
        window.addEventListener('keydown', close);
        return () => window.removeEventListener('keydown', close);
    }, []);

    const logout = () => { signOut(); navigate('/login'); };

    return (
        <div className="shell">
            <header className="shell-bar">
                <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}><Menu size={22} /></button>
                <Brand to="/dashboard" />
            </header>
            {open && <div className="shell-scrim" onClick={() => setOpen(false)} />}
            <aside className={`side ${open ? 'open' : ''}`}>
                <div className="side-top">
                    <Brand to="/dashboard" />
                    <button className="icon-btn side-close" onClick={() => setOpen(false)} aria-label="Close menu"><X size={22} /></button>
                </div>
                <nav aria-label="Tools">
                    {views.map(({ id, label, icon: Icon }) => (
                        <button key={id} className="side-link" aria-current={view === id ? 'page' : undefined} onClick={() => { onView(id); setOpen(false); }}>
                            <Icon size={19} /> {label}
                        </button>
                    ))}
                </nav>
                <div className="side-foot">
                    <Link to="/profile" className="side-user">
                        <span className="avatar" aria-hidden="true" style={photo ? { backgroundImage: `url(${photo})` } : undefined}>{!photo && user?.name[0]?.toUpperCase()}</span>
                        <span><strong>{user?.name}</strong><small>{STAGES[user?.role]}{user?.class ? `, Class ${user.class}` : ''}</small></span>
                    </Link>
                    <button className="side-link" onClick={logout}><LogOut size={19} /> Log out</button>
                </div>
            </aside>
            <main className="shell-main">{account?.canVerify && !account.emailVerified && <VerifyBanner />}<div className="page">{children}</div></main>
        </div>
    );
};

export const PageHead = ({ title, children }) => (
    <header className="page-head"><h1>{title}</h1>{children && <p>{children}</p>}</header>
);

// Home screen tool list; the first tool is featured
export const ToolGrid = ({ tools, onView }) => (
    <div className="tools">
        {tools.map(({ id, label, icon: Icon, blurb }) => (
            <button key={id} className="tool" onClick={() => onView(id)}>
                <Icon size={26} />
                <span><strong>{label}</strong><span>{blurb}</span></span>
            </button>
        ))}
    </div>
);

export default AppShell;
