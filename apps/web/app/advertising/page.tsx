import { PublicChrome } from "@/components/PublicChrome";

export const metadata = { title: "Advertising", alternates: { canonical: "/advertising" } };

export default function AdvertisingPage() {
  return (
    <PublicChrome>
      <h1>Advertising and affiliate links</h1>
      <p>Display advertising is reserved in the layout and stays unloaded until advertising consent and a configured sponsor slot both exist. There is no paid self-clicking and no overlay on video controls.</p>
      <p>Affiliate links use an approved merchant host, show that host before you leave, and are marked as sponsored. A click is not a sale. Income is recorded only from verified reports, agreed sponsorships or confirmed commissions.</p>
    </PublicChrome>
  );
}
