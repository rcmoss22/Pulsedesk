import { createHash } from "node:crypto";

export function approvalHash(parts: Record<string, string>): string {
  const canonical = Object.keys(parts)
    .sort()
    .map((key) => `${key}=${parts[key]}`)
    .join("&");
  return createHash("sha256").update(canonical).digest("hex");
}

export function approvalStillValid(input: {
  storedHash: string;
  currentHash: string;
  expiresAt: Date;
  now: Date;
  paused: boolean;
}): { ok: true } | { ok: false; status: 409 | 423; reason: string } {
  if (input.paused) return { ok: false, status: 423, reason: "Emergency stop is active." };
  if (input.now.getTime() > input.expiresAt.getTime()) return { ok: false, status: 409, reason: "Approval has expired." };
  if (input.storedHash !== input.currentHash) return { ok: false, status: 409, reason: "Approval no longer matches the current version." };
  return { ok: true };
}
