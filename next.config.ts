import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Esconde o botão "N" do modo de desenvolvimento (não aparece em produção de qualquer forma).
  devIndicators: false,
  // 90 para as fotos de obras: já vêm comprimidas, recomprimir em 75 somava perda
  images: { qualities: [75, 90] },
  // Endereço de demonstração (NEXT_PUBLIC_LINK_BASE fora do domínio oficial): nada dele entra no Google, nem as fotos.
  async headers() {
    const base = process.env.NEXT_PUBLIC_LINK_BASE?.trim();
    if (!base || base.includes("poaled.com.br")) return [];
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
};

export default nextConfig;
