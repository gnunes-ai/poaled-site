import type { MetadataRoute } from "next";
import { obras, SITE_URL } from "@/lib/site";

// Página única. As fotos das obras entram como sitemap de imagens (busca de imagens do Google).
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      images: obras.map((o) => `${SITE_URL}${o.src}`),
    },
  ];
}
