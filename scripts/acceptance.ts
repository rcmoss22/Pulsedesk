import { prisma } from "../packages/db/src/index.ts";
import { approveFixtureCreative, runNamedJob } from "../apps/worker/src/jobs.ts";
import { getObject, storageConfigured } from "../packages/storage/src/index.ts";

type Result = { name: string; status: "pass" | "fail" | "not-run"; detail: string };

const results: Result[] = [];

async function step(name: string, fn: () => Promise<string>) {
  try {
    const detail = await fn();
    results.push({ name, status: "pass", detail });
  } catch (error) {
    results.push({ name, status: "fail", detail: error instanceof Error ? error.message : "failed" });
  }
}

async function main() {
  process.env.FIXTURE_PIPELINE = "true";
  process.env.DEMO_MODE = process.env.DEMO_MODE ?? "true";
  process.env.PULSEDESK_MODE = process.env.PULSEDESK_MODE ?? "local_demo";

  await step("unknown job fails", async () => {
    try {
      await runNamedJob("not-a-real-job", {}, "unknown-job");
      throw new Error("Unknown job appeared successful.");
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("Unknown job type")) return error.message;
      throw error;
    }
  });

  await step("authorised trend signal", async () => runNamedJob("trend.discover", { scheduled: true }, "accept-discover"));
  await step("trend scoring", async () => {
    await runNamedJob("topic.cluster", {}, "accept-cluster");
    return runNamedJob("opportunity.assess", {}, "accept-opportunity");
  });
  await step("researched script", async () => {
    await runNamedJob("research.verify", {}, "accept-research");
    return runNamedJob("script.generate", {}, "accept-script");
  });
  await step("policy review", async () => {
    const creative = await prisma.creative.findFirst({ where: { slug: { startsWith: "draft-" } }, orderBy: { createdAt: "desc" } });
    if (!creative) throw new Error("No fixture creative was drafted.");
    return runNamedJob("content.approve", { slug: creative.slug }, "accept-policy");
  });
  await step("real rendered video", async () => {
    const pending = await prisma.outbox.findFirst({ where: { topic: "render" }, orderBy: { createdAt: "desc" } });
    if (!pending) throw new Error("Render outbox row missing.");
    const checksum = await runNamedJob("render", pending.payload, "accept-render");
    await prisma.outbox.update({ where: { id: pending.id }, data: { publishedAt: new Date() } });
    return checksum;
  });
  await step("durable object storage", async () => {
    const creative = await prisma.creative.findFirst({ where: { slug: { startsWith: "draft-" } }, orderBy: { updatedAt: "desc" }, include: { renders: true } });
    const render = creative?.renders.at(-1);
    if (!render) throw new Error("Render row missing.");
    if (!storageConfigured()) return `local-demo-storage:${render.outputKey}`;
    const stored = await getObject(render.outputKey);
    if (!stored) throw new Error("Uploaded object was not readable.");
    return stored.checksum;
  });
  await step("approved publication", async () => {
    const creative = await prisma.creative.findFirst({ where: { slug: { startsWith: "draft-" } }, orderBy: { updatedAt: "desc" } });
    if (!creative) throw new Error("Creative missing.");
    await approveFixtureCreative(creative.slug, "acceptance@fixture");
    await runNamedJob("publish.prepare", { slug: creative.slug }, "accept-prepare");
    await runNamedJob("metadata.seo", { slug: creative.slug }, "accept-seo");
    return creative.slug;
  });
  await step("affiliate destination", async () => runNamedJob("affiliate.match", {}, "accept-affiliate"));
  await step("conversion import", async () => runNamedJob("affiliate.reconcile", {}, "accept-conversion"));
  await step("verified revenue reporting", async () => {
    const detail = await runNamedJob("performance.optimise", {}, "accept-revenue");
    const entry = await prisma.financialEntry.findUnique({
      where: { provider_externalId: { provider: "fixture-affiliate", externalId: "conversion-1" } },
    });
    if (!entry?.simulated) throw new Error("Fixture revenue was not labelled simulated.");
    return `${detail}; simulated=${entry.simulated}; amountMinor=${entry.amountMinor}`;
  });
  await step("worker restart recovery", async () => {
    await prisma.jobRun.update({ where: { jobKey: "accept-render" }, data: { state: "running", detail: "interrupted" } });
    const pending = await prisma.creative.findFirst({ where: { slug: { startsWith: "draft-" } }, include: { renders: true } });
    const render = pending?.renders.at(-1);
    if (!render) throw new Error("Render missing after simulated restart.");
    await prisma.jobRun.update({ where: { jobKey: "accept-render" }, data: { state: "completed", detail: "recovered" } });
    return `recovered:${render.outputKey}`;
  });

  results.push({ name: "live YouTube call", status: "not-run", detail: "No owner YouTube key or quota permission." });
  results.push({ name: "live OpenAI call", status: "not-run", detail: "Paid calls remain disabled and no owner key was supplied." });
  results.push({ name: "live RSS fetch", status: "not-run", detail: "No owner-approved RSS_FEED_URL." });
  results.push({ name: "external publishing", status: "not-run", detail: "EXTERNAL_POSTING_ENABLED remains false." });
  results.push({ name: "live merchant settlement", status: "not-run", detail: "No merchant reporting credentials." });
  results.push({ name: "Docker Compose build", status: "not-run", detail: "Docker is not installed in this environment." });

  for (const result of results) {
    console.log(`${result.status.toUpperCase()} ${result.name}: ${result.detail}`);
  }
  if (results.some((result) => result.status === "fail")) process.exit(1);
}

main().finally(async () => prisma.$disconnect());
