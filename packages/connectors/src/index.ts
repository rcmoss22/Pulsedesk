import { editorSchema, researcherSchema } from "@pulsedesk/core";
import { z } from "zod";

export const ALLOWED_OPENAI_MODELS = new Set([
  "gpt-6.3-astra",
  "gpt-6.2-sol",
  "gpt-6.1-terra",
  "gpt-6-luna",
  "gpt-4o-mini",
  "gpt-4o-2024-08-06",
]);

export type Capability = "supported" | "unsupported";

export type AdapterResult<T> = {
  capability: Capability;
  permissionsRequired: string[];
  sourceTimestamp: string | null;
  quota: string;
  data: T | null;
  simulated: boolean;
  setupMessage: string | null;
};

export const rssItemSchema = z.object({
  externalId: z.string(),
  canonicalUrl: z.string().url(),
  title: z.string(),
  publishedAt: z.string(),
  excerpt: z.string(),
});

export function parseFeed(xml: string) {
  const items: Array<z.infer<typeof rssItemSchema>> = [];
  const blocks = xml.split(/<item[\s>]|<entry[\s>]/i).slice(1);
  for (const block of blocks) {
    const title = textOf(block, "title");
    const link = attrOf(block, "link", "href") || textOf(block, "link") || textOf(block, "guid") || textOf(block, "id");
    const published = textOf(block, "pubDate") || textOf(block, "updated") || textOf(block, "published");
    const excerpt = (textOf(block, "description") || textOf(block, "summary") || title).replace(/<[^>]+>/g, "").slice(0, 280);
    if (!title || !link) continue;
    const parsed = rssItemSchema.safeParse({
      externalId: link,
      canonicalUrl: link,
      title,
      publishedAt: published || new Date(0).toISOString(),
      excerpt,
    });
    if (parsed.success) items.push(parsed.data);
  }
  return items;
}

function textOf(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return match?.[1]?.replace(/<!\[CDATA\[|\]\]>/g, "").trim() ?? "";
}

function attrOf(block: string, tag: string, attr: string): string {
  const match = block.match(new RegExp(`<${tag}[^>]*${attr}="([^"]+)"`, "i"));
  return match?.[1] ?? "";
}

const BLOCKED_FEED_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1", "metadata.google.internal"]);

export function assertAuthorisedFeedUrl(raw: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error("Feed URL is not a valid URL.");
  }
  if (parsed.protocol !== "https:") throw new Error("Authorised feeds must use HTTPS.");
  if (parsed.username || parsed.password) throw new Error("Feed URLs must not contain credentials.");
  const host = parsed.hostname.toLowerCase();
  if (BLOCKED_FEED_HOSTS.has(host) || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("Feed host is not allowed.");
  }
  if (/^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(host)) {
    throw new Error("Private feed hosts are not allowed.");
  }
  return parsed;
}

export async function fetchRss(url: string, cache: { etag?: string; lastModified?: string }) {
  assertAuthorisedFeedUrl(url);
  const headers: Record<string, string> = { accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" };
  if (cache.etag) headers["if-none-match"] = cache.etag;
  if (cache.lastModified) headers["if-modified-since"] = cache.lastModified;
  const response = await fetch(url, { headers, redirect: "manual" });
  if (response.status === 304) return { notModified: true as const, items: [], etag: cache.etag, lastModified: cache.lastModified };
  if (!response.ok) throw new Error(`Feed request failed with ${response.status}`);
  const xml = await response.text();
  return {
    notModified: false as const,
    items: parseFeed(xml),
    etag: response.headers.get("etag") ?? undefined,
    lastModified: response.headers.get("last-modified") ?? undefined,
  };
}

export async function discoverYoutube(query: string, apiKey: string | undefined, demoMode: boolean): Promise<AdapterResult<unknown>> {
  if (!apiKey) {
    return {
      capability: "unsupported",
      permissionsRequired: ["YouTube Data API key"],
      sourceTimestamp: null,
      quota: "unknown",
      data: null,
      simulated: false,
      setupMessage: demoMode
        ? "YouTube public discovery is not live. Demo topics come from simulated sources."
        : "YouTube discovery is disabled because YOUTUBE_API_KEY is missing.",
    };
  }
  if (process.env.PAID_CALLS_ENABLED !== "true" && process.env.ALLOW_YOUTUBE_QUOTA !== "true") {
    return {
      capability: "supported",
      permissionsRequired: ["YouTube Data API key"],
      sourceTimestamp: null,
      quota: "not-called",
      data: null,
      simulated: false,
      setupMessage: "YouTube discovery is configured but not called until the owner enables quota use.",
    };
  }
  const url = new URL("https://youtube.googleapis.com/youtube/v3/search");
  url.searchParams.set("part", "snippet");
  url.searchParams.set("type", "video");
  url.searchParams.set("q", query);
  url.searchParams.set("maxResults", "5");
  url.searchParams.set("safeSearch", "strict");
  url.searchParams.set("key", apiKey);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`YouTube search failed with ${response.status}`);
  return {
    capability: "supported",
    permissionsRequired: ["YouTube Data API key"],
    sourceTimestamp: new Date().toISOString(),
    quota: "search.list",
    data: await response.json(),
    simulated: false,
    setupMessage: null,
  };
}

