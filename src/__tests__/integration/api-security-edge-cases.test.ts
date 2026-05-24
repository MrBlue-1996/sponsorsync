import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("next-auth", () => ({
  getServerSession: vi.fn(),
}));

vi.mock("@/lib/auth/config", () => ({
  authOptions: {},
}));

vi.mock("@/lib/db/queries/deliverables", () => ({
  getDeliverableById: vi.fn().mockResolvedValue(null),
  updateDeliverable: vi.fn().mockResolvedValue(null),
  deleteDeliverable: vi.fn().mockResolvedValue(null),
}));

vi.mock("@/lib/db/queries/sponsors", () => ({
  getSponsorById: vi.fn().mockResolvedValue(null),
  updateSponsor: vi.fn().mockResolvedValue(null),
  deleteSponsor: vi.fn().mockResolvedValue(null),
}));

vi.mock("@/lib/db/queries/deals", () => ({
  getDealsBySponsorId: vi.fn().mockResolvedValue([]),
}));

vi.mock("@/domain/deals", () => ({
  calculateDealProgress: vi.fn(() => 50),
}));

vi.mock("@/lib/deliverables", () => ({
  verifyDeliverable: vi.fn(() => ({
    deliverableId: "550e8400-e29b-41d4-a716-446655440000",
    deliverableType: "ad_read",
    dealId: "660e8400-e29b-41d4-a716-446655440001",
    dealTitle: "Test",
    checks: [],
    overallStatus: "pass",
    deadlineStatus: "no_deadline",
    summary: "ok",
  })),
  verifyBulkDeliverables: vi.fn(() => ({
    totalChecked: 0,
    passed: 0,
    failed: 0,
    pending: 0,
    overdueAlerts: 0,
    reports: [],
    errors: [],
  })),
}));

vi.mock("@/lib/db", () => ({
  db: {
    select: vi.fn().mockReturnValue({
      from: vi.fn().mockReturnValue({
        innerJoin: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([]),
        }),
      }),
    }),
  },
}));

vi.mock("@/lib/db/schema", () => ({
  deliverables: {
    id: "id",
    dealId: "dealId",
    title: "title",
    description: "description",
    status: "status",
    dueDate: "dueDate",
    completedDate: "completedDate",
    verificationData: "verificationData",
    notes: "notes",
  },
  deals: { id: "id", title: "title", userId: "userId" },
}));

vi.mock("drizzle-orm", () => ({
  eq: vi.fn((_col: unknown, val: unknown) => val),
}));

import { getServerSession } from "next-auth";

const UUID = "550e8400-e29b-41d4-a716-446655440000";
const validSession = { user: { id: "user-1", email: "test@test.com" } };

function mockAuth(session: typeof validSession | null) {
  (getServerSession as ReturnType<typeof vi.fn>).mockResolvedValue(session);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockAuth(validSession);
});

