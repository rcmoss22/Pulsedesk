import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/studio", "/admin", "/api/", "/preview", "/report/"] }],
    sitemap: [
      `${process.env.APP_ORIGIN ?? "http://127.0.0.1:3000"}/sitemap.xml`,
      `${process.env.APP_ORIGIN ?? "http://127.0.0.1:3000"}/video-sitemap.xml`,
    ],
  };
}
