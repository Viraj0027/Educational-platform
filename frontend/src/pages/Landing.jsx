import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Plus, X } from 'lucide-react';
import { Brand } from '../ui/index.jsx';
import { getUser } from '../ui/session.js';
import './Landing.css';

const SAMPLE = [
    {
        q: 'Which part of a plant cell carries out photosynthesis?',
        options: ['Nucleus', 'Chloroplast', 'Mitochondrion'],
        answer: 1,
        why: 'Chloroplasts hold chlorophyll, which captures the light energy.'
    },
    {
        q: 'A list is sorted. Which search needs the fewest steps?',
        options: ['Binary search', 'Linear search', 'Random search'],
        answer: 0,
        why: 'Binary search halves what is left with every comparison.'
    },
    {
        q: 'What does a literature review mainly show?',
        options: ['Your raw data', 'What is already known', 'Your budget'],
        answer: 1,
        why: 'It maps existing research, so the gap you are filling is clear.'
    }
];

const SampleQuiz = () => {
    const [step, setStep] = useState(0);
    const [picked, setPicked] = useState(null);
    const [right, setRight] = useState(0);
    const item = SAMPLE[step];

    const pick = i => {
        setPicked(i);
        if (i === item.answer) setRight(right + 1);
    };
    const next = () => { setStep(step + 1); setPicked(null); };
    const restart = () => { setStep(0); setPicked(null); setRight(0); };

    if (!item) {
        return (
            <div className="sample" aria-live="polite">
                <p className="sample-score">{right} of {SAMPLE.length}</p>
                <h2>{right === SAMPLE.length ? 'All correct.' : 'Worth another look.'}</h2>
                <p className="muted">With an account, you choose the class, subject, topic and difficulty.</p>
                <Link to="/register" className="btn btn-primary btn-block">Make your own quiz</Link>
                <button className="btn btn-quiet btn-block" onClick={restart}>Try these again</button>
            </div>
        );
    }

    return (
        <div className="sample">
            <div className="row row-between"><strong>Try a question</strong><span className="muted">{step + 1} of {SAMPLE.length}</span></div>
            <div className="meter"><span style={{ width: `${((step + 1) / SAMPLE.length) * 100}%` }} /></div>
            <h2>{item.q}</h2>
            <div className="stack-sm">
                {item.options.map((text, i) => {
                    const state = picked === null ? '' : i === item.answer ? 'right' : i === picked ? 'wrong' : 'dim';
                    return (
                        <button key={text} className={`sample-option ${state}`} disabled={picked !== null} onClick={() => pick(i)}>
                            {text}
                            {state === 'right' && <Check size={18} aria-label="Correct answer" />}
                            {state === 'wrong' && <X size={18} aria-label="Your answer, incorrect" />}
                        </button>
                    );
                })}
            </div>
            <div className="sample-foot" aria-live="polite">
                {picked !== null && (
                    <>
                        <p>{item.why}</p>
                        <button className="btn btn-primary btn-sm" onClick={next}>{step === SAMPLE.length - 1 ? 'See score' : 'Next'}</button>
                    </>
                )}
            </div>
        </div>
    );
};

const STEPS = [
    {
        name: 'Take a quiz',
        text: 'Every score is saved, so you always know where you stand.',
        scores: [40, 50],
        topics: [['Fractions', 45, 'weak'], ['Decimals', 80, 'clear']]
    },
    {
        name: 'Practise what you missed',
        text: 'Get a new quiz built from the exact questions you got wrong.',
        scores: [40, 50, 60, 70],
        topics: [['Fractions', 60, 'weak'], ['Decimals', 80, 'clear']]
    },
    {
        name: 'Watch the line climb',
        text: 'Reach 70% across your last three quizzes and the topic clears.',
        scores: [40, 50, 60, 70, 80, 90],
        topics: [['Fractions', 80, 'clear'], ['Decimals', 80, 'clear']]
    }
];

