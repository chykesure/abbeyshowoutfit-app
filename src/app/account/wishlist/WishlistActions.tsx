"use client";

import { MessageCircle } from "lucide-react";
import { formatNaira } from "@/lib/utils";

// Share the wishlist to WhatsApp (customers plan outfits with their party)
export default function WishlistActions({ items }: { items: Array<{ name: string; price: number }> }) {
  if (items.length === 0) return null;
  const text = [
    "My Abbeyshowoutfit wishlist:",
    ...items.map((i, n) => `${n + 1}. ${i.name} — ${formatNaira(i.price)}`),
    "",
    "Please advise on availability and delivery.",
  ].join("\n");
  return (
    <a
      href={`https://wa.me/?text=${encodeURIComponent(text)}`}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-300 transition hover:bg-emerald-500/20"
    >
      <MessageCircle size={15} /> Share my wishlist on WhatsApp
    </a>
  );
}
