import { PublicChrome } from "@/components/PublicChrome";

export const metadata = { title: "Contact", alternates: { canonical: "/contact" } };

export default function ContactPage() {
  return (
    <PublicChrome>
      <h1>Contact</h1>
      <p>For a correction, use the report link on the relevant story. This local demo does not send email and does not open a public mailbox.</p>
    </PublicChrome>
  );
}
