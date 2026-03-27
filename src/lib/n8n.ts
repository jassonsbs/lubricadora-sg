export async function sendN8nEvent(payload: Record<string, unknown>): Promise<boolean> {
  const url = process.env.N8N_INBOUND_WEBHOOK_URL;
  if (!url) return false;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source: "lubricadora-sg", ...payload }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
