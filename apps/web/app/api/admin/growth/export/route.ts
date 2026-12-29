import { NextResponse } from "next/server";
import { section16Totals, toCsv } from "@pulsedesk/core";
import { currentUser } from "@/lib/session";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const totals = section16Totals();
  const csv = toCsv([
    ["route", "contribution_minor", "site_visits"],
    ["site", String(totals.site.contributionMinor), String(totals.site.siteVisits)],
    ["direct", String(totals.direct.contributionMinor), String(totals.direct.siteVisits)],
  ]);
  return new NextResponse(csv, { headers: { "content-type": "text/csv", "content-disposition": "attachment; filename=growth.csv" } });
}
