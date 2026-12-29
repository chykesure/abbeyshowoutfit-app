# Neon PostgreSQL Migration - Abbeyshowoutfit

This pack migrates your platform from SQLite (`db/custom.db`) to your Neon
PostgreSQL cloud database. Your SQLite file is never deleted or modified -
it stays on disk as a permanent offline backup.

Files in this pack:

| File | What it does |
| --- | --- |
| `scripts/export-sqlite.mjs` | STEP 1 - dumps every SQLite table to `db/export/*.json` |
| `scripts/import-neon.mjs` | STEP 5 - imports the JSON into Neon and fixes id numbering |
| `scripts/neon-check.mjs` | diagnoses any connection problem (run `node scripts/neon-check.mjs`) |
| `NEON-MIGRATION.md` | this guide |

Both scripts are generic: they read your real Prisma schema, so they work
with every table you have now and any table you add later.

---

## 0. Fix the connection first (P1001)

`P1001: Can't reach database server` means your PC cannot reach Neon on
port 5432. The Neon server itself is healthy (tested from a second location:
DNS resolves, port 5432 open). So the block is local on your side.

Check in PowerShell:

```powershell
Test-NetConnection ep-orange-thunder-bnc23by0-pooler.c-10.us-east-2.aws.neon.tech -Port 5432
```

- If `TcpTestSucceeded : True` but Prisma still fails:
  1. Run `node scripts/neon-check.mjs` - it performs the full encrypted
     Postgres handshake and a real database query, then prints a verdict
     for each stage. Paste its output if you need help.
  2. Re-copy the fresh connection string from console.neon.tech -> your
     project -> **Connect** (choose the Prisma snippet), and try again.
  3. Restart `npm run dev` - Next.js only reads `.env` when it starts, so
     connection strings edited while it is running are not picked up.
- If `TcpTestSucceeded : False`:
  1. Disconnect any VPN / proxy.
  2. Temporarily disable your antivirus "web shield" (Kaspersky, Avast, etc.
     often filter outbound connections).
  3. Switch your PC to your phone's hotspot and retry `npx prisma db push`.
     If it works on the hotspot, your ISP or router is blocking port 5432.
  4. Neon free-tier databases sleep after a few minutes of inactivity; the
     first attempt wakes them up, which can outlast Prisma's short connect
     timeout - especially when a page fires several queries at once. If a
     page shows P1001 once but loads after a refresh, add
     `connect_timeout=15` to your connection strings (see step 6).

Also remove `channel_binding=require` from the connection string - Prisma
does not need it and it can cause connection errors. Keep `sslmode=require`.

---

## 1. Put the scripts in place

Copy `scripts/export-sqlite.mjs` and `scripts/import-neon.mjs` from this
pack into the `scripts` folder of your project
(`C:\Users\Pascal\Documents\mypro\abbeyshowoutfit\scripts\`). The `sql.js`
package you already installed is exactly what the export script uses.

## 2. Stop the dev server

In the terminal running `npm run dev`, press `Ctrl+C`.

## 3. Backup SQLite (just a copy)

```powershell
Copy-Item db\custom.db db\custom.backup.db
```

## 4. Export all data

```powershell
node scripts/export-sqlite.mjs
```

You should see one line per table. Keep the `db\export` folder - it is the
data that will be uploaded to Neon.

## 5. Switch the schema to PostgreSQL

In `prisma/schema.prisma`, replace the datasource block at the top with:

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}
```

(Keep the `generator client` block and all your `model` blocks unchanged.)

## 6. Put the Neon strings in `.env`

Copy both strings from console.neon.tech -> your project -> **Connect** ->
Prisma (it has a dropdown for Pooled / Direct connection). Your `.env`
becomes:

```env
# Runtime - used by the app (pooled connection)
DATABASE_URL="postgresql://neondb_owner:YOUR-PASSWORD@ep-orange-thunder-bnc23by0-pooler.c-10.us-east-2.aws.neon.tech/neondb?sslmode=require&pgbouncer=true&connect_timeout=15"

# Migrations - used by db push / migrate (direct connection, no "-pooler")
DIRECT_URL="postgresql://neondb_owner:YOUR-PASSWORD@ep-orange-thunder-bnc23by0.c-10.us-east-2.aws.neon.tech/neondb?sslmode=require&connect_timeout=15"
```

Notes:
- `connect_timeout=15` gives Neon time to wake the database when it has been
  idle (free tier sleeps after a few minutes); without it the first request
  after a break can fail with P1001.
- Replace `YOUR-PASSWORD` with your real password (or paste the strings you
  copy from the dashboard, which already contain it).
- The runtime string goes to the **pooler** endpoint and adds `pgbouncer=true`.
- The migration string goes to the **direct** endpoint (same host, minus
  `-pooler`).
- Drop `channel_binding=require` from both.

## 7. Regenerate the client and create the tables on Neon

```powershell
npx prisma generate
npx prisma db push
```

`db push` automatically uses `DIRECT_URL` and creates all your tables on
Neon. Preview the data first (optional but recommended):

```powershell
node scripts/import-neon.mjs --dry-run
```

## 8. Import the data into Neon

```powershell
node scripts/import-neon.mjs
```

It imports every table in the right order (respects foreign keys), converts
SQLite values (0/1 -> true/false, date text -> real dates, JSON text ->
JSON), resets the id sequences, and prints a verification table comparing
Neon counts against your export. If anything fails, fix the cause and just
run it again - it skips already-imported rows.

## 9. Start and verify

```powershell
npm run dev
```

Sign in and check the dashboard, customers, orders, measurements, staff and
academy pages. Everything should show the same data you had on SQLite.

## 10. Going forward

- `db/custom.db` stays as your offline backup - do not delete it.
- Any new table/column: edit `prisma/schema.prisma`, then `npx prisma db push`.
- When you deploy (e.g. Vercel), set the same two environment variables
  there: `DATABASE_URL` (pooled) and `DIRECT_URL` (direct).
- Never commit `.env` to git.
