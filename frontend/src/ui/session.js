import { jwtDecode } from 'jwt-decode';

// The signed-in user from the stored token, or null if it is missing, broken or expired
export const getUser = () => {
    const token = localStorage.getItem('token');
    if (!token) return null;
    try {
        const { user, exp } = jwtDecode(token);
        if (exp && exp * 1000 < Date.now()) throw new Error('Session expired');
        return { ...user, name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'User' };
    } catch {
        localStorage.removeItem('token');
        return null;
    }
};

export const signOut = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userProfile');
};