const Improve = () => {
    const [step, setStep] = useState(2);
    const { scores, topics } = STEPS[step];
    const x = i => i * 20;
    return (
        <section className="improve" id="progress">
            <div className="wrap improve-grid">
                <div>
                    <h2>Your weak spots become your next quiz</h2>
                    <ol className="improve-steps">
                        {STEPS.map((s, i) => (
                            <li key={s.name}>
                                <button aria-pressed={step === i} onClick={() => setStep(i)}>
                                    <strong>{s.name}</strong><span>{s.text}</span>
                                </button>
                            </li>
                        ))}
                    </ol>
                </div>
                <div className="improve-card" aria-live="polite">
                    <div className="row row-between"><h3>Fractions</h3><span className="muted">Example student</span></div>
                    <p className="improve-score">{scores[scores.length - 1]}%<span className="muted">latest of {scores.length} quizzes</span></p>
                    <div className="improve-chart" role="img" aria-label={`Example quiz scores: ${scores.join(', ')} percent`}>
                        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                            <line x1="0" x2="100" y1="100" y2="100" className="base" />
                            <line x1="0" x2="100" y1="30" y2="30" className="pass" />
                            <polyline points={scores.map((n, i) => `${x(i)},${100 - n}`).join(' ')} />
                        </svg>
                        <span className="improve-pass">70% clears a topic</span>
                        {scores.map((n, i) => <i key={i} style={{ left: `${x(i)}%`, top: `${100 - n}%` }} />)}
                    </div>
                    <ul className="improve-topics">
                        {topics.map(([name, score, state]) => (
                            <li key={name}><strong>{name}</strong><span>{score}% lately</span><span className={`tag ${state === 'clear' ? 'tag-good' : 'tag-warn'}`}>{state === 'clear' ? 'Cleared' : 'Practise this'}</span></li>
                        ))}
                    </ul>
                </div>
            </div>
        </section>
    );
};

const QUESTIONS = [
    ['Who writes the questions?', 'AI writes them for the class, subject, topic and difficulty you choose, with an explanation for each answer. It can make mistakes, so check anything important with your teacher.'],
    ['Do I need a microphone for mock interviews?', 'No. You can type every answer. If your browser supports voice input, you can speak instead.'],
    ['Do you keep my resume?', 'We save the score and feedback so you can track your progress, but not the resume itself. You can delete any saved result.'],
    ['Does the plagiarism check search published work?', 'No. It is an AI estimate that points out passages likely to need a citation. It does not replace your college’s official check.']
];

const Questions = () => (
    <section className="wrap faq" id="questions">
        <h2>Good questions</h2>
        <div>{QUESTIONS.map(([q, a]) => <details key={q}><summary>{q}<Plus size={20} aria-hidden="true" /></summary><p>{a}</p></details>)}</div>
    </section>
);

const LEVELS = {
    school: {
        tab: 'School',
        title: 'Classes 1 to 10',
        tools: [
            ['Quizzes on any topic', 'Pick a class, subject and difficulty, and get a fresh set of questions with an explanation for each answer.'],
            ['Learning videos', 'Search lessons on YouTube without leaving your dashboard.'],
            ['Study assistant', 'Ask when you are stuck and get a short, step-by-step reply.']
        ]
    },
    ug: {
        tab: 'Undergraduate',
        title: 'Coursework to first job',
        tools: [
            ['Mock interviews', 'Questions written for the role, the company and your resume. Answer by voice or by typing.'],
            ['Resume analyzer', 'Get a score, see the gaps, and watch it rise as you improve.'],
            ['Quizzes', 'Test yourself on any course topic, then practise what you got wrong.'],
            ['Career path', 'Compare programmes, entrance exams, costs and scholarships by country.'],
            ['Plagiarism check', 'Find passages that need a citation before you submit.']
        ]
    },
    pg: {
        tab: 'Postgraduate',
        title: 'Research and writing',
        tools: [
            ['Quizzes in your field', 'Name a subject and topic, and practise what you got wrong.'],
            ['Research assistant', 'Talk through topics, methods, thesis structure and where to publish.'],
            ['Plagiarism check', 'Paste a section or upload a PDF, and see which sentences are flagged and why.']
        ]
    }
};

const Levels = () => {
    const [level, setLevel] = useState('ug');
    const { title, tools } = LEVELS[level];
    return (
        <section className="levels" id="levels">
            <div className="wrap levels-grid">
                <div className="levels-head">
                    <h2>Your dashboard fits your stage</h2>
                    <p>Tell us where you are when you sign up. You only see the tools you need.</p>
                    <div className="levels-tabs" role="group" aria-label="Choose your stage">
                        {Object.entries(LEVELS).map(([id, l]) => (
                            <button key={id} aria-pressed={level === id} onClick={() => setLevel(id)}>{l.tab}</button>
                        ))}
                    </div>
                </div>
                <div className="levels-list" key={level} aria-live="polite">
                    <h3>{title}</h3>
                    <dl>
                        {tools.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}
                    </dl>
                </div>
            </div>
        </section>
    );
};

