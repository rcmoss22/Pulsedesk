import { formatGbp, pageRpm, ratio, section16Totals } from "@pulsedesk/core";

export default function PerformancePage() {
  const totals = section16Totals();
  const completion = ratio(null, null);
  return (
    <>
      <h1>Performance</h1>
      <p>Simulated reporting. Direct merchant visits are not site visits. Overlapping reach is not summed as unique people.</p>
      <table>
        <thead><tr><th>Route</th><th>Contribution</th><th>Site visits</th><th>Sample</th></tr></thead>
        <tbody>
          <tr><td>Site</td><td>{formatGbp(totals.site.contributionMinor)}</td><td>{totals.site.siteVisits}</td><td>1,000 fixture impressions</td></tr>
          <tr><td>Direct</td><td>{formatGbp(totals.direct.contributionMinor)}</td><td>{totals.direct.siteVisits}</td><td>1,000 fixture impressions</td></tr>
        </tbody>
      </table>
      <p>Completion rate: {completion === null ? "N/A" : completion}. Page RPM uses confirmed display earnings only and is N/A when eligible pageviews are missing.</p>
      <p>Page RPM example with missing denominator: {pageRpm(100, null) === null ? "N/A" : "unexpected"}.</p>
    </>
  );
}
