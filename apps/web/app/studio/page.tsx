import { prisma } from "@pulsedesk/db";
import { formatGbp, section16Totals } from "@pulsedesk/core";

export const dynamic = "force-dynamic";

export default async function StudioHome() {
  const connectors = await prisma.connector.findMany({ orderBy: { platform: "asc" } });
  const topics = await prisma.topic.findMany({ include: { scores: { orderBy: { observedAt: "desc" }, take: 1 } } });
  const pending = await prisma.creative.count({ where: { status: "awaiting_review" } });
  const failed = await prisma.jobRun.count({ where: { state: "failed" } });
  const totals = section16Totals();
  return (
    <>
      <h1>Operations</h1>
      <div className="grid">
        <section className="panel"><h2>Pending approvals</h2><p>{pending}</p></section>
        <section className="panel"><h2>Jobs failed</h2><p>{failed}</p></section>
        <section className="panel"><h2>Cost today</h2><p>{formatGbp(0)} simulated</p></section>
        <section className="panel"><h2>Confirmed revenue</h2><p>{formatGbp(totals.site.revenueMinor + totals.direct.revenueMinor)} fixture</p></section>
        <section className="panel"><h2>Contribution</h2><p>{formatGbp(totals.totalContributionMinor)} fixture</p></section>
      </div>
      <h2>Sources</h2>
      <table>
        <thead><tr><th>Source</th><th>Status</th><th>Last success</th><th>Lag</th></tr></thead>
        <tbody>
          {connectors.map((connector) => (
            <tr key={connector.id}>
              <td>{connector.platform}</td>
              <td>{connector.status}{connector.simulated ? " · simulated" : ""}</td>
              <td>{connector.lastSuccess?.toISOString() ?? "never"}</td>
              <td>{connector.status === "stale" ? "stale" : "current for demo clock"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Ranked opportunities</h2>
      <table>
        <thead><tr><th>Topic</th><th>Score</th><th>Risk</th><th>Pattern</th></tr></thead>
        <tbody>
          {topics.map((topic) => (
            <tr key={topic.id}>
              <td>{topic.name}</td>
              <td>{topic.scores[0]?.score ?? "N/A"}</td>
              <td>{topic.risk}</td>
              <td>{topic.pattern}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
