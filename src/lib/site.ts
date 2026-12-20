/**
 * Conteúdo do site PoaLed.
 * Tudo que é editável fica aqui: contato, obras e categorias.
 * Fotos: posts do Instagram e do Pinterest da própria PoaLed, com nitidez melhorada.
 * Substituir pelos originais em alta resolução quando o cliente enviar.
 */

/** Domínio de produção (o mesmo do site atual, divulgado no Instagram da loja). Usado em SEO, sitemap e JSON-LD. */
export const SITE_URL = "https://www.poaled.com.br";

/**
 * Base dos links que saem do site (compartilhar obra, mensagem da foto e resumo do Meu Projeto).
 * Enquanto o domínio oficial ainda abre o site antigo, a apresentação pode usar um endereço de demonstração:
 * NEXT_PUBLIC_LINK_BASE=https://endereco-de-demonstracao no .env.local ou nas variáveis do ambiente de prévia.
 * Só aceita https público (nunca localhost); sem a variável, vale o domínio oficial. SEO continua em SITE_URL.
 */
function baseDosLinks() {
  const bruto = process.env.NEXT_PUBLIC_LINK_BASE?.trim();
  if (!bruto) return SITE_URL;
  try {
    const url = new URL(bruto);
    const local = /^(localhost|127\.|0\.0\.0\.0|\[::1\]|10\.|192\.168\.)/.test(url.hostname) || url.hostname.endsWith(".local");
    return url.protocol === "https:" && !local ? url.origin : SITE_URL;
  } catch {
    return SITE_URL;
  }
}
export const LINK_BASE = baseDosLinks();
/** Endereço de demonstração ativo: o site fica fora do Google até ir para o domínio oficial (basta remover a variável). */
export const MODO_DEMONSTRACAO = LINK_BASE !== SITE_URL;

export const contato = {
  nome: "POALED Iluminação",
  whatsapp: "555130155955",
  telefoneVisivel: "(51) 3015-5955",
  telefoneHref: "tel:+555130155955",
  endereco: "Av. Wenceslau Escobar, 3057",
  complemento: "Spazio Mall · Tristeza",
  cidade: "Porto Alegre · RS",
  cep: "91920-455",
  instagram: "https://www.instagram.com/poaled/",
  pinterest: "https://br.pinterest.com/poaled/",
  mapsEmbed:
    "https://www.google.com/maps?q=POALED%20Ilumina%C3%A7%C3%A3o%2C%20Av.%20Wenceslau%20Escobar%2C%203057%2C%20Tristeza%2C%20Porto%20Alegre&z=16&output=embed",
  mapsRota:
    "https://www.google.com/maps/dir/?api=1&destination=POALED%20Ilumina%C3%A7%C3%A3o%2C%20Av.%20Wenceslau%20Escobar%2C%203057%2C%20Porto%20Alegre",
  mapsPerfil: "https://www.google.com/maps/search/?api=1&query=POALED%20Ilumina%C3%A7%C3%A3o%20Porto%20Alegre",
} as const;

/**
 * Horário de funcionamento informado pela loja (fechada aos fins de semana).
 * Feriados não estão previstos: nesses dias o selo do mapa pode indicar aberta.
 */
export const horario = {
  turnos: [
    { abre: "09:00", fecha: "12:00" },
    { abre: "13:30", fecha: "18:00" },
  ],
  texto: "Segunda a sexta, das 9h às 12h e das 13h30 às 18h",
  curto: "Seg. a sex. · 9h às 12h e 13h30 às 18h",
} as const;

