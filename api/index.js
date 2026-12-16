const { createApp } = require('../tracking-server/server');

const dbPath = process.env.DB_PATH || (process.env.VERCEL ? '/tmp/zigvin.db' : undefined);
module.exports = createApp({ dbPath });
