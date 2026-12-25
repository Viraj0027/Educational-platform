// Runs a local MongoDB for development when MongoDB isn't installed on this machine.
// Usage: npm run db   (leave it running, then start the backend in another terminal)
// The first run downloads the MongoDB server; data is kept in backend/.local-db.
const fs = require('fs');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');

const PORT = 27017;

async function main() {
    const dbPath = path.join(__dirname, '..', '.local-db');
    fs.mkdirSync(dbPath, { recursive: true });

    const server = await MongoMemoryServer.create({
        instance: { port: PORT, portGeneration: false, ip: '127.0.0.1', dbPath, storageEngine: 'wiredTiger' }
    });
    console.log(`Local MongoDB is running at mongodb://127.0.0.1:${PORT}`);

    const stop = async () => {
        await server.stop({ doCleanup: false });
        process.exit(0);
    };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
}

main().catch(err => {
    console.error('Could not start local MongoDB:', err.message);
    process.exit(1);
});
