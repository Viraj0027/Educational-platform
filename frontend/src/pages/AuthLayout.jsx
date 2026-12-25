import React from 'react';
import { Brand } from '../ui/index.jsx';
import './Auth.css';

const AuthLayout = ({ title, lead, aside, children }) => (
    <div className="auth">
        <aside className="auth-aside">
            <Brand />
            <p>{aside}</p>
        </aside>
        <main className="auth-main">
            <div className="auth-form">
                <h1>{title}</h1>
                <p className="muted">{lead}</p>
                {children}
            </div>
        </main>
    </div>
);

export default AuthLayout;
