import { NextResponse } from "next/server";
import { section16Totals } from "@pulsedesk/core";
import { currentUser } from "@/lib/session";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  return NextResponse.json({ simulated: true, ...section16Totals() });
}
