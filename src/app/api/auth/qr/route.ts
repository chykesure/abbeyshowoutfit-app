import { requireStaff, apiError, AuthError } from "@/lib/auth";

export const dynamic = "force-dynamic";

// GET /api/auth/qr?data=... — SVG QR code, used only for the 2FA enrolment screen.
// Staff-only: an unauthenticated visitor cannot generate codes.
export async function GET(req: Request) {
  try {
    await requireStaff();
    const url = new URL(req.url);
    const data = url.searchParams.get("data") ?? "";
    if (!data || data.length > 600) throw new AuthError("QR data missing or too long", 400);
    const QRCode = (await import("qrcode")).default;
    const svg = await QRCode.toString(data, {
      type: "svg",
      margin: 1,
      width: 220,
      color: { dark: "#0A0A0A", light: "#F5F1E8" },
    });
    return new Response(svg, {
      headers: { "Content-Type": "image/svg+xml", "Cache-Control": "no-store" },
    });
  } catch (err) {
    return apiError(err);
  }
}
