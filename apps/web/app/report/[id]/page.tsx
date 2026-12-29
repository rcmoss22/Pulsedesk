import { PublicChrome } from "@/components/PublicChrome";

export const metadata = { robots: { index: false, follow: false } };

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <PublicChrome>
      <h1>Report a correction</h1>
      <p>Reference {id}. This form records a local demo note only. It does not publish the report.</p>
      <form className="panel">
        <label>What should be checked? <textarea name="note" maxLength={500} /></label>
        <p><button className="btn" type="button">Save locally</button></p>
      </form>
    </PublicChrome>
  );
}
