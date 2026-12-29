import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";
import { generateOrderNo } from "@/lib/utils";

// Staff-facing order creation for walk-in customers: the customer walks into
// the Show Room, the officer captures details + measurements, agrees a price,
// collects the part payment and the outfit enters production immediately.
export async function POST(req: Request) {
  try {
    const staff = await requireModule("orders");
    const body = await req.json();
    const { customer, clothingType, occasion, fabricChoice, designNotes, deliveryDate, priority, branchCode, quotationPrice, discount, deposit, paymentMethod, items, measurement, measurementId } = body;

    if (!clothingType) throw new AuthError("Tell us what the customer wants made", 400);
    const price = parseFloat(quotationPrice);
    if (!price || price <= 0) throw new AuthError("Enter the agreed price for this outfit", 400);

    // ---- 1. find or create the customer
    let cust;
    if (customer?.id) {
      cust = await db.customer.findUnique({ where: { id: customer.id } });
      if (!cust) throw new AuthError("Selected customer profile not found", 404);
      // refresh contact details if the officer corrected them
      if (customer.phone || customer.whatsapp || customer.address || customer.city) {
        cust = await db.customer.update({
          where: { id: cust.id },
          data: {
            phone: customer.phone || cust.phone,
            whatsapp: customer.whatsapp || cust.whatsapp,
            address: customer.address || cust.address,
            city: customer.city || cust.city,
          },
        });
      }
    } else {
      if (!customer?.name || !customer?.phone) throw new AuthError("Customer name and phone are required", 400);
      const email = customer.email?.toLowerCase() || null;
      cust = email
        ? await db.customer.findUnique({ where: { email } })
        : await db.customer.findFirst({ where: { phone: customer.phone } });
      if (!cust) {
        cust = await db.customer.create({
          data: {
            name: customer.name,
            phone: customer.phone,
            whatsapp: customer.whatsapp || customer.phone,
            email: email ?? undefined,
            gender: customer.gender || null,
            address: customer.address || null,
            city: customer.city || null,
            branchId: staff.branchId,
          },
        });
      }
    }

    // ---- 2. measurements: reuse an existing profile or capture new ones
    let mId: string | null = measurementId || null;
    if (!mId && measurement && Object.keys(measurement).length) {
      const num = (v: unknown) => {
        if (v === undefined || v === null || v === "") return null;
        const n = parseFloat(String(v));
        return Number.isFinite(n) ? n : null;
      };
      const m = await db.measurement.create({
        data: {
          customerId: cust.id,
          label: measurement.label || `${clothingType}, taken in showroom`,
          template: measurement.template || "FULL_NATIVE",
          neck: num(measurement.neck), shoulder: num(measurement.shoulder),
          chest: num(measurement.chest), bust: num(measurement.bust),
          underBust: num(measurement.underBust),
          sleeveLength: num(measurement.sleeveLength), armLength: num(measurement.armLength),
          bicep: num(measurement.bicep), shirtLength: num(measurement.shirtLength),
          waist: num(measurement.waist), hips: num(measurement.hips), thigh: num(measurement.thigh),
          knee: num(measurement.knee), inseam: num(measurement.inseam),
          trouserLength: num(measurement.trouserLength), skirtLength: num(measurement.skirtLength),
          gownLength: num(measurement.gownLength),
          takenBy: staff.name,
          takenById: staff.id,
          notes: "Taken at the showroom counter",
        },
      });
      mId = m.id;
    }

    // ---- 3. the order itself
    const disc = Math.max(0, parseFloat(discount) || 0);
    const total = Math.max(0, price - disc);
    const branchRec = branchCode ? await db.branch.findUnique({ where: { code: branchCode } }) : null;
    const orderNo = generateOrderNo();

    const order = await db.order.create({
      data: {
        orderNo,
        type: "CUSTOM",
        channel: "WALKIN",
        customerId: cust.id,
        branchId: branchRec?.id ?? staff.branchId,
        status: "CONFIRMED",
        clothingType,
        occasion: occasion || null,
        fabricChoice: fabricChoice || null,
        designNotes: designNotes || null,
        measurementId: mId,
        quotationPrice: price,
        discount: disc,
        subtotal: price,
        total,
        deliveryDate: deliveryDate ? new Date(deliveryDate) : null,
        priority: priority === "EXPRESS" ? "EXPRESS" : "NORMAL",
        paymentStatus: "UNPAID",
        createdById: staff.id,
        notes: `Walk-in order captured by ${staff.name}`,
        items: {
          create: Array.isArray(items) && items.length
            ? items.filter((i: { name?: string }) => i.name).map((i: { name: string; qty?: string | number; unitPrice?: string | number }) => ({
                name: i.name,
                quantity: Math.max(1, parseInt(String(i.qty ?? "1"), 10) || 1),
                unitPrice: Math.max(0, parseFloat(String(i.unitPrice ?? "0")) || 0),
              }))
            : [{ name: clothingType, quantity: 1, unitPrice: total }],
        },
      },
      include: { items: true },
    });

    // ---- 4. part payment / deposit, confirmed at the counter
    const depositAmt = Math.max(0, parseFloat(deposit) || 0);
    if (depositAmt > 0) {
      if (depositAmt > total) throw new AuthError("Deposit cannot exceed the agreed total", 400);
      await db.payment.create({
        data: {
          orderId: order.id,
          amount: depositAmt,
          method: ["CASH", "POS", "BANK_TRANSFER"].includes(paymentMethod) ? paymentMethod : "CASH",
          status: "CONFIRMED",
          confirmedById: staff.id,
          confirmedAt: new Date(),
          proofNote: `Deposit collected by ${staff.name} at the counter`,
        },
      });
      const balance = total - depositAmt;
      await db.order.update({
        where: { id: order.id },
        data: {
          amountPaid: depositAmt,
          paymentStatus: balance <= 0 ? "PAID" : depositAmt >= total * 0.5 ? "DEPOSIT" : "PARTIAL",
        },
      });
    }

    // ---- 5. straight onto the production board
    await db.productionTask.create({
      data: {
        orderId: order.id,
        stage: "CUTTING",
        status: "PENDING",
        deadline: deliveryDate ? new Date(deliveryDate) : null,
        notes: "Initial cutting stage, opened when the walk-in order was captured",
        assignedById: staff.id,
      },
    });

    await db.notification.create({
      data: {
        role: "PRODUCTION_MANAGER,TAILOR",
        title: "New walk-in order entered production",
        message: `${orderNo} · ${cust.name}, ${clothingType}${occasion ? ` for ${occasion}` : ""}${deliveryDate ? `, due ${new Date(deliveryDate).toLocaleDateString("en-GB")}` : ""}. Cutting stage is open.`,
        type: "INFO",
        link: `/admin/orders/${order.id}`,
      },
    });

    return Response.json({ ok: true, orderNo, orderId: order.id, customerId: cust.id, measurementId: mId });
  } catch (err) {
    return apiError(err);
  }
}
