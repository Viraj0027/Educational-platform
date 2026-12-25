import React, { useEffect, useState } from 'react';
import { ChartLine, House, ListChecks, MessagesSquare, Video } from 'lucide-react';
import api from '../api';
import AppShell, { PageHead, ToolGrid, useView } from './AppShell.jsx';
import LearningVideosSection from './LearningVideosSection';
import QuizSection from './QuizSection';
import AIAssistant from './AIAssistant';
import Progress, { HomeProgress } from './Progress';
import { getUser } from '../ui/session.js';

const VIEWS = [
    { id: 'dashboard', label: 'Home', icon: House },
    { id: 'progress', label: 'Progress', icon: ChartLine },
    { id: 'quiz', label: 'Quizzes', icon: ListChecks, blurb: 'Pick a topic and test yourself on it.' },
    { id: 'learning', label: 'Learning videos', icon: Video, blurb: 'Search lessons on YouTube.' },
    { id: 'ai-assistant', label: 'AI assistant', icon: MessagesSquare, blurb: 'Ask when something doesn’t make sense.' }
];

const Home = ({ onView }) => {
    const user = getUser();
    const [courses, setCourses] = useState([]);
    useEffect(() => {
        api.get('/courses/student').then(res => setCourses(res.data)).catch(err => console.error('Failed to load courses:', err));
    }, []);

    return (
        <>
            <PageHead title={`Hello, ${user.firstName || 'there'}`}>What would you like to practise today?</PageHead>
            <HomeProgress onView={onView} />
            <ToolGrid tools={VIEWS.slice(2)} onView={onView} />
            {courses.length > 0 && (
                <section className="card stack">
                    <h2>Your subjects</h2>
                    <ul className="list">
                        {courses.map(c => <li key={c._id}><div><h3>{c.name}</h3><p className="muted">{c.description}</p></div><span className="muted">{c.instructor}</span></li>)}
                    </ul>
                </section>
            )}
        </>
    );
};

const StudentDashboard = () => {
    const [view, setView] = useView(VIEWS);
    return (
        <AppShell views={VIEWS} view={view} onView={setView}>
            {view === 'dashboard' && <Home onView={setView} />}
            {view === 'learning' && <LearningVideosSection topics={['Fractions', 'Solar system', 'Grammar', 'Indian history', 'Electricity']} />}
            {view === 'progress' && <Progress />}
            {view === 'quiz' && <QuizSection />}
            {view === 'ai-assistant' && <AIAssistant userType="student" />}
        </AppShell>
    );
};

export default StudentDashboard;
