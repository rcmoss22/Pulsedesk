import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@pulsedesk/db";
import { PublicChrome } from "@/components/PublicChrome";
import { appOrigin } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function WatchPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const story = await prisma.creative.findUnique({
    where: { slug },
    include: { topic: true, renders: true, claims: { include: { claim: true } } },
  });
  if (!story || story.status !== "published") notFound();
  const render = story.renders[0];
  const related = await prisma.creative.findMany({ where: { status: "published", slug: { not: slug } }, take: 3 });
  const corrections = await prisma.correction.findMany({ where: { creativeId: story.id }, orderBy: { createdAt: "desc" } });
  const canonical = `${appOrigin()}/watch/${story.slug}`;
  const jsonLd = render ? {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: story.headline,
    description: story.summary,
    thumbnailUrl: `${appOrigin()}/media/${story.slug}.jpg`,
    uploadDate: story.publishedAt?.toISOString(),
    duration: `PT${Math.round(render.duration)}S`,
    contentUrl: `${appOrigin()}/media/${story.slug}.mp4`,
    embedUrl: canonical,
  } : null;

  return (
    <PublicChrome>
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} /> : null}
      <p className="meta muted"><Link href={`/topic/${story.topic.slug}`}>{story.topic.name}</Link></p>
      <h1>{story.headline}</h1>
      {story.commercial ? <p><span className="ad-label">Ad</span> Paid or affiliate creative. Commission may be earned if you buy through a disclosed link.</p> : <p className="muted">Original editorial explainer.</p>}
      {render ? (
        <video className="watch-player" controls playsInline preload="none" poster={`/media/${story.slug}.jpg`} width={360} height={640}>
          <source src={`/media/${story.slug}.mp4`} type="video/mp4" />
          <track kind="captions" srcLang="en" label="English" src={`/media/${story.slug}.vtt`} default />
        </video>
      ) : <p>The video is not available.</p>}
      <div className="ad-slot" aria-hidden="true" />
      <h2>Transcript</h2>
      <p>{story.transcript}</p>
      <h2>What changed</h2>
      <p>{story.whatChanged}</p>
      <h2>Why it matters</h2>
      <p>{story.whyItMatters}</p>
      <h2>Evidence</h2>
      <ul>
        {story.claims.map((row) => (
          <li key={row.claimId}>{row.claim.text}</li>
        ))}
      </ul>
      <h2>Corrections</h2>
      {corrections.length ? <ul>{corrections.map((item) => <li key={item.id}>{item.note}</li>)}</ul> : <p>No corrections.</p>}
      <p>
        {story.commercial ? (
          <Link rel="sponsored noopener" prefetch={false} href="/go/kettle01">See the approved merchant page for the kettle demonstration</Link>
        ) : (
          <Link href={`/topic/${story.topic.slug}`}>More on this topic</Link>
        )}
      </p>
      <p className="muted">Merchant host, if you continue: shop.example. This page does not redirect you automatically.</p>
      <h2>Related stories</h2>
      <ul>{related.map((item) => <li key={item.id}><Link href={`/watch/${item.slug}`}>{item.headline}</Link></li>)}</ul>
    </PublicChrome>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const story = await prisma.creative.findUnique({ where: { slug } });
  if (!story || story.status !== "published") return { robots: { index: false, follow: false } };
  return {
    title: story.headline,
    description: story.summary,
    alternates: { canonical: `/watch/${story.slug}` },
    openGraph: { title: story.headline, description: story.summary, type: "video.other" },
  };
}
