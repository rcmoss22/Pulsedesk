import { NextResponse } from "next/server";
import { prisma } from "@pulsedesk/db";
import { approvalHash, can } from "@pulsedesk/core";
import { currentUser } from "@/lib/session";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== (process.env.APP_ORIGIN ?? "http://127.0.0.1:3000")) {
    return NextResponse.json({ error: "CSRF origin rejected." }, { status: 403 });
  }
  const user = await currentUser();
  if (!user || !can(user.role, "approve_content")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const stop = await prisma.setting.findUnique({ where: { key: "emergency_stop" } });
  if (stop?.value === "true") return NextResponse.json({ error: "Emergency stop is active." }, { status: 423 });
  const form = await request.formData();
  const creativeId = String(form.get("creativeId") ?? "");
  const version = Number(form.get("version"));
  const decision = String(form.get("decision") ?? "");
  const creative = await prisma.creative.findUnique({ where: { id: creativeId } });
  if (!creative) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (creative.version !== version) return NextResponse.json({ error: "Stale approval." }, { status: 409 });
  if (decision === "approve") {
    const hash = approvalHash({ id: creative.id, version: String(creative.version), hash: creative.contentHash });
    await prisma.approval.create({
      data: {
        creativeId: creative.id,
        versionHash: hash,
        reviewer: user.email,
        channels: ["site"],
        destinationHash: creative.commercial ? "shop.example" : "site",
        expiresAt: new Date(Date.now() + 6 * 60 * 60 * 1000),
      },
    });
    await prisma.creative.update({ where: { id: creative.id }, data: { status: "approved" } });
  } else if (decision === "reject") {
    await prisma.creative.update({ where: { id: creative.id }, data: { status: "rejected" } });
  } else {
    await prisma.creative.update({ where: { id: creative.id }, data: { status: "drafted", version: creative.version + 1 } });
  }
  await prisma.auditEvent.create({
    data: { actor: user.email, action: decision, subject: creative.id, beforeAfterRedacted: `${creative.status}->${decision}` },
  });
  return NextResponse.redirect(new URL("/studio/review", request.url), 303);
}
