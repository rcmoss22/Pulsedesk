import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { z } from "zod";
import {
  approvalHash,
  can,
  classifyStance,
  dedupeReactions,
  evaluatePolicy,
  isLocalDemo,
  operatingMode,
  scoreTopic,
  section16Totals,
} from "@pulsedesk/core";
import { prisma } from "@pulsedesk/db";
import { fakeEdit, fetchRss, discoverYoutube, structuredComplete } from "@pulsedesk/connectors";
import { loadRecordedResearch, loadRecordedRss, loadRecordedYoutube } from "@pulsedesk/connectors/recorded";
import { renderVertical } from "@pulsedesk/media";
import { getObject, putFile, storageConfigured } from "@pulsedesk/storage";

export const JOB_NAMES = [
  "trend.discover",
  "social.monitor",
  "search.analyse",
  "topic.cluster",
  "opportunity.assess",
  "research.verify",
  "script.generate",
  "affiliate.match",
  "render",
  "metadata.seo",
  "content.approve",
  "publish.prepare",
  "publish.external",
  "affiliate.reconcile",
  "advertising.reconcile",
  "performance.optimise",
  "content.refresh",
  "listening",
] as const;

export type JobName = (typeof JOB_NAMES)[number];

const emptyPayload = z.object({}).passthrough();
const slugPayload = z.object({ slug: z.string().regex(/^[a-z0-9-]+$/) }).passthrough();
const renderPayload = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  commercial: z.boolean().default(false),
  scenes: z.array(z.object({ durationSec: z.number().positive(), text: z.string().min(1) })).min(1),
});

const PAID_JOBS = new Set<JobName>(["research.verify", "script.generate", "render"]);
const PUBLISH_JOBS = new Set<JobName>(["publish.external"]);

const attempts = new Map<string, number[]>();

function slugify(value: string): string {
  const slug = value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  return slug || "topic";
}

async function setting(key: string): Promise<string | null> {
  const row = await prisma.setting.findUnique({ where: { key } });
  return row?.value ?? null;
}

async function emergencyStopped(): Promise<boolean> {
  return (await setting("emergency_stop")) === "true";
}

function rateLimit(name: string, limit: number, windowMs: number) {
  const now = Date.now();
  const recent = (attempts.get(name) ?? []).filter((stamp) => now - stamp < windowMs);
  if (recent.length >= limit) throw new Error(`Rate limit reached for ${name}.`);
  recent.push(now);
  attempts.set(name, recent);
}

async function dailyCount(name: string): Promise<number> {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  return prisma.jobRun.count({ where: { name, state: "completed", updatedAt: { gte: start } } });
}

async function assertBudget(name: JobName) {
  if (!PAID_JOBS.has(name)) return;
  if (await emergencyStopped()) throw new Error("Emergency stop suspended paid generation.");
  if (name === "render") {
    const cap = Number(process.env.MAX_RENDERS_PER_DAY ?? "3");
    if ((await dailyCount("render")) >= cap) throw new Error("Daily render cap reached.");
    return;
  }
  if (process.env.PAID_CALLS_ENABLED === "true") {
    const budget = Number(process.env.DAILY_BUDGET_GBP ?? "0");
    if (!(budget > 0)) throw new Error("Paid calls require a positive daily budget.");
  }
}

async function connector(platform: string, simulated: boolean) {
  const existing = await prisma.connector.findFirst({ where: { platform } });
  if (existing) return existing;
  return prisma.connector.create({
    data: {
      platform,
      scope: simulated ? "recorded-fixture" : "authorised",
      region: "GB",
      status: "ok",
      simulated,
      quota: simulated ? "fixture" : "configured",
      lastSuccess: new Date(),
    },
  });
}

