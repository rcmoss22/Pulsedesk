import Link from "next/link";
import { ConsentPanel } from "./ConsentPanel";
import { SimulationBanner } from "./SimulationBanner";

export function PublicChrome({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SimulationBanner />
      <header className="shell mast">
        <Link className="brand" href="/">PulseDesk</Link>
        <nav aria-label="Primary">
          <Link href="/">Stories</Link>
          <Link href="/topic/usb-c-wattage">Topics</Link>
          <Link href="/about">About</Link>
          <Link href="/studio">Studio</Link>
        </nav>
      </header>
      <main className="shell" style={{ padding: "1.5rem 0 3rem" }}>{children}</main>
      <footer className="shell muted" style={{ paddingBottom: "1.5rem" }}>
        <Link href="/editorial-policy">Editorial policy</Link> · <Link href="/advertising">Advertising</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/cookies">Cookies</Link> · <Link href="/contact">Contact</Link>
      </footer>
      <ConsentPanel />
    </>
  );
}
