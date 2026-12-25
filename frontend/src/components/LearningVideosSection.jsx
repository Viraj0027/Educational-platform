import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import api from '../api';
import { PageHead } from './AppShell.jsx';
import { Empty, Loading, Notice } from '../ui/index.jsx';

// YouTube returns titles with HTML entities such as &#39;
const decode = text => new DOMParser().parseFromString(text || '', 'text/html').documentElement.textContent;

const LearningVideosSection = ({ topics = [] }) => {
    const [query, setQuery] = useState('');
    const [heading, setHeading] = useState('');
    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const load = async (title, path, body) => {
        setHeading(title);
        setLoading(true);
        setError('');
        try {
            const { data } = await api.post(path, body);
            if (data.quotaExceeded) {
                setVideos([]);
                setError(data.message);
            } else {
                setVideos(data.videos || []);
            }
        } catch (err) {
            console.error('Video request failed:', err);
            setVideos([]);
            setError(err.response?.data?.error || 'Videos could not be loaded. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const trending = () => load('Popular this month', '/youtube/trending', { category: 'education' });
    const search = text => load(`Results for “${text}”`, '/youtube/search', { query: text, maxResults: 9 });

    useEffect(() => { trending(); }, []);

    return (
        <>
            <PageHead title="Learning videos">Find a lesson on any topic. Videos open on YouTube.</PageHead>
            <div className="stack-sm">
                <form className="search" onSubmit={e => { e.preventDefault(); if (query.trim()) search(query.trim()); }}>
                    <input className="input" type="search" aria-label="Search videos" placeholder="Try “photosynthesis”" value={query} onChange={e => setQuery(e.target.value)} />
                    <button className="btn btn-primary" disabled={loading || !query.trim()}><Search size={18} /> Search</button>
                </form>
                {topics.length > 0 && (
                    <div className="row">{topics.map(t => <button key={t} className="chip" disabled={loading} onClick={() => { setQuery(t); search(t); }}>{t}</button>)}</div>
                )}
            </div>
            <section className="stack">
                <div className="row row-between">
                    <h2>{heading}</h2>
                    {heading.startsWith('Results') && <button className="btn btn-quiet btn-sm" onClick={() => { setQuery(''); trending(); }}>Back to popular</button>}
                </div>
                {loading ? <Loading>Finding videos…</Loading>
                    : error ? <Notice bad>{error}</Notice>
                        : videos.length === 0 ? <Empty title="No videos found">Try a shorter or more general search.</Empty>
                            : (
                                <div className="grid-3">
                                    {videos.map(v => (
                                        <a key={v.videoId} className="video" href={v.url} target="_blank" rel="noopener noreferrer">
                                            <img src={v.thumbnail} alt="" loading="lazy" />
                                            <div><strong>{decode(v.title)}</strong><span className="muted">{decode(v.channelTitle)}</span></div>
                                        </a>
                                    ))}
                                </div>
                            )}
            </section>
        </>
    );
};

export default LearningVideosSection;
