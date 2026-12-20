import type { MetadataRoute } from "next";
import { MODO_DEMONSTRACAO, SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    // Demonstração: sem sitemap; a página e as imagens levam "noindex"
    ...(MODO_DEMONSTRACAO ? {} : { sitemap: `${SITE_URL}/sitemap.xml` }),
  };
}
