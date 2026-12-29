// Abbeyshowoutfit Role-Based Access Control
// Modeled on grox_shopping_store_app permission architecture:
// every module is a switch per role, enforced server-side in API routes.

export const ROLES = {
  MANAGING_DIRECTOR: "MANAGING_DIRECTOR",
  GENERAL_MANAGER: "GENERAL_MANAGER",
  BRANCH_MANAGER: "BRANCH_MANAGER",
  ACCOUNTANT: "ACCOUNTANT",
  SALES_OFFICER: "SALES_OFFICER",
  PRODUCTION_MANAGER: "PRODUCTION_MANAGER",
  TAILOR: "TAILOR",
  STOREKEEPER: "STOREKEEPER",
  CUSTOMER: "CUSTOMER",
} as const;

export type Role = keyof typeof ROLES;

export const STAFF_ROLES: Role[] = [
  "MANAGING_DIRECTOR",
  "GENERAL_MANAGER",
  "BRANCH_MANAGER",
  "ACCOUNTANT",
  "SALES_OFFICER",
  "PRODUCTION_MANAGER",
  "TAILOR",
  "STOREKEEPER",
];

export const ADMIN_ROLES: Role[] = [
  "MANAGING_DIRECTOR",
  "GENERAL_MANAGER",
  "BRANCH_MANAGER",
  "ACCOUNTANT",
  "SALES_OFFICER",
  "PRODUCTION_MANAGER",
  "TAILOR",
  "STOREKEEPER",
];

export const ROLE_LABELS: Record<Role, string> = {
  MANAGING_DIRECTOR: "Managing Director",
  GENERAL_MANAGER: "General Manager",
  BRANCH_MANAGER: "Branch Manager",
  ACCOUNTANT: "Accountant",
  SALES_OFFICER: "Sales Officer",
  PRODUCTION_MANAGER: "Production Manager",
  TAILOR: "Tailor",
  STOREKEEPER: "Storekeeper",
  CUSTOMER: "Customer",
};

/** Modules of the back office, mirrors Grox Insights-style permission switches */
export type ModuleKey =
  | "dashboard"
  | "orders"
  | "custom_orders"
  | "production"
  | "customers"
  | "measurements"
  | "inventory"
  | "branches"
  | "accounting"
  | "reports"
  | "revenue"
  | "staff"
  | "academy"
  | "blog"
  | "settings"
  | "security"
  | "data";

export const MODULE_LABELS: Record<ModuleKey, string> = {
  dashboard: "Executive Dashboard",
  orders: "Orders & Sales",
  custom_orders: "Custom Orders",
  production: "Production",
  customers: "Customers (CRM)",
  measurements: "Measurements",
  inventory: "Inventory",
  branches: "Branches",
  accounting: "Accounting & Expenses",
  reports: "Reports",
  revenue: "Revenue Insights",
  staff: "Staff & Roles",
  academy: "Academy & Seminars",
  blog: "Blog & Publications",
  settings: "Settings & Permissions",
  security: "Security Watch",
  data: "Data Management & Backup",
};

/** Which roles get which module, the Grox-style permission matrix */
export const PERMISSIONS: Record<Role, ModuleKey[]> = {
  MANAGING_DIRECTOR: [
    "dashboard", "orders", "custom_orders", "production", "customers",
    "measurements", "inventory", "branches", "accounting", "reports",
    "revenue", "staff", "academy", "blog", "settings", "security", "data",
  ],
  GENERAL_MANAGER: [
    "dashboard", "orders", "custom_orders", "production", "customers",
    "measurements", "inventory", "branches", "accounting", "reports",
    "revenue", "staff", "academy", "blog", "settings", "security", "data",
  ],
  BRANCH_MANAGER: [
    "dashboard", "orders", "custom_orders", "production", "customers",
    "measurements", "inventory", "branches", "reports",
  ],
  ACCOUNTANT: [
    "dashboard", "orders", "accounting", "reports", "revenue", "customers",
  ],
  SALES_OFFICER: [
    "dashboard", "orders", "custom_orders", "customers", "measurements",
  ],
  PRODUCTION_MANAGER: [
    "dashboard", "production", "custom_orders", "measurements", "inventory",
  ],
  TAILOR: ["production", "dashboard"],
  STOREKEEPER: ["inventory"],
  CUSTOMER: [],
};

/** Grouping used by the Role Manager UI when picking module switches */
export const MODULE_GROUPS: Array<{ title: string; keys: ModuleKey[] }> = [
  { title: "Core & Governance", keys: ["dashboard", "staff", "settings", "security", "data"] },
  { title: "Sales & Customers", keys: ["orders", "custom_orders", "customers", "measurements"] },
  { title: "Production & Stock", keys: ["production", "inventory", "branches"] },
  { title: "Money & Insight", keys: ["accounting", "reports", "revenue"] },
  { title: "Content", keys: ["academy", "blog"] },
];

export function canAccess(userOrRole: string | { role: string; modules?: ModuleKey[] }, moduleKey: ModuleKey): boolean {
  // session user: trust the pre-computed effective module list (role preset + overrides)
  if (typeof userOrRole !== "string") {
    if (userOrRole.modules) return userOrRole.modules.includes(moduleKey);
    userOrRole = userOrRole.role;
  }
  const perms = PERMISSIONS[userOrRole as Role];
  return !!perms && perms.includes(moduleKey);
}

/** Safely parse a JSON column that should hold an array of module keys */
export function parseModuleList(raw?: string | null): ModuleKey[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return v.filter((x): x is ModuleKey => typeof x === "string" && x in MODULE_LABELS);
  } catch {
    return [];
  }
}

/**
 * Effective modules for a user = (role preset modules ?? built-in matrix) + personal grants - personal revokes.
 * This is the single source of truth the session and every guard rely on.
 */
export function computeEffectiveModules(
  roleKey: string,
  presetModules?: string | null,
  permAdd?: string | null,
  permRemove?: string | null,
): ModuleKey[] {
  const base = presetModules ? parseModuleList(presetModules) : PERMISSIONS[roleKey as Role] ?? [];
  const set = new Set<string>([...base, ...parseModuleList(permAdd)]);
  for (const m of parseModuleList(permRemove)) set.delete(m);
  return [...set] as ModuleKey[];
}

export function roleLabel(roleKey: string, presetName?: string | null): string {
  if (presetName) return presetName;
  return ROLE_LABELS[roleKey as Role] ?? roleKey.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Whether a role may select a custom date range in Reports (Grox rule: restricted) */
export const CUSTOM_DATE_RANGE_ROLES: string[] = ["MANAGING_DIRECTOR", "GENERAL_MANAGER"];

export function isStaffRole(role: string): boolean {
  return STAFF_ROLES.includes(role as Role);
}

/** Staff-ness that also covers dynamic (custom) roles: anything except CUSTOMER */
export function isStaffKey(role: string): boolean {
  return role !== "CUSTOMER";
}
