// Shared utilities: Naira formatting, order numbers, statuses, dates

export function formatNaira(amount: number | null | undefined): string {
  if (amount == null) return "₦0";
  return "₦" + amount.toLocaleString("en-NG", { maximumFractionDigits: 2 });
}

export function formatDate(d: string | Date | null | undefined): string {
  if (!d) return "-";
  const date = new Date(d);
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(d: string | Date | null | undefined): string {
  if (!d) return "-";
  const date = new Date(d);
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) +
    ", " + date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export function timeAgo(d: string | Date): string {
  const diff = Date.now() - new Date(d).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(d);
}

export function generateOrderNo() {
  const now = new Date();
  const y = now.getFullYear().toString().slice(2);
  const m = (now.getMonth() + 1).toString().padStart(2, "0");
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ASO-${y}${m}-${rand}`;
}

// Status visual language
export const ORDER_STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  PENDING: { label: "Pending", color: "#F5A623", bg: "rgba(245,166,35,0.12)" },
  CONFIRMED: { label: "Confirmed", color: "#4A90D9", bg: "rgba(74,144,217,0.12)" },
  IN_PRODUCTION: { label: "In Production", color: "#B8860B", bg: "rgba(212,160,23,0.14)" },
  QUALITY_CHECK: { label: "Quality Check", color: "#9B59B6", bg: "rgba(155,89,182,0.12)" },
  READY: { label: "Ready", color: "#2ECC71", bg: "rgba(46,204,113,0.12)" },
  DELIVERED: { label: "Delivered", color: "#27AE60", bg: "rgba(39,174,96,0.14)" },
  CANCELLED: { label: "Cancelled", color: "#E74C3C", bg: "rgba(231,76,60,0.12)" },
};

export const PAYMENT_STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  UNPAID: { label: "Unpaid", color: "#E74C3C", bg: "rgba(231,76,60,0.12)" },
  DEPOSIT: { label: "Deposit Paid", color: "#F5A623", bg: "rgba(245,166,35,0.12)" },
  PARTIAL: { label: "Partial", color: "#F5A623", bg: "rgba(245,166,35,0.12)" },
  PAID: { label: "Fully Paid", color: "#2ECC71", bg: "rgba(46,204,113,0.12)" },
};

export const PRODUCTION_STAGES = ["CUTTING", "STITCHING", "FINISHING", "QUALITY_CHECK", "READY"] as const;

export const STAGE_META: Record<string, { label: string; icon: string }> = {
  CUTTING: { label: "Cutting", icon: "✂" },
  STITCHING: { label: "Stitching", icon: "🧵" },
  FINISHING: { label: "Finishing", icon: "✨" },
  QUALITY_CHECK: { label: "Quality Check", icon: "🔍" },
  READY: { label: "Ready", icon: "✔" },
};

export function progressFromStatus(status: string): number {
  switch (status) {
    case "PENDING": return 5;
    case "CONFIRMED": return 15;
    case "IN_PRODUCTION": return 55;
    case "QUALITY_CHECK": return 80;
    case "READY": return 100; // production pipeline fully complete
    case "DELIVERED": return 100;
    case "CANCELLED": return 0;
    default: return 0;
  }
}

/** Progress from actual production stage tasks (latest task per stage wins).
 *  A stage counts as done only when its newest task is COMPLETED. */
export function productionProgress(stages: Array<{ stage: string; status: string }>): number {
  const done = PRODUCTION_STAGES.filter((stage) => {
    const rows = stages.filter((s) => s.stage === stage);
    const latest = rows[rows.length - 1];
    return latest?.status === "COMPLETED";
  }).length;
  if (done >= PRODUCTION_STAGES.length) return 100;
  if (stages.length === 0) return 8;
  return Math.max(8, Math.round((done / PRODUCTION_STAGES.length) * 100));
}

export const CATEGORY_LABELS: Record<string, string> = {
  SHIRT: "Signature Shirts",
  AGBADA: "Agbada & Grand Boubou",
  KAFTAN: "Kaftan & Casual",
  SENATOR: "Senator Wear",
  GOWN: "Gowns",
  ANKARA_SET: "Ankara Sets",
  SUIT: "Suits & Tuxedos",
  BOUBOU: "Boubou",
  TWO_PIECE: "Two Piece Sets",
  KIDS: "Kids Collection",
  ACCESSORIES: "Accessories",
};

export const COMPANY = {
  name: "Abbeyshowoutfit",
  tagline: "God Is The Great Designer",
  motto: "Bespoke Excellence. Royal Craftsmanship.",
  phone: "+234 703 318 5865",
  whatsapp: "+234 703 318 5865",
  email: "hello@abbeyshowoutfit.com",
  address: "Show Room, Otapete (Adjacent to Otapete Church), Ilesa, Osun State, Nigeria",
  // Official company bank account for order payments
  bank: {
    accountName: "ABBEYSHOW OUTFIT",
    bankName: "Zenith Bank",
    accountNumber: "1213661569",
  },
  // The house operates exactly two branches, both in Ilesa, Osun State
  branches: [
    {
      name: "Show Room",
      address: "Adjacent to Otapete Church, Otapete, Ilesa, Osun State, Nigeria",
      note: "Walk-in shopping, fittings, consultations and order pickup",
    },
    {
      name: "Production Office",
      address: "Beside the Apostelic Church, Oko-Oye, Ilesa, Osun State, Nigeria",
      note: "Cutting, stitching, embroidery and quality control",
    },
  ],
  founder: "Prince Adewale Abiodun",
  established: 2011,
  // Software credit: this platform is powered by Chyketech IT Solution (Ilesa).
  // Swap the url below whenever the company launches its own website domain.
  poweredBy: {
    name: "Chyketech IT Solution",
    url: "https://ng.linkedin.com/company/chyketech-it-solutions",
  },
  socials: {
    facebook: "https://www.facebook.com/Abbeyshowoutfit/",
    instagram: "https://www.instagram.com/explore/locations/807633729339751/abbeyshow-outfits",
    tiktok: "https://www.tiktok.com/@abbeyshow.outfit/",
    whatsapp: "https://wa.me/2347033185865",
  },
};

export function initials(name: string): string {
  return name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

/** Compact branch label for table columns: "Show Room, Otapete" -> "Show Room" */
export function shortBranch(name: string | null | undefined): string {
  if (!name) return "None";
  const label = name.split(",")[0].trim();
  return label || name;
}

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}
