/**
 * Diagnose your machine's connection to Neon - no password needed.
 * Run from the project root:  node scripts/neon-check.mjs
 *
 * It checks, in order:
 *   1. What your .env actually points at (host and parameters, never the password)
 *   2. Full encrypted Postgres handshake (TCP -> SSLRequest -> TLS), exactly
 *      what Prisma must complete - on both DATABASE_URL and DIRECT_URL hosts
 *   3. A real "SELECT 1" through the same Prisma Client your app uses
 */
import fs from 'fs';
import net from 'net';
import tls from 'tls';
import { PrismaClient } from '@prisma/client';

// Load .env manually so this works outside Next.js (same variables, nothing printed).
if (fs.existsSync('.env')) {
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*"?([^"]*)"?\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
}

const dbUrl = process.env.DATABASE_URL || '';
const directUrl = process.env.DIRECT_URL || '';

const hostOf = (url) => {
  try { const h = new URL(url).host; return h || url.slice(0, 30); } catch { return url || '(empty)'; }
};
const paramsOf = (url) => {
  try { return Array.from(new URL(url).searchParams.keys()).join(', ') || '(none)'; } catch { return '?'; }
};

console.log('1) Your .env points at:');
console.log(`   DATABASE_URL -> ${hostOf(dbUrl)}  (params: ${paramsOf(dbUrl)})`);
console.log(`   DIRECT_URL   -> ${hostOf(directUrl)}  (params: ${paramsOf(directUrl)})`);
if (!dbUrl || dbUrl.includes('file:')) {
  console.log('   (!) DATABASE_URL does not point at Neon yet - finish step 6 of NEON-MIGRATION.md first.');
}
if (dbUrl.includes('channel_binding')) {
  console.log('   (!) channel_binding is still in the string - remove it, Prisma does not need it.');
}

function pgTlsTest(host, port = 5432, timeout = 15000) {
  return new Promise((resolve) => {
    const started = Date.now();
    const socket = net.connect({ host, port });
    let settled = false;
    const done = (res) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { socket.destroy(); } catch {}
      resolve({ ms: Date.now() - started, ...res });
    };
    const timer = setTimeout(() => done({ ok: false, stage: 'tcp', err: `timeout after ${timeout}ms` }), timeout);
    socket.on('error', (e) => done({ ok: false, stage: 'tcp', err: e.code || e.message }));
    socket.on('connect', () => {
      const buf = Buffer.alloc(8);
      buf.writeInt32BE(8, 0);
      buf.writeInt32BE(80877103, 4); // Postgres SSLRequest
      socket.write(buf);
    });
    socket.on('data', (chunk) => {
      if (chunk[0] !== 0x53) {
        done({ ok: false, stage: 'ssl-request', err: `server refused SSL (code ${chunk[0]})` });
        return;
      }
      const tlsSocket = tls.connect({ socket, servername: host, rejectUnauthorized: true }, () => {
        done({
          ok: true,
          stage: 'tls',
          proto: tlsSocket.getProtocol(),
          issuer: tlsSocket.getPeerCertificate().issuer.O,
        });
      });
      tlsSocket.on('error', (e) => done({ ok: false, stage: 'tls', err: e.code || e.message }));
    });
  });
}

async function prismaTest() {
  if (!dbUrl || dbUrl.includes('file:')) return;
  console.log('\n3) Real Prisma connection (same path your app uses):');
  const prisma = new PrismaClient();
  const t0 = Date.now();
  try {
    await prisma.$queryRawUnsafe('SELECT 1');
    console.log(`   SELECT 1: OK in ${Date.now() - t0}ms - the app connection path works.`);
  } catch (e) {
    console.log(`   SELECT 1: FAILED after ${Date.now() - t0}ms`);
    console.log('   ' + String(e.message || e).split('\n').slice(0, 3).join('\n   '));
  } finally {
    await prisma.$disconnect();
  }
}

(async () => {
  for (const [label, url] of [['DATABASE_URL', dbUrl], ['DIRECT_URL', directUrl]]) {
    const host = hostOf(url);
    if (!host || host.startsWith('(') || host.includes('file:')) continue;
    console.log(`\n2) Encrypted handshake to ${label} host: ${host}`);
    const r = await pgTlsTest(host);
    if (r.ok) {
      console.log(`   OK - TLS ${r.proto}, certificate from "${r.issuer}", ${r.ms}ms`);
    } else {
      console.log(`   FAILED at stage "${r.stage}": ${r.err}`);
      if (r.stage === 'tls') {
        console.log('   -> Something on your PC is breaking the encrypted connection.');
        console.log('      Disable your antivirus "web shield" (Kaspersky/Avast etc.) and retry.');
      }
      if (r.stage === 'tcp') {
        console.log('   -> The network cannot reach port 5432 right now - try a phone hotspot.');
      }
    }
  }
  await prismaTest();
  console.log('\nNext: if every line says OK but Next.js still shows the error, restart');
  console.log('"npm run dev" (Next.js only reads .env when it starts) and refresh twice.');
})();
