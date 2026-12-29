import { prisma } from "@pulsedesk/db";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const rows = await prisma.publication.findMany({ include: { creative: true }, orderBy: { scheduledAt: "asc" } });
  return (
    <>
      <h1>Calendar</h1>
      <p>External posting is disabled. Packages can be exported; nothing is sent to a network.</p>
      {rows.length === 0 ? <p>No scheduled publications.</p> : (
        <table>
          <thead><tr><th>Creative</th><th>Channel</th><th>State</th><th>When</th></tr></thead>
          <tbody>{rows.map((row) => <tr key={row.id}><td>{row.creative.headline}</td><td>{row.channel}</td><td>{row.state}</td><td>{row.scheduledAt?.toISOString() ?? "unscheduled"}</td></tr>)}</tbody>
        </table>
      )}
    </>
  );
}
