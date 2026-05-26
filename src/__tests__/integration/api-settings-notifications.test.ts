import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET, PUT } from "@/app/api/settings/notifications/route";

const mocks = vi.hoisted(() => ({
  getServerSession: vi.fn(),
  getNotificationPreferences: vi.fn(),
  upsertNotificationPreferences: vi.fn(),
}));

vi.mock("next-auth", () => ({
  getServerSession: mocks.getServerSession,
}));

vi.mock("@/lib/auth/config", () => ({
  authOptions: {},
}));

vi.mock("@/lib/db/queries/settings", () => ({
  getNotificationPreferences: mocks.getNotificationPreferences,
  upsertNotificationPreferences: mocks.upsertNotificationPreferences,
}));

const mockSession = { user: { id: "user-1", email: "test@test.com", name: "Test User" } };

function mockAuth(session: typeof mockSession | null) {
  mocks.getServerSession.mockResolvedValue(session);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockAuth(mockSession);
});

describe("GET /api/settings/notifications", () => {
  it("returns 401 when not authenticated", async () => {
    mockAuth(null);
    const response = await GET();
    expect(response.status).toBe(401);
    const body = await response.json();
    expect(body.error).toBe("Unauthorized");
  });

  it("returns 401 when session has no user id", async () => {
    mockAuth({ user: {} } as any);
    const response = await GET();
    expect(response.status).toBe(401);
    const body = await response.json();
    expect(body.error).toBe("Unauthorized");
  });

  it("returns notification preferences when found", async () => {
    const prefs = {
      id: "pref-1",
      userId: "user-1",
      deadlineReminders: true,
      paymentReminders: false,
      deliverableUpdates: true,
      reminderDaysBefore: 3,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mocks.getNotificationPreferences.mockResolvedValue(prefs);

    const response = await GET();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.preferences).toEqual(prefs);
  });

  it("returns null preferences when none exist", async () => {
    mocks.getNotificationPreferences.mockResolvedValue(undefined);

    const response = await GET();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.preferences).toBeNull();
  });

  it("calls getNotificationPreferences with session user id", async () => {
    mocks.getNotificationPreferences.mockResolvedValue(null);

    await GET();
    expect(mocks.getNotificationPreferences).toHaveBeenCalledWith("user-1");
  });

  it("returns JSON content type", async () => {
    mocks.getNotificationPreferences.mockResolvedValue(null);

    const response = await GET();
    expect(response.headers.get("content-type")).toContain("application/json");
  });

  it("returns 401 error as JSON with error property", async () => {
    mockAuth(null);
    const response = await GET();
    const body = await response.json();
    expect(body).toHaveProperty("error");
  });
});