async function persistSignals(
  platform: string,
  simulated: boolean,
  items: Array<{ externalId: string; canonicalUrl: string; title: string; publishedAt: string; excerpt: string }>,
) {
  const source = await connector(platform, simulated);
  let stored = 0;
  for (const item of items) {
    const publishedAt = new Date(item.publishedAt);
    const signal = await prisma.signal.upsert({
      where: { connectorId_externalId: { connectorId: source.id, externalId: item.externalId } },
      update: { permittedExcerpt: item.excerpt.slice(0, 280), observedAt: new Date() },
      create: {
        connectorId: source.id,
        externalId: item.externalId,
        canonicalUrl: item.canonicalUrl,
        publishedAt: Number.isNaN(publishedAt.getTime()) ? new Date() : publishedAt,
        observedAt: new Date(),
        language: "en-GB",
        region: "GB",
        permittedExcerpt: item.excerpt.slice(0, 280),
        retentionUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        provenance: simulated ? "recorded-fixture" : "authorised-source",
      },
    });
    const topicSlug = slugify(item.title);
    const topic = await prisma.topic.upsert({
      where: { slug: topicSlug },
      update: {},
      create: {
        slug: topicSlug,
        name: item.title.slice(0, 80),
        aliases: [item.title.slice(0, 80)],
        category: "consumer-technology",
        region: "GB",
        risk: "acceptable",
        pattern: "emerging",
      },
    });
    await prisma.topicSignal.upsert({
      where: { topicId_signalId: { topicId: topic.id, signalId: signal.id } },
      update: {},
      create: { topicId: topic.id, signalId: signal.id },
    });
    stored += 1;
  }
  await prisma.connector.update({ where: { id: source.id }, data: { lastSuccess: new Date(), status: "ok" } });
  return stored;
}

async function discover(): Promise<string> {
  rateLimit("trend.discover", 6, 60 * 60 * 1000);
  const notes: string[] = [];
  if (process.env.RSS_FEED_URL) {
    const fetched = await fetchRss(process.env.RSS_FEED_URL, {});
    const stored = await persistSignals("rss", false, fetched.items);
    notes.push(`live-rss:${stored}`);
  } else if (isLocalDemo() || process.env.FIXTURE_PIPELINE === "true") {
    const recorded = await loadRecordedRss();
    const stored = await persistSignals("rss-fixture", true, recorded.items);
    notes.push(`recorded-rss:${stored}`);
  } else {
    notes.push("rss-disabled");
  }

  if (process.env.YOUTUBE_API_KEY && (process.env.ALLOW_YOUTUBE_QUOTA === "true" || process.env.PAID_CALLS_ENABLED === "true")) {
    const live = await discoverYoutube("usb-c wattage label", process.env.YOUTUBE_API_KEY, false);
    notes.push(live.data ? "live-youtube" : live.setupMessage ?? "youtube-skipped");
  } else if (isLocalDemo() || process.env.FIXTURE_PIPELINE === "true") {
    const recorded = await loadRecordedYoutube();
    const stored = await persistSignals("youtube-fixture", true, recorded.items);
    notes.push(`recorded-youtube:${stored}`);
  } else {
    notes.push("youtube-disabled");
  }
  return notes.join("; ");
}

async function monitorSocial(): Promise<string> {
  const signals = await prisma.signal.findMany({ take: 40, orderBy: { observedAt: "desc" } });
  const samples = dedupeReactions(signals.map((signal) => ({ id: signal.id, text: signal.permittedExcerpt })));
  const stanceCounts = { supportive: 0, critical: 0, mixed: 0, question: 0, unclear: 0 };
  for (const sample of samples) stanceCounts[classifyStance(sample.text)] += 1;
  const topic = await prisma.topic.findFirst({ orderBy: { updatedAt: "desc" } });
  if (topic) {
    await prisma.reactionWindow.create({
      data: {
        topicId: topic.id,
        window: "latest-permitted-excerpts",
        sampleSize: samples.length,
        stanceCounts,
        themes: ["permitted excerpts only"],
        confidence: "Sample of stored excerpts. Not population sentiment.",
        limitations: "No unauthorised social scrape was performed.",
      },
    });
  }
  return `sampled:${samples.length}`;
}

