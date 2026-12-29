import { db } from "@/lib/db";
import { getSessionUser, apiError } from "@/lib/auth";
import { generateOrderNo } from "@/lib/utils";

// Custom tailoring request, creates a CUSTOM order awaiting quotation/confirmation
export async function POST(req: Request) {
  try {
    const session = await getSessionUser();
    const body = await req.json();
    const { name, email, phone, occasion, clothingType, fabricChoice, designNotes, referenceImage, deliveryDate, branch, measurement } = body;

    if (!name || !email || !phone) return Response.json({ error: "Name, email and phone are required" }, { status: 400 });
    if (!clothingType) return Response.json({ error: "Please tell us what you want made" }, { status: 400 });

    // find-or-create customer
    let cust = await db.customer.findUnique({ where: { email: email.toLowerCase() } });
    if (!cust) {
      cust = await db.customer.create({
        data: {
          name, email: email.toLowerCase(), phone,
          userId: session?.role === "CUSTOMER" ? session.id : undefined,
        },
      });
    }

    // optionally save submitted measurements as a profile
    let measurementId: string | null = null;
    // HTML inputs submit strings; the schema expects Float, so parse everything
    const num = (v: unknown) => {
      if (v === undefined || v === null || v === "") return null;
      const n = parseFloat(String(v));
      return Number.isFinite(n) ? n : null;
    };
    if (measurement && (num(measurement.chest) !== null || num(measurement.bust) !== null || num(measurement.neck) !== null)) {
      const m = await db.measurement.create({
        data: {
          customerId: cust.id,
          label: `${clothingType}, online submission`,
          template: measurement.template || "FULL_NATIVE",
          neck: num(measurement.neck), shoulder: num(measurement.shoulder),
          chest: num(measurement.chest), bust: num(measurement.bust),
          sleeveLength: num(measurement.sleeveLength), shirtLength: num(measurement.shirtLength),
          waist: num(measurement.waist), hips: num(measurement.hips),
          thigh: num(measurement.thigh), inseam: num(measurement.inseam),
          trouserLength: num(measurement.trouserLength), gownLength: num(measurement.gownLength),
          takenBy: "Online form",
          notes: "Submitted via custom order form",
        },
      });
      measurementId = m.id;
    }

    const branchRec = branch ? await db.branch.findUnique({ where: { code: branch } }) : null;
    const estimate = estimatePrice(clothingType);

    const orderNo = generateOrderNo();
    await db.order.create({
      data: {
        orderNo,
        type: "CUSTOM",
        channel: "ONLINE",
        customerId: cust.id,
        branchId: branchRec?.id ?? null,
        status: "PENDING",
        clothingType,
        occasion: occasion || null,
        fabricChoice: fabricChoice || null,
        designNotes: designNotes || null,
        referenceImage: referenceImage || null,
        measurementId,
        quotationPrice: estimate,
        deliveryDate: deliveryDate ? new Date(deliveryDate) : null,
        subtotal: estimate,
        total: estimate,
        paymentStatus: "UNPAID",
        notes: "Custom request via website, quotation to be confirmed by sales officer.",
      },
    });

    await db.notification.create({
      data: {
        role: "MANAGING_DIRECTOR,GENERAL_MANAGER,BRANCH_MANAGER,SALES_OFFICER",
        title: "New custom order request (Website)",
        message: `${orderNo} · ${name}, ${clothingType}${occasion ? ` for ${occasion}` : ""}. Awaiting quotation confirmation. Placed from the website, now on your dashboard for processing.`,
        type: "INFO",
        link: "/admin/orders?channel=ONLINE",
      },
    });

    return Response.json({ ok: true, orderNo, estimate });
  } catch (err) {
    return apiError(err);
  }
}

function estimatePrice(type: string): number {
  const t = type.toLowerCase();
  if (t.includes("agbada")) return 250000;
  if (t.includes("gown") || t.includes("bridal")) return 220000;
  if (t.includes("suit") || t.includes("tuxedo")) return 195000;
  if (t.includes("senator")) return 95000;
  if (t.includes("kaftan")) return 78000;
  if (t.includes("boubou")) return 125000;
  if (t.includes("aso-ebi") || t.includes("skirt")) return 62000;
  return 85000;
}
