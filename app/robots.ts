import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/mis-reservas", "/perfil", "/admin", "/super-admin", "/api/"],
    },
    sitemap: "https://citalo.ar/sitemap.xml",
  };
}

