import { createHash, randomBytes, scryptSync } from "node:crypto";
import { mkdir, copyFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "../packages/db/src/index.ts";
import { scoreTopic, approvalHash, section16Totals } from "../packages/core/src/index.ts";
import { renderVertical } from "../packages/media/src/index.ts";
import { PutObjectCommand, CreateBucketCommand, HeadBucketCommand, S3Client } from "@aws-sdk/client-s3";
import { readFile } from "node:fs/promises";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 32).toString("hex")}`;
}

const mediaRoot = path.resolve(process.cwd(), "data/media");

async function storeObject(key: string, file: string, contentType: string) {
  const endpoint = process.env.S3_ENDPOINT;
  if (!endpoint) return;
  try {
    await storeObjectOrThrow(key, file, contentType);
  } catch (error) {
    if (process.env.DEMO_MODE === "false") throw error;
    console.warn(`Local demo kept ${key} on disk because object storage upload failed.`);
  }
}

async function storeObjectOrThrow(key: string, file: string, contentType: string) {
  const endpoint = process.env.S3_ENDPOINT;
  if (!endpoint) return;
  const client = new S3Client({
    region: process.env.S3_REGION ?? "us-east-1",
    endpoint,
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY ?? "",
      secretAccessKey: process.env.S3_SECRET_KEY ?? "",
    },
  });
  const bucket = process.env.S3_BUCKET ?? "pulsedesk";
  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
  } catch {
    await client.send(new CreateBucketCommand({ Bucket: bucket }));
  }
  await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: await readFile(file), ContentType: contentType }));
}

async function main() {
  if (process.env.DEMO_MODE === "false" || (process.env.PULSEDESK_MODE && process.env.PULSEDESK_MODE !== "local_demo")) {
    throw new Error("Demo seeding is refused outside local demo mode.");
  }
  await mkdir(mediaRoot, { recursive: true });
  await prisma.creativeClaim.deleteMany();
  await prisma.creativeAsset.deleteMany();
  await prisma.render.deleteMany();
  await prisma.approval.deleteMany();
  await prisma.publication.deleteMany();
  await prisma.correction.deleteMany();
  await prisma.creative.deleteMany();
  await prisma.claim.deleteMany();
  await prisma.asset.deleteMany();
  await prisma.topicSignal.deleteMany();
  await prisma.snapshot.deleteMany();
  await prisma.signal.deleteMany();
  await prisma.scoreSnapshot.deleteMany();
  await prisma.reactionWindow.deleteMany();
  await prisma.topic.deleteMany();
  await prisma.connector.deleteMany();
  await prisma.link.deleteMany();
  await prisma.offer.deleteMany();
  await prisma.partner.deleteMany();
  await prisma.financialEntry.deleteMany();
  await prisma.event.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
  await prisma.auditEvent.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.evidence.deleteMany();
  await prisma.jobRun.deleteMany();
  await prisma.outbox.deleteMany();
  await prisma.policyDecision.deleteMany();
  await prisma.placement.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.channelProfile.deleteMany();
  await prisma.consentPolicyVersion.deleteMany();
  await prisma.experiment.deleteMany();
  await prisma.growthDecision.deleteMany();
  await prisma.searchSnapshot.deleteMany();
  await prisma.intentCluster.deleteMany();
  await prisma.pageAudit.deleteMany();
  await prisma.importBatch.deleteMany();
  await prisma.costReservation.deleteMany();
  await prisma.takedown.deleteMany();
  await prisma.offerSnapshot.deleteMany();

  const owner = await prisma.user.create({ data: { email: "owner@pulsedesk.local", passwordHash: hashPassword(process.env.DEMO_OWNER_PASSWORD ?? "demo-owner-local"), role: "owner" } });
  await prisma.user.create({ data: { email: "editor@pulsedesk.local", passwordHash: hashPassword(process.env.DEMO_EDITOR_PASSWORD ?? "demo-editor-local"), role: "editor" } });
  await prisma.user.create({ data: { email: "analyst@pulsedesk.local", passwordHash: hashPassword(process.env.DEMO_ANALYST_PASSWORD ?? "demo-analyst-local"), role: "analyst" } });

  const sources = [
    { platform: "Northline Tech Notes", scope: "simulated-rss", status: "ok" },
    { platform: "Harbour Forum sample", scope: "simulated-social", status: "ok" },
    { platform: "Counter and Cord catalogue", scope: "simulated-merchant", status: "stale" },
  ];
  const connectors = [];
  for (const source of sources) {
    connectors.push(await prisma.connector.create({
      data: {
        platform: source.platform,
        scope: source.scope,
        region: "GB",
        status: source.status,
        lastSuccess: new Date("2026-12-29T11:40:00.000Z"),
        simulated: true,
        quota: "demo",
      },
    }));
  }

  const topics = [
    { slug: "usb-c-wattage", name: "USB-C wattage labels", category: "consumer-technology", risk: "acceptable", pattern: "accelerating", features: { velocity: 90, acceleration: 80, engagement: 70, breadth: 50, freshness: 100 } },
    { slug: "kettle-hold", name: "Kettle hold temperature", category: "home-lifestyle", risk: "acceptable", pattern: "accelerating", features: { velocity: 78, acceleration: 70, engagement: 66, breadth: 50, freshness: 92 } },
    { slug: "thermostat-evenings", name: "Thermostat evening schedules", category: "home-lifestyle", risk: "acceptable", pattern: "declining", features: { velocity: 32, acceleration: 20, engagement: 40, breadth: 25, freshness: 55 } },
    { slug: "battery-swelling", name: "Unverified battery swelling reports", category: "consumer-technology", risk: "held", pattern: "risky", features: { velocity: 84, acceleration: 77, engagement: 60, breadth: 25, freshness: 88 } },
  ];

  for (const [index, topicSeed] of topics.entries()) {
    const topic = await prisma.topic.create({
      data: { slug: topicSeed.slug, name: topicSeed.name, aliases: [topicSeed.name], category: topicSeed.category, region: "GB", risk: topicSeed.risk, pattern: topicSeed.pattern },
    });
    const connector = connectors[index % connectors.length]!;
    for (let snap = 0; snap < 8; snap += 1) {
      const signal = await prisma.signal.create({
        data: {
          connectorId: connector.id,
          externalId: `${topicSeed.slug}-${snap}`,
          canonicalUrl: `https://fixtures.pulsedesk.local/${topicSeed.slug}/${snap}`,
          publishedAt: new Date(Date.UTC(2026, 11, 22 + Math.min(snap, 6), 9)),
          observedAt: new Date(Date.UTC(2026, 11, 29, 8, snap)),
          language: "en-GB",
          region: "GB",
          permittedExcerpt: `Simulated excerpt ${snap} for ${topicSeed.name}.`,
          retentionUntil: new Date("2027-01-28T00:00:00.000Z"),
          provenance: "synthetic-demo",
        },
      });
      await prisma.topicSignal.create({ data: { topicId: topic.id, signalId: signal.id } });
      const rising = topicSeed.pattern === "declining" ? 80 - snap * 6 : 10 + snap * (topicSeed.pattern === "risky" ? 9 : 12);
      await prisma.snapshot.create({
        data: { signalId: signal.id, bucket: new Date(Date.UTC(2026, 11, 29, 6, snap * 15)), views: rising, likes: snap === 3 ? null : rising, comments: Math.max(0, rising - 4), shares: null, mentions: rising, samplingMethod: "synthetic-cumulative" },
      });
    }
    const scored = scoreTopic({
      ...topicSeed.features,
      comparableSnapshots: 8,
      baselinePeerObservations: 40,
      suspiciousBurst: false,
      independentOrigins: topicSeed.risk === "held" ? 1 : 2,
      riskAcceptable: topicSeed.risk !== "held",
    });
    await prisma.scoreSnapshot.create({
      data: {
        topicId: topic.id,
        observedAt: new Date("2026-12-29T12:00:00.000Z"),
        featureValues: topicSeed.features,
        coverage: { sources: 2, note: "Simulated coverage, not global traffic." },
        score: scored.score,
        scoringVersion: scored.scoringVersion,
        rationale: scored.rationale,
      },
    });
    await prisma.reactionWindow.create({
      data: {
        topicId: topic.id,
        window: "15m-vs-60m",
        sampleSize: topicSeed.slug === "battery-swelling" ? 12 : 36,
        stanceCounts: { supportive: 10, critical: 8, mixed: 4, question: 9, unclear: 5 },
        themes: ["label wording", "cable compatibility"],
        confidence: "Sample only. Not population sentiment.",
        limitations: "Simulated permitted excerpts. Handles were not stored.",
      },
    });
  }

  const evidence = await prisma.evidence.create({
    data: {
      url: "https://fixtures.pulsedesk.local/usb-c/briefing",
      publisher: "Northline Tech Notes",
      fetchedAt: new Date("2026-12-29T09:00:00.000Z"),
      expiresAt: new Date("2027-01-29T00:00:00.000Z"),
      permittedSummary: "Fictional briefing: new USB-C labels show a wattage range.",
      independentOrigin: "northline",
    },
  });
  const usbClaim = await prisma.claim.create({ data: { text: "The fictional briefing says new USB-C labels show a wattage range rather than one headline figure.", evidenceIds: [evidence.id], reviewState: "approved" } });
  const kettleClaim = await prisma.claim.create({ data: { text: "The fictional offer describes a kettle hold-temperature function. No live stock check was made.", evidenceIds: [evidence.id], reviewState: "approved" } });

  const stories = [
    {
      slug: "usb-c-wattage-label",
      topic: "usb-c-wattage",
      commercial: false,
      status: "published",
      headline: "What the new USB-C wattage label actually tells you",
      summary: "A wattage range is useful only if the charger, cable and device can use it.",
      transcript: "USB-C labels now show a wattage range. Check the charger and the cable together. A single headline number is not the whole story.",
      whatChanged: "The fictional briefing replaces one headline wattage with a range.",
      whyItMatters: "A range changes what you should compare before buying a charger.",
      claimId: usbClaim.id,
      scenes: [
        { durationSec: 8, text: "USB-C labels now show a wattage range" },
        { durationSec: 8, text: "Check the charger and the cable together" },
        { durationSec: 8, text: "A single number is not the whole story" },
      ],
    },
    {
      slug: "kettle-hold-temperature",
      topic: "kettle-hold",
      commercial: true,
      status: "published",
      headline: "A labelled look at a kettle that holds temperature",
      summary: "A commercial demonstration of a hold-temperature kettle, with the merchant host shown before any click.",
      transcript: "This labelled demonstration shows a kettle that can hold a set temperature. It is not a lab test.",
      whatChanged: "The fictional offer adds a hold function to a countertop kettle.",
      whyItMatters: "Hold temperature is useful only if you actually leave water waiting.",
      claimId: kettleClaim.id,
      scenes: [
        { durationSec: 6, text: "Ad labelled kettle demonstration" },
        { durationSec: 8, text: "Hold temperature is the only claim here" },
        { durationSec: 6, text: "Merchant host is shop.example" },
      ],
    },
    {
      slug: "thermostat-evening-schedule",
      topic: "thermostat-evenings",
      commercial: false,
      status: "published",
      headline: "Why an evening thermostat schedule can drift",
      summary: "A declining topic, kept published so the archive still answers the original question.",
      transcript: "An evening schedule can drift when the sensor sits near a lamp or a door.",
      whatChanged: "Simulated mentions of evening schedules fell across the last snapshots.",
      whyItMatters: "The useful check is sensor position, not a new gadget.",
      claimId: usbClaim.id,
      scenes: [
        { durationSec: 8, text: "Evening schedules can drift" },
        { durationSec: 8, text: "Check where the sensor sits" },
      ],
    },
    {
      slug: "usb-c-follow-up",
      topic: "usb-c-wattage",
      commercial: false,
      status: "awaiting_review",
      headline: "Follow-up: reading a USB-C wattage range",
      summary: "Draft held for human review.",
      transcript: "Read the lowest and highest figures, then check the cable.",
      whatChanged: "Follow-up draft from the same fictional briefing.",
      whyItMatters: "Review is required before publication.",
      claimId: usbClaim.id,
      scenes: [
        { durationSec: 8, text: "Read both ends of the range" },
        { durationSec: 8, text: "Then check the cable rating" },
      ],
    },
  ];

  for (const story of stories) {
    const topic = await prisma.topic.findUniqueOrThrow({ where: { slug: story.topic } });
    const rendered = await renderVertical({ slug: story.slug, commercial: story.commercial, scenes: story.scenes }, mediaRoot);
    await storeObject(`${story.slug}.mp4`, rendered.mp4, "video/mp4");
    await storeObject(`${story.slug}.jpg`, rendered.poster, "image/jpeg");
    await storeObject(`${story.slug}.vtt`, rendered.vtt, "text/vtt");
    const contentHash = createHash("sha256").update(story.transcript).digest("hex");
    const creative = await prisma.creative.create({
      data: {
        topicId: topic.id,
        slug: story.slug,
        type: story.commercial ? "commercial" : "explainer",
        status: story.status,
        version: 1,
        scriptJson: { scenes: story.scenes },
        contentHash,
        policyVersion: "policy-v1",
        commercial: story.commercial,
        headline: story.headline,
        summary: story.summary,
        transcript: story.transcript,
        whatChanged: story.whatChanged,
        whyItMatters: story.whyItMatters,
        publishedAt: story.status === "published" ? new Date("2026-12-29T10:00:00.000Z") : null,
        durationSec: Math.round(rendered.duration),
      },
    });
    await prisma.creativeClaim.create({ data: { creativeId: creative.id, claimId: story.claimId } });
    await prisma.render.create({
      data: {
        creativeId: creative.id,
        creativeVersion: 1,
        format: "1080x1920",
        outputKey: `${story.slug}.mp4`,
        posterKey: `${story.slug}.jpg`,
        captionsKey: `${story.slug}.vtt`,
        duration: rendered.duration,
        validation: rendered.probe,
      },
    });
    if (story.status === "published") {
      await prisma.approval.create({
        data: {
          creativeId: creative.id,
          versionHash: approvalHash({ id: creative.id, version: "1", hash: contentHash }),
          reviewer: owner.email,
          channels: ["site"],
          destinationHash: story.commercial ? "shop.example" : "site",
          expiresAt: new Date("2026-12-30T12:00:00.000Z"),
        },
      });
      await prisma.publication.create({
        data: { creativeId: creative.id, channel: "site", state: "published", idempotencyKey: `site-${story.slug}`, scheduledAt: new Date("2026-12-29T10:00:00.000Z") },
      });
    }
  }

  await prisma.correction.create({
    data: { creativeId: (await prisma.creative.findUniqueOrThrow({ where: { slug: "usb-c-wattage-label" } })).id, note: "Demo correction: the briefing is fictional and is labelled as such in studio." },
  });

  const partner = await prisma.partner.create({ data: { name: "Example Kettle Merchant", host: "shop.example" } });
  const offer = await prisma.offer.create({
    data: {
      partnerId: partner.id,
      destination: "https://shop.example/kettle-hold",
      allowedHost: "shop.example",
      terms: "Demo terms. Direct route permitted for this fictional partner only.",
      region: "GB",
      startsAt: new Date("2026-12-01T00:00:00.000Z"),
      endsAt: new Date("2027-01-31T00:00:00.000Z"),
      disclosure: "Commission may be earned on a qualifying purchase.",
      status: "approved",
      approvedAt: new Date("2026-12-01T00:00:00.000Z"),
    },
  });
  await prisma.link.create({ data: { randomCode: "kettle01", offerId: offer.id, creativeVersion: 1, channel: "site" } });
  await prisma.offerSnapshot.create({ data: { offerId: offer.id, priceMinor: null, currency: "GBP", stock: "unknown", checkedAt: new Date("2026-12-29T12:00:00.000Z"), ttlHours: 24 } });

  const totals = section16Totals();
  const entries = [
    { externalId: "site-display", amountMinor: 100, kind: "display", route: "site", status: "confirmed" },
    { externalId: "site-commission", amountMinor: 600, kind: "commission", route: "site", status: "confirmed" },
    { externalId: "site-reversal", amountMinor: -100, kind: "reversal", route: "site", status: "confirmed" },
    { externalId: "site-cost", amountMinor: -200, kind: "cost", route: "site", status: "confirmed" },
    { externalId: "direct-commission", amountMinor: 500, kind: "commission", route: "direct", status: "confirmed" },
    { externalId: "direct-cost", amountMinor: -200, kind: "cost", route: "direct", status: "confirmed" },
  ];
  for (const entry of entries) {
    await prisma.financialEntry.upsert({
      where: { provider_externalId: { provider: "fixture", externalId: entry.externalId } },
      update: {},
      create: { provider: "fixture", currency: "GBP", occurredAt: new Date("2026-12-29T12:00:00.000Z"), simulated: true, ...entry },
    });
  }
  await prisma.importBatch.upsert({
    where: { provider_externalId: { provider: "fixture", externalId: "section-16" } },
    update: {},
    create: { provider: "fixture", externalId: "section-16" },
  });

  await prisma.setting.create({ data: { key: "emergency_stop", value: "false" } });
  await prisma.consentPolicyVersion.create({ data: { version: "consent-v1", body: "Necessary on. Analytics and advertising off until chosen." } });
  await prisma.channelProfile.create({ data: { channel: "youtube", version: 1, linkSupport: "description link, not assumed clickable in Shorts", exportOnly: true, docsUrl: "https://developers.google.com/youtube/v3/docs/search/list", checkedOn: new Date("2026-12-29T00:00:00.000Z"), notes: "Discovery adapter present. Posting is export-only." } });
  const campaign = await prisma.campaign.create({ data: { code: "usb_c_demo", name: "USB-C demo" } });
  await prisma.placement.create({ data: { campaignId: campaign.id, creativeSlug: "usb-c-wattage-label", channel: "youtube", route: "site", landingPath: "/watch/usb-c-wattage-label", variant: "hook_a" } });
  await prisma.experiment.create({ data: { name: "USB-C hook wording", variable: "hook", outcome: "watch completion", sampleTarget: 400, status: "preregistered", causal: false } });
  await prisma.growthDecision.create({
    data: {
      inputSnapshot: { impressions: 1000 },
      dataWindow: "fixture",
      modelRevision: "growth-v1",
      expectedLowMinor: totals.totalContributionMinor,
      expectedHighMinor: totals.totalContributionMinor,
      confidence: "fixture only",
      explanation: "Section 16 replay. Missing live history is unknown, not zero.",
      expiresAt: new Date("2026-12-30T12:00:00.000Z"),
      outcome: "replayed",
    },
  });
  await prisma.searchSnapshot.create({ data: { query: "usb c wattage label", market: "GB", device: "mobile", page: "/watch/usb-c-wattage-label", source: "csv-fixture", observedOn: new Date("2026-12-22T00:00:00.000Z"), impressions: 40, clicks: 3, rank: 8.2 } });
  await prisma.intentCluster.create({ data: { name: "USB-C wattage labels", intent: "explain", primaryUrl: "/watch/usb-c-wattage-label" } });
  await prisma.auditEvent.create({ data: { actor: "seed", action: "seed", subject: "demo", beforeAfterRedacted: "seeded" } });
  await prisma.jobRun.create({ data: { name: "render", jobKey: "seed-render", state: "completed", detail: "local ffmpeg" } });
  await prisma.policyDecision.create({ data: { subject: "battery-swelling", decision: "hold", reasons: ["Sensitive unverified allegation"] } });

  // Keep a copy of the poster path check honest.
  await copyFile(path.join(mediaRoot, "usb-c-wattage-label.jpg"), path.join(mediaRoot, "usb-c-wattage-label.jpg"));
  console.log("Seed complete");
}

main().finally(async () => prisma.$disconnect());
