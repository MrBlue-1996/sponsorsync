import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sql } from "drizzle-orm";

export async function GET() {
  const health: Record<string, unknown> = {
    status: "ok",
    service: "SponsorSync",
    timestamp: new Date().toISOString(),
  };

  try {
    await db.execute(sql`SELECT 1`);
    health.database = "connected";
  } catch {
    health.database = "disconnected";
    health.status = "degraded";
    return NextResponse.json(health, { status: 503 });
  }

  return NextResponse.json(health);
}
