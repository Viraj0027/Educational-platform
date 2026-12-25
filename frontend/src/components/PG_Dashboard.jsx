import React from 'react';
import { ChartLine, FileSearch, House, ListChecks, MessagesSquare } from 'lucide-react';
import AppShell, { PageHead, ToolGrid, useView } from './AppShell.jsx';
import AIAssistant from './AIAssistant';
import PlagiarismAnalyzer from './PlagiarismAnalyzer';
import Progress, { HomeProgress } from './Progress';
import QuizSection from './QuizSection';
import { getUser } from '../ui/session.js';

const VIEWS = [
    { id: 'dashboard', label: 'Home', icon: House },
    { id: 'progress', label: 'Progress', icon: ChartLine },
    { id: 'ai-assistant', label: 'AI assistant', icon: MessagesSquare, blurb: 'Talk through a topic, a method or a chapter.' },
    { id: 'quiz', label: 'Quizzes', icon: ListChecks, blurb: 'Test yourself on any topic in your field.' },
    { id: 'plagiarism', label: 'Plagiarism check', icon: FileSearch, blurb: 'Find passages that need a citation.' }
];

const PGDashboard = () => {
    const [view, setView] = useView(VIEWS);
    return (
        <AppShell views={VIEWS} view={view} onView={setView}>
            {view === 'dashboard' && (
                <>
                    <PageHead title={`Hello, ${getUser().firstName || 'there'}`}>Where is your research today?</PageHead>
                    <HomeProgress onView={setView} />
                    <ToolGrid tools={VIEWS.slice(2)} onView={setView} />
                </>
            )}
            {view === 'progress' && <Progress />}
            {view === 'quiz' && <QuizSection level="Postgraduate" />}
            {view === 'ai-assistant' && <AIAssistant userType="pg" />}
            {view === 'plagiarism' && <PlagiarismAnalyzer />}
        </AppShell>
    );
};

export default PGDashboard;
