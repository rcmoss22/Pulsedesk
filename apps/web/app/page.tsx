import Link from "next/link";
import { prisma } from "@pulsedesk/db";
import { PublicChrome } from "@/components/PublicChrome";

export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const category = params.category?.trim() ?? "";
  const stories = await prisma.creative.findMany({
    where: {
      status: "published",
      ...(category ? { topic: { category } } : {}),
      ...(q ? { OR: [{ headline: { contains: q, mode: "insensitive" } }, { summary: { contains: q, mode: "insensitive" } }] } : {}),
    },
    include: { topic: true, renders: true },
    orderBy: { publishedAt: "desc" },
  });
  const featured = stories[0];

  return (
    <PublicChrome>
      <h1>Original explainers</h1>
      <p className="muted">Short reports on consumer technology and home life. Commercial pieces are labelled.</p>
      <form method="get" className="panel" role="search">
        <label>Search <input name="q" defaultValue={q} /></label>{" "}
        <label>Category
          <select name="category" defaultValue={category}>
            <option value="">All</option>
            <option value="consumer-technology">Consumer technology</option>
            <option value="home-lifestyle">Home and lifestyle</option>
          </select>
        </label>{" "}
        <button className="btn" type="submit">Filter</button>
      </form>
      {featured ? (
        <article className="hero" style={{ marginTop: "1rem" }}>
          <p className="meta muted">Featured</p>
          <h2><Link href={`/watch/${featured.slug}`}>{featured.headline}</Link></h2>
          <p>{featured.summary}</p>
        </article>
      ) : (
        <p className="panel">No published stories match this filter.</p>
      )}
      <section className="grid" style={{ marginTop: "1rem" }} aria-label="Latest stories">
        {stories.map((story) => (
          <article className="card" key={story.id}>
            <p className="meta muted">PulseDesk · {story.publishedAt ? story.publishedAt.toISOString().slice(0, 10) : "unpublished"} · {story.durationSec ?? "—"}s {story.commercial ? <span className="ad-label">Ad</span> : null}</p>
            <h2><Link href={`/watch/${story.slug}`}>{story.headline}</Link></h2>
            <p className="muted">{story.topic.category}</p>
          </article>
        ))}
      </section>
    </PublicChrome>
  );
}
