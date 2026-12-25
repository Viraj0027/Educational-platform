import React, { useEffect, useRef, useState } from 'react';
import { SendHorizontal } from 'lucide-react';
import api from '../api';
import { PageHead } from './AppShell.jsx';
import { RichText, Segmented, Spinner } from '../ui/index.jsx';

const QUESTIONS = {
    student: {
        Study: ['How can I improve my study habits?', 'How do I remember what I read?', 'Help me plan my week before exams'],
        Subjects: ['Explain fractions with an example', 'Why do we have seasons?', 'How do I write a good essay?'],
        Computing: ['Which programming language should I learn first?', 'What is an algorithm?']
    },
    ug: {
        Career: ['How can I prepare for internships?', 'What skills do employers want?', 'Any campus placement tips?', 'Best career paths for my field?'],
        Academics: ['What are the best study techniques?', 'How do I manage assignments?', 'How can I understand complex topics?'],
        Projects: ['How do I start a project?', 'How do I build a portfolio?', 'How should I present my project?'],
        Interviews: ['What happens in a technical interview?', 'What should I ask the interviewer?', 'How do I stay calm?'],
        Skills: ['Which programming languages should I learn?', 'How should I practise coding?', 'Which certifications are valuable?']
    },
    pg: {
        Research: ['How do I choose a research topic?', 'How do I find a research gap?', 'Which method suits a small sample?'],
        Writing: ['How should I structure a thesis?', 'How do I write a strong abstract?', 'How do I get published in a journal?'],
        Career: ['What can I do after my degree?', 'How do I prepare for a PhD interview?']
    }
};

const LEADS = {
    student: 'Ask about homework, a tricky topic or how to study.',
    ug: 'Ask about coursework, projects, internships or interviews.',
    pg: 'Ask about research, thesis writing, publishing or careers.'
};

const AIAssistant = ({ userType = 'student' }) => {
    const groups = QUESTIONS[userType];
    const [group, setGroup] = useState(Object.keys(groups)[0]);
    const [question, setQuestion] = useState('');
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const logRef = useRef(null);

    useEffect(() => {
        logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
    }, [messages, loading]);

    const ask = async text => {
        const q = text.trim();
        if (!q || loading) return;
        setMessages(list => [...list, { me: true, text: q }]);
        setQuestion('');
        setLoading(true);
        try {
            const { data } = await api.post('/ai-assistant/ask', { question: q, userType });
            setMessages(list => [...list, { text: data.answer, note: data.isFallback && 'The AI is unavailable, so this is general advice.' }]);
        } catch (err) {
            console.error('AI Assistant Error:', err);
            setMessages(list => [...list, { text: 'I couldn’t answer that just now. Please ask again.' }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <PageHead title="AI assistant">{LEADS[userType]}</PageHead>
            <section className="card chat">
                <div className="chat-log" ref={logRef} aria-live="polite">
                    {messages.length === 0 && (
                        <div className="chat-start">
                            <h2>What are you working on?</h2>
                            <div><Segmented label="Question type" options={Object.keys(groups).map(g => [g, g])} value={group} onChange={setGroup} /></div>
                            <div className="row">{groups[group].map(q => <button key={q} className="chip" onClick={() => ask(q)}>{q}</button>)}</div>
                        </div>
                    )}
                    {messages.map((m, i) => (m.me
                        ? <div key={i} className="bubble bubble-me">{m.text}</div>
                        : <div key={i} className="bubble bubble-ai"><RichText>{m.text}</RichText>{m.note && <p className="hint">{m.note}</p>}</div>))}
                    {loading && <div className="bubble bubble-ai row"><Spinner /> Thinking…</div>}
                </div>
                <form className="composer" onSubmit={e => { e.preventDefault(); ask(question); }}>
                    <textarea
                        className="input" rows="1" aria-label="Your question" placeholder="Type your question"
                        value={question} onChange={e => setQuestion(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ask(question); } }}
                    />
                    {messages.length > 0 && <button type="button" className="btn btn-quiet" disabled={loading} onClick={() => setMessages([])}>Clear</button>}
                    <button className="btn btn-primary" disabled={loading || !question.trim()} aria-label="Send"><SendHorizontal size={19} /></button>
                </form>
            </section>
        </>
    );
};

export default AIAssistant;
