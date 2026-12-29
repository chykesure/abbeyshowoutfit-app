import { db } from "@/lib/db";

/**
 * Load (or lazily create) the single Academy page-content row.
 * Used by the admin academy page and the public /academy page.
 */
export async function loadAcademySettings() {
  const existing = await db.academySettings.findFirst();
  if (existing) return existing;
  return db.academySettings.create({ data: {} });
}
