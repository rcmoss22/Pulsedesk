import { prisma } from "@pulsedesk/db";
import { currentUser } from "@/lib/session";
import { can } from "@pulsedesk/core";
import { capabilityMessage } from "@pulsedesk/core";
import { demoMode } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await currentUser();
  const stop = await prisma.setting.findUnique({ where: { key: "emergency_stop" } });
  const audit = await prisma.auditEvent.findMany({ orderBy: { createdAt: "desc" }, take: 12 });
  return (
    <>
      <h1>Settings</h1>
      <p>{capabilityMessage("OpenAI", Boolean(process.env.OPENAI_API_KEY), demoMode())}</p>
      <p>{capabilityMessage("YouTube", Boolean(process.env.YOUTUBE_API_KEY), demoMode())}</p>
      <p>{capabilityMessage("RSS", Boolean(process.env.RSS_FEED_URL), demoMode())}</p>
      <p>Paid calls: {process.env.PAID_CALLS_ENABLED === "true" ? "enabled" : "disabled"}. Daily budget £{process.env.DAILY_BUDGET_GBP ?? "0"}. Auto publish off. External posting off.</p>
      <p>Emergency stop: {stop?.value === "true" ? "on" : "off"}</p>
      {user && can(user.role, "global_controls") ? (
        <form method="post" action="/api/studio/stop">
          <button className="btn" name="stop" value={stop?.value === "true" ? "false" : "true"} type="submit">
            {stop?.value === "true" ? "Clear emergency stop" : "Activate emergency stop"}
          </button>
        </form>
      ) : <p>Only the owner can change global controls.</p>}
      <h2>Audit log</h2>
      <ul>{audit.map((event) => <li key={event.id}>{event.createdAt.toISOString()} · {event.actor} · {event.action} · {event.subject}</li>)}</ul>
    </>
  );
}
