const path = require('path');
const { initDb, getDb, closeDb } = require('../db');
const { extractProductsFromFile, seedCatalog } = require('../db/catalog.seed');

if (require.main === module) {
  require('dotenv').config({ path: path.resolve(__dirname, '..', '.env'), quiet: true });
  const db = initDb();
  try {
    const result = seedCatalog(db);
    console.log(`Catalog seed: ${result.added} added, ${result.updated} updated, ${result.skipped} skipped.`);
  } finally {
    closeDb();
  }
}

module.exports = {
  extractProductsFromFile,
  seedCatalog: (db, p) => seedCatalog(db || getDb(), p)
};