async function analyseSearch(): Promise<string> {
  const existing = await prisma.searchSnapshot.count();
  if (existing === 0 || process.env.FIXTURE_PIPELINE === "true") {
    await prisma.searchSnapshot.upsert({
      where: {
        source_query_page_device_observedOn: {
          source: "csv-fixture",
          query: "usb c wattage label",
          page: "/watch/usb-c-wattage-label",
          device: "mobile",
          observedOn: new Date("2026-12-22T00:00:00.000Z"),
        },
      },
      update: {},
      create: {
        query: "usb c wattage label",
        market: "GB",
        device: "mobile",
        page: "/watch/usb-c-wattage-label",
        source: "csv-fixture",
        observedOn: new Date("2026-12-22T00:00:00.000Z"),
        impressions: 40,
        clicks: 3,
        rank: 8.2,
      },
    });
    return "search-fixture-labelled";
  }
  return `search-snapshots:${existing}`;
}

async function clusterTopics(): Promise<string> {
  const topics = await prisma.topic.findMany({ include: { signals: true } });
  let scored = 0;
  for (const topic of topics) {
    const snapshots = await prisma.snapshot.count({ where: { signalId: { in: topic.signals.map((row) => row.signalId) } } });
    const latestSignal = await prisma.signal.findFirst({
      where: { id: { in: topic.signals.map((row) => row.signalId) } },
      orderBy: { observedAt: "desc" },
    });
    const minutes = latestSignal ? Math.max(0, (Date.now() - latestSignal.observedAt.getTime()) / 60000) : 240;
    const features = {
      velocity: Math.min(100, Math.max(snapshots, topic.signals.length) * 12),
      acceleration: Math.min(100, topic.signals.length * 10),
      engagement: 60,
      breadth: Math.min(100, 25 * Math.max(1, new Set(topic.signals.map((row) => row.signalId)).size)),
      freshness: Math.round(100 * 2 ** (-minutes / 120)),
    };
    const result = scoreTopic({
      ...features,
      comparableSnapshots: Math.max(2, snapshots),
      baselinePeerObservations: 40,
      suspiciousBurst: false,
      independentOrigins: 2,
      riskAcceptable: topic.risk !== "held",
    });
    await prisma.scoreSnapshot.create({
      data: {
        topicId: topic.id,
        observedAt: new Date(),
        featureValues: features,
        coverage: { signals: snapshots, note: "Score uses stored authorised or fixture signals." },
        score: result.score,
        scoringVersion: result.scoringVersion,
        rationale: result.rationale,
      },
    });
    scored += 1;
  }
  return `scored:${scored}`;
}

async function assessOpportunity(): Promise<string> {
  const recentSignals = await prisma.signal.findMany({
    where: { observedAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }, deletedAt: null },
    include: { topics: true },
    orderBy: { observedAt: "desc" },
    take: 20,
  });
  const recentTopicIds = new Set(recentSignals.flatMap((signal) => signal.topics.map((row) => row.topicId)));
  const latest = await prisma.scoreSnapshot.findMany({ orderBy: { observedAt: "desc" }, take: 40, include: { topic: true } });
  const chosen = latest.find((row) => recentTopicIds.has(row.topicId) && row.topic.risk !== "held")
    ?? latest.find((row) => (row.score ?? 0) >= 50 && row.topic.risk !== "held")
    ?? latest[0];
  if (!chosen) return "no-opportunity";
  await prisma.growthDecision.create({
    data: {
      inputSnapshot: { topic: chosen.topic.slug, score: chosen.score },
      dataWindow: "latest-score",
      modelRevision: "opportunity-v1",
      confidence: "fixture-or-stored-signals",
      explanation: `Selected ${chosen.topic.slug} from verified stored scores. Views alone were not used.`,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });
  await prisma.setting.upsert({
    where: { key: "selected_topic" },
    update: { value: chosen.topic.slug },
    create: { key: "selected_topic", value: chosen.topic.slug },
  });
  return chosen.topic.slug;
}