describe("Auth guard edge cases across all recently changed routes", () => {
  describe("session with user object but no id property", () => {
    beforeEach(() => {
      (getServerSession as ReturnType<typeof vi.fn>).mockResolvedValue({
        user: { email: "test@test.com", name: "Test User" },
      });
    });

    it("GET /api/templates returns 401", async () => {
      const { GET } = await import("@/app/api/templates/route");
      const res = await GET(new Request("http://localhost:3000/api/templates"));
      expect(res.status).toBe(401);
    });

    it("POST /api/templates returns 401", async () => {
      const { POST } = await import("@/app/api/templates/route");
      const req = new Request("http://localhost:3000/api/templates", {
        method: "POST",
        body: JSON.stringify({ name: "Test" }),
        headers: { "Content-Type": "application/json" },
      });
      const res = await POST(req);
      expect(res.status).toBe(401);
    });

    it("GET /api/templates/[id] returns 401", async () => {
      const { GET } = await import("@/app/api/templates/[id]/route");
      const res = await GET(
        new Request(`http://localhost:3000/api/templates/${UUID}`),
        { params: Promise.resolve({ id: UUID }) }
      );
      expect(res.status).toBe(401);
    });

    it("PATCH /api/templates/[id] returns 401", async () => {
      const { PATCH } = await import("@/app/api/templates/[id]/route");
      const req = new Request(`http://localhost:3000/api/templates/${UUID}`, {
        method: "PATCH",
        body: JSON.stringify({ name: "Updated" }),
        headers: { "Content-Type": "application/json" },
      });
      const res = await PATCH(req, { params: Promise.resolve({ id: UUID }) });
      expect(res.status).toBe(401);
    });

    it("DELETE /api/templates/[id] returns 401", async () => {
      const { DELETE } = await import("@/app/api/templates/[id]/route");
      const res = await DELETE(
        new Request(`http://localhost:3000/api/templates/${UUID}`, { method: "DELETE" }),
        { params: Promise.resolve({ id: UUID }) }
      );
      expect(res.status).toBe(401);
    });

    it("GET /api/deliverables returns 401", async () => {
      const { GET } = await import("@/app/api/deliverables/route");
      const res = await GET();
      expect(res.status).toBe(401);
    });

    it("POST /api/deliverables returns 401", async () => {
      const { POST } = await import("@/app/api/deliverables/route");
      const req = new Request("http://localhost:3000/api/deliverables", {
        method: "POST",
        body: JSON.stringify({ title: "Test" }),
        headers: { "Content-Type": "application/json" },
      });
      const res = await POST(req);
      expect(res.status).toBe(401);
    });

    it("GET /api/deliverables/[id] returns 401", async () => {
      const { GET } = await import("@/app/api/deliverables/[id]/route");
      const res = await GET(
        new Request(`http://localhost:3000/api/deliverables/${UUID}`),
        { params: Promise.resolve({ id: UUID }) }
      );
      expect(res.status).toBe(401);
    });

    it("PATCH /api/deliverables/[id] returns 401", async () => {
      const { PATCH } = await import("@/app/api/deliverables/[id]/route");
      const req = new Request(`http://localhost:3000/api/deliverables/${UUID}`, {
        method: "PATCH",
        body: JSON.stringify({ title: "Updated" }),
        headers: { "Content-Type": "application/json" },
      });
      const res = await PATCH(req, { params: Promise.resolve({ id: UUID }) });
      expect(res.status).toBe(401);
    });

    it("DELETE /api/deliverables/[id] returns 401", async () => {
      const { DELETE } = await import("@/app/api/deliverables/[id]/route");
      const res = await DELETE(
        new Request(`http://localhost:3000/api/deliverables/${UUID}`, { method: "DELETE" }),
        { params: Promise.resolve({ id: UUID }) }
      );
      expect(res.status).toBe(401);
    });

    it("POST /api/deliverables/verify returns 401", async () => {
      const { POST } = await import("@/app/api/deliverables/verify/route");
      const req = new Request("http://localhost:3000/api/deliverables/verify", {
        method: "POST",
        body: JSON.stringify({ deliverableId: UUID, dealId: UUID, dealTitle: "Test", title: "Test", status: "pending" }),
        headers: { "Content-Type": "application/json" },
      });
      const res = await POST(req);
      expect(res.status).toBe(401);
    });

    it("GET /api/deliverables/verification-report returns 401", async () => {
      const { GET } = await import("@/app/api/deliverables/verification-report/route");
      const res = await GET();
      expect(res.status).toBe(401);
    });

    it("GET /api/integrations returns 401", async () => {
      const { GET } = await import("@/app/api/integrations/route");
      const res = await GET();
      expect(res.status).toBe(401);
    });

    it("GET /api/sponsors/[id] returns 401", async () => {
      const { GET } = await import("@/app/api/sponsors/[id]/route");
      const res = await GET(
        new Request(`http://localhost:3000/api/sponsors/${UUID}`),
        { params: Promise.resolve({ id: UUID }) }
      );
      expect(res.status).toBe(401);
    });

    it("PATCH /api/sponsors/[id] returns 401", async () => {
      const { PATCH } = await import("@/app/api/sponsors/[id]/route");
      const req = new Request(`http://localhost:3000/api/sponsors/${UUID}`, {
        method: "PATCH",
        body: JSON.stringify({ name: "Updated" }),
        headers: { "Content-Type": "application/json" },
      });
      const res = await PATCH(req, { params: Promise.resolve({ id: UUID }) });
      expect(res.status).toBe(401);
    });

    it("DELETE /api/sponsors/[id] returns 401", async () => {
      const { DELETE } = await import("@/app/api/sponsors/[id]/route");
      const res = await DELETE(
        new Request(`http://localhost:3000/api/sponsors/${UUID}`, { method: "DELETE" }),
        { params: Promise.resolve({ id: UUID }) }
      );
      expect(res.status).toBe(401);
    });
  });

  describe("session with empty string user id", () => {
    beforeEach(() => {
      (getServerSession as ReturnType<typeof vi.fn>).mockResolvedValue({
        user: { id: "", email: "test@test.com" },
      });
    });

    it("GET /api/templates returns 401", async () => {
      const { GET } = await import("@/app/api/templates/route");
      const res = await GET(new Request("http://localhost:3000/api/templates"));
      expect(res.status).toBe(401);
    });

    it("GET /api/deliverables returns 401", async () => {
      const { GET } = await import("@/app/api/deliverables/route");
      const res = await GET();
      expect(res.status).toBe(401);
    });

    it("GET /api/integrations returns 401", async () => {
      const { GET } = await import("@/app/api/integrations/route");
      const res = await GET();
      expect(res.status).toBe(401);
    });

    it("GET /api/sponsors/[id] returns 401", async () => {
      const { GET } = await import("@/app/api/sponsors/[id]/route");
      const res = await GET(
        new Request(`http://localhost:3000/api/sponsors/${UUID}`),
        { params: Promise.resolve({ id: UUID }) }
      );
      expect(res.status).toBe(401);
    });

    it("GET /api/deliverables/verification-report returns 401", async () => {
      const { GET } = await import("@/app/api/deliverables/verification-report/route");
      const res = await GET();
      expect(res.status).toBe(401);
    });

    it("POST /api/deliverables/verify returns 401", async () => {
      const { POST } = await import("@/app/api/deliverables/verify/route");
      const req = new Request("http://localhost:3000/api/deliverables/verify", {
        method: "POST",
        body: JSON.stringify({}),
        headers: { "Content-Type": "application/json" },
      });
      const res = await POST(req);
      expect(res.status).toBe(401);
    });
  });
});