export async function structuredComplete(input: {
  apiKey: string | undefined;
  model: string;
  demoMode: boolean;
  paidCallsEnabled: boolean;
  system: string;
  user: unknown;
  schemaName: string;
  schema: Record<string, unknown>;
}) {
  if (input.demoMode || !input.apiKey || !input.paidCallsEnabled) {
    return {
      simulated: true,
      setupMessage: input.demoMode
        ? "Fake AI is active. No model call was made."
        : "Structured AI is disabled because the key is missing or paid calls are off.",
      output: null,
    };
  }
  if (!ALLOWED_OPENAI_MODELS.has(input.model)) {
    throw new Error(`OPENAI_MODEL ${input.model} is not on the verified allowlist.`);
  }
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      authorization: `Bearer ${input.apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: input.model,
      messages: [
        { role: "system", content: input.system },
        { role: "user", content: JSON.stringify(input.user) },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: input.schemaName, strict: true, schema: input.schema },
      },
    }),
  });
  if (!response.ok) throw new Error(`OpenAI request failed with ${response.status}`);
  const body = (await response.json()) as { choices?: Array<{ message?: { content?: string; refusal?: string } }> };
  const content = body.choices?.[0]?.message?.content;
  if (!content) throw new Error(body.choices?.[0]?.message?.refusal || "Model returned no content.");
  return { simulated: false, setupMessage: null, output: JSON.parse(content) as unknown };
}

export function fakeResearch(evidenceIds: string[]) {
  return researcherSchema.parse({
    summary: "The supplied notes describe a labelling change and leave test conditions uncertain.",
    claims: [
      {
        text: "The fictional briefing says new USB-C labels show a wattage range rather than a single headline figure.",
        evidenceIds,
        confidence: 0.7,
        conflicts: [],
      },
    ],
    unknowns: ["Independent lab measurements are not in the supplied evidence."],
    riskFlags: [],
  });
}

export function fakeEdit() {
  return editorSchema.parse({
    headline: "What the new USB-C wattage label actually tells you",
    hook: "A wattage range is easier to misuse than a single number.",
    scenes: [
      {
        durationMs: 7000,
        narration: "USB-C labels now show a wattage range.",
        onScreenText: "USB-C labels now show a wattage range",
        visualBrief: "Original caption card",
        claimIds: ["claim-usb"],
      },
    ],
    caption: "What a USB-C wattage range means before you buy a charger.",
    transcript: "USB-C labels now show a wattage range. Check the charger and the cable together.",
    ctaType: "watch",
    disclosure: "Original explainer. Not a paid placement.",
    sourceIds: ["ev-usb-1"],
  });
}

export const connectorMatrix = [
  { platform: "YouTube", discovery: "API key, public search.list", analytics: "OAuth, not integrated", posting: "OAuth upload, not integrated", status: "adapter present, untested live" },
  { platform: "RSS/Atom", discovery: "Owner-approved feed URL", analytics: "unsupported", posting: "unsupported", status: "adapter present, no feed configured" },
  { platform: "Reddit", discovery: "not integrated", analytics: "not integrated", posting: "not integrated", status: "unsupported" },
  { platform: "X", discovery: "not integrated", analytics: "not integrated", posting: "not integrated", status: "unsupported" },
  { platform: "TikTok", discovery: "not integrated", analytics: "not integrated", posting: "export only", status: "unsupported" },
  { platform: "Instagram", discovery: "not integrated", analytics: "not integrated", posting: "export only", status: "unsupported" },
  { platform: "Facebook", discovery: "not integrated", analytics: "not integrated", posting: "export only", status: "unsupported" },
  { platform: "Threads", discovery: "not integrated", analytics: "not integrated", posting: "export only", status: "unsupported" },
  { platform: "Bluesky", discovery: "not integrated", analytics: "not integrated", posting: "not integrated", status: "unsupported" },
  { platform: "Pinterest", discovery: "not integrated", analytics: "not integrated", posting: "export only", status: "unsupported" },
  { platform: "LinkedIn", discovery: "not integrated", analytics: "not integrated", posting: "not integrated", status: "unsupported" },
  { platform: "Google Trends", discovery: "not integrated", analytics: "unsupported", posting: "unsupported", status: "unverified" },
  { platform: "Licensed listening", discovery: "signed webhook schema only", analytics: "unsupported", posting: "unsupported", status: "webhook verifier present" },
];
