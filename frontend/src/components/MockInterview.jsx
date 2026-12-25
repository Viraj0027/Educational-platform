import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, Volume2 } from 'lucide-react';
import api from '../api';
import { PageHead } from './AppShell.jsx';
import { FileDrop, Notice, Spinner, toast } from '../ui/index.jsx';

const SETUP = { jobRole: '', companyName: '', experienceLevel: 'entry', technicalSkills: '' };
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

const formatTime = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

const speak = text => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
};

const fallbackQuestions = ({ companyName, technicalSkills }) => [
    'Tell me about yourself and your relevant experience.',
    'Walk me through a technical project you have worked on.',
    'Which programming languages are you most comfortable with?',
    'How do you approach a complex technical problem?',
    `Describe your experience with ${technicalSkills || 'the tools this role needs'}.`,
    'How have you worked with databases?',
    `Why are you interested in this position at ${companyName}?`
];

const MockInterview = () => {
    const [stage, setStage] = useState('setup'); // setup, interview, review
    const [setup, setSetup] = useState(SETUP);
    const [resume, setResume] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [answers, setAnswers] = useState([]);
    const [index, setIndex] = useState(0);
    const [answer, setAnswer] = useState('');
    const [verdict, setVerdict] = useState(null); // feedback on the current answer
    const [report, setReport] = useState(null);
    const [recording, setRecording] = useState(false);
    const [busy, setBusy] = useState(false);
    const [seconds, setSeconds] = useState(0);
    const recognitionRef = useRef(null);
    const last = index === questions.length - 1;

    useEffect(() => {
        if (stage !== 'interview') return undefined;
        const timer = setInterval(() => setSeconds(s => s + 1), 1000);
        return () => clearInterval(timer);
    }, [stage]);

    useEffect(() => () => {
        recognitionRef.current?.stop();
        window.speechSynthesis?.cancel();
    }, []);

    const onSetup = e => setSetup({ ...setup, [e.target.name]: e.target.value });

    const start = async e => {
        e.preventDefault();
        setBusy(true);
        let list;
        try {
            const body = new FormData();
            Object.entries(setup).forEach(([k, v]) => body.append(k, v));
            body.append('numberOfQuestions', 7);
            if (resume) body.append('resume', resume);
            list = (await api.post('/ai/mock-interview/generate-questions', body)).data.questions;
        } catch (err) {
            console.error('Error generating questions:', err);
            toast('Tailored questions are unavailable, so we’re using standard ones.', 'bad');
            list = fallbackQuestions(setup);
        }
        setQuestions(list);
        setAnswers(list.map(() => ''));
        setIndex(0);
        setSeconds(0);
        setAnswer('');
        setVerdict(null);
        setBusy(false);
        setStage('interview');
        speak(list[0]);
    };

    const stopRecording = () => {
        recognitionRef.current?.stop();
        setRecording(false);
    };

    const startRecording = () => {
        window.speechSynthesis?.cancel();
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.lang = 'en-US';
        recognition.onresult = event => {
            for (let i = event.resultIndex; i < event.results.length; i++) {
                if (event.results[i].isFinal) setAnswer(prev => `${prev}${event.results[i][0].transcript.trim()} `);
            }
        };
        recognition.onerror = event => {
            if (event.error === 'aborted' || event.error === 'no-speech') return;
            toast(event.error === 'not-allowed' ? 'Allow microphone access to record, or type your answer.' : 'Recording stopped. You can type your answer instead.', 'bad');
        };
        recognition.onend = () => setRecording(false);
        recognitionRef.current = recognition;
        recognition.start();
        setRecording(true);
    };

    const finish = async finalAnswers => {
        stopRecording();
        window.speechSynthesis?.cancel();
        setBusy(true);
        try {
            const { data } = await api.post('/ai/mock-interview/generate-report', { ...setup, questions, answers: finalAnswers, timeSpent: seconds });
            setReport(data);
            if (!data.saved) toast('This report could not be saved to your progress.', 'bad');
        } catch (err) {
            console.error('Error generating report:', err);
            setReport(null);
        } finally {
            setBusy(false);
            setStage('review');
        }
    };

    const advance = finalAnswers => {
        if (last) return finish(finalAnswers);
        setIndex(index + 1);
        setAnswer('');
        setVerdict(null);
        speak(questions[index + 1]);
    };

    const save = text => {
        const next = answers.map((a, i) => (i === index ? text : a));
        setAnswers(next);
        return next;
    };

    const submit = async () => {
        stopRecording();
        setBusy(true);
        save(answer.trim());
        try {
            const { data } = await api.post('/ai/mock-interview/evaluate-answer', { ...setup, question: questions[index], answer });
            setVerdict(data);
        } catch (err) {
            console.error('Error evaluating answer:', err);
            setVerdict({ failed: true });
        } finally {
            setBusy(false);
        }
    };

    const skip = () => { stopRecording(); advance(save('')); };

    if (stage === 'setup') {
        return (
            <>
                <PageHead title="Mock interview">Seven questions for the role you want, with a score and advice on every answer.</PageHead>
                <form className="card stack" onSubmit={start}>
                    <div className="form-grid">
                        <div className="field"><label htmlFor="jobRole">Job role</label><input id="jobRole" name="jobRole" className="input" placeholder="Software engineer" required value={setup.jobRole} onChange={onSetup} /></div>
                        <div className="field"><label htmlFor="companyName">Company</label><input id="companyName" name="companyName" className="input" placeholder="Infosys" required value={setup.companyName} onChange={onSetup} /></div>
                        <div className="field">
                            <label htmlFor="experienceLevel">Experience</label>
                            <select id="experienceLevel" name="experienceLevel" className="input" value={setup.experienceLevel} onChange={onSetup}>
                                <option value="entry">Entry level (0–2 years)</option>
                                <option value="mid">Mid level (2–5 years)</option>
                                <option value="senior">Senior (5+ years)</option>
                            </select>
                        </div>
                        <div className="field"><label htmlFor="technicalSkills">Skills (optional)</label><input id="technicalSkills" name="technicalSkills" className="input" placeholder="Java, React, AWS" value={setup.technicalSkills} onChange={onSetup} /></div>
                    </div>
                    <div className="field">
                        <span className="field-label">Resume (optional)</span>
                        <FileDrop id="interview-resume" file={resume} onFile={setResume} accept=".pdf,.docx,.txt" hint="PDF, DOCX or TXT. Questions will refer to it." />
                    </div>
                    <div className="row">
                        <button className="btn btn-primary btn-lg" disabled={busy || !setup.jobRole.trim() || !setup.companyName.trim()}>{busy ? <><Spinner /> Writing your questions…</> : 'Start interview'}</button>
                        <span className="hint">Questions are read aloud, so check your volume.</span>
                    </div>
                </form>
            </>
        );
    }

    if (stage === 'interview') {
        return (
            <>
                <div className="stack-sm">
                    <div className="row row-between"><strong>Question {index + 1} of {questions.length}</strong><span className="muted" aria-label="Time spent">{formatTime(seconds)}</span></div>
                    <div className="meter"><span style={{ width: `${((index + 1) / questions.length) * 100}%` }} /></div>
                </div>
                <section className="iv-question stack">
                    <h2>{questions[index]}</h2>
                    <div><button className="btn btn-sm btn-secondary" style={{ color: 'var(--ink)' }} onClick={() => speak(questions[index])}><Volume2 size={17} /> Hear it again</button></div>
                </section>
                {verdict ? (
                    <div className="stack" aria-live="polite">
                        {verdict.failed ? <Notice bad>Your answer is saved, but it could not be scored.</Notice> : (
                            <section className={`card verdict ${verdict.score < 5 ? 'verdict-low' : ''}`}>
                                <p className={`score ${verdict.score < 5 ? 'score-low' : ''}`}>{verdict.score}<small>/10</small></p>
                                <div className="stack-sm"><p>{verdict.feedback}</p>{verdict.suggestions && <p><strong>Try this:</strong> {verdict.suggestions}</p>}</div>
                            </section>
                        )}
                        <div><button className="btn btn-primary btn-lg" disabled={busy} onClick={() => advance(answers)}>{busy ? <><Spinner /> Writing your report…</> : last ? 'See report' : 'Next question'}</button></div>
                    </div>
                ) : (
                    <section className="card stack">
                        <div className="field">
                            <label htmlFor="answer">Your answer</label>
                            <textarea id="answer" className="input" rows="6" value={answer} onChange={e => setAnswer(e.target.value)} placeholder={SpeechRecognition ? 'Record your answer or type it here' : 'Type your answer here'} />
                        </div>
                        <div className="row">
                            <button className="btn btn-primary" disabled={busy || !answer.trim()} onClick={submit}>{busy ? <><Spinner /> Working…</> : 'Submit answer'}</button>
                            {SpeechRecognition && (recording
                                ? <button className="btn btn-danger" onClick={stopRecording}><Square size={16} /> Stop recording</button>
                                : <button className="btn btn-secondary" disabled={busy} onClick={startRecording}><Mic size={17} /> Record</button>)}
                            <button className="btn btn-quiet" disabled={busy} onClick={skip}>Skip</button>
                            {recording && <span className="recording" role="status">Listening…</span>}
                        </div>
                    </section>
                )}
            </>
        );
    }

    const lists = report && [['Strengths', report.strengths], ['Improve', report.improvements], ['Recommendations', report.recommendations], ['Next steps', report.nextSteps]].filter(([, items]) => items?.length);

    return (
        <>
            <PageHead title="Your interview report">{setup.jobRole} at {setup.companyName}, {formatTime(seconds)} in total.</PageHead>
            {report ? (
                <>
                    <section className="card report-top"><p className={`score ${report.overallScore < 60 ? 'score-low' : ''}`}>{report.overallScore}<small>/100</small></p><p className="muted">Skipped questions count as zero.</p></section>
                    <section className="grid-2">{lists.map(([title, items]) => <div key={title} className="card stack-sm"><h2>{title}</h2><ul className="stack-sm">{items.map((t, i) => <li key={i}>{t}</li>)}</ul></div>)}</section>
                </>
            ) : <Notice bad>The report could not be generated. Your answers are below.</Notice>}
            <section className="card stack">
                <h2>Your answers</h2>
                <ol className="list">{questions.map((q, i) => <li key={i}><div className="stack-sm"><h3>{q}</h3><p className="muted definition">{answers[i] || 'Skipped'}</p></div></li>)}</ol>
            </section>
            <div><button className="btn btn-primary" onClick={() => { setSetup(SETUP); setResume(null); setReport(null); setStage('setup'); }}>Start another interview</button></div>
        </>
    );
};

export default MockInterview;