const Landing = () => {
    const signedIn = !!getUser();
    return (
        <div className="landing">
            <header className="wrap nav">
                <Brand />
                <nav aria-label="Main">
                    <a href="#progress" className="nav-link">How it works</a>
                    <a href="#levels" className="nav-link">Who it's for</a>
                    <a href="#inside" className="nav-link">What's inside</a>
                    <a href="#questions" className="nav-link">Questions</a>
                    {signedIn
                        ? <Link to="/dashboard" className="btn btn-primary">Open dashboard</Link>
                        : <><Link to="/login" className="btn btn-quiet">Log in</Link><Link to="/register" className="btn btn-primary">Sign up</Link></>}
                </nav>
            </header>

            <main>
                <section className="hero">
                    <div className="wrap hero-grid">
                        <div className="hero-text">
                            <h1>Study with a tutor that asks you questions back.</h1>
                            <p>Quizzes, mock interviews, resume feedback and research help, from Class 1 to your thesis.</p>
                            <div className="row">
                                <Link to={signedIn ? '/dashboard' : '/register'} className="btn btn-primary btn-lg">
                                    {signedIn ? 'Open dashboard' : 'Create your account'} <ArrowRight size={19} />
                                </Link>
                                <a href="#inside" className="btn btn-secondary btn-lg">See what's inside</a>
                            </div>
                        </div>
                        <div className="hero-stage"><SampleQuiz /></div>
                    </div>
                </section>

                <Improve />

                <Levels />

                <section className="inside wrap" id="inside">
                    <h2>Practice that gives you something to act on</h2>
                    <p className="inside-note">Example results, shown the way they appear in your dashboard.</p>
                    <div className="inside-grid">
                        <article className="peek peek-interview">
                            <div>
                                <h3>Interviews that react to your answer</h3>
                                <p>Each answer gets a score and one thing to fix. You finish with a full report.</p>
                            </div>
                            <div className="peek-ui">
                                <p className="peek-q">Tell me about a bug that took you far too long to find.</p>
                                <p className="peek-a">Our library app lost records at midnight. I logged each write and found a timezone mismatch…</p>
                                <div className="peek-score"><strong>8/10</strong><span>Clear story. Say how you stopped it from happening again.</span></div>
                            </div>
                        </article>
                        <article className="peek peek-check">
                            <h3>Catch it before your supervisor does</h3>
                            <p>Flagged passages come with a reason and a suggested fix.</p>
                            <div className="peek-ui peek-doc">
                                <p>Urban heat is rising in every region. <mark>Cities are engines of economic growth and innovation.</mark> We measured twelve sites over two summers.</p>
                                <span className="tag tag-warn">Needs a citation</span>
                            </div>
                        </article>
                        <article className="peek peek-path">
                            <h3>A route to the next degree</h3>
                            <p>Built from your field, CGPA and preferred country.</p>
                            <ol className="peek-steps">
                                <li><strong>Shortlist programmes</strong><span>Weeks 1–3</span></li>
                                <li><strong>Prepare for the entrance exam</strong><span>Weeks 4–16</span></li>
                                <li><strong>Apply for scholarships</strong><span>Weeks 14–20</span></li>
                            </ol>
                        </article>
                    </div>
                </section>

                <Questions />

                <section className="closing">
                    <div className="wrap">
                        <h2>Start with one question.</h2>
                        <Link to={signedIn ? '/dashboard' : '/register'} className="btn btn-lg closing-btn">
                            {signedIn ? 'Open dashboard' : 'Create your account'} <ArrowRight size={19} />
                        </Link>
                    </div>
                </section>
            </main>

            <footer className="wrap foot">
                <Brand />
                <p className="muted">AI feedback can be wrong. Check important facts with your teacher or adviser.</p>
                <p className="muted">© {new Date().getFullYear()} EduPlatform</p>
            </footer>
        </div>
    );
};

export default Landing;
