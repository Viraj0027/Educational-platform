import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import api from '../api';
import { PageHead } from './AppShell.jsx';
import { Empty, Loading, Notice, Segmented, Spinner, toast } from '../ui/index.jsx';

const KINDS = { quiz: 'Quizzes', interview: 'Mock interviews', resume: 'Resume' };
const KIND = { quiz: 'Quiz', interview: 'Mock interview', resume: 'Resume check' };
const POINTS = 12;

const day = date => new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
const scoreTag = score => (score >= 70 ? 'tag-good' : score >= 40 ? 'tag-warn' : 'tag-bad');

export const useProgress = () => {
    const [state, setState] = useState({ loading: true, results: [], weakTopics: [] });
    const load = () => api.get('/progress')
        .then(res => setState({ loading: false, ...res.data }))
        .catch(err => {
            console.error('Failed to load progress:', err);
            setState({ loading: false, error: 'Your progress could not be loaded.', results: [], weakTopics: [] });
        });
    useEffect(() => { load(); }, []);
    return { ...state, reload: load };
};

const Trend = ({ kind, results }) => {
    // Oldest to newest. Retakes repeat the same questions, so they would flatter the line.
    const points = results.filter(r => r.kind === kind && !r.retake).slice(0, POINTS).reverse();
    if (points.length === 0) return null;
    const latest = points[points.length - 1];
    const change = latest.score - points[0].score;
    const x = i => (points.length === 1 ? 50 : (i / (points.length - 1)) * 100);
    const Arrow = change >= 0 ? TrendingUp : TrendingDown;

    return (
        <section className="card trend">
            <h3>{KINDS[kind]}</h3>
            <div className="trend-head">
                <strong>{latest.score}%</strong>
                <span className="muted">
                    {points.length === 1 ? 'First score. Do another to see your trend.'
                        : change === 0 ? `Same as ${day(points[0].createdAt)}`
                            : <><Arrow size={16} /> {change > 0 ? 'Up' : 'Down'} {Math.abs(change)} points since {day(points[0].createdAt)}</>}
                </span>
            </div>
            {points.length > 1 && (
                <div className="chart">
                    <div className="chart-y" aria-hidden="true"><span>100</span><span>50</span><span>0</span></div>
                    <div className="chart-plot" role="group" aria-label={`Last ${points.length} scores, oldest first`}>
                        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                            {[0, 50, 100].map(y => <line key={y} x1="0" x2="100" y1={y} y2={y} className="chart-grid" />)}
                            <polyline points={points.map((p, i) => `${x(i)},${100 - p.score}`).join(' ')} />
                        </svg>
                        {points.map((p, i) => (
                            <button
                                key={p._id} type="button" className="chart-dot" style={{ left: `${x(i)}%`, top: `${100 - p.score}%` }}
                                aria-label={`${day(p.createdAt)}: ${p.score}%, ${p.title}`}
                            >
                                <span className={`chart-tip ${x(i) > 60 ? 'left' : x(i) < 40 ? 'right' : ''} ${p.score > 60 ? 'below' : ''}`}><strong>{p.score}%</strong>{p.title}<br />{day(p.createdAt)}</span>
                            </button>
                        ))}
                    </div>
                    <div className="chart-x" aria-hidden="true"><span>{day(points[0].createdAt)}</span><span>{day(latest.createdAt)}</span></div>
                </div>
            )}
        </section>
    );
};

const Trends = ({ results }) => (
    <div className="trends">{Object.keys(KINDS).map(kind => <Trend key={kind} kind={kind} results={results} />)}</div>
);

// Weak topics, each with a button that writes a quiz around the questions this student missed
export const WeakTopics = ({ topics, onQuiz }) => {
    const [busy, setBusy] = useState('');
    if (topics.length === 0) return null;

    const practise = async t => {
        setBusy(t.subject + t.topic);
        try {
            const { data } = await api.post('/ai-quiz/generate-quiz', { ...t, difficulty: t.percentage < 40 ? 'easy' : 'medium', numQuestions: 5, practice: true });
            onQuiz(data);
        } catch (err) {
            console.error('Failed to create practice quiz:', err);
            toast(err.response?.data?.error || 'The practice quiz could not be created. Please try again.', 'bad');
        } finally {
            setBusy('');
        }
    };

    return (
        <section className="card stack weak">
            <div><h2>Practise your weak topics</h2><p>Each quiz is built from questions you got wrong. A topic clears once you get 70% right across your last 3 quizzes on it.</p></div>
            <ul className="list">
                {topics.slice(0, 4).map(t => (
                    <li key={t.subject + t.topic}>
                        <div><h3>{t.topic}</h3><p className="muted">{t.subject}, {t.correct} of {t.total} correct lately</p></div>
                        <button className="btn btn-primary btn-sm" disabled={!!busy} onClick={() => practise(t)}>{busy === t.subject + t.topic ? <><Spinner /> Writing quiz…</> : 'Practise'}</button>
                    </li>
                ))}
            </ul>
        </section>
    );
};

const useOpenQuiz = () => {
    const navigate = useNavigate();
    return quiz => navigate('/dashboard?view=quiz', { state: { quiz } });
};

