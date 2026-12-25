import { useEffect, useState } from 'react';
import api from '../api';
import { getUser } from './session.js';

// The signed-in account from the server, shared by every screen that shows it
let account = null;
const listeners = new Set();

export const setAccount = next => {
    account = next;
    listeners.forEach(fn => fn(next));
};

const load = async () => {
    const { data } = await api.get('/auth/me');
    setAccount(data);
};

export const useAccount = () => {
    const [value, setValue] = useState(account);
    const [error, setError] = useState(false);
    const id = getUser()?.id;

    useEffect(() => {
        listeners.add(setValue);
        load().then(() => setError(false)).catch(err => {
            console.error('Failed to load account:', err);
            setError(true);
        });
        return () => { listeners.delete(setValue); };
    }, [id]);

    // Never show a previous user's details after switching accounts
    return { account: value?.id === id ? value : null, error };
};
