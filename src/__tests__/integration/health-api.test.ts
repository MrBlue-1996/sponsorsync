import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db", () => ({
  db: {
    execute: vi.fn(),
  },
}));

import { GET } from "@/app/api/health/route";
import { db } from "@/lib/db";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/health", () => {
  it("returns ok status with service name, timestamp, and connected database", async () => {
    (db.execute as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.status).toBe("ok");
    expect(body.service).toBe("SponsorSync");
    expect(body.timestamp).toBeDefined();
    expect(body.database).toBe("connected");

    const timestamp = new Date(body.timestamp);
    expect(timestamp.getTime()).not.toBeNaN();
  });

  it("returns 503 with degraded status when database is unreachable", async () => {
    (db.execute as ReturnType<typeof vi.fn>).mockRejectedValue(new Error("connection refused"));

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.status).toBe("degraded");
    expect(body.database).toBe("disconnected");
    expect(body.service).toBe("SponsorSync");
    expect(body.timestamp).toBeDefined();
  });
});
