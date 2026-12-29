import { PublicChrome } from "@/components/PublicChrome";

export const metadata = { title: "Privacy", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <PublicChrome>
      <h1>Privacy</h1>
      <p>The public site does not ask for an account. Optional analytics events are stored only after analytics consent, with a short campaign code and no email address or social handle.</p>
      <p>Retention jobs remove expired source excerpts. Production privacy review remains an owner task before any public launch.</p>
    </PublicChrome>
  );
}
