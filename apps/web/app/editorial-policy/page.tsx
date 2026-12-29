import { PublicChrome } from "@/components/PublicChrome";

export const metadata = { title: "Editorial policy", alternates: { canonical: "/editorial-policy" } };

export default function PolicyPage() {
  return (
    <PublicChrome>
      <h1>Editorial policy</h1>
      <p>Explainers use supplied evidence, name uncertainty and do not treat popularity as proof. Commercial pieces are labelled and kept visually distinct from editorial reporting.</p>
      <p>Sensitive subjects, including health allegations, stay off automatic publication. Corrections are listed on the watch page. This checklist is for owner review against UK advertising and privacy rules; the software does not certify compliance.</p>
    </PublicChrome>
  );
}
