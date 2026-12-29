import { NextResponse } from "next/server";
import { operatingMode } from "@pulsedesk/core";
import { prisma } from "@pulsedesk/db";

export async function GET() {
  await prisma.$queryRaw`SELECT 1`;
  const heartbeat = await prisma.setting.findUnique({ where: { key: "worker_heartbeat" } });
  const queue = await prisma.setting.findUnique({ where: { key: "queue_health" } });
  const ageMs = heartbeat ? Date.now() - Date.parse(heartbeat.value) : null;
  return NextResponse.json({
    ok: true,
    mode: operatingMode(),
    demo: process.env.DEMO_MODE !== "false",
    workerHeartbeat: heartbeat?.value ?? null,
    workerFresh: ageMs !== null && ageMs < 60_000,
    queue: queue ? JSON.parse(queue.value) : null,
  });
}
