// SystemSetting key/value helpers (house-level switches + FX rates for the diaspora)
import { db } from "./db";

export async function getSetting(key: string): Promise<string | null> {
  const row = await db.systemSetting.findUnique({ where: { key } });
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string) {
  await db.systemSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
}

export async function getBoolSetting(key: string, fallback = false): Promise<boolean> {
  const v = await getSetting(key);
  if (v === null) return fallback;
  return v === "true";
}

/** FX rates used for the diaspora price hints (naira per unit). MD/GM editable. */
export async function getFxRates(): Promise<{ USD: number; GBP: number; EUR: number }> {
  const [usd, gbp, eur] = await Promise.all([
    getSetting("fx_usd"),
    getSetting("fx_gbp"),
    getSetting("fx_eur"),
  ]);
  return {
    USD: Number(usd) > 0 ? Number(usd) : 1600,
    GBP: Number(gbp) > 0 ? Number(gbp) : 2000,
    EUR: Number(eur) > 0 ? Number(eur) : 1750,
  };
}
