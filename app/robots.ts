import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/home-new", "/privacy", "/cookies"],
        disallow: [
          "/api/",
          "/check",
          "/compar",
          "/insur",
          "/step2",
          "/step3",
          "/step4",
          "/step5",
          "/step6",
          "/finalOtp",
        ],
      },
      {
        userAgent: [
          "GPTBot",
          "CCBot",
          "ClaudeBot",
          "anthropic-ai",
          "Bytespider",
          "AhrefsBot",
          "SemrushBot",
          "DotBot",
          "MJ12bot",
          "PetalBot",
        ],
        disallow: "/",
      },
    ],
    sitemap: "https://demacax.com/sitemap.xml",
  };
}
