import { createHmac, timingSafeEqual } from "node:crypto";

export function signPayload(secret: string, timestamp: string, body: string): string {
  return createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
}

export function verifyWebhook(input: {
  secret: string;
  timestamp: string;
  body: string;
  signature: string;
  nowMs: number;
  seen: Set<string>;
  replayId: string;
}): { ok: true } | { ok: false; reason: string } {
  const ts = Number(input.timestamp);
  if (!Number.isFinite(ts) || Math.abs(input.nowMs - ts) > 5 * 60 * 1000) {
    return { ok: false, reason: "Timestamp is outside the replay window." };
  }
  const expected = signPayload(input.secret, input.timestamp, input.body);
  const a = Buffer.from(expected);
  const b = Buffer.from(input.signature);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false, reason: "Signature mismatch." };
  if (input.seen.has(input.replayId)) return { ok: false, reason: "Duplicate delivery." };
  input.seen.add(input.replayId);
  return { ok: true };
}

export function orderEvents<T extends { occurredAt: string; id: string }>(events: T[]): T[] {
  return [...events].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt) || a.id.localeCompare(b.id));
}
