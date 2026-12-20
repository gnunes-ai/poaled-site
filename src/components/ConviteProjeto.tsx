"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import {
  abrirMeuProjeto,
  atualizarProjeto,
  mensagemDoProjeto,
  nomeDaTemperatura,
  projetoSuficiente,
  projetoTemAlgo,
  useMeuProjeto,
  type BlocoProjeto,
  type MeuProjeto,
} from "@/lib/meu-projeto";
import { categorias, contato, mensagens, obras, whatsapp } from "@/lib/site";
import { Botao, Rolar } from "./Botao";
import { IconeCoracao, PreviaMensagem } from "./MeuProjeto";
import { IconeTelefone, IconeWhatsapp } from "./Icones";
import { CURVA, Palavras, Surgir, useMenosMovimento } from "./anim";

/** Cor de cada temperatura vendida (as mesmas âncoras do simulador) */
const COR_DA_LUZ: Record<number, string> = {
  2700: "rgb(255 160 55)",
  3000: "rgb(255 194 104)",
  4000: "rgb(255 238 214)",
  6500: "rgb(200 224 252)",
};
/** Sem temperatura escolhida, a luz do projeto é um branco morno neutro */
const LUZ_PADRAO = "rgb(255 214 160)";

type Estado = "vazio" | "andamento" | "pronto";

function estadoDe(p: MeuProjeto): Estado {
  if (!projetoTemAlgo(p)) return "vazio";
  return projetoSuficiente(p) ? "pronto" : "andamento";
}

/** Quanto do projeto está preenchido (0 a 1): é a força com que a luz da ficha acende */
function forcaDe(p: MeuProjeto) {
  const partes = [
    p.referencias.length > 0,
    p.ambientes.length > 0,
    p.temperatura !== null,
    p.produtos.length > 0,
    Boolean(p.medidas.trim() || p.observacoes.trim()),
  ];
  return partes.filter(Boolean).length / partes.length;
}

const juntar = (itens: string[]) =>
  itens.length <= 1 ? (itens[0] ?? "") : `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`;

function IconeLampada() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3Z" />
    </svg>
  );
}

function IconeMais() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Botão com o mesmo desenho do Botao (que é sempre link), para ações que abrem o painel */
function BotaoAcao({
  children,
  onClick,
  variante = "primario",
  icone,
}: {
  children: React.ReactNode;
  onClick: () => void;
  variante?: "primario" | "contorno";
  icone?: React.ReactNode;
}) {
  return (
    <button type="button" className={`botao botao--${variante} botao--md`} onClick={onClick}>
      {icone ? <span className="botao__icone">{icone}</span> : null}
      <Rolar>{children}</Rolar>
    </button>
  );
}

const ROTULO_FALTA: Record<Exclude<BlocoProjeto, "referencias">, string> = {
  ambientes: "Ambientes",
  temperatura: "Tipo de luz",
  produtos: "Produtos",
  detalhes: "Medidas ou observações",
};

/**
 * Encerramento da página: o convite para montar o projeto e, conforme o visitante escolhe coisas pelo
 * site, a ficha do projeto dele. Lê e altera o mesmo projeto do painel (uma só fonte de dados).
 */
