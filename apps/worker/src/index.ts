import { Queue, Worker } from "bullmq";
import { Redis } from "ioredis";
import { prisma } from "@pulsedesk/db";
import { renderVertical } from "@pulsedesk/media";
import path from "node:path";

const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";
const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });

async function reconcileOutbox() {
  const pending = await prisma.outbox.findMany({ where: { publishedAt: null }, take: 20, orderBy: { createdAt: "asc" } });
  const queue = new Queue("pulsedesk", { connection });
  for (const row of pending) {
    await queue.add(row.topic, row.payload, { jobId: row.id, removeOnComplete: 100 });
    await prisma.outbox.update({ where: { id: row.id }, data: { publishedAt: new Date() } });
  }
}

async function main() {
  const paused = await prisma.setting.findUnique({ where: { key: "emergency_stop" } });
  console.log(JSON.stringify({ service: "worker", emergencyStop: paused?.value === "true", demo: process.env.DEMO_MODE === "true" }));

  new Worker(
    "pulsedesk",
    async (job) => {
      const stop = await prisma.setting.findUnique({ where: { key: "emergency_stop" } });
      if (stop?.value === "true" && (job.name === "render" || job.name === "publish")) {
        throw new Error("Emergency stop cancelled this job.");
      }
      if (job.name === "render") {
        const payload = job.data as { slug: string; commercial: boolean; scenes: Array<{ durationSec: number; text: string }> };
        const outDir = path.resolve(process.env.MEDIA_ROOT ?? "./data/media");
        const rendered = await renderVertical(payload, outDir);
        await prisma.jobRun.upsert({
          where: { jobKey: job.id ?? payload.slug },
          update: { state: "completed", detail: rendered.checksum },
          create: { name: "render", jobKey: job.id ?? payload.slug, state: "completed", detail: rendered.checksum },
        });
      }
    },
    { connection },
  );

  setInterval(() => {
    reconcileOutbox().catch((error) => {
      console.error(JSON.stringify({ service: "worker", error: error instanceof Error ? error.message : "reconcile failed" }));
    });
  }, 5000);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
