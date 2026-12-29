import { prisma } from "@pulsedesk/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const origin = process.env.APP_ORIGIN ?? "http://127.0.0.1:3000";
  const stories = await prisma.creative.findMany({ where: { status: "published" }, include: { renders: true } });
  const urls = stories.map((story) => {
    const render = story.renders[0];
    return `<url>
      <loc>${origin}/watch/${story.slug}</loc>
      <video:video>
        <video:thumbnail_loc>${origin}/media/${story.slug}.jpg</video:thumbnail_loc>
        <video:title>${escapeXml(story.headline)}</video:title>
        <video:description>${escapeXml(story.summary)}</video:description>
        <video:content_loc>${origin}/media/${story.slug}.mp4</video:content_loc>
        <video:duration>${Math.round(render?.duration ?? story.durationSec ?? 0)}</video:duration>
      </video:video>
    </url>`;
  });
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${urls.join("\n")}
</urlset>`;
  return new Response(body, { headers: { "content-type": "application/xml; charset=utf-8" } });
}

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
