import React, { useState } from 'react';
import api from '../api';
import { PageHead } from './AppShell.jsx';
import { FileDrop, Notice, Segmented, Spinner, toast } from '../ui/index.jsx';

const ResumeAnalyzer = () => {
    const [method, setMethod] = useState('file');
    const [file, setFile] = useState(null);
    const [text, setText] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [result, setResult] = useState(null);
    const ready = method === 'file' ? !!file : text.trim().length >= 50;

    const analyze = async () => {
        setLoading(true);
        setError('');
        setResult(null);
        try {
            let body = { resumeText: text };
            if (method === 'file') {
                body = new FormData();
                body.append('resume', file);
            }
            const { data } = await api.post('/resume/analyze', body);
            setResult({
                score: data.score,
                lists: [
                    ['Strengths', data.strengths],
                    ['Improve', data.improvements],
                    ['Next steps', data.nextSteps],
                    ['Skills to build', data.skills]
                ].filter(([, items]) => items.length > 0)
            });
            if (!data.saved) toast('This result could not be saved to your progress.', 'bad');
        } catch (err) {
            console.error('Resume analysis error:', err);
            setError(err.response?.data?.error || 'Your resume could not be analyzed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <PageHead title="Resume analyzer">Get feedback on what works, what’s missing and what to do next.</PageHead>
            <section className="card stack">
                <div><Segmented label="Resume source" options={[['file', 'Upload file'], ['text', 'Paste text']]} value={method} onChange={setMethod} /></div>
                {method === 'file'
                    ? <FileDrop id="resume-file" file={file} onFile={setFile} accept=".pdf,.docx,.txt" hint="PDF, DOCX or TXT, up to 4 MB" />
                    : (
                        <div className="field">
                            <label htmlFor="resume-text">Resume text</label>
                            <textarea id="resume-text" className="input resume-textarea" rows="10" value={text} onChange={e => setText(e.target.value)} />
                            <span className="hint">At least 50 characters</span>
                        </div>
                    )}
                <div><button className="btn btn-primary" disabled={!ready || loading} onClick={analyze}>{loading ? <><Spinner /> Analyzing…</> : 'Analyze resume'}</button></div>
                {error && <Notice bad>{error}</Notice>}
            </section>
            {result && (
                <div className="stack" aria-live="polite">
                <section className="card report-top"><p className={`score ${result.score < 70 ? 'score-low' : ''}`}>{result.score}<small>/100</small></p><p className="muted">An AI estimate of structure, experience, skills and writing. Improve your resume, then check it again to see the change.</p></section>
                <section className="grid-2">
                    {result.lists.map(([title, items]) => <div key={title} className="card stack-sm"><h2>{title}</h2><ul className="stack-sm">{items.map((t, i) => <li key={i}>{t}</li>)}</ul></div>)}
                </section>
                </div>
            )}
        </>
    );
};

export default ResumeAnalyzer;
