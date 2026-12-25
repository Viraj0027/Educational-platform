// Runs the backend on your own computer or server. On Vercel, api/index.js is used instead.
const { app, connect } = require('./app');

const PORT = process.env.PORT || 5001;

connect().catch(err => console.error('MongoDB connection error:', err.message));
app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));
