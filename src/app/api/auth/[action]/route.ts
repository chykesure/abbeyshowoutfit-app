import { db } from "@/lib/db";
import { hashPassword, verifyPassword, createSession, destroySession, getSessionUser, apiError, AuthError } from "@/lib/auth";
import { ROLES } from "@/lib/permissions";
import { generateSecret, verifyTotp, otpauthUri } from "@/lib/totp";
import { getClientIp, getUserAgent, rateLimit, tooMany, isLockedOut, lockoutRemainingSec, registerFailedLogin, clearFailures, logSecurityEvent } from "@/lib/security";

// Pending 2FA logins: password verified, waiting for the authenticator code.
// Stored server-side only; the challenge token never grants access by itself
// and expires in 5 minutes. Survives dev-server HMR via globalThis.
type Pending2FA = { userId: string; expires: number };
const globalStore = globalThis as unknown as { __abbeyPending2FA?: Map<string, Pending2FA> };
const pending2FA = (globalStore.__abbeyPending2FA ??= new Map<string, Pending2FA>());

function newChallengeToken() {
  return crypto.randomUUID() + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
}

function consumeChallenge(token: string): string | null {
  const entry = pending2FA.get(token);
  if (!entry) return null;
  pending2FA.delete(token);
  if (entry.expires < Date.now()) return null;
  return entry.userId;
}

