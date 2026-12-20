"use client";

import Image, { getImageProps } from "next/image";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useInView } from "motion/react";
import {
  EVENTO_CATEGORIA,
  categorias,
  contato,
  linkDaObra,
  obras,
  tipos,
  whatsapp,
  type Obra,
  type Tipo,
} from "@/lib/site";
import { IconeInstagram, IconePinterest, IconeSeta, IconeWhatsapp } from "./Icones";
import { Botao } from "./Botao";
import { BotaoSalvar } from "./MeuProjeto";
import { CURVA, Palavras, Revelar, Surgir } from "./anim";
import { Lupa, fotoHD } from "./Lupa";

type Filtro = "Todas" | Tipo;

/** Deslize horizontal mínimo (px) para trocar de foto no celular */
const DESLIZE = 40;

/** Foto grande do visor: o <Image> e o pré-carregamento usam os mesmos valores, logo o mesmo arquivo */
const VISOR = {
  fill: true,
  quality: 90,
  sizes: "(max-width: 860px) 100vw, 44vw",
} as const;

/** Quantas fotos baixam ao mesmo tempo no pré-carregamento */
const SIMULTANEAS = 2;

/**
 * Baixa e decodifica as fotos do visor antes do toque, na ordem pedida (vizinhas da atual primeiro).
 * Assim a foto já está pronta quando a cortina de troca abre, sem tela vazia nem engasgo.
 */
function usePrecarregarVisor(limite: number, ordem: string[]) {
  const fila = useRef<string[]>([]);
  const estado = useRef({
    prontas: new Set<string>(),
    baixando: new Set<string>(),
    guardadas: [] as HTMLImageElement[],
  });

  useEffect(() => {
    if (limite === 0) return;
    // Economia de dados ligada: só a atual, a próxima e a anterior
    const economia = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    fila.current = ordem.slice(0, economia ? 3 : limite);
    const { prontas, baixando, guardadas } = estado.current;

    const bombear = () => {
      for (const src of fila.current) {
        if (baixando.size >= SIMULTANEAS) return;
        if (prontas.has(src) || baixando.has(src)) continue;
        baixando.add(src);
        const { srcSet, sizes } = getImageProps({
          ...VISOR,
          src: fotoHD(src),
          alt: "",
        }).props;
        const img = new window.Image();
        img.decoding = "async";
        // sizes antes do srcset: o navegador escolhe o mesmo tamanho que o <Image> vai pedir
        if (sizes) img.sizes = sizes;
        if (srcSet) img.srcset = srcSet;
        // Manter a referência segura o arquivo no cache de memória até a foto aparecer
        guardadas.push(img);
        img
          .decode()
          .catch(() => {})
          .finally(() => {
            baixando.delete(src);
            prontas.add(src);
            bombear();
          });
      }
    };
    bombear();
  }, [limite, ordem]);
}

/** Mensagem do botão "Quero uma iluminação assim", com o link direto da obra */
function mensagemDaObra(o: (typeof obras)[number]) {
  return `Olá! Vi o projeto "${o.titulo}" no site da PoaLed e gostaria de fazer algo semelhante. Posso enviar uma foto e as medidas?\n${linkDaObra(o.slug)}`;
}

const PREFIXO_LINK = "#projeto-";

function IconeTelaCheia() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>
  );
}

function IconeCompartilhar() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9">
      <circle cx="18" cy="5" r="2.6" />
      <circle cx="6" cy="12" r="2.6" />
      <circle cx="18" cy="19" r="2.6" />
      <path d="m8.3 10.8 7.4-4.4M8.3 13.2l7.4 4.4" />
    </svg>
  );
}

function IconeCopiado() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

type Camada = { obra: Obra; id: number; dir: number };

/**
 * Uma foto do visor. Só aparece depois de baixada e decodificada (até lá a anterior continua inteira
 * por baixo) e entra só com opacidade e transform, que a placa de vídeo anima sem repintar a foto.
 */
