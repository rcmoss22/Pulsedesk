import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { researcherSchema } from "@pulsedesk/core";
import { parseFeed } from "./index";

const fixtureRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../fixtures");

export async function loadRecordedRss(filePath = path.join(fixtureRoot, "rss.xml")) {
  const xml = await readFile(filePath, "utf8");
  return { xml, items: parseFeed(xml), simulated: true as const, label: "recorded-rss-fixture" };
}

export async function loadRecordedYoutube(filePath = path.join(fixtureRoot, "youtube-search.json")) {
  const body = JSON.parse(await readFile(filePath, "utf8")) as {
    items?: Array<{ id?: { videoId?: string }; snippet?: { title?: string; publishedAt?: string; channelTitle?: string } }>;
  };
  const items = (body.items ?? []).flatMap((item) => {
    const videoId = item.id?.videoId;
    const title = item.snippet?.title;
    if (!videoId || !title) return [];
    return [{
      externalId: videoId,
      canonicalUrl: `https://www.youtube.com/watch?v=${videoId}`,
      title,
      publishedAt: item.snippet?.publishedAt ?? new Date(0).toISOString(),
      excerpt: `${title}. Recorded YouTube fixture. Not a live discovery result.`,
    }];
  });
  return { items, simulated: true as const, label: "recorded-youtube-fixture" };
}

export async function loadRecordedResearch(filePath = path.join(fixtureRoot, "openai-research.json")) {
  const parsed = researcherSchema.parse(JSON.parse(await readFile(filePath, "utf8")));
  return { output: parsed, simulated: true as const, label: "recorded-openai-fixture" };
}
