const dns = require('dns');

// mongodb+srv:// addresses need SRV lookups, which some computers' DNS settings refuse.
// If that happens, use public DNS for this one process.
module.exports = async function ensureSrvLookup(uri) {
    if (!/^mongodb\+srv:/.test(uri || '')) return;
    const host = new URL(uri).hostname;
    try {
        await dns.promises.resolveSrv(`_mongodb._tcp.${host}`);
    } catch (err) {
        if (['ECONNREFUSED', 'ETIMEOUT', 'ESERVFAIL', 'EREFUSED'].includes(err.code)) dns.setServers(['1.1.1.1', '8.8.8.8']);
    }
};
