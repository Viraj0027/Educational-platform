import React, { useEffect, useState } from 'react';
import { ListChecks } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import api from '../api';
import { PageHead } from './AppShell.jsx';
import { useProgress, WeakTopics } from './Progress.jsx';
import { Empty, Loading, Notice, Spinner, toast } from '../ui/index.jsx';
import { getUser } from '../ui/session.js';

const SUBJECTS = ['Mathematics', 'Science', 'English', 'Hindi', 'Social Studies', 'History', 'Geography', 'Civics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'Economics', 'Business Studies', 'Accountancy', 'Art', 'Music', 'Physical Education', 'Environmental Studies', 'General Knowledge'];

const TOPICS = {
    'Mathematics': ['Addition', 'Subtraction', 'Multiplication', 'Division', 'Fractions', 'Decimals', 'Geometry', 'Algebra', 'Trigonometry', 'Statistics'],
    'Science': ['Plants', 'Animals', 'Human Body', 'Solar System', 'Weather', 'Matter', 'Energy', 'Force', 'Light', 'Sound'],
    'English': ['Grammar', 'Vocabulary', 'Reading Comprehension', 'Writing Skills', 'Poetry', 'Literature', 'Essay Writing', 'Letter Writing'],
    'Hindi': ['व्याकरण', 'शब्दावली', 'कहानी', 'कविता', 'निबंध', 'पत्र लेखन', 'वाक्य रचना'],
    'Social Studies': ['Indian History', 'World History', 'Geography', 'Civics', 'Economics', 'Culture', 'Traditions'],
    'History': ['Ancient India', 'Medieval India', 'Modern India', 'World Wars', 'Independence Movement', 'Freedom Fighters'],
    'Geography': ['Physical Geography', 'Human Geography', 'Climate', 'Natural Resources', 'Population', 'Agriculture'],
    'Physics': ['Motion', 'Force', 'Energy', 'Light', 'Sound', 'Electricity', 'Magnetism', 'Heat', 'Waves'],
    'Chemistry': ['Atoms', 'Molecules', 'Elements', 'Compounds', 'Acids', 'Bases', 'Salts', 'Chemical Reactions'],
    'Biology': ['Cell Structure', 'Human Body', 'Plants', 'Animals', 'Ecosystem', 'Evolution', 'Genetics', 'Reproduction'],
    'Computer Science': ['Programming', 'Data Structures', 'Algorithms', 'Database', 'Networking', 'Web Development', 'Software Engineering'],
    'General Knowledge': ['Current Affairs', 'Sports', 'Awards', 'Books', 'Movies', 'Technology', 'Space', 'Nature']
};

// Saved quizzes have an _id per question; AI quizzes are keyed by the question text
const keyOf = q => q._id || q.question;

// School students pick a class and subject. Pass `level` for older students, who type their subject.
const QuizSection = ({ level }) => {
    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState({ standard: level || getUser()?.class || '', subject: '', topic: '', difficulty: 'medium', numQuestions: 5 });
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState('');
    const [quiz, setQuiz] = useState(useLocation().state?.quiz || null); // a practice quiz can be handed over
    const [retake, setRetake] = useState(false);
    const progress = useProgress();
    const [current, setCurrent] = useState(0);
    const [answers, setAnswers] = useState({});
    const [score, setScore] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        api.get('/quizzes')
            .then(res => setQuizzes(res.data.filter(q => q.questions.length > 0)))
            .catch(err => console.error('Failed to fetch quizzes', err))
            .finally(() => setLoading(false));
    }, []);

    const start = (next, again = false) => {
        setQuiz(next);
        setRetake(again);
        setCurrent(0);
        setAnswers({});
        setScore(null);
        setError('');
        window.scrollTo(0, 0);
    };

    const onChange = e => setForm({ ...form, [e.target.name]: e.target.value, ...(e.target.name === 'subject' && { topic: '' }) });

    const generate = async e => {
        e.preventDefault();
        setGenerating(true);
        setError('');
        try {
            const { data } = await api.post('/ai-quiz/generate-quiz', form);
            start(data);
        } catch (err) {
            console.error('Failed to generate quiz:', err);
            setError(err.response?.data?.error || 'The quiz could not be created. Please try again.');
        } finally {
            setGenerating(false);
        }
    };

    const submit = async () => {
        setSubmitting(true);
        setError('');
        try {
            const { data } = await api.post('/quizzes/submit', quiz._id ? { quizId: quiz._id, answers, retake } : { quizData: quiz, answers, retake });
            setScore(data);
            progress.reload();
            if (!data.saved) toast('Your score could not be saved to your progress.', 'bad');
        } catch (err) {
            console.error('Failed to submit quiz', err);
            setError('Your answers could not be submitted. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    if (quiz && score) {
        const reviewable = quiz.questions.every(q => q.correctAnswer);
        return (
            <>
                <PageHead title={score.percentage >= 70 ? 'Well done' : 'Keep going'}>{quiz.title}</PageHead>
                <section className="card report-top">
                    <p className={`score ${score.percentage < 70 ? 'score-low' : ''}`}>{score.percentage}%</p>
                    <p>{score.correctAnswers} of {score.totalQuestions} correct.{score.percentage < 70 && ' You need 70% to pass.'}</p>
                </section>
                {reviewable && (
                    <section className="card stack">
                        <h2>Review your answers</h2>
                        <div>
                            {quiz.questions.map((q, i) => {
                                const mine = answers[keyOf(q)];
                                const right = mine === q.correctAnswer;
                                return (
                                    <div key={i} className="review">
                                        <div className="row row-between"><h3>{q.question || q.text}</h3><span className={`tag ${right ? 'tag-good' : 'tag-bad'}`}>{right ? 'Correct' : 'Incorrect'}</span></div>
                                        {!right && <p>You chose {mine}. The answer is <strong>{q.correctAnswer}</strong>.</p>}
                                        {q.explanation && <p className="muted">{q.explanation}</p>}
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                )}
                <div className="row"><button className="btn btn-primary" onClick={() => setQuiz(null)}>Choose another quiz</button><button className="btn btn-secondary" onClick={() => start(quiz, true)}>Retake this one</button></div>
            </>
        );
    }

    if (quiz) {
        const q = quiz.questions[current];
        const key = keyOf(q);
        const last = current === quiz.questions.length - 1;
        return (
            <>
                <PageHead title={quiz.title} />
                <div className="stack-sm">
                    <strong>Question {current + 1} of {quiz.questions.length}</strong>
                    <div className="meter"><span style={{ width: `${((current + 1) / quiz.questions.length) * 100}%` }} /></div>
                </div>
                <section className="card stack">
                    <fieldset className="options">
                        <legend>{q.question || q.text}</legend>
                        {q.options.map((option, i) => (
                            <label key={`${current}-${i}`} className="option">
                                <input type="radio" name={`question-${current}`} checked={answers[key] === option} onChange={() => setAnswers({ ...answers, [key]: option })} />
                                {option}
                            </label>
                        ))}
                    </fieldset>
                    {error && <Notice bad>{error}</Notice>}
                    <div className="row">
                        {current > 0 && <button className="btn btn-secondary" onClick={() => setCurrent(current - 1)}>Back</button>}
                        <button className="btn btn-primary" disabled={!answers[key] || submitting} onClick={() => (last ? submit() : setCurrent(current + 1))}>{submitting ? <><Spinner /> Marking…</> : last ? 'Submit quiz' : 'Next question'}</button>
                        <button className="btn btn-quiet" onClick={() => setQuiz(null)}>Leave quiz</button>
                    </div>
                </section>
            </>
        );
    }

    return (
        <>
            <PageHead title="Quizzes">{level ? 'Name any subject and topic to get a new quiz on it.' : 'Choose a topic and get a new quiz written for your class.'}</PageHead>
            <WeakTopics topics={progress.weakTopics} onQuiz={start} />
            <form className="card stack" onSubmit={generate}>
                <div className="form-grid">
                    {!level && <div className="field">
                        <label htmlFor="standard">Class</label>
                        <select id="standard" name="standard" className="input" required value={form.standard} onChange={onChange}>
                            <option value="">Choose a class</option>
                            {Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>Class {i + 1}</option>)}
                        </select>
                    </div>}
                    <div className="field">
                        <label htmlFor="subject">Subject</label>
                        {level ? <input id="subject" name="subject" className="input" required placeholder="Data structures" value={form.subject} onChange={onChange} /> : <select id="subject" name="subject" className="input" required value={form.subject} onChange={onChange}>
                            <option value="">Choose a subject</option>
                            {SUBJECTS.map(s => <option key={s}>{s}</option>)}
                        </select>}
                    </div>
                    <div className="field"><label htmlFor="topic">Topic</label><input id="topic" name="topic" className="input" required placeholder={level ? 'Binary trees' : 'Photosynthesis'} value={form.topic} onChange={onChange} /></div>
                    <div className="field">
                        <label htmlFor="difficulty">Difficulty</label>
                        <select id="difficulty" name="difficulty" className="input" value={form.difficulty} onChange={onChange}><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select>
                    </div>
                    <div className="field">
                        <label htmlFor="numQuestions">Questions</label>
                        <select id="numQuestions" name="numQuestions" className="input" value={form.numQuestions} onChange={onChange}>{[3, 5, 10, 15].map(n => <option key={n}>{n}</option>)}</select>
                    </div>
                </div>
                {!level && TOPICS[form.subject] && (
                    <div className="row" role="group" aria-label="Suggested topics">
                        {TOPICS[form.subject].slice(0, 6).map(t => <button key={t} type="button" className="chip" aria-pressed={form.topic === t} onClick={() => setForm({ ...form, topic: t })}>{t}</button>)}
                    </div>
                )}
                {error && <Notice bad>{error}</Notice>}
                <div><button className="btn btn-primary btn-lg" disabled={generating}>{generating ? <><Spinner /> Writing your quiz…</> : 'Create quiz'}</button></div>
            </form>
            <section className="stack">
                <h2>Ready-made quizzes</h2>
                {loading ? <Loading>Loading quizzes…</Loading>
                    : quizzes.length === 0 ? <Empty title="None yet">Create your own above to get started.</Empty>
                        : <div className="grid-3">{quizzes.map(q => <button key={q._id} className="card pick" onClick={() => start(q)}><ListChecks size={22} color="var(--rose)" /><span><strong>{q.title}</strong><br /><span className="muted">{q.subject}, {q.questions.length} {q.questions.length === 1 ? 'question' : 'questions'}</span></span></button>)}</div>}
            </section>
        </>
    );
};

export default QuizSection;