describe("PUT /api/settings/notifications", () => {
  it("returns 401 when not authenticated", async () => {
    mockAuth(null);
    const request = new Request("http://localhost:3000/api/settings/notifications", {
      method: "PUT",
      body: JSON.stringify({ deadlineReminders: true }),
      headers: { "Content-Type": "application/json" },
    });
    const response = await PUT(request);
    expect(response.status).toBe(401);
    const body = await response.json();
    expect(body.error).toBe("Unauthorized");
  });

  it("returns 401 when session has no user id", async () => {
    mockAuth({ user: {} } as any);
    const request = new Request("http://localhost:3000/api/settings/notifications", {
      method: "PUT",
      body: JSON.stringify({ deadlineReminders: true }),
      headers: { "Content-Type": "application/json" },
    });
    const response = await PUT(request);
    expect(response.status).toBe(401);
  });

  it("updates deadline reminders preference", async () => {
    const updatedPrefs = {
      id: "pref-1",
      userId: "user-1",
      deadlineReminders: true,
      paymentReminders: false,
      deliverableUpdates: false,
      reminderDaysBefore: 3,
    };
    mocks.upsertNotificationPreferences.mockResolvedValue(updatedPrefs);

    const request = new Request("http://localhost:3000/api/settings/notifications", {
      method: "PUT",
      body: JSON.stringify({ deadlineReminders: true }),
      headers: { "Content-Type": "application/json" },
    });

    const response = await PUT(request);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.preferences).toEqual(updatedPrefs);
    expect(mocks.upsertNotificationPreferences).toHaveBeenCalledWith("user-1", {
      deadlineReminders: true,
    });
  });

  it("updates all preference fields", async () => {
    const data = {
      deadlineReminders: true,
      paymentReminders: true,
      deliverableUpdates: true,
      reminderDaysBefore: 7,
    };
    const updatedPrefs = { id: "pref-1", userId: "user-1", ...data };
    mocks.upsertNotificationPreferences.mockResolvedValue(updatedPrefs);

    const request = new Request("http://localhost:3000/api/settings/notifications", {
      method: "PUT",
      body: JSON.stringify(data),
      headers: { "Content-Type": "application/json" },
    });

    const response = await PUT(request);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.preferences.deadlineReminders).toBe(true);
    expect(body.preferences.paymentReminders).toBe(true);
    expect(body.preferences.deliverableUpdates).toBe(true);
    expect(body.preferences.reminderDaysBefore).toBe(7);
    expect(mocks.upsertNotificationPreferences).toHaveBeenCalledWith("user-1", data);
  });

  it("updates reminder days only", async () => {
    const updatedPrefs = {
      id: "pref-1",
      userId: "user-1",
      deadlineReminders: false,
      paymentReminders: false,
      deliverableUpdates: false,
      reminderDaysBefore: 5,
    };
    mocks.upsertNotificationPreferences.mockResolvedValue(updatedPrefs);

    const request = new Request("http://localhost:3000/api/settings/notifications", {
      method: "PUT",
      body: JSON.stringify({ reminderDaysBefore: 5 }),
      headers: { "Content-Type": "application/json" },
    });

    const response = await PUT(request);
    expect(response.status).toBe(200);
    expect(mocks.upsertNotificationPreferences).toHaveBeenCalledWith("user-1", {
      reminderDaysBefore: 5,
    });
  });

  it("returns 400 when request body is not valid JSON", async () => {
    const request = new Request("http://localhost:3000/api/settings/notifications", {
      method: "PUT",
      body: "not valid json{{{",
      headers: { "Content-Type": "application/json" },
    });

    const response = await PUT(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("Invalid JSON body");
  });

  it("returns 400 when request body is empty string", async () => {
    const request = new Request("http://localhost:3000/api/settings/notifications", {
      method: "PUT",
      body: "",
      headers: { "Content-Type": "application/json" },
    });

    const response = await PUT(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("Invalid JSON body");
  });

  it("returns 400 for truncated JSON", async () => {
    const request = new Request("http://localhost:3000/api/settings/notifications", {
      method: "PUT",
      body: '{"deadlineReminders": true',
      headers: { "Content-Type": "application/json" },
    });

    const response = await PUT(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("Invalid JSON body");
  });

  it("returns 400 for JSON with syntax errors", async () => {
    const request = new Request("http://localhost:3000/api/settings/notifications", {
      method: "PUT",
      body: '{deadlineReminders: true}',
      headers: { "Content-Type": "application/json" },
    });

    const response = await PUT(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("Invalid JSON body");
  });

  it("returns JSON content type for invalid JSON error", async () => {
    const request = new Request("http://localhost:3000/api/settings/notifications", {
      method: "PUT",
      body: "invalid",
      headers: { "Content-Type": "application/json" },
    });

    const response = await PUT(request);
    expect(response.headers.get("content-type")).toContain("application/json");
  });

  it("handles empty JSON object body", async () => {
    const updatedPrefs = {
      id: "pref-1",
      userId: "user-1",
      deadlineReminders: false,
      paymentReminders: false,
    };
    mocks.upsertNotificationPreferences.mockResolvedValue(updatedPrefs);

    const request = new Request("http://localhost:3000/api/settings/notifications", {
      method: "PUT",
      body: JSON.stringify({}),
      headers: { "Content-Type": "application/json" },
    });

    const response = await PUT(request);
    expect(response.status).toBe(200);
    expect(mocks.upsertNotificationPreferences).toHaveBeenCalledWith("user-1", {});
  });

  it("returns JSON content type on successful update", async () => {
    mocks.upsertNotificationPreferences.mockResolvedValue({ id: "pref-1" });

    const request = new Request("http://localhost:3000/api/settings/notifications", {
      method: "PUT",
      body: JSON.stringify({ deadlineReminders: true }),
      headers: { "Content-Type": "application/json" },
    });

    const response = await PUT(request);
    expect(response.headers.get("content-type")).toContain("application/json");
  });

  it("disables all notification types", async () => {
    const data = {
      deadlineReminders: false,
      paymentReminders: false,
      deliverableUpdates: false,
    };
    const updatedPrefs = { id: "pref-1", userId: "user-1", ...data };
    mocks.upsertNotificationPreferences.mockResolvedValue(updatedPrefs);

    const request = new Request("http://localhost:3000/api/settings/notifications", {
      method: "PUT",
      body: JSON.stringify(data),
      headers: { "Content-Type": "application/json" },
    });

    const response = await PUT(request);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.preferences.deadlineReminders).toBe(false);
    expect(body.preferences.paymentReminders).toBe(false);
    expect(body.preferences.deliverableUpdates).toBe(false);
  });

  it("sets reminderDaysBefore to boundary value 1", async () => {
    const updatedPrefs = { id: "pref-1", userId: "user-1", reminderDaysBefore: 1 };
    mocks.upsertNotificationPreferences.mockResolvedValue(updatedPrefs);

    const request = new Request("http://localhost:3000/api/settings/notifications", {
      method: "PUT",
      body: JSON.stringify({ reminderDaysBefore: 1 }),
      headers: { "Content-Type": "application/json" },
    });

    const response = await PUT(request);
    expect(response.status).toBe(200);
    expect(mocks.upsertNotificationPreferences).toHaveBeenCalledWith("user-1", {
      reminderDaysBefore: 1,
    });
  });

  it("sets reminderDaysBefore to boundary value 0", async () => {
    const updatedPrefs = { id: "pref-1", userId: "user-1", reminderDaysBefore: 0 };
    mocks.upsertNotificationPreferences.mockResolvedValue(updatedPrefs);

    const request = new Request("http://localhost:3000/api/settings/notifications", {
      method: "PUT",
      body: JSON.stringify({ reminderDaysBefore: 0 }),
      headers: { "Content-Type": "application/json" },
    });

    const response = await PUT(request);
    expect(response.status).toBe(200);
    expect(mocks.upsertNotificationPreferences).toHaveBeenCalledWith("user-1", {
      reminderDaysBefore: 0,
    });
  });
});
