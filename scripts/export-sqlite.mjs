/**
 * STEP 1 of the Neon migration — export every SQLite table to JSON.
 *
 * Run this on your Windows machine from the project root, BEFORE switching
 * the schema provider, while the dev server is stopped:
 *
 *     node scripts/export-sqlite.mjs
 *
 * It uses sql.js (pure WebAssembly SQLite) so it works no matter which
 * provider is currently set in prisma/schema.prisma.
 *
 * Output: db/export/<TableName>.json + db/export/_manifest.json (row counts)
 */
import fs from 'fs';
import path from 'path';
import initSqlJs from 'sql.js';

const DB_FILE = path.join(process.cwd(), 'db', 'custom.db');
const OUT_DIR = path.join(process.cwd(), 'db', 'export');

const replacer = (_key, value) => {
  if (typeof value === 'bigint') return value.toString();
  if (value instanceof Uint8Array) return { __bytes: Buffer.from(value).toString('base64') };
  return value;
};

async function main() {
  if (!fs.existsSync(DB_FILE)) {
    console.error(`ERROR: SQLite file not found at ${DB_FILE}`);
    console.error('Run this script from the project root (the folder that contains package.json).');
    process.exit(1);
  }

  console.log('Loading SQLite database...');
  const SQL = await initSqlJs();
  const db = new SQL.Database(fs.readFileSync(DB_FILE));

  const tableList = db.exec(
    "SELECT name FROM sqlite_master WHERE type='table' " +
      "AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_prisma_migrations' ORDER BY name"
  );
  const tables = tableList.length ? tableList[0].values.map((r) => r[0]) : [];

  if (!tables.length) {
    console.error('ERROR: no tables found in the database file.');
    process.exit(1);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const manifest = {};

  for (const t of tables) {
    const res = db.exec(`SELECT * FROM "${t.replace(/"/g, '""')}"`);
    const cols = res.length ? res[0].columns : [];
    const rows = res.length
      ? res[0].values.map((v) => Object.fromEntries(v.map((val, i) => [cols[i], val])))
      : [];
    fs.writeFileSync(path.join(OUT_DIR, `${t}.json`), JSON.stringify(rows, replacer, 2));
    manifest[t] = rows.length;
    console.log(`  exported ${t}: ${rows.length} rows`);
  }

  fs.writeFileSync(path.join(OUT_DIR, '_manifest.json'), JSON.stringify(manifest, null, 2));
  const total = Object.values(manifest).reduce((a, b) => a + b, 0);
  console.log(`\nDONE. ${tables.length} tables, ${total} rows total -> ${OUT_DIR}`);
  console.log('Keep this folder safe; the import script (STEP 5) reads it.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
