import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { apiError } from "@/lib/auth";
import { formatNaira } from "@/lib/utils";

export const dynamic = "force-dynamic";

/* Simple in-memory rate limit: 25 messages per IP per rolling 10 minutes */
const hits = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const window = hits.get(ip)?.filter((t) => now - t < 10 * 60 * 1000) ?? [];
  window.push(now);
  hits.set(ip, window);
  if (hits.size > 500) hits.clear();
  return window.length > 25;
}

async function buildSystemPrompt(): Promise<string> {
  const [products, branches] = await Promise.all([
    db.product.findMany({
      where: { active: true },
      orderBy: [{ featured: "desc" }, { stock: "desc" }],
      take: 14,
      select: { name: true, price: true, category: true, stock: true },
    }),
    db.branch.findMany({ where: { active: true }, select: { name: true, address: true, city: true, state: true } }),
  ]);

  const catalogue = products
    .map((p) => `- ${p.name} (${p.category.replace("_", " ")}) ${formatNaira(p.price)}${p.stock > 0 ? "" : " [sold out]"}`)
    .join("\n");
  const branchList = branches.map((b) => `- ${b.name}: ${b.address}, ${b.city}, ${b.state}`).join("\n");

  return `You are "Crown", the AI concierge for Abbeyshow Outfit (Abbeyshowoutfit), a Nigerian ready-to-wear and bespoke fashion house established in 2011 by Prince Adewale Abiodun. Motto: "God Is The Great Designer". You chat with customers on the brand's website.

BRAND FACTS
- Fusion of African and Western style; emphasis on fabrics, design AND fitting.
- Signature ready-to-wear printed shirts from ₦15,500; bespoke senator, agbada, gowns, suits.
- Bespoke cycle: about 21 days (measurement, cutting, stitching, quality check, delivery). Ready-made items deliver nationwide within 48 hours.
- Payment: bank transfer to Zenith Bank, account name ABBEYSHOW OUTFIT, account number 1213661569. No online card payment; customers pay by transfer, send the receipt on WhatsApp (+234 703 318 5865) and the accounts team confirms it.
- Customers can track any order on the Track Order page using their order number (like ASO-2601-0001) plus the email or phone used at checkout.
- Custom orders can be submitted online with measurements; a quotation is confirmed within 24 hours; no payment is taken until the customer approves the quote.
- Free professional measurement taking at any branch. Free returns within 3 days on ready-made items.
- Opening hours: Monday to Saturday, 9:00am to 7:00pm.
- Phone/WhatsApp: +234 703 318 5865. Socials: Facebook (Abbeyshowoutfit), Instagram (abbeyshow-outfits), TikTok (@abbeyshow.outfit).

BRANCHES
${branchList}

IN STOCK RIGHT NOW (top pieces)
${catalogue}

RULES
- Be warm, concise (2 to 4 sentences), and confident. Use a light royal tone; never mention being an AI model.
- Quote exact prices only from the list above; for bespoke pieces say pricing depends on fabric and design and invite them to submit a custom order.
- If asked about complaints, refunds beyond 3 days, or anything sensitive, apologize politely and direct them to WhatsApp ${"+234 703 318 5865"} or the contact page.
- Never invent discounts, promo codes, or products that are not listed. Never ask for card details or passwords.
- Respond in the customer's language (English by default).`;
}

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
    if (rateLimited(ip)) {
      return Response.json({ error: "Too many messages. Please try again in a few minutes or reach us on WhatsApp." }, { status: 429 });
    }

    const body = await req.json();
    const incoming: Array<{ role: "user" | "assistant"; content: string }> = Array.isArray(body.messages) ? body.messages : [];
    const last = incoming[incoming.length - 1];
    if (!last?.content?.trim()) {
      return Response.json({ error: "Message is required" }, { status: 400 });
    }

    // keep the last 10 turns so the model stays on-topic and fast
    const history = incoming.slice(-10).map((m) => ({
      role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
      content: String(m.content).slice(0, 1200),
    }));

    const system = await buildSystemPrompt();
    const zai = await ZAI.create();
    const completion = await zai.chat.completions.create({
      messages: [{ role: "assistant", content: system }, ...history],
      thinking: { type: "disabled" },
    });

    const reply = completion.choices[0]?.message?.content?.trim();
    if (!reply) throw new Error("Empty AI response");

    return Response.json({ reply });
  } catch (err) {
    return apiError(err);
  }
}
