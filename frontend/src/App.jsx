import React from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import { ForgotPassword, ResetPassword, VerifyEmail } from './pages/AccountPages.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import StudentDashboard from './components/StudentDashboard.jsx';
import UGDashboard from './components/UG_Dashboard.jsx';
import PGDashboard from './components/PG_Dashboard.jsx';
import AdminDashboard from './components/AdminDashboard.jsx';
import { getUser } from './ui/session.js';
import { Toasts } from './ui/index.jsx';

const DASHBOARDS = { student: StudentDashboard, ug: UGDashboard, pg: PGDashboard, admin: AdminDashboard };

const Dashboard = () => {
    const View = DASHBOARDS[getUser()?.role];
    return View ? <View /> : <Navigate to="/login" replace />;
};

const PrivateRoute = ({ children }) => (getUser() ? children : <Navigate to="/login" replace />);

const Fallback = () => <Navigate to={getUser() ? '/dashboard' : '/'} replace />;

const App = () => (
    <Router>
        <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<PrivateRoute><ProfilePage /></PrivateRoute>} />
            <Route path="*" element={<Fallback />} />
        </Routes>
        <Toasts />
    </Router>
);

export default App;
