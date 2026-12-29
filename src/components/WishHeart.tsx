"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { cx } from "@/lib/utils";

// Heart toggle on shop cards + product page. Guests are sent to login.
export default function WishHeart({ productId, wishlisted }: { productId: string; wishlisted: boolean }) {
  const router = useRouter();
  const [wish, setWish] = useState(wishlisted);
  const [busy, setBusy] = useState(false);

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/wishlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId }) });
      if (res.status === 401 || res.status === 403) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      setWish(!!data.wishlisted);
    } catch {
      /* ignore transient errors */
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      onClick={toggle}
      aria-label={wish ? "Remove from wishlist" : "Save to wishlist"}
      className={cx(
        "absolute left-3 top-3 z-10 rounded-full border p-2 backdrop-blur transition",
        wish ? "border-royal-400 bg-royal-500/25 text-royal-300" : "border-white/15 bg-ink-950/70 text-white/60 hover:text-royal-300"
      )}
    >
      <Heart size={15} fill={wish ? "currentColor" : "none"} />
    </button>
  );
}
