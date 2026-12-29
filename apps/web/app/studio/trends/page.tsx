import { prisma } from "@pulsedesk/db";

export const dynamic = "force-dynamic";

export default async function TrendsPage() {
  const topics = await prisma.topic.findMany({
    include: { scores: { orderBy: { observedAt: "desc" }, take: 1 }, signals: true, reactions: true },
  });
  return (
    <>
      <h1>Trends</h1>
      <p>Scores use version score-v1. Missing counters stay blank rather than zero. This is not global traffic.</p>
      <table>
        <thead>
          <tr><th>Topic</th><th>Score</th><th>V</th><th>A</th><th>E</th><th>B</th><th>F</th><th>Sources</th><th>Risk</th><th>Rationale</th></tr>
        </thead>
        <tbody>
          {topics.map((topic) => {
            const score = topic.scores[0];
            const features = (score?.featureValues ?? {}) as Record<string, number | null>;
            return (
              <tr key={topic.id}>
                <td>{topic.name}</td>
                <td>{score?.score ?? "N/A"}</td>
                <td>{features.velocity ?? "—"}</td>
                <td>{features.acceleration ?? "—"}</td>
                <td>{features.engagement ?? "—"}</td>
                <td>{features.breadth ?? "—"}</td>
                <td>{features.freshness ?? "—"}</td>
                <td>{topic.signals.length}</td>
                <td>{topic.risk}</td>
                <td>{score?.rationale}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <h2>Reaction windows</h2>
      {topics.flatMap((topic) => topic.reactions.map((window) => (
        <article className="panel" key={window.id}>
          <h3>{topic.name} · {window.window}</h3>
          <p>Sample size {window.sampleSize}. {window.sampleSize < 30 ? "Insufficient data." : window.confidence}</p>
          <p>{window.limitations}</p>
        </article>
      )))}
    </>
  );
}
