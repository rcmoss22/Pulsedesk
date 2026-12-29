import { NextResponse } from "next/server";
import { can } from "@pulsedesk/core";
import { prisma } from "@pulsedesk/db";
import { currentUser } from "@/lib/session";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user || !can(user.role, "change_links")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json() as { offerId?: string };
  if (!body.offerId) return NextResponse.json({ error: "offerId is required." }, { status: 400 });
  const offer = await prisma.offer.update({
    where: { id: body.offerId },
    data: { status: "approved", approvedAt: new Date() },
  });
  await prisma.auditEvent.create({
    data: { actor: user.email, action: "offer_approve", subject: offer.id, beforeAfterRedacted: "approved" },
  });
  return NextResponse.json({ id: offer.id, status: offer.status });
}
