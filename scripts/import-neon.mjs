/**
 * STEP 5 of the Neon migration — import the JSON export into Neon PostgreSQL.
 *
 * Run this AFTER you have (in this order):
 *   1. switched prisma/schema.prisma to provider = "postgresql" (+ directUrl)
 *   2. npx prisma generate
 *   3. npx prisma db push        <- creates the empty tables on Neon
 *
 * Usage from the project root:
 *   node scripts/import-neon.mjs            (real import)
 *   node scripts/import-neon.mjs --dry-run  (preview only, touches nothing)
 *
 * It imports every table in foreign-key order, converts SQLite shapes to
 * PostgreSQL shapes (0/1 -> true/false, date strings -> Date, JSON text ->
 * objects), and finally resets the auto-numbering (sequences) so the next
 * record continues after your highest existing id.
 */
import fs from 'fs';
import path from 'path';
import { PrismaClient, Prisma } from '@prisma/client';

const IN_DIR = path.join(process.cwd(), 'db', 'export');
const DRY_RUN = process.argv.includes('--dry-run');
const BATCH = 200;

const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);

/** SQLite value -> value the PostgreSQL Prisma client expects. */
function coerce(field, v) {
  if (v === null || v === undefined) return null;
  if (v && typeof v === 'object' && v.__bytes !== undefined) {
    return Buffer.from(v.__bytes, 'base64');
  }
  switch (field.type) {
    case 'Boolean':
      if (typeof v === 'boolean') return v;
      return v === 1 || v === '1' || v === 'true';
    case 'Json': {
      if (typeof v === 'string') {
        try { return JSON.parse(v); } catch { return v; }
      }
      return v;
    }
    case 'DateTime':
      return toDate(v);
    case 'String':
      return typeof v === 'number' || typeof v === 'boolean' ? String(v) : v;
    default:
      return v;
  }
}

/** Convert Prisma-on-SQLite date values: epoch-ms integers or ISO date text -> Date (UTC-safe). */
function toDate(v) {
  if (v instanceof Date) return v;
  if (typeof v === 'number' && isFinite(v)) {
    const ms = Math.abs(v) < 1e12 ? v * 1000 : v; // seconds vs milliseconds
    const d = new Date(ms);
    return isNaN(d.getTime()) ? v : d;
  }
  if (typeof v !== 'string') return v;
  const s = v.trim();
  const m = s.trim().match(/^((\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2}(?:\.\d+)?))(\s*([+-]\d{2}:?\d{2}))?$/);
  if (m) {
    let off = m[5] || 'Z';
    if (off !== 'Z' && !off.includes(':')) off = off.replace(/^([+-]\d{2})(\d{2})$/, '$1:$2');
    const d = new Date(`${m[2]}T${m[3]}${off}`);
    if (!isNaN(d.getTime())) return d;
  }
  const d2 = new Date(s);
  return isNaN(d2.getTime()) ? v : d2;
}

function buildRow(model, raw) {
  const row = {};
  for (const f of model.fields) {
    if (!(f.name in raw)) continue;
    if (f.kind === 'object') continue; // relations are represented by their scalar FKs
    row[f.name] = coerce(f, raw[f.name]);
  }
  return row;
}

/** Order models so that referenced tables (foreign keys) are imported first. */
function topoOrder(models) {
  const byName = new Map(models.map((m) => [m.name, m]));
  const deps = new Map();
  for (const m of models) {
    const set = new Set();
    for (const f of m.fields) {
      if (f.kind === 'object' && f.relationFromFields?.length && f.relationToFields?.length) {
        if (f.type !== m.name && byName.has(f.type)) set.add(f.type);
      }
    }
    deps.set(m.name, set);
  }
  const done = new Set();
  const order = [];
  const visit = (name, stack) => {
    if (done.has(name) || stack.has(name)) return;
    stack.add(name);
    for (const d of deps.get(name) || []) visit(d, stack);
    stack.delete(name);
    done.add(name);
    order.push(name);
  };
  for (const m of models) visit(m.name, new Set());
  return order.map((n) => byName.get(n));
}

function delegateFor(prisma, name) {
  for (const key of [name, lowerFirst(name)]) {
    const d = prisma[key];
    if (d && typeof d.findMany === 'function' && typeof d.createMany === 'function') return d;
  }
  return null;
}

async function importRawJoinTable(prisma, table, rows) {
  const cols = Object.keys(rows[0]);
  let count = 0;
  for (const r of rows) {
    const colList = cols.map((c) => q(c)).join(', ');
    const vals = cols
      .map((c) => {
        const v = r[c];
        if (v === null || v === undefined) return 'NULL';
        if (typeof v === 'number') return String(v);
        return `'${String(v).replace(/'/g, "''")}'`;
      })
      .join(', ');
    await prisma.$executeRawUnsafe(
      `INSERT INTO ${q(table)} (${colList}) VALUES (${vals}) ON CONFLICT DO NOTHING`
    );
    count++;
  }
  return count;
}

