import { isIP } from "node:net";

const BLOCKED_HOSTS = new Set(["localhost", "metadata.google.internal"]);

export type DestinationCheck = { ok: true; href: string; host: string } | { ok: false; reason: string };

function isPrivateAddress(hostname: string): boolean {
  const ipVersion = isIP(hostname);
  if (ipVersion === 4) {
    const parts = hostname.split(".").map(Number);
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b !== undefined && b >= 16 && b <= 31) return true;
    if (a === 100 && b !== undefined && b >= 64 && b <= 127) return true;
  }
  if (ipVersion === 6) {
    const normalised = hostname.toLowerCase();
    if (normalised === "::1" || normalised.startsWith("fc") || normalised.startsWith("fd") || normalised.startsWith("fe80")) {
      return true;
    }
  }
  return false;
}

export function validateDestination(raw: string, allowedHost: string): DestinationCheck {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, reason: "Destination is not a valid URL." };
  }
  if (url.protocol !== "https:") return { ok: false, reason: "Only HTTPS destinations are allowed." };
  if (url.username || url.password) return { ok: false, reason: "Destinations must not include user info." };
  if (url.port && url.port !== "443") return { ok: false, reason: "Only the default HTTPS port is allowed." };
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (BLOCKED_HOSTS.has(host) || host.endsWith(".localhost") || host.endsWith(".local")) {
    return { ok: false, reason: "Private or local hosts are not allowed." };
  }
  if (isPrivateAddress(host)) return { ok: false, reason: "Private or reserved addresses are not allowed." };
  if (host !== allowedHost.toLowerCase()) return { ok: false, reason: "Destination host is not the approved host." };
  return { ok: true, href: url.toString(), host };
}

export function rejectOpenRedirect(requestUrl: string): boolean {
  const url = new URL(requestUrl, "https://pulsedesk.local");
  return url.searchParams.has("url") || url.searchParams.has("target") || url.searchParams.has("next") || url.searchParams.has("redirect");
}
