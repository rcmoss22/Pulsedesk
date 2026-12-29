import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@pulsedesk/db";
import { PublicChrome } from "@/components/PublicChrome";

export const dynamic = "force-dynamic";

export default async function TopicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const topic = await prisma.topic.findUnique({ where: { slug }, include: { creatives: { where: { status: "published" } } } });
  if (!topic || topic.risk === "held") notFound();
  return (
    <PublicChrome>
      <h1>{topic.name}</h1>
      <p>Topic hub for {topic.category.replace("-", " ")} reporting in {topic.region}. This page groups original explainers. It is not a keyword clone.</p>
      <ul>{topic.creatives.map((story) => <li key={story.id}><Link href={`/watch/${story.slug}`}>{story.headline}</Link></li>)}</ul>
    </PublicChrome>
  );
}
