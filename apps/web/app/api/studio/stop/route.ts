import { NextResponse } from "next/server";
import { can } from "@pulsedesk/core";
import { prisma } from "@pulsedesk/db";
import { currentUser } from "@/lib/session";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user || !can(user.role, "global_controls")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const form = await request.formData();
  const value = String(form.get("stop") ?? "true");
  await prisma.setting.upsert({ where: { key: "emergency_stop" }, update: { value }, create: { key: "emergency_stop", value } });
  await prisma.publication.updateMany({ where: { state: "scheduled" }, data: { state: "cancelled", lastError: "Emergency stop" } });
  await prisma.auditEvent.create({ data: { actor: user.email, action: "emergency_stop", subject: "global", beforeAfterRedacted: value } });
  return NextResponse.redirect(new URL("/studio/settings", request.url), 303);
}
