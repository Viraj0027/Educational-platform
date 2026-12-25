import React, { useEffect, useState } from 'react';
import { ChartLine, FileSearch, FileUser, House, ListChecks, MessagesSquare, Mic, Route, Video } from 'lucide-react';
import api from '../api';
import AppShell, { PageHead, ToolGrid, useView } from './AppShell.jsx';
import AIAssistant from './AIAssistant';
import CareerPathModule from './CareerPathModule';
import LearningVideosSection from './LearningVideosSection';
import MockInterview from './MockInterview';
import PlagiarismAnalyzer from './PlagiarismAnalyzer';
import ResumeAnalyzer from './ResumeAnalyzer';
import Progress, { HomeProgress } from './Progress';
import QuizSection from './QuizSection';
import { getUser } from '../ui/session.js';

const VIEWS = [
    { id: 'dashboard', label: 'Home', icon: House },
    { id: 'progress', label: 'Progress', icon: ChartLine },
    { id: 'mock-interview', label: 'Mock interview', icon: Mic, blurb: 'Practise for a specific role and company.' },
    { id: 'resume-analyzer', label: 'Resume analyzer', icon: FileUser, blurb: 'See strengths, gaps and next steps.' },
    { id: 'quiz', label: 'Quizzes', icon: ListChecks, blurb: 'Test yourself on any topic in your course.' },
    { id: 'ai-assistant', label: 'AI assistant', icon: MessagesSquare, blurb: 'Ask about courses, projects or careers.' },
    { id: 'career-path', label: 'Career path', icon: Route, blurb: 'Plan higher studies by country and CGPA.' },
    { id: 'plagiarism', label: 'Plagiarism check', icon: FileSearch, blurb: 'Check your work before you submit.' },
    { id: 'youtube-videos', label: 'Learning videos', icon: Video, blurb: 'Search lessons on YouTube.' }
];

const Home = ({ onView }) => {
    const [internships, setInternships] = useState([]);
    useEffect(() => {
        api.get('/internships').then(res => setInternships(res.data)).catch(err => console.error('Failed to load internships:', err));
    }, []);

    return (
        <>
            <PageHead title={`Hello, ${getUser().firstName || 'there'}`}>What are you getting ready for?</PageHead>
            <HomeProgress onView={onView} />
            <ToolGrid tools={VIEWS.slice(2)} onView={onView} />
            {internships.length > 0 && (
                <section className="card stack">
                    <h2>Internships</h2>
                    <ul className="list">
                        {internships.map(i => (
                            <li key={i._id}>
                                <div><h3>{i.title}</h3><p className="muted">{i.description}</p></div>
                                <div className="stack-sm" style={{ flex: '0 1 200px' }}>
                                    <span>{i.company}<br /><span className="muted">{i.location}</span></span>
                                    {/^https?:/.test(i.apply_url) && <a className="btn btn-secondary btn-sm" href={i.apply_url} target="_blank" rel="noopener noreferrer">Apply</a>}
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </>
    );
};

const UGDashboard = () => {
    const [view, setView] = useView(VIEWS);
    return (
        <AppShell views={VIEWS} view={view} onView={setView}>
            {view === 'dashboard' && <Home onView={setView} />}
            {view === 'progress' && <Progress />}
            {view === 'quiz' && <QuizSection level="Undergraduate" />}
            {view === 'ai-assistant' && <AIAssistant userType="ug" />}
            {view === 'mock-interview' && <MockInterview />}
            {view === 'resume-analyzer' && <ResumeAnalyzer />}
            {view === 'plagiarism' && <PlagiarismAnalyzer />}
            {view === 'career-path' && <CareerPathModule />}
            {view === 'youtube-videos' && <LearningVideosSection topics={['JavaScript', 'Python', 'Data structures', 'Algorithms', 'Web development', 'Machine learning']} />}
        </AppShell>
    );
};

export default UGDashboard;
