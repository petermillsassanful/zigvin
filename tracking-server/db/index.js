const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const { seedDeliveryZones } = require('./delivery-zones.seed');
const { seedPromoCodes } = require('./promo-codes.seed');
const { seedCatalog } = require('./catalog.seed');

let dbInstance = null;

function resolveDbPath(customPath) {
  const rawPath = customPath || process.env.DB_PATH || './data/zigvin.db';
  if (rawPath === ':memory:') return rawPath;
  return path.isAbsolute(rawPath)
    ? rawPath
    : path.resolve(__dirname, '..', rawPath);
}

function ensureColumn(db, tableName, columnName, definition) {
  const cols = db.prepare(`PRAGMA table_info(${tableName})`).all();
  if (!cols.some((col) => col.name === columnName)) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`);
  }
}

function initDb(customPath) {
  if (!customPath && process.env.NODE_ENV === 'production' && !process.env.DB_PATH) {
    console.error('Fatal startup error: DB_PATH must be set when NODE_ENV=production.');
    process.exit(1);
  }

  const dbPath = resolveDbPath(customPath);
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    let writable = false;
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.accessSync(dir, fs.constants.W_OK);
      writable = true;
    } catch (err) {
      console.error(`Database path: ${dbPath} (folder writable: false) -> ${err.message}`);
      process.exit(1);
    }
    console.log(`Database path: ${dbPath} (folder writable: ${writable})`);
  }

  const db = new Database(dbPath);
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');

  const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  db.exec(schemaSql);

  // Safe migrations for databases created before Phase 2/3
  ensureColumn(db, 'users', 'notify_order_updates', 'INTEGER DEFAULT 1');
  ensureColumn(db, 'users', 'password_changed_at', 'TEXT NULL');
  ensureColumn(db, 'orders', 'payment_status', "TEXT DEFAULT 'pending'");
  ensureColumn(db, 'orders', 'payment_method', 'TEXT');
  ensureColumn(db, 'orders', 'hold_expires_at', 'TEXT NULL');

  seedDeliveryZones(db);
  seedPromoCodes(db);

  const catalogCount = db.prepare('SELECT COUNT(*) AS cnt FROM catalog_products').get();
  if (catalogCount && catalogCount.cnt === 0) {
    seedCatalog(db);
  }

  dbInstance = db;
  return db;
}

function getDb() {
  if (!dbInstance) {
    return initDb();
  }
  return dbInstance;
}

function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

function checkpointAndCloseDb() {
  if (dbInstance) {
    try {
      dbInstance.pragma('wal_checkpoint(TRUNCATE)');
    } catch (err) {
      console.error('WAL checkpoint error during shutdown:', err.message);
    }
    try {
      dbInstance.close();
    } catch (err) {
      console.error('Database close error during shutdown:', err.message);
    }
    dbInstance = null;
  }
}

module.exports = {
  initDb,
  getDb,
  closeDb,
  checkpointAndCloseDb,
  resolveDbPath
};