function CamadaVisor({
  camada,
  imediata,
  aoMostrar,
}: {
  camada: Camada;
  imediata: boolean;
  aoMostrar: (id: number) => void;
}) {
  const [pronta, setPronta] = useState(imediata);
  const { obra, dir } = camada;
  return (
    <motion.figure
      className="obras__destaque"
      initial={false}
      animate={pronta ? { opacity: 1, x: 0, scale: 1 } : { opacity: 0, x: dir * 28, scale: 1.025 }}
      transition={{ duration: 0.42, ease: CURVA }}
      onAnimationComplete={() => {
        if (pronta) aoMostrar(camada.id);
      }}
    >
      <Image
        {...VISOR}
        src={fotoHD(obra.src)}
        alt={`${obra.titulo}: ${obra.tecnica.toLowerCase()}`}
        className="obras__foto"
        style={{ objectPosition: obra.foco }}
        onLoad={(e) => {
          const img = e.currentTarget;
          // decode() termina fora da thread principal: a foto entra sem engasgar a animação
          img
            .decode()
            .catch(() => {})
            .finally(() => setPronta(true));
        }}
      />
    </motion.figure>
  );
}

/** Título e texto: não mudam ao trocar de foto, então não são redesenhados */
const CabecalhoObras = memo(function CabecalhoObras() {
  return (
    <>
      <Palavras id="titulo-obras" className="titulo-secao obras__titulo" partes={["Projetos iluminados pela PoaLed"]} />
      <Surgir atraso={0.1} className="obras__intro-caixa">
        <p className="obras__intro">
          Fotos reais de projetos executados: casas, jardins, fachadas e espaços comerciais.
        </p>
      </Surgir>
    </>
  );
});

const Filtros = memo(function Filtros({ filtro, aoFiltrar }: { filtro: Filtro; aoFiltrar: (f: Filtro) => void }) {
  return (
    <Surgir atraso={0.15} className="obras__filtros">
      <LayoutGroup>
        <div className="filtros" role="group" aria-label="Filtrar projetos por tipo">
          {(["Todas", ...tipos] as Filtro[]).map((f) => (
            <button key={f} type="button" aria-pressed={filtro === f} onClick={() => aoFiltrar(f)}>
              {filtro === f ? (
                <motion.span
                  layoutId="filtro-ativo"
                  className="filtros__fundo"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              ) : null}
              <span className="filtros__texto">{f}</span>
            </button>
          ))}
        </div>
      </LayoutGroup>
    </Surgir>
  );
});

/** Uma miniatura: ao trocar de foto, só a que perde e a que ganha a marcação são redesenhadas */
const Miniatura = memo(function Miniatura({
  obra,
  i,
  ativa,
  filtro,
  aoEscolher,
}: {
  obra: Obra;
  i: number;
  ativa: boolean;
  filtro: Filtro;
  aoEscolher: (i: number) => void;
}) {
  return (
    <motion.li
      layout
      layoutDependency={filtro}
      initial={{ opacity: 0, scale: 0.9, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.35, delay: i * 0.02, ease: CURVA }}
    >
      <button type="button" aria-pressed={ativa} aria-label={obra.titulo} onClick={() => aoEscolher(i)}>
        <Image
          src={obra.src}
          alt=""
          width={180}
          height={240}
          sizes="(max-width: 860px) 28vw, 140px"
          style={{ objectPosition: obra.foco }}
        />
      </button>
    </motion.li>
  );
});

const MaisProjetos = memo(function MaisProjetos() {
  return (
    <Surgir atraso={0.1} className="obras__mais-caixa">
      <p className="obras__mais">
        Mais projetos no{" "}
        <a href={contato.pinterest} target="_blank" rel="noopener" className="link-icone">
          <IconePinterest /> Pinterest
        </a>{" "}
        e no{" "}
        <a href={contato.instagram} target="_blank" rel="noopener" className="link-icone">
          <IconeInstagram /> Instagram
        </a>
      </p>
    </Surgir>
  );
});

