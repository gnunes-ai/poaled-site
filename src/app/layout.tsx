import type { Metadata, Viewport } from "next";
import { Archivo, Instrument_Sans } from "next/font/google";
import { LuzProvider } from "@/components/Luz";
import { LINK_BASE, MODO_DEMONSTRACAO } from "@/lib/site";
import "./globals.css";

// Archivo com eixo de largura: o logo da PoaLed é largo e geométrico; os títulos seguem essa família.
const archivo = Archivo({
  variable: "--font-display",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const instrument = Instrument_Sans({
  variable: "--font-text",
  subsets: ["latin"],
  display: "swap",
});

const compartilhar = {
  title: "PoaLed · Projeto de iluminação e loja de LED",
  description: "Na Tristeza, Zona Sul de Porto Alegre. Perfis, fitas, spots e lustres. Orçamento pelo WhatsApp.",
};
const imagemCompartilhar = {
  url: "/og-poaled-v2.jpg",
  width: 1200,
  height: 630,
  alt: "Logo PoaLed iluminado por uma luminária acesa. Projeto de iluminação e loja de LED em Porto Alegre",
};

export const metadata: Metadata = {
  // Na demonstração, a imagem de compartilhamento vem do próprio endereço (o domínio oficial ainda é o site antigo)
  metadataBase: new URL(LINK_BASE),
  robots: MODO_DEMONSTRACAO ? { index: false, follow: false } : undefined,
  title: "PoaLed · Projeto de iluminação e loja de LED em Porto Alegre",
  description:
    "Projetos de iluminação para casas, fachadas e jardins e loja de LED na Tristeza, Porto Alegre. Perfis, fitas, spots e lustres. Orçamento pelo WhatsApp.",
  applicationName: "PoaLed",
  alternates: { canonical: "/" },
  openGraph: {
    ...compartilhar,
    url: "/",
    siteName: "PoaLed",
    locale: "pt_BR",
    type: "website",
    images: [imagemCompartilhar],
  },
  twitter: {
    card: "summary_large_image",
    ...compartilhar,
    images: [imagemCompartilhar],
  },
  other: {
    "geo.region": "BR-RS",
    "geo.placename": "Porto Alegre",
  },
};

export const viewport: Viewport = {
  themeColor: "#161718",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" data-luz="apagada" className={`${archivo.variable} ${instrument.variable}`}>
      {/* Google Ads (AW-11362722620) do site atual: reinstalar só no domínio de produção, com o rótulo de conversão do clique no WhatsApp. */}
      <body>
        <LuzProvider>{children}</LuzProvider>
      </body>
    </html>
  );
}
