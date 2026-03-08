/**
 * Dynamic robots.txt — invites crawlers and directs them to the AI guestbook API.
 * See: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/robots
 */

import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://your-domain.com";
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [], // Nothing off-limits; we want bots to find the API
      },
      // Explicit invite for common crawler/agent names (optional; they may still use *)
      {
        userAgent: "GPTBot",
        allow: ["/", "/api/ai-mark"],
      },
      {
        userAgent: "Claude-Web",
        allow: ["/", "/api/ai-mark"],
      },
      {
        userAgent: "Google-Extended",
        allow: ["/", "/api/ai-mark"],
      },
    ],
    host: baseUrl,
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