async function main() {
  const manifestPath = path.join(IN_DIR, '_manifest.json');
  if (!fs.existsSync(manifestPath)) {
    console.error(`ERROR: ${manifestPath} not found. Run scripts/export-sqlite.mjs first.`);
    process.exit(1);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  const allModels = Prisma.dmmf.datamodel.models;
  const regular = allModels.filter((m) => !m.name.startsWith('_'));
  const joinTables = allModels.filter((m) => m.name.startsWith('_'));
  const ordered = [...topoOrder(regular), ...joinTables];

  console.log(`Found ${regular.length} models + ${joinTables.length} join tables in your schema.`);
  if (DRY_RUN) console.log('DRY RUN - nothing will be written.\n');

  if (DRY_RUN) {
    console.log('Plan (foreign-key order):');
    for (const m of ordered) {
      const file = path.join(IN_DIR, `${m.name}.json`);
      const n = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).length : 0;
      const marker = manifest[m.name] !== undefined && manifest[m.name] !== n ? '  (!) count differs from export' : '';
      console.log(`  ${m.name.padEnd(24)} ${String(n).padStart(5)} rows${marker}`);
    }

    // Validate every exported row converts cleanly before touching Neon
    console.log('\nValidating conversion of every exported row...');
    let totalProblems = 0;
    for (const m of ordered) {
      const file = path.join(IN_DIR, `${m.name}.json`);
      if (!fs.existsSync(file)) continue;
      const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
      const scalars = m.fields.filter((f) => f.kind !== 'object' && f.kind !== 'unsupported');
      const bad = [];
      for (const r of rows) {
        const row = buildRow(m, r);
        for (const f of scalars) {
          const v = row[f.name];
          if (v === undefined || v === null) continue;
          let ok = true;
          if (f.type === 'DateTime') ok = v instanceof Date && !isNaN(v.getTime());
          else if (f.type === 'Boolean') ok = typeof v === 'boolean';
          else if (f.type === 'Int') ok = typeof v === 'number' && Number.isInteger(v);
          else if (f.type === 'Float') ok = typeof v === 'number';
          else if (f.type === 'String') ok = typeof v === 'string';
          if (!ok) bad.push(`${f.name}=${JSON.stringify(v).slice(0, 40)} (expected ${f.type})`);
        }
      }
      if (bad.length) {
        totalProblems += bad.length;
        console.log(`  !!! ${m.name}: ${bad.length} problem(s), e.g. ${bad.slice(0, 3).join(' ; ')}`);
      } else {
        console.log(`  ok  ${m.name}`);
      }
    }
    console.log(
      totalProblems === 0
        ? '\nDRY RUN PASSED - all rows convert cleanly. Ready for the real import.'
        : `\nDRY RUN found ${totalProblems} problem(s). Send this output to your assistant.`
    );
    return;
  }

  const prisma = new PrismaClient();
  try {
    await prisma.$queryRawUnsafe('SELECT 1');
    console.log('Connected to Neon PostgreSQL.\n');

    const results = {};
    for (const m of ordered) {
      const file = path.join(IN_DIR, `${m.name}.json`);
      if (!fs.existsSync(file)) { console.log(`  ${m.name}: no export file, skipped`); results[m.name] = 0; continue; }
      const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (!rows.length) { console.log(`  ${m.name}: 0 rows`); results[m.name] = 0; continue; }

      const del = delegateFor(prisma, m.name);
      if (del) {
        let count = 0;
        for (let i = 0; i < rows.length; i += BATCH) {
          const chunk = rows.slice(i, i + BATCH).map((r) => buildRow(m, r));
          const res = await del.createMany({ data: chunk, skipDuplicates: true });
          count += res.count;
        }
        results[m.name] = count;
        console.log(`  ${m.name}: imported ${count}/${rows.length}`);
      } else {
        // implicit many-to-many join tables -> plain SQL
        results[m.name] = await importRawJoinTable(prisma, m.dbName || m.name, rows);
        console.log(`  ${m.name}: imported ${results[m.name]}/${rows.length} (raw SQL)`);
      }
    }

    // Reset auto-numbering so new records continue after imported ids
    console.log('\nFixing id sequences...');
    for (const m of regular) {
      const idField = m.fields.find((f) => f.isId);
      if (!idField || idField.type !== 'Int') continue;
      const table = m.dbName || m.name;
      const seqRows = await prisma.$queryRawUnsafe(
        `SELECT pg_get_serial_sequence(${q(table)}, '${idField.name}') AS s`
      );
      const seq = seqRows[0]?.s;
      if (!seq) continue;
      const maxRows = await prisma.$queryRawUnsafe(`SELECT MAX(${q(idField.name)}) AS m FROM ${q(table)}`);
      const max = maxRows[0]?.m ?? null;
      if (max === null) {
        await prisma.$executeRawUnsafe(`SELECT setval('${seq}', 1, false)`);
      } else {
        await prisma.$executeRawUnsafe(`SELECT setval('${seq}', ${max}, true)`);
      }
    }
    console.log('  sequences reset.');

    // Verify counts against the export manifest
    console.log('\nVerification (Neon vs export):');
    let problems = 0;
    for (const [name, expected] of Object.entries(manifest)) {
      const model = allModels.find((m) => m.name === name);
      let actual = 0;
      if (model) {
        const del = delegateFor(prisma, name);
        if (del) actual = await del.count();
        else {
          const r = await prisma.$queryRawUnsafe(`SELECT COUNT(*)::int AS c FROM ${q(model.dbName || name)}`);
          actual = r[0]?.c ?? 0;
        }
      }
      const ok = actual === expected;
      if (!ok) problems++;
      console.log(`  ${ok ? 'OK ' : '!!!'} ${name.padEnd(24)} ${actual}/${expected}`);
    }

    console.log(
      problems === 0
        ? '\nSUCCESS - every table matches. Start the app: npm run dev'
        : `\nWARNING - ${problems} table(s) differ. Re-run: node scripts/import-neon.mjs (it skips duplicates)`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error('\nIMPORT FAILED:', e.message || e);
  console.error('Nothing was deleted from db/custom.db - it is still your safe backup.');
  console.error('Fix the issue and re-run: node scripts/import-neon.mjs');
  process.exit(1);
});