export const HomeProgress = ({ onView }) => {
    const { results, weakTopics, error } = useProgress();
    const openQuiz = useOpenQuiz();
    if (error) return <Notice bad>{error}</Notice>;
    if (results.length === 0) return null;
    return (
        <>
            <WeakTopics topics={weakTopics} onQuiz={openQuiz} />
            <section className="stack">
                <div className="row row-between"><h2>Your progress</h2><button className="btn btn-quiet btn-sm" onClick={() => onView('progress')}>See all results</button></div>
                <Trends results={results} />
            </section>
        </>
    );
};

const LISTS = { strengths: 'Strengths', improvements: 'Improve', recommendations: 'Recommendations', nextSteps: 'Next steps', skills: 'Skills to build' };

const ResultDetail = ({ id, onBack, onDeleted }) => {
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        window.scrollTo(0, 0);
        api.get(`/progress/${id}`).then(res => setResult(res.data)).catch(err => setError(err.response?.data?.error || 'This result could not be loaded.'));
    }, [id]);

    const remove = async () => {
        if (!window.confirm('Delete this result? This cannot be undone.')) return;
        try {
            await api.delete(`/progress/${id}`);
            toast('Result deleted');
            onDeleted();
        } catch (err) {
            toast(err.response?.data?.error || 'This result could not be deleted.', 'bad');
        }
    };

    const d = result?.details || {};
    const lists = Object.entries(LISTS).filter(([key]) => d[key]?.length > 0);
    return (
        <>
            <div><button className="btn btn-quiet btn-sm" onClick={onBack}><ArrowLeft size={17} /> All results</button></div>
            {error && <Notice bad>{error}</Notice>}
            {!result ? !error && <Loading /> : (
                <>
                    <PageHead title={result.title}>{KIND[result.kind]}, {new Date(result.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</PageHead>
                    <section className="card report-top">
                        <p className={`score ${result.score < 70 ? 'score-low' : ''}`}>{result.score}%</p>
                        {result.kind === 'quiz' && <p>{result.correct} of {result.total} correct.{result.retake && ' This was a retake.'}</p>}
                    </section>
                    {lists.length > 0 && <section className="grid-2">{lists.map(([key, title]) => <div key={key} className="card stack-sm"><h2>{title}</h2><ul className="stack-sm">{d[key].map((t, i) => <li key={i}>{t}</li>)}</ul></div>)}</section>}
                    {d.missed?.length > 0 && (
                        <section className="card stack">
                            <h2>Questions you missed</h2>
                            <div>{d.missed.map((q, i) => <div key={i} className="review"><h3>{q.question}</h3><p>You chose {q.chosen || 'nothing'}. The answer is <strong>{q.correctAnswer}</strong>.</p></div>)}</div>
                        </section>
                    )}
                    {d.answers?.length > 0 && (
                        <section className="card stack">
                            <h2>Your answers</h2>
                            <ol className="list">{d.answers.map((a, i) => <li key={i}><div className="stack-sm"><h3>{a.question}</h3><p className="muted definition">{a.answer || 'Skipped'}</p></div></li>)}</ol>
                        </section>
                    )}
                    <div><button className="btn btn-danger" onClick={remove}><Trash2 size={17} /> Delete result</button></div>
                </>
            )}
        </>
    );
};

const Progress = () => {
    const { loading, results, weakTopics, error, reload } = useProgress();
    const [filter, setFilter] = useState('all');
    const [openId, setOpenId] = useState(null);
    const openQuiz = useOpenQuiz();

    if (openId) return <ResultDetail id={openId} onBack={() => setOpenId(null)} onDeleted={() => { setOpenId(null); reload(); }} />;

    const kinds = Object.keys(KINDS).filter(k => results.some(r => r.kind === k));
    const shown = results.filter(r => filter === 'all' || r.kind === filter);
    return (
        <>
            <PageHead title="Progress">Every score you’ve earned, and what to work on next.</PageHead>
            {loading ? <Loading /> : error ? <Notice bad>{error}</Notice> : results.length === 0 ? <Empty title="No results yet">Finish a quiz and your score will appear here.</Empty> : (
                <>
                    <WeakTopics topics={weakTopics} onQuiz={openQuiz} />
                    <Trends results={results} />
                    <section className="stack">
                        <div className="row row-between">
                            <h2>All results</h2>
                            {kinds.length > 1 && <Segmented label="Type of result" options={[['all', 'All'], ...kinds.map(k => [k, KINDS[k]])]} value={filter} onChange={setFilter} />}
                        </div>
                        <div className="card table-wrap">
                            <table className="table">
                                <thead><tr><th scope="col">Result</th><th scope="col">Date</th><th scope="col">Score</th></tr></thead>
                                <tbody>
                                    {shown.map(r => (
                                        <tr key={r._id}>
                                            <td><button className="link" onClick={() => setOpenId(r._id)}>{r.title}</button><small>{KIND[r.kind]}{r.retake ? ', retake' : ''}</small></td>
                                            <td className="nowrap">{day(r.createdAt)}</td>
                                            <td><span className={`tag ${scoreTag(r.score)}`}>{r.score}%</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </>
            )}
        </>
    );
};

export default Progress;
