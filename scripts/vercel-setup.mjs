// Sends your keys to your own Vercel project and publishes the site.
// Usage: node scripts/vercel-setup.mjs     (run it yourself: it asks for your MongoDB address and password)
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(root, 'backend/package.json'));
const local = require('dotenv').parse(readFileSync(path.join(root, 'backend/.env')));

// Values go in through stdin, so they never appear in the command or its history
const vercel = (args, input) => spawnSync(`npx --yes vercel@latest ${args}`, {
    cwd: root, shell: true, input, stdio: [input === undefined ? 'inherit' : 'pipe', input === undefined ? 'inherit' : 'pipe', 'pipe'], encoding: 'utf8'
});

// Typed passwords are not shown on screen
let hidden = false;
const output = new Writable({ write(chunk, _, done) { if (!hidden) process.stdout.write(chunk); done(); } });
const rl = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
const ask = async (question, secret) => {
    process.stdout.write(question);
    hidden = !!secret;
    const answer = (await rl.question('')).trim();
    if (secret) process.stdout.write('\n');
    hidden = false;
    return answer;
};

let uri = (process.argv[2] || await ask('Paste your MongoDB Atlas connection string: ')).trim();
if (/<[^>]*password>/i.test(uri)) {
    const password = await ask('Type or paste the database password (it stays hidden), then press Enter: ', true);
    if (!password) {
        console.error('\nNo password was entered. Run the command again.');
        process.exit(1);
    }
    // Encoded, so symbols such as @ or # are safe
    uri = uri.replace(/<[^>]*password>/i, () => encodeURIComponent(password));
}
rl.close();

if (!/^mongodb(\+srv)?:\/\/\S+$/.test(uri) || /<[^>]+>|localhost|127\.0\.0\.1/.test(uri)) {
    console.error('\nThat does not look right. It should start with mongodb+srv:// and come from Atlas > Connect > Drivers.');
    process.exit(1);
}
// Without a name, MongoDB would use a database called "test"
uri = uri.replace(/^(mongodb(?:\+srv)?:\/\/[^/?]+)\/?(?=\?|$)/, '$1/eduplatform');

console.log('\nChecking the database…');
const mongoose = require('mongoose');
try {
    await require('./utils/srvLookup')(uri);
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    await mongoose.disconnect();
} catch (err) {
    const why = /auth/i.test(err.message) ? 'The username or password in the address is wrong. Reset it in Atlas > Database Access.'
        : /ENOTFOUND|ENODATA/.test(err.message) ? 'The address itself is wrong. Copy it again from Atlas > Connect > Drivers.'
            : 'Check that Atlas > Network Access allows 0.0.0.0/0, and wait a minute after adding it.';
    console.error(`Could not connect: ${err.message}\n${why}\n\nNothing was sent to Vercel. Fix this and run the command again.`);
    process.exit(1);
}

const isSet = name => vercel('env ls production', '').stdout.includes(name);
const values = {
    MONGO_URI: uri,
    // Keep an existing secret, or everyone would be logged out
    ...(!isSet('JWT_SECRET') && { JWT_SECRET: randomBytes(48).toString('hex') }),
    ...Object.fromEntries(['GEMINI_API_KEY', 'YOUTUBE_API_KEY', 'GEMINI_MODEL', 'SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'MAIL_FROM'].filter(k => local[k]).map(k => [k, local[k]]))
};
for (const [name, value] of Object.entries(values)) {
    const result = vercel(`env add ${name} production --force`, value);
    if (result.status !== 0) {
        console.error(`Could not save ${name}:\n${result.stderr}`);
        process.exit(1);
    }
    console.log(`Saved ${name}`);
}

console.log('\nPublishing…');
const deploy = vercel('deploy --prod --yes');
if (deploy.status !== 0) console.error(deploy.stderr);
else console.log('\nDone. Your site is live with its database.');
process.exit(deploy.status ?? 1);