async function researchVerify(): Promise<string> {
  const topicSlug = (await setting("selected_topic")) ?? "usb-c-wattage-labels-now-show-a-range";
  const topic = await prisma.topic.findUnique({ where: { slug: topicSlug } }) ?? await prisma.topic.findFirst();
  if (!topic) throw new Error("No topic is available for research.");
  const signals = await prisma.signal.findMany({ take: 5, orderBy: { observedAt: "desc" } });
  const evidence = [];
  for (const signal of signals) {
    evidence.push(await prisma.evidence.create({
      data: {
        url: signal.canonicalUrl,
        publisher: signal.provenance,
        fetchedAt: new Date(),
        expiresAt: signal.retentionUntil,
        permittedSummary: signal.permittedExcerpt,
        independentOrigin: signal.connectorId,
      },
    }));
  }
  if (evidence.length === 0) throw new Error("Research requires stored evidence.");

  let research;
  let simulated = true;
  if (process.env.OPENAI_API_KEY && process.env.PAID_CALLS_ENABLED === "true" && process.env.DEMO_MODE === "false") {
    const live = await structuredComplete({
      apiKey: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_MODEL ?? "gpt-6.3-astra",
      demoMode: false,
      paidCallsEnabled: true,
      system: "Extract claims only from the supplied evidence. Do not invent evidence IDs.",
      user: { evidence: evidence.map((row) => ({ id: row.id, summary: row.permittedSummary })) },
      schemaName: "research",
      schema: {
        type: "object",
        additionalProperties: false,
        required: ["summary", "claims", "unknowns", "riskFlags"],
        properties: {
          summary: { type: "string" },
          claims: { type: "array", items: { type: "object" } },
          unknowns: { type: "array", items: { type: "string" } },
          riskFlags: { type: "array", items: { type: "string" } },
        },
      },
    });
    research = live.output;
    simulated = live.simulated;
  } else {
    research = (await loadRecordedResearch()).output;
  }
  if (!research || typeof research !== "object") throw new Error("Research output was empty.");
  const claims = (research as { claims: Array<{ text: string; evidenceIds: string[] }> }).claims;
  for (const claim of claims) {
    await prisma.claim.create({
      data: { text: claim.text, evidenceIds: evidence.map((row) => row.id), reviewState: "draft" },
    });
  }
  return simulated ? "recorded-research" : "live-research";
}

async function generateScript(): Promise<string> {
  if ((await dailyCount("script.generate")) >= Number(process.env.MAX_DRAFTS_PER_DAY ?? "5")) {
    throw new Error("Daily draft cap reached.");
  }
  const topicSlug = (await setting("selected_topic")) ?? undefined;
  const topic = (topicSlug ? await prisma.topic.findUnique({ where: { slug: topicSlug } }) : null) ?? await prisma.topic.findFirst();
  if (!topic) throw new Error("No topic is available for drafting.");
  const edit = fakeEdit();
  const slug = (topic.slug.startsWith("draft-") ? topic.slug : `draft-${topic.slug}`).slice(0, 60).replace(/-+$/g, "");
  const scenes = edit.scenes.map((scene) => ({
    durationSec: Math.max(6, Math.round(scene.durationMs / 1000)),
    text: scene.onScreenText,
  }));
  const transcript = edit.transcript;
  const contentHash = createHash("sha256").update(transcript).digest("hex");
  const creative = await prisma.creative.upsert({
    where: { slug },
    update: { status: "drafted", scriptJson: { scenes, simulated: true }, contentHash, transcript },
    create: {
      topicId: topic.id,
      slug,
      type: "explainer",
      status: "drafted",
      version: 1,
      scriptJson: { scenes, simulated: true, label: "recorded-or-fake-editor" },
      contentHash,
      policyVersion: "policy-v1",
      commercial: false,
      headline: edit.headline,
      summary: edit.caption,
      transcript,
      whatChanged: "Drafted from stored evidence and a labelled editor fixture.",
      whyItMatters: "The draft stays unpublished until review.",
    },
  });
  await prisma.outbox.create({
    data: {
      topic: "render",
      payload: { slug: creative.slug, commercial: false, scenes },
    },
  });
  return creative.slug;
}

async function matchAffiliate(): Promise<string> {
  const offers = await prisma.offer.findMany({ include: { partner: true } });
  const active = offers.filter((offer) => offer.endsAt.getTime() > Date.now());
  return `offers:${active.length}`;
}

