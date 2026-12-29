import { PublicChrome } from "@/components/PublicChrome";

export const metadata = { title: "About", alternates: { canonical: "/about" } };

export default function AboutPage() {
  return (
    <PublicChrome>
      <h1>About PulseDesk</h1>
      <p>PulseDesk is a working name for a one-publisher desk. It publishes original short explainers about consumer technology and home life for readers in the UK.</p>
      <p>The public site is the destination. Social posts, when exported, point back here. A direct visit to a merchant is not counted as a visit to this site.</p>
      <p>This local deployment is a simulation. It does not claim live audience figures, live revenue or legal certification.</p>
    </PublicChrome>
  );
}
