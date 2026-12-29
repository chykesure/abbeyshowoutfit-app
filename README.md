# Abbeyshowoutfit Platform

Bespoke tailoring business platform for **Abbey Show Outfit** (Ilesa, Osun State, Nigeria) — public storefront, customer portal, and full admin back office in one Next.js application.

## Tech Stack

- **Next.js 15** (App Router) + **React 19** + TypeScript
- **Tailwind CSS 3**
- **Prisma ORM** + SQLite (`db/custom.db` — no database server needed)
- Cookie-session authentication, TOTP two-factor (2FA), dynamic roles & permissions
- PWA: manifest + service worker (installable on phones, offline page included)

## Requirements

- **Node.js 18.18 or newer** (Node 20 LTS or 22 LTS recommended)
- **npm 9+** (ships with Node)
- VS Code (optional but recommended — install the ESLint and Tailwind CSS IntelliSense extensions)

## Quick Start in VS Code

1. Extract the ZIP, then in VS Code: **File > Open Folder...** and select the `abbeyshowoutfit` folder.
2. Open the integrated terminal (**Ctrl + `**) and run:

   ```bash
   npm install
   npx prisma generate
   npm run dev
   ```

3. Open **http://localhost:3000** in your browser.

The SQLite database (`db/custom.db`) is **included**, so the app starts with your existing data — products, orders, customers, staff, academy registrations, blog posts, settings. The `.env` file uses a relative database path (`file:../db/custom.db`), so it works on any machine without editing.

### Useful commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server on port 3000 |
| `npm run build` | Production build |
| `npm start` | Run the production build on port 3000 |
| `npm run db:push` | Apply `prisma/schema.prisma` to the database |
| `npm run db:seed` | Seed demo/reference data (`tsx prisma/seed.ts`) |
| `npx prisma generate` | Regenerate the Prisma client (after schema changes) |
| `npx prisma studio` | Browse the database in a visual editor |

## Signing In

- **Staff / admin:** open `/login` and sign in with your staff credentials. The back office lives at `/admin`.
- **Customers:** register themselves; their portal lives at `/account` (measurements, orders, invoices, wishlist, notifications).

> Before going live: remove the demo-credentials panel from the public login page, set private passwords for every staff account, and enable 2FA for the Managing Director and General Manager (Admin > Permissions).

## Project Structure

```
src/
  app/
    (site)/        Public storefront: home, shop, product pages, blog,
                   academy, aso-ebi, lookbook, custom order, cart,
                   checkout, contact, track, appointments
    account/       Customer portal: dashboard, measurements, orders,
                   invoices, wishlist, notifications
    admin/         Back office: dashboard, orders, production, inventory,
                   fabrics, branches, customers, staff, roles & permissions,
                   academy, blog, coupons, appointments, expenses, reports,
                   messages, reviews, security watch, data management, settings
    api/           REST API routes (auth, orders, products, staff, roles,
                   security, uploads, reports export, ...)
    login/         Staff login (2FA support)
  components/      Shared UI: Navbar, Footer, MobileTabBar (mobile bottom
                   navigation), ChatWidget, CartContext, BankDetails, ...
  lib/             auth, permissions, roles, security (rate limiting,
                   brute-force lockout, security events), settings, utils
prisma/
  schema.prisma    Database schema
  seed.ts          Seed script
db/
  custom.db        SQLite database (included)
public/            Product images, logo, PWA manifest, service worker, icons
```

## Roles & Permissions

Access control is module-based and managed from **Admin > Staff** and **Admin > Permissions**. Each staff account is assigned a role; roles map to modules (Orders, Production, Inventory, Security Watch, etc.). See `src/lib/permissions.ts` and `src/lib/roles.ts`.

## Mobile Support

Every page is built responsively, and customer-facing pages include a mobile bottom tab bar (`src/components/MobileTabBar.tsx`). The site is a PWA: `public/manifest.webmanifest` + `public/sw.js` let visitors install it on their phone home screen.

## Security Notes

- `.env` contains only `DATABASE_URL`. Keep it private and never commit real secrets to git.
- Development intentionally omits `X-Frame-Options` and a strict `Content-Security-Policy` (the preview environment embeds the site in an iframe). Add these headers on your final HTTPS domain.
- Login throttling, brute-force lockout, and a security event log (Admin > Security Watch) are active by default.

## Deployment

```bash
npm run build
npm start
```

Run behind any Node-capable host (VPS, cPanel Node app, Railway, Render, etc.). Because the database is a local SQLite file, take regular backups (Admin > Data Management can also create/restore backups from the browser).
