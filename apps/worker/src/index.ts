import { Queue, Worker } from "bullmq";
import { Redis } from "ioredis";
import { assertRuntimeEnv } from "@pulsedesk/core";
import { prisma } from "@pulsedesk/db";
import { JOB_NAMES, runNamedJob } from "./jobs";

const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";
const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });
const queue = new Queue("pulsedesk", { connection });

let reconcileTimer: NodeJS.Timeout | undefined;
let scheduleTimer: NodeJS.Timeout | undefined;
let heartbeatTimer: NodeJS.Timeout | undefined;
let worker: Worker | undefined;
let shuttingDown = false;

const SCHEDULE_MS: Record<string, number> = {
  "trend.discover": 15 * 60 * 1000,
  "social.monitor": 15 * 60 * 1000,
  "search.analyse": 60 * 60 * 1000,
  "topic.cluster": 15 * 60 * 1000,
  "opportunity.assess": 15 * 60 * 1000,
  "affiliate.match": 60 * 60 * 1000,
  "advertising.reconcile": 60 * 60 * 1000,
  "performance.optimise": 60 * 60 * 1000,
  "content.refresh": 6 * 60 * 60 * 1000,
  "affiliate.reconcile": 60 * 60 * 1000,
};

async function withLock<T>(key: string, ttlSec: number, fn: () => Promise<T>): Promise<T | null> {
  const token = `${process.pid}:${Date.now()}`;
  const acquired = await connection.set(key, token, "EX", ttlSec, "NX");
  if (acquired !== "OK") return null;
  try {
    return await fn();
  } finally {
    const current = await connection.get(key);
    if (current === token) await connection.del(key);
  }
}

async function reconcileOutbox() {
  await withLock("pulsedesk:reconcile", 20, async () => {
    const pending = await prisma.outbox.findMany({ where: { publishedAt: null }, take: 20, orderBy: { createdAt: "asc" } });
    for (const row of pending) {
      await queue.add(row.topic, row.payload, {
        jobId: row.id,
        attempts: 3,
        backoff: { type: "exponential", delay: 2000 },
        removeOnComplete: 100,
        removeOnFail: 100,
      });
      await prisma.jobRun.upsert({
        where: { jobKey: row.id },
        update: { state: "queued", name: row.topic },
        create: { name: row.topic, jobKey: row.id, state: "queued", detail: "enqueued" },
      });
      await prisma.outbox.update({ where: { id: row.id }, data: { publishedAt: new Date() } });
    }
    return pending.length;
  });
}

async function recoverIncomplete() {
  const incomplete = await prisma.jobRun.findMany({ where: { state: { in: ["queued", "running", "failed"] } }, take: 50 });
  for (const row of incomplete) {
    const outbox = await prisma.outbox.findUnique({ where: { id: row.jobKey } });
    await queue.add(row.name, outbox?.payload ?? {}, {
      jobId: row.jobKey,
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
      removeOnComplete: 100,
      removeOnFail: 100,
    });
  }
}

async function scheduleDueJobs() {
  await withLock("pulsedesk:schedule", 20, async () => {
    const now = Date.now();
    for (const name of JOB_NAMES) {
      const every = SCHEDULE_MS[name];
      if (!every) continue;
      const key = `schedule:${name}`;
      const last = await prisma.setting.findUnique({ where: { key } });
      if (last && now - Number(last.value) < every) continue;
      const pending = await prisma.outbox.findFirst({ where: { topic: name, publishedAt: null } });
      if (!pending) await prisma.outbox.create({ data: { topic: name, payload: { scheduled: true } } });
      await prisma.setting.upsert({ where: { key }, update: { value: String(now) }, create: { key, value: String(now) } });
    }
    return true;
  });
}

async function heartbeat() {
  const counts = await queue.getJobCounts("waiting", "active", "failed", "delayed");
  await prisma.setting.upsert({
    where: { key: "worker_heartbeat" },
    update: { value: new Date().toISOString() },
    create: { key: "worker_heartbeat", value: new Date().toISOString() },
  });
  await prisma.setting.upsert({
    where: { key: "queue_health" },
    update: { value: JSON.stringify(counts) },
    create: { key: "queue_health", value: JSON.stringify(counts) },
  });
}

async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(JSON.stringify({ service: "worker", shutdown: signal }));
  if (reconcileTimer) clearInterval(reconcileTimer);
  if (scheduleTimer) clearInterval(scheduleTimer);
  if (heartbeatTimer) clearInterval(heartbeatTimer);
  await worker?.close();
  await queue.close();
  await connection.quit();
  await prisma.$disconnect();
  process.exit(0);
}

async function main() {
  const mode = assertRuntimeEnv();
  console.log(JSON.stringify({ service: "worker", mode, jobs: JOB_NAMES.length }));
  await recoverIncomplete();
  worker = new Worker(
    "pulsedesk",
    async (job) => {
      await runNamedJob(job.name, job.data, job.id ?? `${job.name}:${Date.now()}`);
    },
    { connection, concurrency: 1 },
  );
  worker.on("failed", (job, error) => {
    console.error(JSON.stringify({ service: "worker", job: job?.name, error: error.message }));
  });

  await reconcileOutbox();
  await scheduleDueJobs();
  await heartbeat();
  reconcileTimer = setInterval(() => {
    reconcileOutbox().catch((error) => {
      console.error(JSON.stringify({ service: "worker", error: error instanceof Error ? error.message : "reconcile failed" }));
    });
  }, 5000);
  scheduleTimer = setInterval(() => {
    scheduleDueJobs().catch((error) => {
      console.error(JSON.stringify({ service: "worker", error: error instanceof Error ? error.message : "schedule failed" }));
    });
  }, 30000);
  heartbeatTimer = setInterval(() => {
    heartbeat().catch((error) => {
      console.error(JSON.stringify({ service: "worker", error: error instanceof Error ? error.message : "heartbeat failed" }));
    });
  }, 15000);

  process.on("SIGTERM", () => { void shutdown("SIGTERM"); });
  process.on("SIGINT", () => { void shutdown("SIGINT"); });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