describe("POST /api/deliverables edge cases", () => {
  it("returns 401 when session user has no id", async () => {
    (getServerSession as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { email: "test@test.com" },
    });
    const { POST } = await import("@/app/api/deliverables/route");
    const req = new Request("http://localhost:3000/api/deliverables", {
      method: "POST",
      body: JSON.stringify({ title: "Test" }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("handles deliverable with all optional fields", async () => {
    const { POST } = await import("@/app/api/deliverables/route");
    const data = {
      dealId: UUID,
      title: "Full Deliverable",
      description: "A complete deliverable with all fields",
      dueDate: "2026-12-31",
      status: "pending",
      notes: "Some notes",
    };
    const req = new Request("http://localhost:3000/api/deliverables", {
      method: "POST",
      body: JSON.stringify(data),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.deliverable).toEqual(data);
  });

  it("handles deliverable with minimal fields", async () => {
    const { POST } = await import("@/app/api/deliverables/route");
    const data = { title: "Minimal" };
    const req = new Request("http://localhost:3000/api/deliverables", {
      method: "POST",
      body: JSON.stringify(data),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.deliverable.title).toBe("Minimal");
  });

  it("handles deliverable with empty object body", async () => {
    const { POST } = await import("@/app/api/deliverables/route");
    const req = new Request("http://localhost:3000/api/deliverables", {
      method: "POST",
      body: JSON.stringify({}),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);
    expect(res.status).toBe(201);
  });

  it("handles deliverable with special characters in title", async () => {
    const { POST } = await import("@/app/api/deliverables/route");
    const data = { title: "O'Brien's \"Special\" Deliverable & <More>" };
    const req = new Request("http://localhost:3000/api/deliverables", {
      method: "POST",
      body: JSON.stringify(data),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.deliverable.title).toBe("O'Brien's \"Special\" Deliverable & <More>");
  });
});

describe("GET /api/deliverables/[id] edge cases", () => {
  it("returns 401 when session user has no id", async () => {
    (getServerSession as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { email: "test@test.com" },
    });
    const { GET } = await import("@/app/api/deliverables/[id]/route");
    const res = await GET(
      new Request(`http://localhost:3000/api/deliverables/${UUID}`),
      { params: Promise.resolve({ id: UUID }) }
    );
    expect(res.status).toBe(401);
  });

  it("rejects id with special characters", async () => {
    const { GET } = await import("@/app/api/deliverables/[id]/route");
    const res = await GET(
      new Request("http://localhost:3000/api/deliverables/id;DROP%20TABLE"),
      { params: Promise.resolve({ id: "id;DROP TABLE" }) }
    );
    expect(res.status).toBe(400);
  });

  it("rejects very long id string", async () => {
    const { GET } = await import("@/app/api/deliverables/[id]/route");
    const longId = "a".repeat(500);
    const res = await GET(
      new Request(`http://localhost:3000/api/deliverables/${longId}`),
      { params: Promise.resolve({ id: longId }) }
    );
    expect(res.status).toBe(400);
  });

  it("rejects id that looks like SQL injection", async () => {
    const { GET } = await import("@/app/api/deliverables/[id]/route");
    const res = await GET(
      new Request("http://localhost:3000/api/deliverables/1' OR '1'='1"),
      { params: Promise.resolve({ id: "1' OR '1'='1" }) }
    );
    expect(res.status).toBe(400);
  });

  it("rejects id with URL-encoded characters", async () => {
    const { GET } = await import("@/app/api/deliverables/[id]/route");
    const res = await GET(
      new Request("http://localhost:3000/api/deliverables/%3Cscript%3E"),
      { params: Promise.resolve({ id: "<script>" }) }
    );
    expect(res.status).toBe(400);
  });
});

describe("PATCH /api/deliverables/[id] edge cases", () => {
  it("returns 401 when session user has no id", async () => {
    (getServerSession as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { email: "test@test.com" },
    });
    const { PATCH } = await import("@/app/api/deliverables/[id]/route");
    const req = new Request(`http://localhost:3000/api/deliverables/${UUID}`, {
      method: "PATCH",
      body: JSON.stringify({ title: "Test" }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: UUID }) });
    expect(res.status).toBe(401);
  });

  it("returns 400 for malformed JSON with trailing comma", async () => {
    const { PATCH } = await import("@/app/api/deliverables/[id]/route");
    const req = new Request(`http://localhost:3000/api/deliverables/${UUID}`, {
      method: "PATCH",
      body: '{"title": "test",}',
      headers: { "Content-Type": "application/json" },
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: UUID }) });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("Invalid JSON");
  });

  it("returns 400 for body that is not valid JSON at all", async () => {
    const { PATCH } = await import("@/app/api/deliverables/[id]/route");
    const req = new Request(`http://localhost:3000/api/deliverables/${UUID}`, {
      method: "PATCH",
      body: "plain text body",
      headers: { "Content-Type": "application/json" },
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: UUID }) });
    expect(res.status).toBe(400);
  });
});

describe("DELETE /api/deliverables/[id] edge cases", () => {
  it("returns 401 when session user has no id", async () => {
    (getServerSession as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { email: "test@test.com" },
    });
    const { DELETE } = await import("@/app/api/deliverables/[id]/route");
    const res = await DELETE(
      new Request(`http://localhost:3000/api/deliverables/${UUID}`, { method: "DELETE" }),
      { params: Promise.resolve({ id: UUID }) }
    );
    expect(res.status).toBe(401);
  });
});

