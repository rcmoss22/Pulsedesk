import { redirect } from "next/navigation";
import { formatGbp, section16Totals } from "@pulsedesk/core";
import { currentUser } from "@/lib/session";
import { SimulationBanner } from "@/components/SimulationBanner";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function GrowthPage() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/admin/growth");
  const totals = section16Totals();
  return (
    <div className="console">
      <SimulationBanner />
      <main className="shell" style={{ padding: "1.5rem 0" }}>
        <p><Link href="/studio">Back to studio</Link></p>
        <h1>Growth</h1>
        <p>Fixture replay of 1,000 comparable impressions per route. Not live revenue. No statistical significance is declared. Daily reports are not real-time.</p>
        <table>
          <thead><tr><th>Stage</th><th>Site</th><th>Direct</th></tr></thead>
          <tbody>
            <tr><td>Impressions</td><td>1000</td><td>1000</td></tr>
            <tr><td>Measured landings</td><td>100</td><td>0</td></tr>
            <tr><td>Outbound or merchant clicks</td><td>20</td><td>30</td></tr>
            <tr><td>Confirmed commission</td><td>{formatGbp(600)}</td><td>{formatGbp(500)}</td></tr>
            <tr><td>Reversals</td><td>{formatGbp(100)}</td><td>{formatGbp(0)}</td></tr>
            <tr><td>Contribution</td><td>{formatGbp(totals.site.contributionMinor)}</td><td>{formatGbp(totals.direct.contributionMinor)}</td></tr>
          </tbody>
        </table>
        <p>Total contribution {formatGbp(totals.totalContributionMinor)}. Site share default remains 80% of eligible placements, not a traffic guarantee.</p>
        <p><a href="/api/admin/growth/export">Export aggregate CSV</a></p>
      </main>
    </div>
  );
}
