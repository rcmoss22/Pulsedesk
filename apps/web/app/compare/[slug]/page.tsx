import { PublicChrome } from "@/components/PublicChrome";
import { notFound } from "next/navigation";

export default async function ComparePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug !== "usb-c-chargers") notFound();
  return (
    <PublicChrome>
      <h1>USB-C charger labels compared</h1>
      <p>The useful comparison is the wattage range on the charger and the cable, not a single marketing number.</p>
      <table>
        <thead><tr><th>Label style</th><th>What to check</th><th>Limit</th></tr></thead>
        <tbody>
          <tr><td>Single headline wattage</td><td>Whether the cable and device can use it</td><td>A peak figure may not be the sustained output</td></tr>
          <tr><td>Wattage range</td><td>The lowest and highest figures, and the port they apply to</td><td>A range still needs the matching cable</td></tr>
        </tbody>
      </table>
      <p>This comparison uses the fictional briefing in the demo evidence set. It is not a product ranking by commission.</p>
    </PublicChrome>
  );
}
