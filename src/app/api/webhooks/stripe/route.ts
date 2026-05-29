import { NextResponse } from "next/server";
import Stripe from "stripe";
import { markPaymentPaidFromWebhook } from "@/lib/db/queries/payments";

type WebhookResult =
  | { status: "processed"; paymentId: string }
  | { status: "skipped"; reason: string };

let stripeClient: Stripe | undefined;
let stripeClientKey: string | undefined;

function getStripeClient() {
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeSecretKey) {
    throw new Error("Stripe secret key is not configured");
  }

  if (!stripeClient || stripeClientKey !== stripeSecretKey) {
    stripeClient = new Stripe(stripeSecretKey);
    stripeClientKey = stripeSecretKey;
  }

  return stripeClient;
}

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function metadataPaymentId(metadata: Stripe.Metadata | null | undefined) {
  return (
    metadata?.paymentId ||
    metadata?.payment_id ||
    metadata?.sponsorsync_payment_id ||
    null
  );
}

async function markPaidFromMetadata(metadata: Stripe.Metadata | null | undefined) {
  const paymentId = metadataPaymentId(metadata);
  if (!paymentId) {
    return { status: "skipped", reason: "missing payment metadata" } satisfies WebhookResult;
  }

  const payment = await markPaymentPaidFromWebhook(paymentId, todayIsoDate());
  if (!payment) {
    return { status: "skipped", reason: "payment not found" } satisfies WebhookResult;
  }

  return { status: "processed", paymentId } satisfies WebhookResult;
}

async function handleStripeEvent(event: Stripe.Event): Promise<WebhookResult> {
  switch (event.type) {
    case "payment_intent.succeeded":
      return markPaidFromMetadata((event.data.object as Stripe.PaymentIntent).metadata);
    case "invoice.paid":
      return markPaidFromMetadata((event.data.object as Stripe.Invoice).metadata);
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      return {
        status: "skipped",
        reason: "subscription events require a local subscription mapping table",
      };
    default:
      return { status: "skipped", reason: "unhandled event type" };
  }
}

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header" },
      { status: 401 }
    );
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Webhook secret is not configured" },
      { status: 500 }
    );
  }

  let stripe: Stripe;
  try {
    stripe = getStripeClient();
  } catch (err) {
    const message = err instanceof Error ? err.message : "Stripe is not configured";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  let event: Stripe.Event;
  try {
    const body = await request.text();
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid signature";
    return NextResponse.json(
      { error: `Webhook Error: ${message}` },
      { status: 401 }
    );
  }

  const result = await handleStripeEvent(event);
  console.info("stripe.webhook", {
    eventId: event.id,
    eventType: event.type,
    status: result.status,
    reason: result.status === "skipped" ? result.reason : undefined,
  });

  return NextResponse.json({
    received: true,
    eventType: event.type,
    status: result.status,
  });
}