describe("GET /api/sponsors/[id] edge cases", () => {
  it("returns 401 when session user has no id", async () => {
    (getServerSession as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { email: "test@test.com" },
    });
    const { GET } = await import("@/app/api/sponsors/[id]/route");
    const res = await GET(
      new Request(`http://localhost:3000/api/sponsors/${UUID}`),
      { params: Promise.resolve({ id: UUID }) }
    );
    expect(res.status).toBe(401);
  });

  it("rejects id with SQL injection pattern", async () => {
    const { GET } = await import("@/app/api/sponsors/[id]/route");
    const res = await GET(
      new Request("http://localhost:3000/api/sponsors/1; DROP TABLE sponsors--"),
      { params: Promise.resolve({ id: "1; DROP TABLE sponsors--" }) }
    );
    expect(res.status).toBe(400);
  });

  it("rejects id with path traversal pattern", async () => {
    const { GET } = await import("@/app/api/sponsors/[id]/route");
    const res = await GET(
      new Request("http://localhost:3000/api/sponsors/../../../etc/passwd"),
      { params: Promise.resolve({ id: "../../../etc/passwd" }) }
    );
    expect(res.status).toBe(400);
  });

  it("includes validation details when id is invalid", async () => {
    const { GET } = await import("@/app/api/sponsors/[id]/route");
    const res = await GET(
      new Request("http://localhost:3000/api/sponsors/not-uuid"),
      { params: Promise.resolve({ id: "not-uuid" }) }
    );
    const body = await res.json();
    expect(body.details).toBeDefined();
  });
});

