import { categorias, contato, horario, SITE_URL } from "@/lib/site";

/**
 * JSON-LD da loja (schema.org) para Google e buscadores com IA.
 * Só dados que aparecem na página. Ficam de fora de propósito:
 * - nota do Google: o Google não exibe estrelas de avaliações marcadas pela própria empresa;
 * - coordenadas: não confirmadas com a loja. Incluir quando o dono confirmar.
 */
export function DadosEstruturados() {
  const loja = `${SITE_URL}/#loja`;
  const dados = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "HomeGoodsStore",
        "@id": loja,
        name: contato.nome,
        alternateName: "PoaLed",
        description:
          "Loja de iluminação LED e projetos de luz para casas, fachadas, jardins e espaços comerciais, na Zona Sul de Porto Alegre.",
        url: SITE_URL,
        image: `${SITE_URL}/og-poaled-v2.jpg`,
        telephone: "+55 51 3015-5955",
        address: {
          "@type": "PostalAddress",
          streetAddress: `${contato.endereco}, Spazio Mall`,
          addressLocality: "Porto Alegre",
          addressRegion: "RS",
          postalCode: contato.cep,
          addressCountry: "BR",
        },
        areaServed: { "@type": "City", name: "Porto Alegre" },
        // Mesmo horário exibido na seção da loja e no rodapé
        openingHoursSpecification: horario.turnos.map((t) => ({
          "@type": "OpeningHoursSpecification",
          dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          opens: t.abre,
          closes: t.fecha,
        })),
        hasMap: contato.mapsPerfil,
        sameAs: [contato.instagram, contato.pinterest],
        makesOffer: {
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name: "Projeto de iluminação",
            description: "Projeto de luz para casas, fachadas, jardins e espaços comerciais, com os produtos da loja para executar.",
          },
        },
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Produtos de iluminação LED",
          itemListElement: categorias.map((c) => ({
            "@type": "OfferCatalog",
            name: c.nome,
            description: c.uso,
          })),
        },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#site`,
        name: "PoaLed",
        url: SITE_URL,
        inLanguage: "pt-BR",
        publisher: { "@id": loja },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      // Escapa "<" para o conteúdo nunca fechar a tag script (recomendação da documentação do Next)
      dangerouslySetInnerHTML={{ __html: JSON.stringify(dados).replace(/</g, "\\u003c") }}
    />
  );
}
