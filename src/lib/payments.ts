import "server-only";
import Stripe from "stripe";

// Payments provider. Stripe Checkout (test mode keys) when STRIPE_SECRET_KEY is set; otherwise a demo
// "mark paid" that is clearly labeled. Trust-account invoices must settle into the trust bank account:
// set STRIPE_TRUST_ACCOUNT_ID (a connected account) for that; without it trust invoices are not sent to Stripe.
export const paymentsEnabled = () => Boolean(process.env.STRIPE_SECRET_KEY);

let client: Stripe | null = null;
export const stripe = () => (client ??= new Stripe(process.env.STRIPE_SECRET_KEY!));

export async function createCheckout(opts: {
  invoiceId: string; number: string; amountCents: number; description: string; account: "OPERATING" | "TRUST";
  successUrl: string; cancelUrl: string; customerEmail?: string | null;
}) {
  const trustAccount = process.env.STRIPE_TRUST_ACCOUNT_ID;
  if (opts.account === "TRUST" && !trustAccount) {
    throw new Error("Trust payments need a separate trust account (set STRIPE_TRUST_ACCOUNT_ID).");
  }
  const session = await stripe().checkout.sessions.create(
    {
      mode: "payment",
      customer_email: opts.customerEmail ?? undefined,
      line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: opts.amountCents, product_data: { name: `Invoice ${opts.number}`, description: opts.description } } }],
      metadata: { invoiceId: opts.invoiceId },
      payment_intent_data: { metadata: { invoiceId: opts.invoiceId } },
      success_url: opts.successUrl,
      cancel_url: opts.cancelUrl,
    },
    opts.account === "TRUST" ? { stripeAccount: trustAccount } : undefined,
  );
  return session;
}
