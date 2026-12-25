// Search YouTube for lessons that can be watched freely
const searchVideos = async params => {
    if (!process.env.YOUTUBE_API_KEY) throw new Error('YOUTUBE_API_KEY is not set');
    const query = new URLSearchParams({
        part: 'snippet',
        type: 'video',
        videoDuration: 'medium', // 4-20 minutes
        videoDefinition: 'high',
        videoEmbeddable: 'true',
        safeSearch: 'moderate',
        ...params
    });
    const response = await fetch(`https://www.googleapis.com/youtube/v3/search?${query}`, {
        headers: { 'x-goog-api-key': process.env.YOUTUBE_API_KEY },
        signal: AbortSignal.timeout(15000)
    });
    const data = await response.json();
    if (!response.ok) {
        const err = new Error(data.error?.message || `YouTube answered ${response.status}`);
        err.quota = [403, 429].includes(response.status) && /quota/i.test(err.message);
        throw err;
    }
    return data.items.map(({ id, snippet }) => ({
        videoId: id.videoId,
        title: snippet.title,
        description: snippet.description,
        thumbnail: snippet.thumbnails.medium?.url || snippet.thumbnails.default?.url,
        channelTitle: snippet.channelTitle,
        publishedAt: snippet.publishedAt,
        url: `https://www.youtube.com/watch?v=${id.videoId}`,
        embedUrl: `https://www.youtube.com/embed/${id.videoId}`
    }));
};

const send = async (res, params) => {
    try {
        const videos = await searchVideos(params);
        res.json({ videos, totalResults: videos.length });
    } catch (err) {
        console.error('YouTube error:', err.message);
        if (err.quota) {
            return res.json({ videos: [], totalResults: 0, quotaExceeded: true, message: 'The daily video limit has been reached. Videos will be back tomorrow.' });
        }
        res.status(502).json({ error: 'Videos could not be loaded. Please try again later.' });
    }
};

exports.searchEducationalVideos = (req, res) => {
    const query = String(req.body.query || '').trim().slice(0, 200);
    if (!query) return res.status(400).json({ error: 'Enter something to search for.' });
    const maxResults = Math.min(25, Math.max(1, parseInt(req.body.maxResults, 10) || 5));
    return send(res, { q: `${query} tutorial course education`, maxResults, order: 'relevance' });
};

exports.getCourseVideos = (req, res) => {
    const { courseName, subject } = req.body;
    if (!courseName) return res.status(400).json({ error: 'Course name is required.' });
    return send(res, { q: `${courseName} ${subject || ''} tutorial course`.slice(0, 200), maxResults: 8, order: 'relevance' });
};

exports.getTrendingEducationalVideos = (req, res) => send(res, {
    q: 'programming tutorial computer science education',
    maxResults: 6,
    order: 'viewCount',
    publishedAfter: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
});