describe("PATCH /api/sponsors/[id] edge cases", () => {
  it("returns 401 when session user has no id", async () => {
    (getServerSession as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { email: "test@test.com" },
    });
    const { PATCH } = await import("@/app/api/sponsors/[id]/route");
    const req = new Request(`http://localhost:3000/api/sponsors/${UUID}`, {
      method: "PATCH",
      body: JSON.stringify({ name: "Updated" }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: UUID }) });
    expect(res.status).toBe(401);
  });

  it("returns 400 for malformed JSON", async () => {
    const { PATCH } = await import("@/app/api/sponsors/[id]/route");
    const req = new Request(`http://localhost:3000/api/sponsors/${UUID}`, {
      method: "PATCH",
      body: "not json{{{",
      headers: { "Content-Type": "application/json" },
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: UUID }) });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("Invalid JSON");
  });
});

describe("DELETE /api/sponsors/[id] edge cases", () => {
  it("returns 401 when session user has no id", async () => {
    (getServerSession as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { email: "test@test.com" },
    });
    const { DELETE } = await import("@/app/api/sponsors/[id]/route");
    const res = await DELETE(
      new Request(`http://localhost:3000/api/sponsors/${UUID}`, { method: "DELETE" }),
      { params: Promise.resolve({ id: UUID }) }
    );
    expect(res.status).toBe(401);
  });

  it("rejects invalid UUID in delete", async () => {
    const { DELETE } = await import("@/app/api/sponsors/[id]/route");
    const res = await DELETE(
      new Request("http://localhost:3000/api/sponsors/abc-xyz", { method: "DELETE" }),
      { params: Promise.resolve({ id: "abc-xyz" }) }
    );
    expect(res.status).toBe(400);
  });
});

