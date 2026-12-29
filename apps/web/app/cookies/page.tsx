import { PublicChrome } from "@/components/PublicChrome";

export const metadata = { title: "Cookies", alternates: { canonical: "/cookies" } };

export default function CookiesPage() {
  return (
    <PublicChrome>
      <h1>Cookies</h1>
      <p>Necessary storage remembers your cookie choice for up to 180 days. Analytics and advertising purposes default to off. Reject and accept are both one action.</p>
      <p>Before a choice, the site does not load optional analytics or advertising code. Withdrawing a choice stops optional collection. Navigation and untracked reading still work if you decline.</p>
    </PublicChrome>
  );
}
