// ---------------------------------------------------------------------------
// Edge middleware: silently 404s the well-known paths that botnets probe for
// (WordPress, phpMyAdmin, git folders, env files...). Blocking them here keeps
// the junk out of the application logs and costs the attacker nothing but time.
// ---------------------------------------------------------------------------

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROBES = [
  "/.env",
  "/.git",
  "/.aws",
  "/.ds_store",
  "/wp-admin",
  "/wp-login.php",
  "/wp-content",
  "/wordpress",
  "/phpmyadmin",
  "/pma",
  "/xmlrpc.php",
  "/administrator",
  "/admin/config",
  "/admin.php",
  "/login.php",
  "/cgi-bin",
  "/vendor/phpunit",
  "/config.json",
  "/backup.sql",
  "/db.sql",
  "/database.sql",
  "/dump.sql",
  "/actuator",
  "/solr",
  "/jenkins",
];

export function middleware(req: NextRequest) {
  const p = req.nextUrl.pathname.toLowerCase();
  if (PROBES.some((probe) => p === probe || p.startsWith(probe + "/") || p.startsWith(probe + "?"))) {
    return new NextResponse("Not found", { status: 404 });
  }
  return NextResponse.next();
}

export const config = {
  // run on everything except Next internals, static assets and uploads
  matcher: ["/((?!_next|favicon.ico|uploads|img|logo.png|robots.txt|sitemap.xml|manifest.json|sw.js).*)"],
};
