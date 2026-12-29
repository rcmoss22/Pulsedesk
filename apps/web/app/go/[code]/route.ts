import { NextResponse } from "next/server";
import { prisma } from "@pulsedesk/db";
import { rejectOpenRedirect, validateDestination } from "@pulsedesk/core";

export async function GET(request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  if (rejectOpenRedirect(request.url)) {
    return new NextResponse("This link does not accept a target parameter.", { status: 400 });
  }
  const link = await prisma.link.findUnique({ where: { randomCode: code }, include: { offer: true } });
  if (!link || link.disabledAt || link.offer.endsAt.getTime() < Date.now() || link.offer.status !== "approved") {
    return new NextResponse("This offer is unavailable. Return to the story for the current reporting.", { status: 410 });
  }
  const checked = validateDestination(link.offer.destination, link.offer.allowedHost);
  if (!checked.ok) return new NextResponse(checked.reason, { status: 409 });
  const ua = request.headers.get("user-agent") ?? "";
  const preview = /bot|preview|facebookexternalhit|slackbot/i.test(ua);
  if (!preview) {
    await prisma.event.create({
      data: {
        eventId: `click_${code}_${Date.now()}`,
        kind: "outbound",
        occurredAt: new Date(),
        channel: link.channel,
        consentState: "necessary",
        anonymousCampaignCode: code,
      },
    }).catch(() => undefined);
  }
  return NextResponse.redirect(checked.href, { status: 302, headers: { "cache-control": "no-store" } });
}
