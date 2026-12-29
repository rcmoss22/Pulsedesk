import Link from "next/link";
import { PublicChrome } from "@/components/PublicChrome";

export const metadata = { robots: { index: false, follow: false } };

export default async function LinksPage({ params }: { params: Promise<{ channel: string }> }) {
  const { channel } = await params;
  return (
    <PublicChrome>
      <h1>{channel} links</h1>
      <p>Curated directory. Nothing here redirects automatically.</p>
      <article className="card">
        <p className="meta">Campaign usb_c_demo</p>
        <h2>USB-C wattage label</h2>
        <p><Link href="/watch/usb-c-wattage-label">Open the watch page</Link></p>
      </article>
      <article className="card">
        <p><span className="ad-label">Ad</span> Campaign kettle_demo</p>
        <h2>Kettle hold temperature</h2>
        <p><Link href="/guide/kettle-hold">Open the labelled guide</Link></p>
        <p><Link rel="sponsored noopener" prefetch={false} href="/go/kettle01">Merchant button for shop.example</Link></p>
      </article>
    </PublicChrome>
  );
}
