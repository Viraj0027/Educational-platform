import React, { useState, useEffect } from 'react';
import { BookOpen, LayoutDashboard, ScrollText, Users } from 'lucide-react';
import api from '../api';
import AppShell, { PageHead, useView } from './AppShell.jsx';
import { Empty, Loading, toast } from '../ui/index.jsx';

const VIEWS = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'courses', label: 'Courses', icon: BookOpen },
    { id: 'logs', label: 'Activity', icon: ScrollText }
];

const ROLES = { student: 'School', ug: 'Undergraduate', pg: 'Postgraduate', admin: 'Admin' };

const Table = ({ head, rows, empty, busy }) => (
    <div className={`card table-wrap ${busy ? 'busy' : ''}`}>
        {rows.length === 0 ? (busy ? <Loading /> : <Empty title={empty} />) : (
            <table className="table">
                <thead><tr>{head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
                <tbody>{rows}</tbody>
            </table>
        )}
    </div>
);

const Person = ({ user }) => <>{user.firstName} {user.lastName}<small>{user.email}</small></>;

const LoginTable = ({ users, busy }) => (
    <Table busy={busy} empty="No logins yet" head={['User', 'Stage', 'Last login']} rows={users.map(u => (
        <tr key={u._id}><td><Person user={u} /></td><td>{ROLES[u.role] || u.role}</td><td>{new Date(u.lastLogin).toLocaleString()}</td></tr>
    ))} />
);

const Pager = ({ info, onPage }) => info.totalPages > 1 && (
    <nav className="row" aria-label="Pages">
        <button className="btn btn-secondary btn-sm" disabled={!info.hasPrev} onClick={() => onPage(info.currentPage - 1)}>Previous</button>
        <span>Page {info.currentPage} of {info.totalPages}</span>
        <button className="btn btn-secondary btn-sm" disabled={!info.hasNext} onClick={() => onPage(info.currentPage + 1)}>Next</button>
    </nav>
);

const AdminDashboard = () => {
    const [view, setView] = useView(VIEWS);
    const [loading, setLoading] = useState(false);

    // Dashboard stats
    const [stats, setStats] = useState(null);
    
    // User management
    const [users, setUsers] = useState([]);
    const [userPagination, setUserPagination] = useState({});
    const [userFilters, setUserFilters] = useState({
        page: 1,
        limit: 10,
        role: '',
        search: '',
        isActive: ''
    });
    
    // Course management
    const [courses, setCourses] = useState([]);
    const [coursePagination, setCoursePagination] = useState({});
    const [courseFilters, setCourseFilters] = useState({
        page: 1,
        limit: 10,
        search: '',
        instructor: ''
    });
    
    // System logs
    const [logs, setLogs] = useState(null);

    // Load dashboard stats
    const loadDashboardStats = async () => {
        try {
            setLoading(true);
            const res = await api.get('/admin/dashboard');
            setStats(res.data);
        } catch (err) {
            console.error('Failed to load dashboard stats:', err);
            toast('Failed to load dashboard statistics', 'bad');
        } finally {
            setLoading(false);
        }
    };

    // Load users
    const loadUsers = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();
            Object.entries(userFilters).forEach(([key, value]) => {
                if (value) params.append(key, value);
            });
            
            const res = await api.get(`/admin/users?${params}`);
            setUsers(res.data.users);
            setUserPagination(res.data.pagination);
        } catch (err) {
            console.error('Failed to load users:', err);
            toast('Failed to load users', 'bad');
        } finally {
            setLoading(false);
        }
    };

    // Load courses
    const loadCourses = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();
            Object.entries(courseFilters).forEach(([key, value]) => {
                if (value) params.append(key, value);
            });
            
            const res = await api.get(`/admin/courses?${params}`);
            setCourses(res.data.courses);
            setCoursePagination(res.data.pagination);
        } catch (err) {
            console.error('Failed to load courses:', err);
            toast('Failed to load courses', 'bad');
        } finally {
            setLoading(false);
        }
    };

    // Load system logs
    const loadSystemLogs = async () => {
        try {
            setLoading(true);
            const res = await api.get('/admin/logs');
            setLogs(res.data);
        } catch (err) {
            console.error('Failed to load system logs:', err);
            toast('Failed to load system logs', 'bad');
        } finally {
            setLoading(false);
        }
    };

    // Update user
    const updateUser = async (userId, updates) => {
        try {
            await api.put(`/admin/users/${userId}`, updates);
            toast('User updated successfully');
            loadUsers();
        } catch (err) {
            console.error('Failed to update user:', err);
            toast('Failed to update user', 'bad');
        }
    };

    // Delete user
    const deleteUser = async (userId) => {
        if (!window.confirm('Delete this user? This cannot be undone.')) return;
        
        try {
            await api.delete(`/admin/users/${userId}`);
            toast('User deleted successfully');
            loadUsers();
        } catch (err) {
            console.error('Failed to delete user:', err);
            toast('Failed to delete user', 'bad');
        }
    };

    // Delete course
    const deleteCourse = async (courseId) => {
        if (!window.confirm('Delete this course? This cannot be undone.')) return;
        
        try {
            await api.delete(`/admin/courses/${courseId}`);
            toast('Course deleted successfully');
            loadCourses();
        } catch (err) {
            console.error('Failed to delete course:', err);
            toast('Failed to delete course', 'bad');
        }
    };

    const activeTab = view;
    useEffect(() => {
        if (activeTab === 'dashboard') loadDashboardStats();
        if (activeTab === 'logs') loadSystemLogs();
    }, [activeTab]);

    // Wait for typing to pause before searching
    useEffect(() => {
        if (activeTab !== 'users' && activeTab !== 'courses') return undefined;
        const timer = setTimeout(activeTab === 'users' ? loadUsers : loadCourses, 250);
        return () => clearTimeout(timer);
    }, [activeTab, userFilters, courseFilters]);

    const filterUsers = e => setUserFilters({ ...userFilters, [e.target.name]: e.target.value, page: 1 });
    const filterCourses = e => setCourseFilters({ ...courseFilters, [e.target.name]: e.target.value, page: 1 });

    return (
        <AppShell views={VIEWS} view={view} onView={setView}>
            {view === 'dashboard' && (
                <>
                    <PageHead title="Overview" />
                    {!stats ? loading && <Loading /> : (
                        <>
                            <dl className="stats">
                                {[['Users', 'totalUsers'], ['Active users', 'activeUsers'], ['New this week', 'recentUsers'], ['Courses', 'totalCourses'], ['Internships', 'totalInternships'], ['Quizzes', 'totalQuizzes']].map(([label, key]) => (
                                    <div key={key}><dt>{label}</dt><dd>{stats.overview[key].toLocaleString()}</dd></div>
                                ))}
                            </dl>
                            <section className="card stack">
                                <h2>Users by stage</h2>
                                {stats.userStats.map(s => (
                                    <div key={s._id} className="stack-sm">
                                        <div className="row row-between"><span>{ROLES[s._id] || s._id}</span><strong>{s.count}</strong></div>
                                        <div className="meter"><span style={{ width: `${(s.count / stats.overview.totalUsers) * 100}%` }} /></div>
                                    </div>
                                ))}
                            </section>
                            <section className="stack"><h2>Active in the last 7 days</h2><LoginTable users={stats.recentActivity} /></section>
                        </>
                    )}
                </>
            )}

            {view === 'users' && (
                <>
                    <PageHead title="Users" />
                    <div className="filters">
                        <input className="input" type="search" name="search" aria-label="Search users" placeholder="Search name or email" value={userFilters.search} onChange={filterUsers} />
                        <select className="input" name="role" aria-label="Stage" value={userFilters.role} onChange={filterUsers}>
                            <option value="">All stages</option>
                            {Object.entries(ROLES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                        </select>
                        <select className="input" name="isActive" aria-label="Status" value={userFilters.isActive} onChange={filterUsers}>
                            <option value="">Any status</option><option value="true">Active</option><option value="false">Inactive</option>
                        </select>
                    </div>
                    <Table busy={loading} empty="No users match" head={['User', 'Stage', 'Status', 'Joined', 'Actions']} rows={users.map(u => (
                        <tr key={u._id}>
                            <td><Person user={u} /></td>
                            <td>{ROLES[u.role] || u.role}</td>
                            <td><span className={`tag ${u.isActive ? 'tag-good' : 'tag-bad'}`}>{u.isActive ? 'Active' : 'Inactive'}</span></td>
                            <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                            <td>{u.role !== 'admin' && (
                                <div className="row">
                                    <button className="btn btn-secondary btn-sm" onClick={() => updateUser(u._id, { isActive: !u.isActive })}>{u.isActive ? 'Deactivate' : 'Activate'}</button>
                                    <button className="btn btn-danger btn-sm" onClick={() => deleteUser(u._id)}>Delete</button>
                                </div>
                            )}</td>
                        </tr>
                    ))} />
                    <Pager info={userPagination} onPage={page => setUserFilters({ ...userFilters, page })} />
                </>
            )}

            {view === 'courses' && (
                <>
                    <PageHead title="Courses" />
                    <div className="filters">
                        <input className="input" type="search" name="search" aria-label="Search courses" placeholder="Search name or code" value={courseFilters.search} onChange={filterCourses} />
                        <input className="input" type="search" name="instructor" aria-label="Instructor" placeholder="Filter by instructor" value={courseFilters.instructor} onChange={filterCourses} />
                    </div>
                    <Table busy={loading} empty="No courses match" head={['Course', 'Instructor', 'Credits', 'Semester', 'Actions']} rows={courses.map(c => (
                        <tr key={c._id}>
                            <td>{c.name}<small>{c.code}</small></td><td>{c.instructor}</td><td>{c.credits}</td><td>{c.semester}</td>
                            <td><button className="btn btn-danger btn-sm" onClick={() => deleteCourse(c._id)}>Delete</button></td>
                        </tr>
                    ))} />
                    <Pager info={coursePagination} onPage={page => setCourseFilters({ ...courseFilters, page })} />
                </>
            )}

            {view === 'logs' && (
                <>
                    <PageHead title="Activity" />
                    {!logs ? loading && <Loading /> : (
                        <>
                            <section className="stack"><h2>Recent logins</h2><LoginTable users={logs.recentLogins} /></section>
                            <section className="stack">
                                <h2>Recently added courses</h2>
                                <Table empty="No courses yet" head={['Course', 'Instructor', 'Added']} rows={logs.recentCourses.map(c => (
                                    <tr key={c._id}><td>{c.name}<small>{c.code}</small></td><td>{c.instructor}</td><td>{c.createdAt ? new Date(c.createdAt).toLocaleString() : 'Unknown'}</td></tr>
                                ))} />
                            </section>
                        </>
                    )}
                </>
            )}
        </AppShell>
    );
};

export default AdminDashboard;