describe("POST /api/deliverables/verify edge cases", () => {
  it("returns 401 when session user has no id", async () => {
    (getServerSession as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { email: "test@test.com" },
    });
    const { POST } = await import("@/app/api/deliverables/verify/route");
    const req = new Request("http://localhost:3000/api/deliverables/verify", {
      method: "POST",
      body: JSON.stringify({ deliverableId: UUID, dealId: UUID, dealTitle: "Test", title: "Test", status: "pending" }),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("rejects non-UUID dealId", async () => {
    const { POST } = await import("@/app/api/deliverables/verify/route");
    const payload = {
      deliverableId: UUID,
      dealId: "not-a-uuid",
      dealTitle: "Deal",
      title: "Item",
      status: "pending",
    };
    const req = new Request("http://localhost:3000/api/deliverables/verify", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("rejects empty title", async () => {
    const { POST } = await import("@/app/api/deliverables/verify/route");
    const payload = {
      deliverableId: UUID,
      dealId: UUID,
      dealTitle: "Deal",
      title: "",
      status: "pending",
    };
    const req = new Request("http://localhost:3000/api/deliverables/verify", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("rejects extra unknown fields gracefully", async () => {
    const { POST } = await import("@/app/api/deliverables/verify/route");
    const payload = {
      deliverableId: UUID,
      dealId: UUID,
      dealTitle: "Deal",
      title: "Item",
      status: "pending",
      unknownField: "should be ignored",
    };
    const req = new Request("http://localhost:3000/api/deliverables/verify", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
  });

  it("returns 400 for body that is a JSON array instead of object", async () => {
    const { POST } = await import("@/app/api/deliverables/verify/route");
    const req = new Request("http://localhost:3000/api/deliverables/verify", {
      method: "POST",
      body: JSON.stringify([{ deliverableId: UUID }]),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});

describe("GET /api/deliverables/verification-report edge cases", () => {
  it("returns 401 when session user has no id", async () => {
    (getServerSession as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { email: "test@test.com" },
    });
    const { GET } = await import("@/app/api/deliverables/verification-report/route");
    const res = await GET();
    expect(res.status).toBe(401);
  });
});

describe("GET /api/integrations edge cases", () => {
  it("returns 401 when session user has no id", async () => {
    (getServerSession as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { email: "test@test.com" },
    });
    const { GET } = await import("@/app/api/integrations/route");
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("returns response with correct content-type header", async () => {
    const { GET } = await import("@/app/api/integrations/route");
    const res = await GET();
    expect(res.headers.get("content-type")).toContain("application/json");
  });
});

describe("Concurrent request patterns", () => {
  it("handles multiple GET /api/templates requests simultaneously", async () => {
    const { GET } = await import("@/app/api/templates/route");
    const requests = Array.from({ length: 5 }, () => GET(new Request("http://localhost:3000/api/templates")));
    const responses = await Promise.all(requests);
    for (const res of responses) {
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.templates).toEqual([]);
    }
  });

  it("handles multiple GET /api/deliverables requests simultaneously", async () => {
    const { GET } = await import("@/app/api/deliverables/route");
    const requests = Array.from({ length: 5 }, () => GET());
    const responses = await Promise.all(requests);
    for (const res of responses) {
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.deliverables).toEqual([]);
    }
  });

  it("handles multiple GET /api/integrations requests simultaneously", async () => {
    const { GET } = await import("@/app/api/integrations/route");
    const requests = Array.from({ length: 5 }, () => GET());
    const responses = await Promise.all(requests);
    for (const res of responses) {
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.integrations).toEqual([]);
    }
  });
});

describe("Response format consistency", () => {
  it("GET /api/templates returns JSON with templates key", async () => {
    const { GET } = await import("@/app/api/templates/route");
    const res = await GET(new Request("http://localhost:3000/api/templates"));
    const body = await res.json();
    expect(body).toHaveProperty("templates");
    expect(Array.isArray(body.templates)).toBe(true);
  });

  it("GET /api/deliverables returns JSON with deliverables key", async () => {
    const { GET } = await import("@/app/api/deliverables/route");
    const res = await GET();
    const body = await res.json();
    expect(body).toHaveProperty("deliverables");
    expect(Array.isArray(body.deliverables)).toBe(true);
  });

  it("GET /api/integrations returns JSON with integrations key", async () => {
    const { GET } = await import("@/app/api/integrations/route");
    const res = await GET();
    const body = await res.json();
    expect(body).toHaveProperty("integrations");
    expect(Array.isArray(body.integrations)).toBe(true);
  });

  it("POST /api/templates returns template in response body", async () => {
    const { POST } = await import("@/app/api/templates/route");
    const data = { name: "Response Test" };
    const req = new Request("http://localhost:3000/api/templates", {
      method: "POST",
      body: JSON.stringify(data),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);
    const body = await res.json();
    expect(body).toHaveProperty("template");
    expect(body.template).toEqual(data);
  });

  it("POST /api/deliverables returns deliverable in response body", async () => {
    const { POST } = await import("@/app/api/deliverables/route");
    const data = { title: "Response Test" };
    const req = new Request("http://localhost:3000/api/deliverables", {
      method: "POST",
      body: JSON.stringify(data),
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);
    const body = await res.json();
    expect(body).toHaveProperty("deliverable");
    expect(body.deliverable).toEqual(data);
  });

  it("DELETE /api/templates/[id] returns JSON with deleted key", async () => {
    const { DELETE } = await import("@/app/api/templates/[id]/route");
    const res = await DELETE(
      new Request(`http://localhost:3000/api/templates/${UUID}`, { method: "DELETE" }),
      { params: Promise.resolve({ id: UUID }) }
    );
    const body = await res.json();
    expect(body).toHaveProperty("deleted");
    expect(body.deleted).toBe(true);
  });

  it("all 401 responses have consistent error format", async () => {
    mockAuth(null);
    const { GET: getTemplates } = await import("@/app/api/templates/route");
    const { GET: getDeliverables } = await import("@/app/api/deliverables/route");
    const { GET: getIntegrations } = await import("@/app/api/integrations/route");

    const responses = await Promise.all([
      getTemplates(new Request("http://localhost:3000/api/templates")),
      getDeliverables(),
      getIntegrations(),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body).toHaveProperty("error");
      expect(body.error).toBe("Unauthorized");
    }
  });
});
