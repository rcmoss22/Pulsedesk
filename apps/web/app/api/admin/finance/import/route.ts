import { NextResponse } from "next/server";
import { can } from "@pulsedesk/core";
import { prisma } from "@pulsedesk/db";
import { currentUser } from "@/lib/session";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user || !can(user.role, "growth_write")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json() as {
    provider?: string;
    externalId?: string;
    amountMinor?: number;
    kind?: string;
    route?: string;
    simulated?: boolean;
  };
  if (!body.provider || !body.externalId || typeof body.amountMinor !== "number" || !body.kind || !body.route) {
    return NextResponse.json({ error: "Import fields are incomplete." }, { status: 400 });
  }
  if (process.env.DEMO_MODE === "false" && body.simulated !== false) {
    return NextResponse.json({ error: "Live mode refuses simulated financial imports." }, { status: 400 });
  }
  await prisma.importBatch.upsert({
    where: { provider_externalId: { provider: body.provider, externalId: body.externalId } },
    update: {},
    create: { provider: body.provider, externalId: body.externalId },
  });
  const entry = await prisma.financialEntry.upsert({
    where: { provider_externalId: { provider: body.provider, externalId: body.externalId } },
    update: { amountMinor: body.amountMinor, status: body.kind === "reversal" ? "reversed" : "confirmed" },
    create: {
      provider: body.provider,
      externalId: body.externalId,
      amountMinor: body.amountMinor,
      currency: "GBP",
      status: body.kind === "reversal" ? "reversed" : "confirmed",
      kind: body.kind,
      occurredAt: new Date(),
      route: body.route,
      simulated: body.simulated !== false,
    },
  });
  return NextResponse.json({ id: entry.id, simulated: entry.simulated });
}
