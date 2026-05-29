import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockConstructEvent = vi.hoisted(() => vi.fn());
const mockMarkPaymentPaidFromWebhook = vi.hoisted(() => vi.fn());

vi.mock("stripe", () => ({
  default: vi.fn(() => ({
    webhooks: {
      constructEvent: mockConstructEvent,
    },
  })),
}));

vi.mock("inngest/next", () => ({
  serve: vi.fn(() => ({
    GET: vi.fn(),
    POST: vi.fn(async (request: Request) => {
      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }),
    PUT: vi.fn(),
  })),
}));

vi.mock("@/lib/inngest/client", () => ({
  inngest: { id: "sponsorsync" },
  deadlineReminderFunction: {},
  deliverableVerificationFunction: {},
  paymentFollowUpFunction: {},
}));

vi.mock("@/lib/db/queries/payments", () => ({
  markPaymentPaidFromWebhook: mockMarkPaymentPaidFromWebhook,
}));

import { POST as StripeWebhook } from "@/app/api/webhooks/stripe/route";
import { POST as InngestWebhook } from "@/app/api/webhooks/inngest/route";

describe("POST /api/webhooks/stripe", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockMarkPaymentPaidFromWebhook.mockResolvedValue({ id: "payment-123" });
    delete process.env.STRIPE_WEBHOOK_SECRET;
    delete process.env.STRIPE_SECRET_KEY;
  });

  it("returns 401 when stripe-signature header is missing", async () => {
    const payload = { type: "payment_intent.succeeded", data: { id: "pi_123" } };
    const request = new Request("http://localhost:3000/api/webhooks/stripe", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: { "Content-Type": "application/json" },
    });

    const response = await StripeWebhook(request);
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe("Missing stripe-signature header");
    expect(mockConstructEvent).not.toHaveBeenCalled();
  });

  it("returns 401 with empty stripe-signature header", async () => {
    const request = new Request("http://localhost:3000/api/webhooks/stripe", {
      method: "POST",
      body: JSON.stringify({ type: "test" }),
      headers: {
        "Content-Type": "application/json",
        "stripe-signature": "",
      },
    });

    const response = await StripeWebhook(request);
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe("Missing stripe-signature header");
  });

  it("returns 500 when STRIPE_WEBHOOK_SECRET is not configured", async () => {
    delete process.env.STRIPE_WEBHOOK_SECRET;
    const payload = { type: "payment_intent.succeeded", data: { id: "pi_123" } };
    const request = new Request("http://localhost:3000/api/webhooks/stripe", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: {
        "Content-Type": "application/json",
        "stripe-signature": "some_signature",
      },
    });

    const response = await StripeWebhook(request);
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toBe("Webhook secret is not configured");
    expect(mockConstructEvent).not.toHaveBeenCalled();
  });

  it("returns 401 when signature verification fails", async () => {
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_valid_secret";
    process.env.STRIPE_SECRET_KEY = "sk_test_123";
    mockConstructEvent.mockImplementation(() => {
      throw new Error("No signatures found matching the expected signature for payload");
    });

    const payload = { type: "payment_intent.succeeded", data: { id: "pi_123" } };
    const request = new Request("http://localhost:3000/api/webhooks/stripe", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: {
        "Content-Type": "application/json",
        "stripe-signature": "invalid_signature",
      },
    });

    const response = await StripeWebhook(request);
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toContain("Webhook Error");
    expect(mockConstructEvent).toHaveBeenCalled();
    expect(mockMarkPaymentPaidFromWebhook).not.toHaveBeenCalled();
  });

  it("returns 200 with received true when signature is valid", async () => {
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_valid_secret";
    process.env.STRIPE_SECRET_KEY = "sk_test_123";
    const mockEvent = {
      id: "evt_123",
      type: "payment_intent.succeeded",
      data: { object: { id: "pi_123", metadata: { payment_id: "payment-123" } } },
    };
    mockConstructEvent.mockReturnValue(mockEvent);

    const payload = { type: "payment_intent.succeeded", data: { id: "pi_123" } };
    const request = new Request("http://localhost:3000/api/webhooks/stripe", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: {
        "Content-Type": "application/json",
        "stripe-signature": "t=1234,v1=abc123",
      },
    });

    const response = await StripeWebhook(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({
      received: true,
      eventType: "payment_intent.succeeded",
      status: "processed",
    });
    expect(mockConstructEvent).toHaveBeenCalled();
    expect(mockMarkPaymentPaidFromWebhook).toHaveBeenCalledWith(
      "payment-123",
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)
    );
  });

  it("passes raw body text to constructEvent for HMAC verification", async () => {
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_valid_secret";
    process.env.STRIPE_SECRET_KEY = "sk_test_123";
    const payload = { type: "payment_intent.succeeded", data: { id: "pi_123" } };
    const rawBody = JSON.stringify(payload);
    mockConstructEvent.mockReturnValue({
      id: "evt_raw_body",
      type: "payment_intent.succeeded",
      data: { object: { metadata: { payment_id: "payment-123" } } },
    });

    const request = new Request("http://localhost:3000/api/webhooks/stripe", {
      method: "POST",
      body: rawBody,
      headers: {
        "Content-Type": "application/json",
        "stripe-signature": "t=1234,v1=abc123",
      },
    });

    await StripeWebhook(request);

    expect(mockConstructEvent).toHaveBeenCalledWith(
      rawBody,
      "t=1234,v1=abc123",
      "whsec_valid_secret"
    );
  });

  it("does not parse JSON before verification - handles invalid JSON gracefully", async () => {
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_valid_secret";
    process.env.STRIPE_SECRET_KEY = "sk_test_123";
    mockConstructEvent.mockImplementation(() => {
      throw new Error("Invalid signature");
    });

    const request = new Request("http://localhost:3000/api/webhooks/stripe", {
      method: "POST",
      body: "not valid json{{{",
      headers: {
        "Content-Type": "application/json",
        "stripe-signature": "some_signature",
      },
    });

    const response = await StripeWebhook(request);
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toContain("Webhook Error");
  });

  it("returns 200 with received true for different event types", async () => {
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_valid_secret";
    process.env.STRIPE_SECRET_KEY = "sk_test_123";
    mockConstructEvent.mockReturnValue({
      id: "evt_invoice",
      type: "invoice.paid",
      data: { object: { id: "in_123", metadata: { paymentId: "payment-456" } } },
    });

    const payload = { type: "invoice.paid", data: { object: { id: "in_123" } } };
    const request = new Request("http://localhost:3000/api/webhooks/stripe", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: {
        "Content-Type": "application/json",
        "stripe-signature": "t=5678,v1=def456",
      },
    });

    const response = await StripeWebhook(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({
      received: true,
      eventType: "invoice.paid",
      status: "processed",
    });
    expect(mockMarkPaymentPaidFromWebhook).toHaveBeenCalledWith(
      "payment-456",
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)
    );
  });

  it("acknowledges supported events without payment metadata as skipped", async () => {
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_valid_secret";
    process.env.STRIPE_SECRET_KEY = "sk_test_123";
    mockConstructEvent.mockReturnValue({
      id: "evt_missing_metadata",
      type: "payment_intent.succeeded",
      data: { object: { id: "pi_123", metadata: {} } },
    });

    const request = new Request("http://localhost:3000/api/webhooks/stripe", {
      method: "POST",
      body: JSON.stringify({ type: "payment_intent.succeeded" }),
      headers: {
        "Content-Type": "application/json",
        "stripe-signature": "t=5678,v1=def456",
      },
    });

    const response = await StripeWebhook(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({
      received: true,
      eventType: "payment_intent.succeeded",
      status: "skipped",
    });
    expect(mockMarkPaymentPaidFromWebhook).not.toHaveBeenCalled();
  });

  it("acknowledges known payment metadata when the local payment is not found", async () => {
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_valid_secret";
    process.env.STRIPE_SECRET_KEY = "sk_test_123";
    mockMarkPaymentPaidFromWebhook.mockResolvedValueOnce(undefined);
    mockConstructEvent.mockReturnValue({
      id: "evt_missing_payment",
      type: "payment_intent.succeeded",
      data: { object: { id: "pi_123", metadata: { payment_id: "missing-payment" } } },
    });

    const request = new Request("http://localhost:3000/api/webhooks/stripe", {
      method: "POST",
      body: JSON.stringify({ type: "payment_intent.succeeded" }),
      headers: {
        "Content-Type": "application/json",
        "stripe-signature": "t=5678,v1=def456",
      },
    });

    const response = await StripeWebhook(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({
      received: true,
      eventType: "payment_intent.succeeded",
      status: "skipped",
    });
    expect(mockMarkPaymentPaidFromWebhook).toHaveBeenCalledWith(
      "missing-payment",
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)
    );
  });

  it("acknowledges subscription events without local subscription side effects", async () => {
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_valid_secret";
    process.env.STRIPE_SECRET_KEY = "sk_test_123";
    mockConstructEvent.mockReturnValue({
      id: "evt_sub",
      type: "customer.subscription.deleted",
      data: { object: { id: "sub_123" } },
    });

    const request = new Request("http://localhost:3000/api/webhooks/stripe", {
      method: "POST",
      body: JSON.stringify({ type: "customer.subscription.deleted" }),
      headers: {
        "Content-Type": "application/json",
        "stripe-signature": "t=5678,v1=def456",
      },
    });

    const response = await StripeWebhook(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({
      received: true,
      eventType: "customer.subscription.deleted",
      status: "skipped",
    });
    expect(mockMarkPaymentPaidFromWebhook).not.toHaveBeenCalled();
  });
});

describe("POST /api/webhooks/inngest", () => {
  it("delegates to inngest serve handler", async () => {
    const payload = { event: "test/event", data: { key: "value" } };
    const request = new NextRequest("http://localhost:3000/api/webhooks/inngest", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: { "Content-Type": "application/json" },
    });

    const response = await InngestWebhook(request, undefined as unknown);
    expect(response.status).toBe(200);
  });

  it("returns JSON response from serve", async () => {
    const request = new NextRequest("http://localhost:3000/api/webhooks/inngest", {
      method: "POST",
      body: JSON.stringify({ test: true }),
      headers: { "Content-Type": "application/json" },
    });

    const response = await InngestWebhook(request, undefined as unknown);
    const body = await response.json();
    expect(body).toBeDefined();
  });
});
