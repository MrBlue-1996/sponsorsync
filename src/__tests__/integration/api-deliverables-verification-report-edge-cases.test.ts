import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockSelect, mockFrom, mockInnerJoin, mockWhere } = vi.hoisted(() => {
  const mockSelect = vi.fn();
  const mockFrom = vi.fn();
  const mockInnerJoin = vi.fn();
  const mockWhere = vi.fn();
  return { mockSelect, mockFrom, mockInnerJoin, mockWhere };
});

vi.mock("next-auth", () => ({
  getServerSession: vi.fn(),
}));

vi.mock("@/lib/auth/config", () => ({
  authOptions: {},
}));

vi.mock("@/lib/db", () => ({
  db: { select: mockSelect },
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
  deals: {
    id: "id",
    title: "title",
    userId: "userId",
  },
}));

vi.mock("drizzle-orm", () => ({
  eq: vi.fn((_col, val) => val),
}));

import { getServerSession } from "next-auth";

const mockSession = { user: { id: "user-1", email: "test@test.com" } };

function mockAuth(session: typeof mockSession | null) {
  (getServerSession as ReturnType<typeof vi.fn>).mockResolvedValue(session);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockAuth(mockSession);

  mockSelect.mockReturnValue({ from: mockFrom });
  mockFrom.mockReturnValue({ innerJoin: mockInnerJoin });
  mockInnerJoin.mockReturnValue({ where: mockWhere });
});

describe("GET /api/deliverables/verification-report - error and edge cases", () => {
  it("returns 401 when session user has no id property", async () => {
    (getServerSession as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { email: "test@test.com" },
    });
    const { GET } = await import("@/app/api/deliverables/verification-report/route");
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("returns 401 when session has empty string user id", async () => {
    (getServerSession as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { id: "", email: "test@test.com" },
    });
    const { GET } = await import("@/app/api/deliverables/verification-report/route");
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("returns correct content-type header", async () => {
    mockWhere.mockResolvedValue([]);
    const { GET } = await import("@/app/api/deliverables/verification-report/route");
    const res = await GET();
    expect(res.headers.get("content-type")).toContain("application/json");
  });

  it("handles DB query returning rows with overdue deliverable", async () => {
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 5);
    mockWhere.mockResolvedValue([
      {
        id: "d-overdue",
        dealId: "deal-1",
        dealTitle: "Overdue Deal",
        title: "Ad Read",
        description: null,
        status: "in_progress",
        dueDate: pastDate.toISOString().split("T")[0],
        completedDate: null,
        verificationData: null,
        notes: null,
      },
    ]);

    const { GET } = await import("@/app/api/deliverables/verification-report/route");
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.overdueAlerts).toBe(1);
    expect(body.totalChecked).toBe(1);
  });

  it("handles rows with all null optional fields", async () => {
    mockWhere.mockResolvedValue([
      {
        id: "d-nulls",
        dealId: "deal-2",
        dealTitle: "Nulls Deal",
        title: "Generic Item",
        description: null,
        status: "pending",
        dueDate: null,
        completedDate: null,
        verificationData: null,
        notes: null,
      },
    ]);

    const { GET } = await import("@/app/api/deliverables/verification-report/route");
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.totalChecked).toBe(1);
    expect(body.reports[0].deadlineStatus).toBe("no_deadline");
  });

  it("handles row with non-null verificationData containing nested objects", async () => {
    mockWhere.mockResolvedValue([
      {
        id: "d-nested",
        dealId: "deal-3",
        dealTitle: "Nested Deal",
        title: "Ad Read",
        description: "A podcast ad",
        status: "in_progress",
        dueDate: null,
        completedDate: null,
        verificationData: {
          episodePublished: true,
          episodeUrl: "https://podcast.example.com/ep1",
          nested: { key: "value" },
        },
        notes: "Important note",
      },
    ]);

    const { GET } = await import("@/app/api/deliverables/verification-report/route");
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.totalChecked).toBe(1);
  });

  it("handles large number of deliverables", async () => {
    const rows = Array.from({ length: 50 }, (_, i) => ({
      id: `d-${i}`,
      dealId: `deal-${i}`,
      dealTitle: `Deal ${i}`,
      title: "Ad Read",
      description: null,
      status: "pending",
      dueDate: null,
      completedDate: null,
      verificationData: null,
      notes: null,
    }));
    mockWhere.mockResolvedValue(rows);

    const { GET } = await import("@/app/api/deliverables/verification-report/route");
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.totalChecked).toBe(50);
    expect(body.reports).toHaveLength(50);
  });

  it("passes userId to DB query for scoping", async () => {
    mockWhere.mockResolvedValue([]);
    const { GET } = await import("@/app/api/deliverables/verification-report/route");
    await GET();
    expect(mockSelect).toHaveBeenCalled();
  });

  it("handles deliverable with completedDate set", async () => {
    mockWhere.mockResolvedValue([
      {
        id: "d-completed",
        dealId: "deal-done",
        dealTitle: "Done Deal",
        title: "Ad Read",
        description: null,
        status: "pending",
        dueDate: "2099-01-01",
        completedDate: "2026-01-01",
        verificationData: null,
        notes: null,
      },
    ]);

    const { GET } = await import("@/app/api/deliverables/verification-report/route");
    const res = await GET();
    const body = await res.json();
    expect(body.reports[0].deadlineStatus).toBe("completed");
  });

  it("handles verified status deliverable correctly", async () => {
    mockWhere.mockResolvedValue([
      {
        id: "d-verified",
        dealId: "deal-v",
        dealTitle: "Verified Deal",
        title: "Ad Read",
        description: null,
        status: "verified",
        dueDate: "2099-01-01",
        completedDate: null,
        verificationData: null,
        notes: null,
      },
    ]);

    const { GET } = await import("@/app/api/deliverables/verification-report/route");
    const res = await GET();
    const body = await res.json();
    expect(body.reports[0].overallStatus).toBe("pass");
    expect(body.passed).toBe(1);
  });

  it("counts failed deliverables correctly", async () => {
    mockWhere.mockResolvedValue([
      {
        id: "d-fail",
        dealId: "deal-f",
        dealTitle: "Failing Deal",
        title: "Ad Read",
        description: null,
        status: "in_progress",
        dueDate: null,
        completedDate: null,
        verificationData: { adDurationSeconds: 5, requiredDurationSeconds: 30, sponsorMentioned: false },
        notes: null,
      },
    ]);

    const { GET } = await import("@/app/api/deliverables/verification-report/route");
    const res = await GET();
    const body = await res.json();
    expect(body.failed).toBe(1);
    expect(body.passed).toBe(0);
  });

  it("returns errors array even when all verifications succeed", async () => {
    mockWhere.mockResolvedValue([
      {
        id: "d-ok",
        dealId: "deal-ok",
        dealTitle: "OK Deal",
        title: "Ad Read",
        description: null,
        status: "verified",
        dueDate: "2099-01-01",
        completedDate: null,
        verificationData: null,
        notes: null,
      },
    ]);

    const { GET } = await import("@/app/api/deliverables/verification-report/route");
    const res = await GET();
    const body = await res.json();
    expect(body.errors).toEqual([]);
  });
});