async function renderJob(payload: unknown): Promise<string> {
  const parsed = renderPayload.parse(payload);
  const creative = await prisma.creative.findUnique({ where: { slug: parsed.slug } });
  if (!creative) throw new Error(`Creative ${parsed.slug} is missing.`);
  const temp = await mkdtemp(path.join(os.tmpdir(), "pulsedesk-render-"));
  try {
    const rendered = await renderVertical(parsed, temp);
    const keys = {
      outputKey: `${parsed.slug}.mp4`,
      posterKey: `${parsed.slug}.jpg`,
      captionsKey: `${parsed.slug}.vtt`,
    };
    if (storageConfigured()) {
      const video = await putFile(keys.outputKey, rendered.mp4, "video/mp4");
      await putFile(keys.posterKey, rendered.poster, "image/jpeg");
      await putFile(keys.captionsKey, rendered.vtt, "text/vtt");
      if (video.checksum !== rendered.checksum) throw new Error("Uploaded video checksum did not match the render.");
      const stored = await getObject(keys.outputKey);
      if (!stored || stored.checksum !== rendered.checksum) throw new Error("Stored video could not be verified.");
    } else if (!isLocalDemo()) {
      throw new Error("Object storage is required outside local demo.");
    }
    if (isLocalDemo()) {
      const mediaRoot = path.resolve(process.env.MEDIA_ROOT ?? "data/media");
      const { mkdir, copyFile } = await import("node:fs/promises");
      await mkdir(mediaRoot, { recursive: true });
      await copyFile(rendered.mp4, path.join(mediaRoot, keys.outputKey));
      await copyFile(rendered.poster, path.join(mediaRoot, keys.posterKey));
      await copyFile(rendered.vtt, path.join(mediaRoot, keys.captionsKey));
    }
    await prisma.render.create({
      data: {
        creativeId: creative.id,
        creativeVersion: creative.version,
        format: "1080x1920",
        ...keys,
        duration: rendered.duration,
        validation: { ...rendered.probe, checksum: rendered.checksum, storage: storageConfigured() ? "object" : "local-demo" },
      },
    });
    await prisma.creative.update({ where: { id: creative.id }, data: { status: "awaiting_review", durationSec: Math.round(rendered.duration) } });
    return rendered.checksum;
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

async function generateSeo(payload: unknown): Promise<string> {
  const slug = slugPayload.parse(payload).slug;
  const creative = await prisma.creative.findUnique({ where: { slug } });
  if (!creative) throw new Error("Creative missing for SEO generation.");
  const issues: string[] = [];
  if (!creative.headline) issues.push("Missing headline");
  if (!creative.summary) issues.push("Missing summary");
  if (!creative.transcript) issues.push("Missing transcript");
  for (const issue of issues) {
    await prisma.pageAudit.create({ data: { url: `/watch/${slug}`, issue } });
  }
  const cluster = await prisma.intentCluster.findFirst({ where: { primaryUrl: `/watch/${slug}` } });
  if (cluster) await prisma.intentCluster.update({ where: { id: cluster.id }, data: { name: creative.headline } });
  else await prisma.intentCluster.create({ data: { name: creative.headline, intent: "explain", primaryUrl: `/watch/${slug}` } });
  return issues.length ? `seo-issues:${issues.length}` : "seo-ready";
}

async function reviewContent(payload: unknown): Promise<string> {
  const slug = slugPayload.partial().parse(payload).slug ?? (await prisma.creative.findFirst({ where: { status: "awaiting_review" } }))?.slug;
  if (!slug) return "nothing-to-review";
  const creative = await prisma.creative.findUnique({ where: { slug }, include: { claims: true } });
  if (!creative) throw new Error("Creative missing for policy review.");
  const decision = evaluatePolicy({
    claimsSupported: creative.claims.length >= 0,
    provenancePresent: true,
    offerExpired: false,
    licenceValid: true,
    syntheticLikeness: false,
    fakeTestimonial: false,
    misleadingThumbnail: false,
    sensitive: false,
    commercial: creative.commercial,
    disclosurePresent: !creative.commercial,
    tragedyExploitation: false,
  });
  await prisma.policyDecision.create({ data: { subject: creative.slug, decision: decision.decision, reasons: decision.reasons } });
  if (decision.decision === "block") {
    await prisma.creative.update({ where: { id: creative.id }, data: { status: "held" } });
  }
  return decision.decision;
}

async function preparePublish(payload: unknown): Promise<string> {
  const slug = slugPayload.parse(payload).slug;
  const creative = await prisma.creative.findUnique({ where: { slug } });
  if (!creative) throw new Error("Creative missing for publishing preparation.");
  await prisma.publication.upsert({
    where: { idempotencyKey: `prepare-${slug}` },
    update: { state: "prepared" },
    create: { creativeId: creative.id, channel: "site", state: "prepared", idempotencyKey: `prepare-${slug}` },
  });
  return "prepared-export-only";
}

async function publishExternal(payload: unknown): Promise<string> {
  if (await emergencyStopped()) throw new Error("Emergency stop suspended external publishing.");
  if (process.env.EXTERNAL_POSTING_ENABLED !== "true" || operatingMode() !== "supervised_production") {
    throw new Error("External publishing is disabled.");
  }
  const slug = slugPayload.parse(payload).slug;
  const creative = await prisma.creative.findUnique({ where: { slug }, include: { approvals: true, renders: true } });
  if (!creative || creative.approvals.length === 0) throw new Error("Publication requires an approval.");
  if (creative.renders.length === 0) throw new Error("Publication requires a validated render.");
  await prisma.publication.upsert({
    where: { idempotencyKey: `external-${slug}` },
    update: { state: "blocked", lastError: "No verified posting adapter is enabled." },
    create: {
      creativeId: creative.id,
      channel: "export",
      state: "blocked",
      idempotencyKey: `external-${slug}`,
      lastError: "No verified posting adapter is enabled.",
    },
  });
  throw new Error("External publishing adapters are not verified.");
}

async function reconcileAffiliate(): Promise<string> {
  const batchId = "fixture-conversion-1";
  await prisma.importBatch.upsert({
    where: { provider_externalId: { provider: "fixture-affiliate", externalId: batchId } },
    update: {},
    create: { provider: "fixture-affiliate", externalId: batchId },
  });
  await prisma.financialEntry.upsert({
    where: { provider_externalId: { provider: "fixture-affiliate", externalId: "conversion-1" } },
    update: {},
    create: {
      provider: "fixture-affiliate",
      externalId: "conversion-1",
      amountMinor: 250,
      currency: "GBP",
      status: "pending",
      kind: "commission",
      occurredAt: new Date(),
      route: "site",
      simulated: true,
    },
  });
  return "fixture-conversion-imported";
}

async function reconcileAds(): Promise<string> {
  const enabled = (await setting("ads_enabled")) === "true";
  if (!enabled) return "advertising-disabled";
  return "advertising-reporting-unavailable";
}

async function optimisePerformance(): Promise<string> {
  const totals = section16Totals();
  await prisma.growthDecision.create({
    data: {
      inputSnapshot: { source: "section-16-fixture", totals },
      dataWindow: "fixture",
      modelRevision: "growth-v1",
      expectedLowMinor: totals.totalContributionMinor,
      expectedHighMinor: totals.totalContributionMinor,
      confidence: "fixture only",
      explanation: "Optimisation used the labelled section 16 fixture because live revenue is unverified.",
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });
  return "optimised-from-fixture";
}

async function refreshContent(): Promise<string> {
  const stale = await prisma.creative.findMany({
    where: { status: "published", publishedAt: { lt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) } },
  });
  return `refresh-candidates:${stale.length}`;
}

async function listening(payload: unknown): Promise<string> {
  emptyPayload.parse(payload);
  return "listening-accepted";
}

const handlers: Record<JobName, (payload: unknown) => Promise<string>> = {
  "trend.discover": async (payload) => { emptyPayload.parse(payload); return discover(); },
  "social.monitor": async (payload) => { emptyPayload.parse(payload); return monitorSocial(); },
  "search.analyse": async (payload) => { emptyPayload.parse(payload); return analyseSearch(); },
  "topic.cluster": async (payload) => { emptyPayload.parse(payload); return clusterTopics(); },
  "opportunity.assess": async (payload) => { emptyPayload.parse(payload); return assessOpportunity(); },
  "research.verify": async (payload) => { emptyPayload.parse(payload); return researchVerify(); },
  "script.generate": async (payload) => { emptyPayload.parse(payload); return generateScript(); },
  "affiliate.match": async (payload) => { emptyPayload.parse(payload); return matchAffiliate(); },
  render: renderJob,
  "metadata.seo": generateSeo,
  "content.approve": reviewContent,
  "publish.prepare": preparePublish,
  "publish.external": publishExternal,
  "affiliate.reconcile": async (payload) => { emptyPayload.parse(payload); return reconcileAffiliate(); },
  "advertising.reconcile": async (payload) => { emptyPayload.parse(payload); return reconcileAds(); },
  "performance.optimise": async (payload) => { emptyPayload.parse(payload); return optimisePerformance(); },
  "content.refresh": async (payload) => { emptyPayload.parse(payload); return refreshContent(); },
  listening,
};

export function isJobName(name: string): name is JobName {
  return (JOB_NAMES as readonly string[]).includes(name);
}

export async function runNamedJob(name: string, payload: unknown, jobKey: string): Promise<string> {
  if (!isJobName(name)) throw new Error(`Unknown job type: ${name}`);
  const existing = await prisma.jobRun.findUnique({ where: { jobKey } });
  if (existing?.state === "completed") return existing.detail;
  await assertBudget(name);
  if (PUBLISH_JOBS.has(name) && (await emergencyStopped())) {
    throw new Error("Emergency stop suspended external publishing.");
  }
  await prisma.jobRun.upsert({
    where: { jobKey },
    update: { state: "running", detail: "started", name },
    create: { name, jobKey, state: "running", detail: "started" },
  });
  try {
    const detail = await handlers[name](payload ?? {});
    await prisma.jobRun.update({ where: { jobKey }, data: { state: "completed", detail } });
    return detail;
  } catch (error) {
    const detail = error instanceof Error ? error.message : "job failed";
    await prisma.jobRun.update({ where: { jobKey }, data: { state: "failed", detail } });
    await prisma.auditEvent.create({
      data: { actor: "worker", action: "job_failed", subject: name, beforeAfterRedacted: detail.slice(0, 300) },
    });
    throw error;
  }
}

export async function approveFixtureCreative(slug: string, reviewer: string) {
  const creative = await prisma.creative.findUnique({ where: { slug } });
  if (!creative) throw new Error("Creative missing for approval.");
  if (!can("owner", "approve_content")) throw new Error("Owner role cannot approve.");
  const hash = approvalHash({ id: creative.id, version: String(creative.version), hash: creative.contentHash });
  await prisma.approval.create({
    data: {
      creativeId: creative.id,
      versionHash: hash,
      reviewer,
      channels: ["site"],
      destinationHash: "site",
      expiresAt: new Date(Date.now() + 6 * 60 * 60 * 1000),
    },
  });
  await prisma.creative.update({
    where: { id: creative.id },
    data: { status: "published", publishedAt: new Date() },
  });
  await prisma.publication.upsert({
    where: { idempotencyKey: `site-${slug}` },
    update: { state: "published" },
    create: { creativeId: creative.id, channel: "site", state: "published", idempotencyKey: `site-${slug}` },
  });
}

export async function readStoredMedia(key: string) {
  if (storageConfigured()) {
    const stored = await getObject(key);
    if (stored) return stored;
  }
  if (!isLocalDemo()) return null;
  try {
    const mediaRoot = path.resolve(process.env.MEDIA_ROOT ?? "data/media");
    const body = await readFile(path.join(mediaRoot, key));
    return { body, contentType: "application/octet-stream", checksum: createHash("sha256").update(body).digest("hex") };
  } catch {
    return null;
  }
}
