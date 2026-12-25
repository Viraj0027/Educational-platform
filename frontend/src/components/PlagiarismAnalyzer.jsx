import React, { useState } from 'react';
import api from '../api';
import { PageHead } from './AppShell.jsx';
import { FileDrop, Notice, RichText, Segmented, Spinner } from '../ui/index.jsx';

const LIMIT = 10000;
const TAGS = { high: 'tag-bad', medium: 'tag-warn', low: 'tag-good' };
const asText = value => (typeof value === 'string' ? value : JSON.stringify(value));

const PlagiarismAnalyzer = () => {
    const [method, setMethod] = useState('text');
    const [text, setText] = useState('');
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [analysis, setAnalysis] = useState(null);
    const ready = method === 'text' ? text.trim() && text.length <= LIMIT : file;

    const submit = async e => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setAnalysis(null);
        try {
            let res;
            if (method === 'text') {
                res = await api.post('/plagiarism/analyze-text', { text });
            } else {
                const body = new FormData();
                body.append('document', file);
                res = await api.post('/plagiarism/analyze-document', body);
            }
            setAnalysis(res.data.result.analysis);
        } catch (err) {
            console.error('Plagiarism analysis error:', err);
            setError(err.response?.data?.error || 'The check could not be completed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const clear = () => { setText(''); setFile(null); setAnalysis(null); setError(''); };
    const risk = analysis?.plagiarismPercentage;

    return (
        <>
            <PageHead title="Plagiarism check">Find passages that may need a citation or a rewrite.</PageHead>
            <form className="card stack" onSubmit={submit}>
                <div><Segmented label="Source" options={[['text', 'Paste text'], ['file', 'Upload file']]} value={method} onChange={setMethod} /></div>
                {method === 'text'
                    ? (
                        <div className="field">
                            <label htmlFor="plag-text">Text to check</label>
                            <textarea id="plag-text" className="input" rows="9" value={text} onChange={e => setText(e.target.value)} />
                            <span className={text.length > LIMIT ? 'field-error' : 'hint'}>{text.length.toLocaleString()} of {LIMIT.toLocaleString()} characters</span>
                        </div>
                    )
                    : <FileDrop id="plag-file" file={file} onFile={setFile} accept=".pdf,.docx,.txt" hint="PDF, DOCX or TXT, up to 4 MB" />}
                <div className="row">
                    <button className="btn btn-primary" disabled={!ready || loading}>{loading ? <><Spinner /> Checking…</> : 'Check for plagiarism'}</button>
                    <button type="button" className="btn btn-quiet" onClick={clear} disabled={loading}>Clear</button>
                    {loading && <span className="hint">This can take up to 30 seconds.</span>}
                </div>
                {error && <Notice bad>{error}</Notice>}
            </form>
            {analysis && (
                <div className="stack" aria-live="polite">
                    <section className="card stack">
                        <div className="report-top">
                            <p className={`score ${analysis.originalityScore < 60 ? 'score-low' : ''}`}>{analysis.originalityScore}%</p>
                            <div>
                                <h2>Estimated originality</h2>
                                <p><span className={`tag ${risk < 20 ? 'tag-good' : risk < 40 ? 'tag-warn' : 'tag-bad'}`}>{risk < 20 ? 'Low' : risk < 40 ? 'Medium' : 'High'} risk, {risk}%</span></p>
                            </div>
                        </div>
                        {analysis.summary && <RichText>{asText(analysis.summary)}</RichText>}
                        <p className="hint">This is an AI estimate. It does not compare your work with a database of published sources.</p>
                    </section>
                    {analysis.flaggedSections?.length > 0 && (
                        <section className="card stack">
                            <h2>Flagged passages</h2>
                            <ul className="list">
                                {analysis.flaggedSections.map((s, i) => {
                                    const level = String(s.severity || 'medium').toLowerCase();
                                    return (
                                        <li key={i}>
                                            <div className="stack-sm">
                                                <p>“{s.text}”</p>
                                                <p className="muted">{s.suggestion}</p>
                                                <p><span className={`tag ${TAGS[level] || 'tag-warn'}`}>{level[0].toUpperCase() + level.slice(1)}{s.confidence ? `, ${Math.round(s.confidence * 100)}% sure` : ''}</span></p>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </section>
                    )}
                    {analysis.recommendations?.length > 0 && (
                        <section className="card stack-sm"><h2>What to do next</h2><ul className="stack-sm">{[].concat(analysis.recommendations).map((r, i) => <li key={i}>{asText(r)}</li>)}</ul></section>
                    )}
                </div>
            )}
        </>
    );
};

export default PlagiarismAnalyzer;