export function ConviteProjeto() {
  const p = useMeuProjeto();
  const reduzir = useMenosMovimento();
  const secao = useRef<HTMLElement>(null);
  const titulo = useRef<HTMLDivElement>(null);
  const aceso = useInView(titulo, { once: true, amount: 0.6 });

  // Com a seção na tela, os botões flutuantes (Meu projeto e WhatsApp) saem: as mesmas ações estão aqui
  useEffect(() => {
    const el = secao.current;
    if (!el) return;
    const raiz = document.documentElement;
    const obs = new IntersectionObserver(([e]) => raiz.toggleAttribute("data-convite-visivel", e.isIntersecting), {
      rootMargin: "0px 0px -20% 0px",
    });
    obs.observe(el);
    return () => {
      obs.disconnect();
      raiz.removeAttribute("data-convite-visivel");
    };
  }, []);

  const estado = estadoDe(p);
  const forca = forcaDe(p);
  const luz = p.temperatura ? COR_DA_LUZ[p.temperatura] : LUZ_PADRAO;
  const refs = p.referencias.map((s) => obras.find((o) => o.slug === s)).filter((o) => o !== undefined);
  const nomesProdutos = p.produtos.map((id) => categorias.find((c) => c.id === id)?.nome).filter((n) => n !== undefined);
  const detalhes = [p.medidas.trim(), p.observacoes.trim()].filter(Boolean).join(" · ");

  const linhas: { bloco: BlocoProjeto; rotulo: string; valor: string }[] = [];
  if (p.ambientes.length) linhas.push({ bloco: "ambientes", rotulo: "Ambientes", valor: juntar(p.ambientes) });
  if (p.temperatura) linhas.push({ bloco: "temperatura", rotulo: "Luz", valor: nomeDaTemperatura(p.temperatura) });
  if (nomesProdutos.length) linhas.push({ bloco: "produtos", rotulo: "Produtos", valor: juntar(nomesProdutos) });
  if (detalhes) linhas.push({ bloco: "detalhes", rotulo: "Detalhes", valor: detalhes });
  const faltam = (Object.keys(ROTULO_FALTA) as (keyof typeof ROTULO_FALTA)[]).filter(
    (b) => !linhas.some((l) => l.bloco === b),
  );

  const troca = reduzir ? { duration: 0 } : { duration: 0.32, ease: CURVA };
  const cabecalho = {
    vazio: { titulo: "Seu projeto ainda está apagado.", sub: "Cada escolha que você faz pelo site acende um pouco mais." },
    andamento: { titulo: "Seu projeto está acendendo.", sub: "Continue de onde parou ou envie para a loja como está." },
    pronto: { titulo: "Seu projeto está pronto para orçar.", sub: "A loja recebe tudo organizado, com as suas referências." },
  }[estado];

  return (
    <section
      ref={secao}
      id="meu-projeto"
      className={`convite${aceso ? " is-aceso" : ""}`}
      aria-labelledby="titulo-convite"
    >
      <div className="convite__texto">
        <Surgir className="convite__rotulo-caixa" y={12}>
          <p className="convite__rotulo">Meu projeto de iluminação</p>
        </Surgir>
        <div ref={titulo} className="convite__titulo-caixa">
          <Palavras
            id="titulo-convite"
            className="convite__titulo"
            partes={["Conte o que você quer", { texto: "iluminar.", classe: "contorno" }]}
          />
        </div>
        <Surgir atraso={0.15} className="convite__corpo">
          <p className="convite__sub">
            Escolha os ambientes, reúna suas referências e descubra a iluminação ideal para o seu espaço. Nosso time
            ajuda você a transformar essas ideias em um projeto.
          </p>
          <ul className="convite__garantias">
            <li>Sem compromisso</li>
            <li>Sem cadastro</li>
            <li>Atendimento personalizado</li>
          </ul>
        </Surgir>
        <Surgir atraso={0.25} className="convite__direto">
          <p>Prefere conversar direto?</p>
          <a href={whatsapp(mensagens.orcamento)} target="_blank" rel="noopener" className="link-icone">
            <IconeWhatsapp /> WhatsApp
          </a>
          <a href={contato.telefoneHref} className="link-icone">
            <IconeTelefone /> {contato.telefoneVisivel}
          </a>
        </Surgir>
      </div>

      <Surgir atraso={0.1} className="convite__ficha-caixa">
        <div
          className="ficha"
          data-estado={estado}
          style={{ "--luz": luz, "--forca": forca } as React.CSSProperties}
        >
          <div className="ficha__topo">
            {/* Lâmpada do projeto: o vidro enche de luz e o brilho cresce conforme o projeto é preenchido */}
            <span className="ficha__luz" aria-hidden="true">
              <svg viewBox="0 0 40 54" fill="none">
                <path
                  className="ficha__vidro"
                  d="M20 2.5C10.4 2.5 3.5 9.9 3.5 18.7c0 5.8 3 9.9 6.2 13 2 2 3.1 4.1 3.1 6.4v.9h14.4v-.9c0-2.3 1.1-4.4 3.1-6.4 3.2-3.1 6.2-7.2 6.2-13C36.5 9.9 29.6 2.5 20 2.5Z"
                />
                <path className="ficha__reflexo" d="M10.5 15.5c.6-3.6 3-6.5 6.4-7.6" />
                <path className="ficha__filamento" d="M16.4 39V29.5l1.9-4.3 1.7 3.4 1.7-3.4 1.9 4.3V39" />
                <rect className="ficha__rosca" x="12.8" y="40.6" width="14.4" height="3.4" rx="1.2" />
                <rect className="ficha__rosca" x="13.8" y="45.4" width="12.4" height="3.2" rx="1.2" />
                <path className="ficha__rosca" d="M17 50.4h6l-1.2 2.3h-3.6Z" />
              </svg>
            </span>
            <div className="ficha__status" aria-live="polite">
              <p className="ficha__titulo">{cabecalho.titulo}</p>
              <p className="ficha__sub">{cabecalho.sub}</p>
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {estado === "vazio" ? (
              <motion.div
                key="vazio"
                className="ficha__corpo"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={troca}
              >
                <ol className="ficha__passos">
                  <li>
                    <span className="ficha__passo-icone">
                      <IconeCoracao cheio={false} />
                    </span>
                    <p>
                      Toque no coração das fotos em <a href="#obras">Projetos</a> para guardar o que gostou.
                    </p>
                  </li>
                  <li>
                    <span className="ficha__passo-icone">
                      <IconeLampada />
                    </span>
                    <p>
                      Escolha o tipo de luz no <a href="#temperatura">simulador</a> e os{" "}
                      <a href="#produtos">produtos</a> que interessam.
                    </p>
                  </li>
                  <li>
                    <span className="ficha__passo-icone">
                      <IconeWhatsapp />
                    </span>
                    <p>Envie tudo pronto pelo WhatsApp. A loja indica o que usar e onde instalar.</p>
                  </li>
                </ol>
                <div className="ficha__acoes">
                  <BotaoAcao onClick={() => abrirMeuProjeto("ambientes")}>Começar meu projeto</BotaoAcao>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="cheio"
                className="ficha__corpo"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={troca}
              >
                <div className="ficha__bloco">
                  <div className="ficha__bloco-cabeca">
                    <p className="ficha__rotulo">
                      Referências{refs.length ? <span className="ficha__conta">{refs.length}</span> : null}
                    </p>
                    {refs.length ? (
                      <button type="button" className="ficha__editar" onClick={() => abrirMeuProjeto("referencias")}>
                        Editar<span className="so-leitor"> referências</span>
                      </button>
                    ) : null}
                  </div>
                  <ul className="ficha__refs" aria-label="Referências salvas">
                    <AnimatePresence initial={false} mode="popLayout">
                      {refs.map((o) => (
                        <motion.li
                          key={o.slug}
                          layout={!reduzir}
                          initial={{ opacity: 0, scale: 0.85 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.85 }}
                          transition={reduzir ? { duration: 0 } : { duration: 0.3, ease: CURVA }}
                        >
                          <a href={`#projeto-${o.slug}`} className="ficha__ref" title={o.titulo}>
                            <Image src={o.src} alt={o.titulo} width={120} height={150} sizes="80px" style={{ objectPosition: o.foco }} />
                          </a>
                          <button
                            type="button"
                            className="ficha__remover"
                            aria-label={`Remover ${o.titulo} do projeto`}
                            onClick={() =>
                              atualizarProjeto((x) => ({ ...x, referencias: x.referencias.filter((s) => s !== o.slug) }))
                            }
                          >
                            <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
                              <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
                            </svg>
                          </button>
                        </motion.li>
                      ))}
                      <motion.li key="mais" layout={!reduzir} transition={reduzir ? { duration: 0 } : { duration: 0.3, ease: CURVA }}>
                        <a href="#obras" className="ficha__ref ficha__ref--mais">
                          <IconeMais />
                          <span>{refs.length ? "Salvar mais" : "Salvar fotos"}</span>
                        </a>
                      </motion.li>
                    </AnimatePresence>
                  </ul>
                </div>

                {linhas.length ? (
                  <dl className="ficha__linhas">
                    {linhas.map((l) => (
                      <div key={l.bloco} className="ficha__linha">
                        <dt className="ficha__rotulo">{l.rotulo}</dt>
                        <dd>{l.valor}</dd>
                        <button type="button" className="ficha__editar" onClick={() => abrirMeuProjeto(l.bloco)}>
                          Editar<span className="so-leitor"> {l.rotulo.toLowerCase()}</span>
                        </button>
                      </div>
                    ))}
                  </dl>
                ) : null}

                {faltam.length ? (
                  <div className="ficha__faltam">
                    <p className="ficha__rotulo">{estado === "pronto" ? "Se quiser, acrescente" : "Para orçar, conte também"}</p>
                    <div className="ficha__faltam-lista">
                      {faltam.map((b) => (
                        <button key={b} type="button" onClick={() => abrirMeuProjeto(b)}>
                          <IconeMais />
                          {ROTULO_FALTA[b]}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="ficha__acoes">
                  {estado === "pronto" ? (
                    <>
                      <Botao href={whatsapp(mensagemDoProjeto(p))} icone={<IconeWhatsapp />} className="ficha__enviar">
                        Solicitar orçamento<span className="ficha__longo"> pelo WhatsApp</span>
                      </Botao>
                      <button type="button" className="ficha__secundario" onClick={() => abrirMeuProjeto()}>
                        Editar projeto
                      </button>
                    </>
                  ) : (
                    <>
                      <BotaoAcao onClick={() => abrirMeuProjeto(p.ambientes.length ? undefined : "ambientes")}>
                        Continuar meu projeto
                      </BotaoAcao>
                      <a href={whatsapp(mensagemDoProjeto(p))} target="_blank" rel="noopener" className="ficha__secundario">
                        Enviar como está
                      </a>
                    </>
                  )}
                </div>
                {estado === "pronto" ? (
                  <p className="ficha__nota">A mensagem já vai pronta, com os links das referências. Você revisa antes de enviar.</p>
                ) : null}
                <PreviaMensagem texto={mensagemDoProjeto(p)} className="ficha__previa" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Surgir>
    </section>
  );
}
