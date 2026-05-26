import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";

interface ConnectRequestBody {
  apiKey?: string;
  platform?: string;
  [key: string]: unknown;
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: ConnectRequestBody;
  try {
    body = await request.json() as ConnectRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { apiKey: _apiKey, ...safeBody } = body;
  return NextResponse.json({ connected: true, ...safeBody }, { status: 201 });
}