export async function POST(req: Request, { params }: { params: Promise<{ action: string }> }) {
  try {
    const { action } = await params;
    const body = await req.json().catch(() => ({}));

    if (action === "register") {
      // hackers love free account creation: cap new sign-ups per address
      const ip0 = getClientIp(req);
      const rl0 = rateLimit(`register:${ip0}`, 5, 60 * 60 * 1000);
      if (!rl0.ok) {
        await logSecurityEvent({ kind: "RATE_LIMITED", ip: ip0, userAgent: getUserAgent(req), detail: "Register endpoint throttled" });
        return tooMany(rl0.retryAfterSec, "Too many sign-up attempts from this address. Please try again later.");
      }
      const { name, email, phone, password } = body;
      if (!name || !email || !password) throw new AuthError("Name, email and password are required", 400);
      if (typeof password !== "string" || password.length < 6 || password.length > 100) throw new AuthError("Password must be 6 to 100 characters", 400);
      if (typeof email !== "string" || email.length > 160) throw new AuthError("Enter a valid email address", 400);
      if (typeof name !== "string" || name.length > 80) throw new AuthError("Enter your full name (under 80 characters)", 400);
      const exists = await db.user.findUnique({ where: { email: email.toLowerCase() } });
      if (exists) throw new AuthError("An account with this email already exists", 400);
      const user = await db.user.create({
        data: {
          email: email.toLowerCase(),
          passwordHash: hashPassword(password),
          name,
          phone: phone ?? null,
          role: ROLES.CUSTOMER,
          customer: { create: { name, email: email.toLowerCase(), phone: phone ?? "" } },
        },
        include: { customer: true },
      });
      if (user.customer) {
        await db.customer.update({ where: { id: user.customer.id }, data: { userId: user.id } });
      }
      await createSession(user.id);
      await logSecurityEvent({ kind: "REGISTER", email: user.email, ip: ip0, userAgent: getUserAgent(req), detail: "New customer account created", severity: "INFO" });
      return Response.json({ ok: true, role: user.role, name: user.name });
    }

    if (action === "login") {
      const ip = getClientIp(req);
      const ua = getUserAgent(req);
      // throttle the endpoint itself: max 10 attempts per address in 5 minutes
      const rl = rateLimit(`login:${ip}`, 10, 5 * 60 * 1000);
      if (!rl.ok) {
        await logSecurityEvent({ kind: "RATE_LIMITED", ip, userAgent: ua, detail: "Login endpoint throttled" });
        return tooMany(rl.retryAfterSec, "Too many sign-in attempts. Please wait a moment and try again.");
      }
      const { email, password } = body;
      if (!email || !password) throw new AuthError("Email and password are required", 400);
      if (typeof password !== "string" || password.length > 200) throw new AuthError("Invalid email or password", 401);
      const emailKey = String(email).toLowerCase().trim().slice(0, 160);
      // brute-force shield: account or source address temporarily paused
      if (isLockedOut(emailKey, ip)) {
        await logSecurityEvent({ kind: "RATE_LIMITED", email: emailKey, ip, userAgent: ua, detail: "Sign-in attempted while locked out", severity: "WARNING" });
        return tooMany(lockoutRemainingSec(emailKey, ip), "Too many failed attempts. For security this sign-in is paused — try again in a few minutes.");
      }
      const user = await db.user.findUnique({ where: { email: emailKey } });
      if (!user || !verifyPassword(password, user.passwordHash)) {
        await registerFailedLogin(emailKey, ip, ua);
        throw new AuthError("Invalid email or password", 401);
      }
      if (!user.active) throw new AuthError("This account has been deactivated. Contact the admin.", 403);

      clearFailures(emailKey);

      // two-factor enabled: do NOT open a session yet, issue a short-lived challenge
      if (user.twoFactorEnabled && user.twoFactorSecret) {
        const challenge = newChallengeToken();
        pending2FA.set(challenge, { userId: user.id, expires: Date.now() + 5 * 60 * 1000 });
        // opportunistic cleanup of expired challenges
        for (const [k, v] of pending2FA) if (v.expires < Date.now()) pending2FA.delete(k);
        return Response.json({ ok: true, need2fa: true, challenge, name: user.name });
      }

      await createSession(user.id);
      // staff sign-ins are worth a permanent trail; customer logins would only bloat it
      if (user.role !== "CUSTOMER") {
        await logSecurityEvent({ kind: "LOGIN_SUCCESS", email: user.email, ip, userAgent: ua, detail: `Staff sign-in (${user.role})` });
      }
      return Response.json({ ok: true, role: user.role, name: user.name });
    }

    // second step of 2FA login: exchange challenge + authenticator code for a session
    if (action === "verify-2fa") {
      const ip2 = getClientIp(req);
      const ua2 = getUserAgent(req);
      const rl2 = rateLimit(`verify2fa:${ip2}`, 10, 5 * 60 * 1000);
      if (!rl2.ok) return tooMany(rl2.retryAfterSec);
      const { challenge, code } = body;
      const userId = consumeChallenge(String(challenge ?? ""));
      if (!userId) throw new AuthError("This verification request expired. Please sign in again.", 401);
      const user = await db.user.findUnique({ where: { id: userId } });
      if (!user || !user.twoFactorSecret) throw new AuthError("Two-factor is not configured on this account", 400);
      if (!verifyTotp(user.twoFactorSecret, String(code ?? ""))) {
        await logSecurityEvent({ kind: "2FA_FAIL", email: user.email, ip: ip2, userAgent: ua2, detail: "Wrong authenticator code during sign-in", severity: "WARNING" });
        throw new AuthError("That code is not correct. Check your authenticator app and try again.", 401);
      }
      await createSession(user.id);
      return Response.json({ ok: true, role: user.role, name: user.name });
    }

    if (action === "logout") {
      await destroySession();
      return Response.json({ ok: true });
    }

    // --- 2FA enrolment (signed-in staff only) ---
    if (action === "2fa-setup") {
      const user = await getSessionUser();
      if (!user) throw new AuthError("Login required", 401);
      const secret = generateSecret();
      await db.user.update({ where: { id: user.id }, data: { twoFactorSecret: secret, twoFactorEnabled: false } });
      return Response.json({ ok: true, secret, uri: otpauthUri(user.email, secret) });
    }

    if (action === "2fa-enable") {
      const user = await getSessionUser();
      if (!user) throw new AuthError("Login required", 401);
      const row = await db.user.findUnique({ where: { id: user.id } });
      if (!row?.twoFactorSecret) throw new AuthError("Start the setup first", 400);
      if (!verifyTotp(row.twoFactorSecret, String(code_body(body)))) {
        throw new AuthError("That code is not correct — scan the code with your authenticator app first, then enter the current 6 digits.", 400);
      }
      await db.user.update({ where: { id: user.id }, data: { twoFactorEnabled: true } });
      return Response.json({ ok: true, message: "Two-factor authentication is now active on your account." });
    }

    if (action === "2fa-disable") {
      const user = await getSessionUser();
      if (!user) throw new AuthError("Login required", 401);
      const row = await db.user.findUnique({ where: { id: user.id } });
      if (!row?.twoFactorSecret) throw new AuthError("Two-factor is not set up", 400);
      if (!verifyTotp(row.twoFactorSecret, String(code_body(body)))) {
        throw new AuthError("Enter the current 6-digit code from your authenticator app to switch 2FA off.", 400);
      }
      await db.user.update({ where: { id: user.id }, data: { twoFactorEnabled: false, twoFactorSecret: null } });
      return Response.json({ ok: true, message: "Two-factor authentication switched off." });
    }

    return Response.json({ error: "Unknown action" }, { status: 404 });
  } catch (err) {
    return apiError(err);
  }
}

function code_body(body: Record<string, unknown>) {
  return (body?.code ?? "").toString();
}

export async function GET(_req: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (action === "me") {
    const user = await getSessionUser();
    return Response.json({ user });
  }
  return Response.json({ error: "Unknown action" }, { status: 404 });
}
