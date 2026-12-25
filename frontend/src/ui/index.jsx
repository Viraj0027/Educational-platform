import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, FileText, LoaderCircle, UploadCloud, X } from 'lucide-react';

export const LogoMark = ({ size = 30 }) => (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <path d="M2 6h6a8 8 0 0 1 8 8v14h-6a8 8 0 0 1-8-8z" fill="var(--rose-mid)" />
        <path d="M30 4v12a12 12 0 0 1-12 12V16A12 12 0 0 1 30 4z" fill="var(--logo-second, var(--lovebird))" />
    </svg>
);

export const Brand = ({ to = '/' }) => (
    <Link to={to} className="brand"><LogoMark /> EduPlatform</Link>
);

export const Spinner = ({ size = 18 }) => <LoaderCircle size={size} className="spin" aria-hidden="true" />;

export const Loading = ({ children = 'Loading…' }) => (
    <div className="empty" role="status"><Spinner size={26} /><p>{children}</p></div>
);

export const Empty = ({ title, children }) => (
    <div className="empty"><h3>{title}</h3>{children && <p>{children}</p>}</div>
);

export const Notice = ({ bad, children }) => (
    <div className={`notice ${bad ? 'notice-bad' : ''}`} role={bad ? 'alert' : 'status'}>
        {bad ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
        <div>{children}</div>
    </div>
);

export const Segmented = ({ label, options, value, onChange }) => (
    <div className="segmented" role="group" aria-label={label}>
        {options.map(([id, text]) => (
            <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{text}</button>
        ))}
    </div>
);

export const FileDrop = ({ id, file, onFile, accept, hint }) => {
    const [over, setOver] = useState(false);
    const pick = f => {
        if (!f) return;
        const ext = `.${f.name.split('.').pop().toLowerCase()}`;
        if (!accept.split(',').includes(ext)) return toast(`Choose a ${accept.replaceAll(',', ', ')} file.`, 'bad');
        if (f.size > 4 * 1024 * 1024) return toast('That file is larger than 4 MB.', 'bad');
        onFile(f);
    };
    return (
        <label
            htmlFor={id}
            className={`drop ${over ? 'over' : ''}`}
            onDragOver={e => { e.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={e => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]); }}
        >
            <input id={id} type="file" className="sr-only" accept={accept} onChange={e => { pick(e.target.files[0]); e.target.value = ''; }} />
            {file ? <FileText size={26} /> : <UploadCloud size={26} />}
            <strong>{file ? file.name : 'Choose a file or drop it here'}</strong>
            <span className="hint">{file ? 'Choose another file to replace it' : hint}</span>
        </label>
    );
};

// AI replies arrive as light markdown: bullets, numbered lines and **bold**
const inline = text => text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));

export const RichText = ({ children }) => {
    const blocks = [];
    for (const raw of String(children || '').split('\n')) {
        const line = raw.trim();
        if (!line) continue;
        const bullet = line.match(/^[•*-]\s+(.*)/);
        const last = blocks[blocks.length - 1];
        if (bullet && last?.list) last.list.push(bullet[1]);
        else if (bullet) blocks.push({ list: [bullet[1]] });
        else blocks.push({ text: line.replace(/^#+\s*/, '') });
    }
    return (
        <div className="rich">
            {blocks.map((b, i) => (b.list
                ? <ul key={i}>{b.list.map((t, j) => <li key={j}>{inline(t)}</li>)}</ul>
                : <p key={i}>{inline(b.text)}</p>))}
        </div>
    );
};

let push = () => {};
export const toast = (message, kind = 'good') => push({ id: Math.random(), message, kind });

export const Toasts = () => {
    const [items, setItems] = useState([]);
    const remove = id => setItems(list => list.filter(t => t.id !== id));
    useEffect(() => {
        push = t => {
            setItems(list => [...list.slice(-2), t]);
            setTimeout(() => remove(t.id), 6000);
        };
        return () => { push = () => {}; };
    }, []);
    return (
        <div className="toasts" role="status" aria-live="polite">
            {items.map(t => (
                <div key={t.id} className={`toast toast-${t.kind}`}>
                    {t.kind === 'bad' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
                    <span>{t.message}</span>
                    <button onClick={() => remove(t.id)} aria-label="Dismiss"><X size={16} /></button>
                </div>
            ))}
        </div>
    );
};
