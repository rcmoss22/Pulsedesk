import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { SimulationBanner } from "@/components/SimulationBanner";

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/login?next=/studio");
  return (
    <div className="console">
      <SimulationBanner />
      <header className="shell mast">
        <Link className="brand" href="/studio">Studio</Link>
        <nav aria-label="Studio">
          <Link href="/studio">Overview</Link>
          <Link href="/studio/trends">Trends</Link>
          <Link href="/studio/review">Review</Link>
          <Link href="/studio/calendar">Calendar</Link>
          <Link href="/studio/performance">Performance</Link>
          <Link href="/studio/partners">Partners</Link>
          <Link href="/studio/settings">Settings</Link>
          <Link href="/admin/growth">Growth</Link>
          <Link href="/">Public site</Link>
        </nav>
      </header>
      <main className="shell" style={{ padding: "1.2rem 0 3rem" }}>
        <p className="muted">Signed in as {user.email} ({user.role}). Figures on this console are simulated.</p>
        {children}
      </main>
    </div>
  );
}
