import { db } from "@/lib/db";
import { audit } from "@/lib/auth";
import { paymentsEnabled, stripe } from "@/lib/payments";

// Stripe webhook: marks an invoice paid when Checkout completes. Requires STRIPE_WEBHOOK_SECRET.
// Local testing: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!paymentsEnabled() || !secret) return new Response("Payments not configured", { status: 404 });
  const signature = req.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });
  let event;
  try {
    event = await stripe().webhooks.constructEventAsync(await req.text(), signature, secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object;
    const invoiceId = session.metadata?.invoiceId;
    if (invoiceId && session.payment_status === "paid") {
      const inv = await db.invoice.findUnique({ where: { id: invoiceId } });
      if (inv && inv.status !== "PAID") {
        await db.invoice.update({
          where: { id: inv.id },
          data: { status: "PAID", paidAt: new Date(), provider: "stripe", providerRef: String(session.payment_intent ?? session.id) },
        });
        await audit(inv.firmId, "stripe", "pay", "Invoice", inv.id);
      }
    }
  }
  return Response.json({ received: true });
}
