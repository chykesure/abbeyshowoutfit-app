import { cookies, headers } from "next/headers";
import { randomBytes, createHash } from "crypto";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { canAccess, isStaffRole, isStaffKey, computeEffectiveModules, roleLabel, type ModuleKey } from "./permissions";

// re-exports so pages can import permission helpers from "@/lib/auth"
export { canAccess, CUSTOM_DATE_RANGE_ROLES } from "./permissions";

const COOKIE_NAME = "abbey_session";
const SESSION_DAYS = 30;

export function hashPassword(password: string) {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compareSync(password, hash);
}

export function newToken() {
  return randomBytes(32).toString("hex");
}

export function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  /** display name of the role (handles custom roles) */
  roleLabel: string;
  /** staff flag — true for every non-customer role, including custom ones */
  isStaff: boolean;
  /** effective module permissions = role preset + personal grants - revokes */
  modules: ModuleKey[];
  branchId: string | null;
  avatarColor: string;
  customerId?: string;
  loyaltyPoints?: number;
};

/** Create a session row + set the httpOnly cookie.
 *  When the app is served through the HTTPS preview proxy (embedded in an
 *  iframe), SameSite=Lax cookies are treated as third-party and dropped by
 *  the browser, which makes login silently fail. In that case we switch to
 *  SameSite=None; Secure so the session survives the iframe. */
export async function createSession(userId: string) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 3600 * 1000);
  await db.session.create({
    data: { token: tokenHash(token), userId, expiresAt },
  });
  const cookieStore = await cookies();
  const h = await headers();
  const proto = (h.get("x-forwarded-proto") ?? "").split(",")[0].trim();
  const isHttps = proto === "https";
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: isHttps ? "none" : "lax",
    secure: isHttps,
    path: "/",
    expires: expiresAt,
  });
  return token;
}

/** Destroy current session */
export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    await db.session.deleteMany({ where: { token: tokenHash(token) } });
  }
  cookieStore.delete(COOKIE_NAME);
}

/** Get the logged-in user (or null), reads the session cookie */
export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { token: tokenHash(token) },
    include: { user: { include: { customer: true } } },
  });
  if (!session || session.expiresAt < new Date() || !session.user.active) return null;
  const u = session.user;
  const isStaff = isStaffKey(u.role);
  // dynamic roles: look up the editable role preset (module switches + display name)
  const preset = isStaff
    ? await db.rolePreset.findUnique({ where: { key: u.role } })
    : null;
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    roleLabel: roleLabel(u.role, preset?.name),
    isStaff,
    modules: computeEffectiveModules(u.role, preset?.modules, u.permAdd, u.permRemove),
    branchId: u.branchId,
    avatarColor: u.avatarColor,
    customerId: u.customer?.id,
    loyaltyPoints: u.customer?.loyaltyPoints ?? 0,
  };
}

/** API guard: returns user or throws a Response */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new AuthError("Authentication required", 401);
  return user;
}

export async function requireStaff(): Promise<SessionUser> {
  const user = await requireUser();
  if (!user.isStaff && !isStaffRole(user.role)) throw new AuthError("Staff access required", 403);
  return user;
}

/** Grox-style: guard an API route by module permission (enforced server-side) */
export async function requireModule(moduleKey: ModuleKey): Promise<SessionUser> {
  const user = await requireStaff();
  if (!canAccess(user, moduleKey)) {
    throw new AuthError("You do not have permission for this module", 403);
  }
  return user;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

/** Standard error handling wrapper for API routes */
export function apiError(err: unknown) {
  if (err instanceof AuthError) {
    return Response.json({ error: err.message }, { status: err.status });
  }
  console.error(err);
  const msg = err instanceof Error ? err.message : "Internal server error";
  return Response.json({ error: msg }, { status: 500 });
}
