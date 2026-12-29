import { db } from "@/lib/db";
import { apiError } from "@/lib/auth";

// PUBLIC endpoint: a customer who paid by bank transfer clicks "I Have Paid"
// and records the transfer here. No login needed, verified by order number +
// the email or phone used at checkout. Staff confirm it in the admin.
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const orderNo = String(body.orderNo ?? "").trim().toUpperCase();
    const contact = String(body.contact ?? "").trim().toLowerCase();
    const amount = parseFloat(body.amount);
    const reference = String(body.reference ?? "").trim();

    if (!orderNo || !contact) {
      return Response.json({ error: "Order number and the email/phone used at checkout are required" }, { status: 400 });
    }
    if (!amount || amount <= 0) {
      return Response.json({ error: "Enter the amount you transferred" }, { status: 400 });
    }

    const order = await db.order.findUnique({
      where: { orderNo },
      include: { customer: { select: { email: true, phone: true, name: true } }, payments: true },
    });
    if (!order) {
      return Response.json({ error: "No order found with that tracking number" }, { status: 404 });
    }

    // verify ownership with email OR phone used at checkout (digits-only comparison for phones)
    const email = (order.customer.email ?? "").toLowerCase();
    const phoneDigits = (order.customer.phone ?? "").replace(/\D/g, "");
    const contactDigits = contact.replace(/\D/g, "");
    const matched = contact === email || (phoneDigits.length > 0 && (contactDigits === phoneDigits || contactDigits.endsWith(phoneDigits.slice(-10))));
    if (!matched) {
      return Response.json({ error: "The email/phone does not match this order. Use the one you entered at checkout." }, { status: 403 });
    }

    if (["CANCELLED", "DELIVERED"].includes(order.status)) {
      return Response.json({ error: `This order is ${order.status.toLowerCase()} and can no longer receive payments` }, { status: 400 });
    }

    const confirmedPaid = order.payments.filter((p) => p.status === "CONFIRMED").reduce((s, p) => s + p.amount, 0);
    const pending = order.payments.some((p) => p.status === "PENDING");
    const balance = order.total - confirmedPaid;
    if (balance <= 0) {
      return Response.json({ error: "This order is already fully settled. Thank you!" }, { status: 400 });
    }
    if (pending) {
      return Response.json({ error: "You already have a payment under review for this order. Please wait for our team to confirm it." }, { status: 400 });
    }
    if (amount > balance) {
      return Response.json({ error: `Amount exceeds the outstanding balance of ${Math.round(balance)} naira` }, { status: 400 });
    }

    const payment = await db.payment.create({
      data: {
        orderId: order.id,
        amount,
        method: ["BANK_TRANSFER", "CASH", "POS"].includes(body.method) ? body.method : "BANK_TRANSFER",
        reference: reference || null,
        bankName: body.bankName ? String(body.bankName).slice(0, 60) : null,
        status: "PENDING",
        proofNote: `Customer acknowledged payment on the website (${new Date().toLocaleString("en-GB")})`,
      },
    });

    // alert the finance/management team
    await db.notification.create({
      data: {
        role: "ACCOUNTANT,MANAGING_DIRECTOR,GENERAL_MANAGER,BRANCH_MANAGER,SALES_OFFICER",
        title: "Customer says: I Have Paid",
        message: `${order.orderNo} · ${order.customer.name} acknowledged a transfer of ${amount.toLocaleString()} naira${reference ? ` (ref: ${reference})` : ""}. Verify in your bank and confirm in Orders & Sales.`,
        type: "WARNING",
        link: `/admin/orders/${order.id}`,
      },
    });

    return Response.json({ ok: true, message: "Thank you! Your payment is now under review. Our accounts team will confirm it shortly and your order moves into processing." });
  } catch (err) {
    return apiError(err);
  }
}
