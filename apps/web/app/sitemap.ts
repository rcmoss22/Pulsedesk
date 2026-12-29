import type { MetadataRoute } from "next";
import { prisma } from "@pulsedesk/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = process.env.APP_ORIGIN ?? "http://127.0.0.1:3000";
  const stories = await prisma.creative.findMany({ where: { status: "published" } });
  const pages = ["", "/about", "/editorial-policy", "/advertising", "/privacy", "/cookies", "/contact", "/compare/usb-c-chargers", "/guide/kettle-hold", "/video-sitemap.xml"];
  return [
    ...pages.map((path) => ({ url: `${origin}${path || "/"}`, lastModified: new Date("2026-12-29T12:00:00.000Z") })),
    ...stories.map((story) => ({ url: `${origin}/watch/${story.slug}`, lastModified: story.updatedAt })),
  ];
}