export function Obras() {
  const [filtro, setFiltro] = useState<Filtro>("Todas");
  // direcao: 1 = próxima (a foto nova entra pela direita), -1 = anterior (entra pela esquerda)
  const [nav, setNav] = useState({ indice: 0, direcao: 1 });
  const { indice, direcao } = nav;
  // Projeto cujo link acabou de ser copiado (trocar de projeto apaga o aviso sozinho)
  const [cheiaAberta, setCheiaAberta] = useState(false);
  const [copiadoDe, setCopiadoDe] = useState<string | null>(null);
  const toque = useRef<{ x: number; y: number } | null>(null);
  const toqueCheio = useRef<{ x: number; y: number } | null>(null);
  const miniaturas = useRef<HTMLUListElement>(null);
  const secao = useRef<HTMLElement>(null);
  const telaCheia = useRef<HTMLDialogElement>(null);
  // Pré-carregamento em duas etapas: perto da galeria, só a atual e as vizinhas;
  // com a galeria na tela, todas (quem não rola até aqui não gasta dados com as fotos)
  const perto = useInView(secao, { once: true, margin: "600px 0px" });
  const vendo = useInView(secao, { once: true, amount: 0.25 });

  const lista = useMemo(() => (filtro === "Todas" ? obras : obras.filter((o) => o.tipo === filtro)), [filtro]);
  const posicao = Math.min(indice, lista.length - 1);
  const atual = lista[posicao];

  // Ordem de prioridade: atual, próxima, anterior, +2, -2... e por fim as obras fora do filtro
  const ordem = useMemo(() => {
    const n = lista.length;
    const fila: string[] = [];
    for (let d = 0; d < n; d++) {
      for (const passo of d === 0 ? [0] : [d, -d]) {
        const src = lista[(((posicao + passo) % n) + n) % n].src;
        if (!fila.includes(src)) fila.push(src);
      }
    }
    for (const o of obras) if (!fila.includes(o.src)) fila.push(o.src);
    return fila;
  }, [lista, posicao]);

  usePrecarregarVisor(vendo ? ordem.length : perto ? 3 : 0, ordem);

  // Camadas do visor, em ordem: a de baixo é a última que terminou de aparecer, a de cima é a escolhida.
  // Trocar de foto empilha uma nova por cima; quando ela termina de entrar, as de baixo saem.
  const [camadas, setCamadas] = useState<Camada[]>(() => [{ obra: atual, id: 0, dir: 1 }]);
  const [baseId, setBaseId] = useState(0);
  const topo = camadas[camadas.length - 1];
  if (topo.obra.src !== atual.src) {
    // Ajuste durante a renderização (estado que acompanha outro estado), sem efeito nem quadro extra
    const base = camadas.find((c) => c.id === baseId) ?? camadas[0];
    const meio = topo.id !== base.id ? [topo] : [];
    setCamadas([base, ...meio, { obra: atual, id: topo.id + 1, dir: direcao }]);
  }
  const aoMostrar = (id: number) => {
    setBaseId(id);
    setCamadas((atuais) => {
      const resto = atuais.filter((c) => c.id >= id);
      return resto.length === atuais.length ? atuais : resto;
    });
  };

  const filtrar = useCallback((f: Filtro) => {
    setFiltro(f);
    setNav({ indice: 0, direcao: 1 });
  }, []);

  const escolher = useCallback((i: number) => {
    setNav((n) => (n.indice === i ? n : { indice: i, direcao: i >= n.indice ? 1 : -1 }));
  }, []);

  const total = lista.length;
  const passar = useCallback(
    (passo: 1 | -1) => {
      setNav((n) => {
        const pos = Math.min(n.indice, total - 1);
        return { indice: (pos + passo + total) % total, direcao: passo };
      });
    },
    [total],
  );

  const abrirTelaCheia = () => {
    const d = telaCheia.current;
    if (d && !d.open) {
      d.showModal();
      setCheiaAberta(true);
    }
  };

  // Link direto (/#projeto-<slug>): abre a obra pedida, inclusive quando o link muda com a página aberta
  useEffect(() => {
    const abrirDoLink = () => {
      const h = decodeURIComponent(window.location.hash);
      if (!h.startsWith(PREFIXO_LINK)) return;
      const i = obras.findIndex((o) => o.slug === h.slice(PREFIXO_LINK.length));
      if (i < 0) return;
      setFiltro("Todas");
      setNav({ indice: i, direcao: 1 });
      requestAnimationFrame(() => secao.current?.scrollIntoView({ block: "start" }));
    };
    abrirDoLink();
    window.addEventListener("hashchange", abrirDoLink);
    return () => window.removeEventListener("hashchange", abrirDoLink);
  }, []);

  // No celular as miniaturas rolam na horizontal: a ativa vem para o centro da faixa
  useEffect(() => {
    const ul = miniaturas.current;
    if (!ul || ul.scrollWidth <= ul.clientWidth) return;
    const ativa = ul.querySelector<HTMLElement>('button[aria-pressed="true"]');
    if (!ativa) return;
    const a = ativa.getBoundingClientRect();
    const u = ul.getBoundingClientRect();
    ul.scrollTo({
      left: ul.scrollLeft + a.left - u.left - (u.width - a.width) / 2,
      behavior: "smooth",
    });
  }, [atual.src]);

  async function compartilhar() {
    const url = linkDaObra(atual.slug);
    // Tela de compartilhar do sistema (apps, copiar link...) em qualquer aparelho que tenha;
    // só navegadores sem ela (ex.: Firefox no computador) copiam o link direto
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${atual.titulo} · PoaLed`,
          text: `${atual.titulo}, projeto de iluminação da PoaLed`,
          url,
        });
      } catch {
        // cancelado pelo visitante
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiadoDe(atual.slug);
      window.setTimeout(() => setCopiadoDe(null), 2200);
    } catch {
      window.prompt("Copie o link do projeto:", url);
    }
  }

  const produtosDaObra = atual.produtos
    .map((id) => ({ id, i: categorias.findIndex((c) => c.id === id) }))
    .filter((p) => p.i >= 0);

  return (
    <section ref={secao} id="obras" className="obras" aria-labelledby="titulo-obras">
      <Revelar className="obras__visor">
        {/* Toque: deslizar para o lado troca a foto; toque parado abre em tela cheia;
            na vertical a página rola normalmente (touch-action: pan-y) */}
        <div
          className="obras__deslize"
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse") toque.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={(e) => {
            const t = toque.current;
            toque.current = null;
            if (!t) return;
            const dx = e.clientX - t.x;
            const dy = e.clientY - t.y;
            if (Math.abs(dx) > DESLIZE && Math.abs(dx) > Math.abs(dy) * 1.3) passar(dx < 0 ? 1 : -1);
            else if (Math.hypot(dx, dy) < 10) abrirTelaCheia();
          }}
          onPointerCancel={() => {
            toque.current = null;
          }}
        />
        {camadas.map((c) => (
          <CamadaVisor key={c.id} camada={c} imediata={c.id === 0} aoMostrar={aoMostrar} />
        ))}
        {/* Clique na foto (mouse) também abre em tela cheia */}
        <div className="obras__abrir" onClick={abrirTelaCheia}>
          <Lupa src={atual.src} foco={atual.foco} />
        </div>
        <BotaoSalvar slug={atual.slug} titulo={atual.titulo} className="obras__salvar" />
        <button
          type="button"
          className="obras__cheia"
          onClick={abrirTelaCheia}
          aria-label={`Ver ${atual.titulo} em tela cheia`}
        >
          <IconeTelaCheia />
        </button>
        <div className="obras__navegar">
          <button type="button" aria-label="Projeto anterior" onClick={() => passar(-1)}>
            <IconeSeta className="obras__seta-voltar" />
          </button>
          <span aria-hidden="true">
            {posicao + 1} / {lista.length}
          </span>
          <button type="button" aria-label="Próximo projeto" onClick={() => passar(1)}>
            <IconeSeta />
          </button>
        </div>
      </Revelar>

      <div className="obras__painel">
        <CabecalhoObras />
        <Filtros filtro={filtro} aoFiltrar={filtrar} />

        {/* Projeto escolhido: troca na hora (a chave só refaz um realce curto de entrada) */}
        <div className="obras__projeto" aria-live="polite">
          <div key={atual.slug} className="obras__projeto-in">
            <h3 className="obras__nome">{atual.titulo}</h3>
            <p className="obras__descricao">{atual.descricao}</p>
            {produtosDaObra.length ? (
              <div className="obras__produtos">
                <span>Produtos para este efeito</span>
                <ul>
                  {produtosDaObra.map((p) => (
                    <li key={p.id}>
                      <a
                        href="#produtos"
                        onClick={() => window.dispatchEvent(new CustomEvent(EVENTO_CATEGORIA, { detail: p.i }))}
                      >
                        {categorias[p.i].nome}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="obras__acoes">
              <Botao href={whatsapp(mensagemDaObra(atual))} icone={<IconeWhatsapp />} tamanho="sm">
                Quero uma iluminação assim
              </Botao>
              <button
                type="button"
                className="obras__compartilhar"
                onClick={compartilhar}
                aria-label={copiadoDe === atual.slug ? "Link do projeto copiado" : "Compartilhar projeto"}
                title="Compartilhar"
              >
                {copiadoDe === atual.slug ? <IconeCopiado /> : <IconeCompartilhar />}
                {copiadoDe === atual.slug ? (
                  <span className="obras__copiado" role="status">
                    Link copiado
                  </span>
                ) : null}
              </button>
            </div>
          </div>
        </div>

        <motion.ul
          ref={miniaturas}
          className="obras__miniaturas"
          aria-label="Escolha um projeto"
          layout
          layoutDependency={filtro}
        >
          <AnimatePresence mode="popLayout">
            {lista.map((o, i) => (
              <Miniatura key={o.src} obra={o} i={i} ativa={o.src === atual.src} filtro={filtro} aoEscolher={escolher} />
            ))}
          </AnimatePresence>
        </motion.ul>

        <MaisProjetos />
      </div>

      {/* Tela cheia: setas do teclado e da tela, deslize no celular, Esc ou X para fechar */}
      <dialog
        ref={telaCheia}
        className="tela-cheia"
        onClose={() => setCheiaAberta(false)}
        aria-label={`${atual.titulo}, foto em tela cheia`}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") passar(1);
          else if (e.key === "ArrowLeft") passar(-1);
        }}
      >
        {cheiaAberta ? (
          <>
            <div className="tela-cheia__topo">
              <p>
                <span className="tela-cheia__conta">
                  {posicao + 1} / {lista.length}
                </span>
                <strong>{atual.titulo}</strong>
              </p>
              <BotaoSalvar slug={atual.slug} titulo={atual.titulo} className="tela-cheia__salvar" />
              <button
                type="button"
                className="tela-cheia__fechar"
                onClick={() => telaCheia.current?.close()}
                aria-label="Fechar tela cheia"
                autoFocus
              >
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <div
              className="tela-cheia__palco"
              onPointerDown={(e) => {
                toqueCheio.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerUp={(e) => {
                const t = toqueCheio.current;
                toqueCheio.current = null;
                if (!t || e.pointerType === "mouse") return;
                const dx = e.clientX - t.x;
                if (Math.abs(dx) > DESLIZE && Math.abs(dx) > Math.abs(e.clientY - t.y)) passar(dx < 0 ? 1 : -1);
              }}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={atual.src}
                  className="tela-cheia__foto"
                  initial={{ opacity: 0, x: direcao * 36 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: direcao * -36 }}
                  transition={{ duration: 0.3, ease: CURVA }}
                >
                  {/* Por baixo, o mesmo arquivo do visor (já no cache): a foto aparece na hora */}
                  <Image {...VISOR} src={fotoHD(atual.src)} alt="" aria-hidden="true" />
                  <Image
                    src={fotoHD(atual.src)}
                    alt={`${atual.titulo}: ${atual.tecnica.toLowerCase()}`}
                    fill
                    quality={90}
                    sizes="100vw"
                    loading="eager"
                  />
                </motion.div>
              </AnimatePresence>
              <button
                type="button"
                className="tela-cheia__seta tela-cheia__seta--voltar"
                aria-label="Projeto anterior"
                onClick={() => passar(-1)}
              >
                <IconeSeta className="obras__seta-voltar" />
              </button>
              <button
                type="button"
                className="tela-cheia__seta tela-cheia__seta--ir"
                aria-label="Próximo projeto"
                onClick={() => passar(1)}
              >
                <IconeSeta />
              </button>
            </div>
            <div className="tela-cheia__base">
              <p>{atual.descricao}</p>
              <Botao href={whatsapp(mensagemDaObra(atual))} icone={<IconeWhatsapp />} tamanho="sm">
                Quero uma iluminação assim
              </Botao>
            </div>
          </>
        ) : null}
      </dialog>
    </section>
  );
}
