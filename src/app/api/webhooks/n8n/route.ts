import { NextResponse } from "next/server";

/** Webhook n8n — @see docs/API_ROUTES.md */
export async function POST(request: Request) {
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (secret && request.headers.get("x-n8n-secret") !== secret) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  return NextResponse.json({ ok: true, received: true, echo: body });
}

export async function GET() {
  return NextResponse.json({ ok: true, message: "POST JSON aquí para n8n." });
}
