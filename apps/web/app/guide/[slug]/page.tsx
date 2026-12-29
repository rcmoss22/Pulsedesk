import Link from "next/link";
import { PublicChrome } from "@/components/PublicChrome";
import { notFound } from "next/navigation";

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug !== "kettle-hold") notFound();
  return (
    <PublicChrome>
      <p><span className="ad-label">Ad</span></p>
      <h1>A labelled guide to a kettle that holds temperature</h1>
      <p>This guide matches the commercial clip: a countertop kettle that can hold a set temperature. It is a demonstration note, not an independent lab test.</p>
      <h2>What the clip shows</h2>
      <p>The fictional offer describes a hold function. Price and stock are not stated here because no live merchant feed is connected.</p>
      <h2>Limits</h2>
      <p>We have not measured boil time or energy use. Alternatives include a standard kettle if hold temperature is not useful to you.</p>
      <p><Link rel="sponsored noopener" prefetch={false} href="/go/kettle01">Continue to shop.example</Link></p>
      <p className="muted">If you buy through that approved link, a commission may be earned. Editorial ranking is not sold.</p>
    </PublicChrome>
  );
}