function emMinutos(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** A loja está aberta neste instante? Sempre pela hora de Porto Alegre, não pela de quem visita. */
export function lojaAberta(agora: Date) {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(agora);
  const valor = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
  if (valor("weekday") === "Sat" || valor("weekday") === "Sun") return false;
  const minutos = Number(valor("hour")) * 60 + Number(valor("minute"));
  return horario.turnos.some((t) => minutos >= emMinutos(t.abre) && minutos < emMinutos(t.fecha));
}

/** Link do WhatsApp com mensagem pronta, para o atendimento saber de onde veio o contato. */
export function whatsapp(mensagem: string) {
  return `https://wa.me/${contato.whatsapp}?text=${encodeURIComponent(mensagem)}`;
}

export const mensagens = {
  orcamento: "Olá! Vim pelo site da PoaLed e gostaria de um orçamento de iluminação.",
  produto: (item: string) => `Olá! Vim pelo site da PoaLed e quero saber sobre ${item}.`,
  temperatura: (k: number, nome: string) =>
    `Olá! Vim pelo site da PoaLed. Estou pensando em luz de ${k} K (${nome.toLowerCase()}) e queria ajuda para escolher a fita, lâmpada ou luminária certa.`,
  procura: "Olá! Vim pelo site da PoaLed e procuro um produto que não encontrei no site. Posso mandar uma foto ou a medida?",
  profissional:
    "Olá! Vim pelo site da PoaLed. Sou profissional de arquitetura, engenharia ou obra e quero enviar um projeto para consultar modelos, medidas e disponibilidade.",
  visita: "Olá! Quero visitar a loja da PoaLed e tenho uma dúvida antes de ir.",
};

export type Tipo = "Residencial" | "Externo" | "Comercial";

export type Obra = {
  src: string;
  w: number;
  h: number;
  /** Identificador do link direto: /#projeto-<slug> abre esta obra */
  slug: string;
  titulo: string;
  /** Frase curta (texto alternativo da foto) */
  tecnica: string;
  /** Descrição do efeito, para a legenda do projeto */
  descricao: string;
  /** Categorias do catálogo que fazem este efeito (ids de `categorias`) */
  produtos: string[];
  tipo: Tipo;
  /** Ponto da foto que sempre fica visível no recorte (object-position) */
  foco?: string;
};

// Fotos do Instagram da PoaLed (@poaled), melhoradas (_ref/raw/fotos-melhoradas).
// Ordem: abre com a área da piscina (a mais impactante), alternando ambientes
export const obras: Obra[] = [
  {
    src: "/obras/piscina-pergolado.jpg",
    w: 1728,
    h: 2160,
    slug: "piscina-pergolado",
    titulo: "Área da piscina com pergolado",
    tecnica: "Degraus, pergolado e piscina iluminados",
    descricao:
      "Fita de LED sob os degraus marca cada desnível até a piscina, e a luz no pergolado deixa a área de estar pronta para usar à noite.",
    produtos: ["fitas", "perfis"],
    tipo: "Externo",
    foco: "50% 60%",
  },
  {
    src: "/obras/fachada-pedra.jpg",
    w: 2400,
    h: 2400,
    slug: "fachada-pedra",
    titulo: "Fachada em pedra",
    tecnica: "Luz rasante na parede de pedra e nos pilares",
    descricao:
      "A luz rasante, de cima para baixo, realça a textura da pedra; os pontos nos pilares marcam a entrada e a garagem.",
    produtos: ["perfis", "spots"],
    tipo: "Externo",
    foco: "40% 50%",
  },
  {
    src: "/obras/escada-madeira.jpg",
    w: 1920,
    h: 2400,
    slug: "escada-madeira",
    titulo: "Escada de madeira com luz em cada degrau",
    tecnica: "Fita de LED embutida em cada degrau",
    descricao:
      "Fitas de LED instaladas em cada degrau valorizam a madeira e criam uma iluminação indireta ao longo de toda a escada.",
    produtos: ["fitas", "perfis"],
    tipo: "Residencial",
    foco: "60% 50%",
  },
  {
    src: "/obras/lustre-aneis-vao.jpg",
    w: 1800,
    h: 2400,
    slug: "lustre-aneis",
    titulo: "Lustre de anéis no pé-direito duplo",
    tecnica: "Lustre de anéis em LED suspenso no vão",
    descricao:
      "Anéis de LED suspensos em alturas diferentes preenchem o vão e iluminam a sala e o mezanino com uma peça só.",
    produtos: ["lustres"],
    tipo: "Residencial",
    foco: "50% 100%",
  },
  {
    src: "/obras/estante-living.jpg",
    w: 1800,
    h: 2400,
    slug: "estante-living",
    titulo: "Estante de living com luz nas prateleiras",
    tecnica: "Fita de LED sob cada prateleira, luz quente",
    descricao:
      "Fita de LED em luz quente sob cada prateleira destaca os objetos e deixa a sala com uma luz indireta e acolhedora.",
    produtos: ["fitas", "perfis"],
    tipo: "Residencial",
    foco: "50% 50%",
  },
  {
    src: "/obras/loja-calcados.jpg",
    w: 1920,
    h: 2400,
    slug: "loja-calcados",
    titulo: "Loja de calçados com trilho de spots",
    tecnica: "Trilho com spots direcionados para o expositor",
    descricao:
      "Spots em trilho energizado apontados para o expositor: cada um gira e muda de lugar quando a vitrine é trocada.",
    produtos: ["trilhos", "spots"],
    tipo: "Comercial",
    foco: "50% 50%",
  },
  {
    src: "/obras/fachada-garagem.jpg",
    w: 2400,
    h: 2400,
    slug: "fachada-garagem",
    titulo: "Fachada com garagem iluminada",
    tecnica: "Spots embutidos no beiral e na garagem",
    descricao:
      "Spots embutidos no beiral e no teto da garagem iluminam a entrada e destacam o revestimento de pedra da fachada.",
    produtos: ["spots"],
    tipo: "Externo",
    foco: "50% 70%",
  },
  {
    src: "/obras/vitrines.jpg",
    w: 1919,
    h: 2400,
    slug: "vitrines",
    titulo: "Vitrines com contorno de LED",
    tecnica: "Perfil de LED contornando cada vitrine",
    descricao:
      "O perfil de LED contornando cada vitrine emoldura as peças e chama a atenção de quem passa pela calçada.",
    produtos: ["perfis", "fitas", "trilhos"],
    tipo: "Comercial",
    foco: "50% 50%",
  },
  {
    src: "/obras/escada-jardim.jpg",
    w: 2400,
    h: 2400,
    slug: "escada-jardim",
    titulo: "Escada de jardim com luz sob os degraus",
    tecnica: "Fita de LED sob cada degrau, entre as plantas",
    descricao:
      "Fita de LED sob cada degrau desenha o caminho entre as plantas e deixa a descida visível à noite.",
    produtos: ["fitas", "perfis"],
    tipo: "Externo",
    foco: "45% 60%",
  },
  {
    src: "/obras/auditorio-spots.jpg",
    w: 1800,
    h: 2400,
    slug: "auditorio",
    titulo: "Auditório com spots em linha",
    tecnica: "Spots embutidos em linhas no forro escuro",
    descricao:
      "Spots embutidos em fileiras no forro escuro distribuem a luz de forma uniforme sobre toda a plateia.",
    produtos: ["spots"],
    tipo: "Comercial",
    foco: "50% 30%",
  },
  {
    src: "/obras/teto-perfis.jpg",
    w: 1920,
    h: 2400,
    slug: "teto-perfis",
    titulo: "Teto com linhas de perfil de LED",
    tecnica: "Linhas de perfil de LED que descem do teto para a parede",
    descricao:
      "Linhas de perfil embutido descem do teto para a parede e conduzem o olhar até as portas do ambiente.",
    produtos: ["perfis"],
    tipo: "Residencial",
    foco: "50% 40%",
  },
  {
    src: "/obras/balcao-restaurante.jpg",
    w: 2400,
    h: 1800,
    slug: "balcao-iluminado",
    titulo: "Balcão iluminado por dentro",
    tecnica: "Frente do balcão iluminada por dentro",
    descricao:
      "A frente do balcão, em material translúcido, recebe luz por dentro e vira o destaque da recepção.",
    produtos: ["fitas", "perfis"],
    tipo: "Comercial",
    foco: "45% 50%",
  },
  {
    src: "/obras/escritorio-balcao.jpg",
    w: 1800,
    h: 2400,
    slug: "escritorio",
    titulo: "Escritório com balcão flutuante",
    tecnica: "Fita de LED na base do balcão e nos nichos",
    descricao:
      "Fita de LED na base do balcão dá a impressão de que ele flutua, e os nichos da estante ganham luz própria.",
    produtos: ["fitas", "perfis"],
    tipo: "Residencial",
    foco: "50% 60%",
  },
  {
    src: "/obras/fachada-palmeira.jpg",
    w: 1440,
    h: 1800,
    slug: "fachada-palmeira",
    titulo: "Fachada com pedra e palmeira",
    tecnica: "Spots embutidos no beiral e luz na parede de pedra",
    descricao:
      "Spots embutidos no beiral lavam a parede de pedra de cima para baixo e destacam a porta de entrada.",
    produtos: ["spots"],
    tipo: "Externo",
    foco: "35% 50%",
  },
];

/** Link direto para uma obra da galeria */
export const linkDaObra = (slug: string) => `${LINK_BASE}/#projeto-${slug}`;

export const tipos: Tipo[] = ["Residencial", "Externo", "Comercial"];

export type IconeCategoria =
  | "perfil"
  | "fita"
  | "lustre"
  | "spot"
  | "trilho"
  | "balizador"
  | "refletor"
  | "lampada"
  | "poste";

export type Categoria = {
  id: string;
  nome: string;
  curto: string;
  uso: string;
  exemplos: string[];
  icone: IconeCategoria;
  foto?: { src: string; legenda: string };
};

/** Categorias reais do catálogo atual da PoaLed (panfleto da loja + Instagram/Pinterest). */
export const categorias: Categoria[] = [
  {
    id: "perfis",
    nome: "Perfis de LED",
    curto: "Embutir e sobrepor",
    uso: "Perfis de alumínio com difusor para embutir no gesso e na marcenaria ou sobrepor em escadas, rodapés e nichos.",
    exemplos: ["Embutir", "Sobrepor", "Preto", "Branco", "Anodizado"],
    icone: "perfil",
    foto: { src: "/obras/escada-marmore.jpg", legenda: "Perfil embutido em escada de mármore" },
  },
  {
    id: "fitas",
    nome: "Fitas de LED",
    curto: "COB, dimerizáveis, IRC > 90",
    uso: "Fitas para luz contínua em marcenaria, sancas e prateleiras, inclusive COB de alta potência com reprodução de cor acima de 90.",
    exemplos: ["COB 120 LEDs/m", "COB 480 LEDs/m", "Dimerizável", "IRC > 90"],
    icone: "fita",
    foto: { src: "/obras/estante-living.jpg", legenda: "Fita sob as prateleiras de uma estante" },
  },
  {
    id: "lustres",
    nome: "Lustres e pendentes",
    curto: "Anéis, globos e metal",
    uso: "Peças decorativas para salas, mesas de jantar e pé-direito duplo, de anéis de LED a pendentes de metal e vidro.",
    exemplos: ["Anéis de LED", "Globos", "Metal cobre", "Pendente industrial"],
    icone: "lustre",
    foto: { src: "/obras/lustre-aneis-vao.jpg", legenda: "Lustre de anéis no pé-direito duplo" },
  },
  {
    id: "spots",
    nome: "Spots",
    curto: "Embutir e sobrepor",
    uso: "Spots redondos, quadrados e cilíndricos para forro de gesso ou laje, com foco fixo ou direcionável.",
    exemplos: ["Embutir redondo", "Embutir quadrado", "Sobrepor cilíndrico", "Sobrepor quadrado"],
    icone: "spot",
    foto: { src: "/obras/auditorio-spots.jpg", legenda: "Spots embutidos em linhas no forro" },
  },
  {
    id: "trilhos",
    nome: "Trilhos energizados",
    curto: "Spots reposicionáveis",
    uso: "Trilhos que alimentam os spots ao longo de todo o comprimento: dá para encaixar, tirar e mudar a posição de cada um.",
    exemplos: ["Trilho energizado", "Spots para trilho"],
    icone: "trilho",
    foto: { src: "/obras/loja-calcados.jpg", legenda: "Trilho com spots sobre a vitrine de uma loja de calçados" },
  },
  {
    id: "balizadores",
    nome: "Balizadores e espetos",
    curto: "Jardim, piso e caminho",
    uso: "Balizadores de solo para marcar caminhos e espetos com foco direcionável para valorizar árvores e folhagens.",
    exemplos: ["Balizador de solo", "Espeto LED", "Lâmpada substituível"],
    icone: "balizador",
    foto: { src: "/obras/jardim-palmeira.jpg", legenda: "Espetos iluminando uma palmeira" },
  },
  {
    id: "refletores",
    nome: "Refletores e projetores",
    curto: "De 10 a 500 W",
    uso: "Refletores e projetores modulares para fachadas, quadras, galpões e áreas externas amplas.",
    exemplos: ["10 a 500 W", "Projetor modular"],
    icone: "refletor",
  },
  {
    id: "lampadas",
    nome: "Painéis, plafons e lâmpadas",
    curto: "Reposição do dia a dia",
    uso: "Painéis e plafons de embutir ou sobrepor e lâmpadas para reposição, inclusive modelos de filamento vintage.",
    exemplos: ["Painel LED", "Plafon", "Lâmpada vintage"],
    icone: "lampada",
  },
  {
    id: "postes",
    nome: "Postes e luminárias externas",
    curto: "Condomínios e vias",
    uso: "Postes e luminárias para áreas comuns de condomínios, estacionamentos e vias de circulação.",
    exemplos: ["Poste", "Luminária pública"],
    icone: "poste",
    foto: { src: "/obras/condominio.webp", legenda: "Área comum de condomínio iluminada" },
  },
];

/** Temperaturas de cor vendidas (confirmar com a loja), com a faixa de cada uma na régua do simulador */
export const faixasTemperatura = [
  {
    ate: 2900,
    k: 2700,
    nome: "Branco quente",
    uso: "Quartos, salas de estar e jantar. Luz de descanso, que deixa madeira e tecidos aconchegantes.",
  },
  {
    ate: 3500,
    k: 3000,
    nome: "Quente neutro",
    uso: "Marcenaria, nichos, escadas e fachadas. Próxima da luz original desta foto.",
  },
  {
    ate: 5000,
    k: 4000,
    nome: "Neutro",
    uso: "Cozinhas, banheiros, escritórios e lojas. Cores mais fiéis e boa leitura sem cansar.",
  },
  {
    ate: Infinity,
    k: 6500,
    nome: "Branco frio",
    uso: "Garagens, depósitos e áreas técnicas, onde importa mais enxergar detalhe do que criar clima.",
  },
];

export const navegacao = [
  { href: "#obras", rotulo: "Projetos" },
  { href: "#temperatura", rotulo: "Simular iluminação" },
  { href: "#produtos", rotulo: "Produtos" },
  { href: "#profissionais", rotulo: "Profissionais" },
  { href: "#loja", rotulo: "Visite a loja" },
  { href: "#meu-projeto", rotulo: "Montar meu projeto" },
];

/** Avisa o catálogo para abrir uma categoria (usado pelo menu do cabeçalho e pelo rodapé). */
export const EVENTO_CATEGORIA = "poaled:categoria";

export const avaliacoes = {
  nota: "4,9",
  total: 14,
  trechos: [
    "A loja tem uma variedade grande de produtos.",
    "Preços baixos em produtos de qualidade.",
    "Excelente atendimento, a equipe é muito atenciosa.",
  ],
};
