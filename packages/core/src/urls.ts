const TOKEN = /^[a-z0-9_]{1,40}$/;

export type CampaignParams = {
  source: string;
  medium: string;
  campaign: string;
  content?: string;
};

export function buildOwnedUrl(origin: string, path: string, params: CampaignParams): string {
  for (const value of [params.source, params.medium, params.campaign, params.content].filter(Boolean) as string[]) {
    if (!TOKEN.test(value)) throw new Error("Campaign tokens must be short, lowercase and non-personal.");
  }
  const url = new URL(path, origin);
  url.searchParams.set("utm_source", params.source);
  url.searchParams.set("utm_medium", params.medium);
  url.searchParams.set("utm_campaign", params.campaign);
  if (params.content) url.searchParams.set("utm_content", params.content);
  return url.toString();
}

export function canonicalPath(pathname: string): string {
  const url = new URL(pathname, "https://pulsedesk.local");
  return url.pathname.replace(/\/$/, "") || "/";
}

export function preserveSignedUrl(original: string, extra: Record<string, string>): string {
  const url = new URL(original);
  if ([...url.searchParams.keys()].some((key) => key.toLowerCase().includes("sig") || key === "signature")) {
    return url.toString();
  }
  for (const [key, value] of Object.entries(extra)) url.searchParams.set(key, value);
  return url.toString();
}
