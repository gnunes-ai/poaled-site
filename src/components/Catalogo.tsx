"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useInView } from "motion/react";
import { EVENTO_CATEGORIA, categorias, mensagens, obras, whatsapp } from "@/lib/site";
import { Botao } from "./Botao";
import { BotaoAdicionar } from "./MeuProjeto";
import { IconeWhatsapp, tracosCategoria } from "./Icones";
import { CURVA, Palavras, Surgir } from "./anim";

/**
 * Vitrine do catálogo: lista de categorias à esquerda, palco à direita.
 * O ícone da categoria se desenha como um traço de LED acendendo.
 * No celular e no tablet em pé a mesma lista vira um acordeão: a categoria tocada acende e abre ali mesmo.
 * Na versão com e-commerce, o botão do palco passa a levar para a categoria da loja.
 */
// Deixa em minúsculas sem rebaixar siglas: "Perfis de LED" vira "perfis de LED".
function minusculo(nome: string) {
  return nome.replace(/\p{L}+/gu, (p) => (p === p.toUpperCase() && p.length > 1 ? p : p.toLowerCase()));
}

/** As fotos do catálogo são fotos de obras: reaproveita o ponto de foco já ajustado para cada uma */
function focoDaObra(src: string) {
  return obras.find((o) => o.src === src)?.foco;
}

/** Mesma largura em que o CSS troca a vitrine pelo acordeão */
const CELULAR = "(max-width: 860px)";

/** Traço de LED que se desenha: no palco ao trocar de categoria, no acordeão ao abrir */
function desenho(i: number, duracao = 0.9) {
  const atraso = i * duracao * 0.155;
  return {
    oculto: { pathLength: 0, opacity: 0 },
    visivel: {
      pathLength: 1,
      opacity: 1,
      transition: { pathLength: { duration: duracao, delay: atraso, ease: "easeInOut" }, opacity: { duration: 0.1, delay: atraso } },
    },
    saida: { opacity: 0, transition: { duration: 0.2 } },
  } as const;
}

export function Catalogo() {
  const [sel, setSel] = useState(0);
  const atual = categorias[sel];

  // Acordeão (celular): começa com a primeira aberta, para mostrar o que existe dentro de cada item
  const [aberta, setAberta] = useState<number | null>(0);
  // Item aberto acima do toque fecha sem animação; a página compensa a altura e o item tocado não foge do dedo
  const [imediato, setImediato] = useState<number | null>(null);
  const ancora = useRef<{ el: HTMLElement; topo: number } | null>(null);
  const abertaAgora = useRef(aberta);
  const acordeao = useRef<HTMLUListElement>(null);
  // Fotos dos itens fechados baixam quando a lista se aproxima: abrir não espera a rede
  const perto = useInView(acordeao, { once: true, margin: "500px 0px" });

  function abrir(i: number, el: HTMLElement | null) {
    if (aberta === i) {
      setAberta(null);
      return;
    }
    setImediato(aberta !== null && aberta < i ? aberta : null);
    ancora.current = el ? { el, topo: el.getBoundingClientRect().top } : null;
    setAberta(i);
    setSel(i);
  }

  // O menu do cabeçalho e o rodapé podem abrir uma categoria específica.
  useEffect(() => {
    const ouvir = (e: Event) => {
      const i = (e as CustomEvent<number>).detail;
      setSel(i);
      if (!window.matchMedia(CELULAR).matches) return;
      // Vindo do menu, o item aberto antes fecha sem animação: a rolagem até o novo não erra o alvo
      setImediato(abertaAgora.current);
      setAberta(i);
      // O link leva ao topo da seção; no celular segue até a categoria aberta
      window.setTimeout(() => {
        document.getElementById(`cat-${categorias[i].id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    };
    window.addEventListener(EVENTO_CATEGORIA, ouvir);
    return () => window.removeEventListener(EVENTO_CATEGORIA, ouvir);
  }, []);

  // Depois de abrir pelo toque: mantém o item no lugar e, se o conteúdo abrir abaixo da dobra,
  // rola só o necessário para mostrá-lo (sem tirar o item tocado da tela)
  useLayoutEffect(() => {
    abertaAgora.current = aberta;
    const a = ancora.current;
    ancora.current = null;
    if (!a || aberta === null) return;
    const deslocou = a.el.getBoundingClientRect().top - a.topo;
    if (Math.abs(deslocou) > 1) window.scrollBy({ top: deslocou, behavior: "instant" });
    const painel = document.getElementById(`painel-${categorias[aberta].id}`);
    const altura = painel?.firstElementChild?.scrollHeight ?? 0;
    const linha = a.el.getBoundingClientRect();
    const falta = Math.min(linha.bottom + altura + 16 - window.innerHeight, linha.top - 84);
    if (falta > 0) window.scrollBy({ top: falta, behavior: "smooth" });
  }, [aberta]);

  // A animação de fechar volta ao normal no quadro seguinte
  useEffect(() => {
    if (imediato === null) return;
    const id = requestAnimationFrame(() => setImediato(null));
    return () => cancelAnimationFrame(id);
  }, [imediato]);

  return (
    <section id="produtos" className="catalogo" aria-labelledby="titulo-catalogo">
      <div className="catalogo__topo">
        <Palavras
          id="titulo-catalogo"
          className="titulo-secao"
          partes={["O que você encontra na loja"]}
        />
        <Surgir atraso={0.15}>
          <p>
            Trabalhamos com marcas consolidadas. Escolha uma categoria e pergunte pelo modelo: a gente confirma medida e
            disponibilidade pelo WhatsApp ou na loja.
          </p>
        </Surgir>
      </div>

      {/* Computador e tablet deitado: lista + palco */}
      <div className="vitrine">
        <ul className="vitrine__lista" role="tablist" aria-label="Categorias de produtos" aria-orientation="vertical">
          {categorias.map((c, i) => (
            <Surgir key={c.id} como="li" atraso={i * 0.05} y={18}>
              <button
                type="button"
                role="tab"
                id={`aba-${c.id}`}
                aria-selected={sel === i}
                aria-controls="palco-catalogo"
                tabIndex={sel === i ? 0 : -1}
                className="vitrine__item"
                onClick={() => setSel(i)}
                onMouseEnter={() => {
                  if (window.matchMedia("(hover: hover)").matches) setSel(i);
                }}
                onKeyDown={(e) => {
                  const prox = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
                  if (!prox) return;
                  e.preventDefault();
                  const n = (sel + prox + categorias.length) % categorias.length;
                  setSel(n);
                  document.getElementById(`aba-${categorias[n].id}`)?.focus();
                }}
              >
                <span className="vitrine__led" aria-hidden="true" />
                <span className="vitrine__nome">{c.nome}</span>
                <span className="vitrine__curto">{c.curto}</span>
              </button>
            </Surgir>
          ))}
        </ul>

        <div className="palco" id="palco-catalogo" role="tabpanel" aria-labelledby={`aba-${atual.id}`}>
          {/* Fotos de todas as categorias empilhadas: trocar só muda a opacidade (CSS, ~200 ms).
              Uma troca nova retoma a transição de onde está, e o palco nunca fica vazio. */}
          <div className="palco__fotos">
            {categorias.map((c, i) => (
              <figure key={c.id} className={`palco__camada${sel === i ? " is-atual" : ""}`} aria-hidden={sel !== i}>
                {c.foto ? (
                  <>
                    <Image
                      src={c.foto.src}
                      alt={sel === i ? c.foto.legenda : ""}
                      fill
                      sizes="(max-width: 1200px) 55vw, 720px"
                      style={{ objectPosition: focoDaObra(c.foto.src) }}
                    />
                    <figcaption>{c.foto.legenda}</figcaption>
                  </>
                ) : (
                  <div className="palco__cena">
                    <span className="palco__spot" />
                    <svg className="palco__icone" viewBox="0 0 96 96" aria-hidden="true">
                      {tracosCategoria[c.icone].map((d) => (
                        <path key={d} d={d} />
                      ))}
                    </svg>
                  </div>
                )}
              </figure>
            ))}
          </div>

          {/* Texto e botão trocam na hora (a chave só refaz um leve realce de entrada) */}
          <div key={atual.id} className="palco__info">
            <div className="palco__cabeca">
              <motion.svg className="palco__marca" viewBox="0 0 96 96" initial="oculto" animate="visivel" aria-hidden="true">
                {tracosCategoria[atual.icone].map((d, i) => (
                  <motion.path key={d} d={d} variants={desenho(i, 0.55)} />
                ))}
              </motion.svg>
              <h3 className="palco__nome">{atual.nome}</h3>
            </div>
            <p className="palco__uso">{atual.uso}</p>
            <ul className="palco__exemplos" aria-label="Modelos e opções">
              {atual.exemplos.map((ex) => (
                <li key={ex}>{ex}</li>
              ))}
            </ul>
            <div className="palco__acoes">
              <Botao href={whatsapp(mensagens.produto(minusculo(atual.nome)))} icone={<IconeWhatsapp />}>
                {`Consultar ${minusculo(atual.nome)}`}
              </Botao>
              <BotaoAdicionar produto={atual.id} />
            </div>
          </div>
        </div>
      </div>

      {/* Celular e tablet em pé: a mesma lista, e a categoria tocada acende e abre ali mesmo */}
      <ul ref={acordeao} className="acordeao" aria-label="Categorias de produtos">
        {categorias.map((c, i) => {
          const estaAberta = aberta === i;
          return (
            <Surgir key={c.id} como="li" atraso={Math.min(i, 4) * 0.05} y={18}>
              <h3 className="acordeao__titulo">
                <button
                  type="button"
                  id={`cat-${c.id}`}
                  className="acordeao__botao"
                  aria-expanded={estaAberta}
                  aria-controls={`painel-${c.id}`}
                  onClick={(e) => abrir(i, e.currentTarget)}
                >
                  <span className="vitrine__led" aria-hidden="true" />
                  <span className="acordeao__textos">
                    <span className="acordeao__nome">{c.nome}</span>
                    <span className="acordeao__curto">{c.curto}</span>
                  </span>
                  <span className="acordeao__mais" aria-hidden="true" />
                </button>
              </h3>

              <div
                id={`painel-${c.id}`}
                className={`acordeao__painel${estaAberta ? " is-aberto" : ""}${imediato === i ? " is-imediato" : ""}`}
                inert={!estaAberta}
              >
                <div className="acordeao__dentro">
                  <div className="acordeao__conteudo">
                    {c.foto ? (
                      <figure className="acordeao__foto">
                        <motion.div
                          className="acordeao__foto-in"
                          initial={false}
                          animate={{ clipPath: estaAberta ? "inset(0% 0% 0% 0% round 16px)" : "inset(100% 0% 0% 0% round 16px)" }}
                          transition={{ duration: estaAberta ? 0.8 : 0, delay: estaAberta ? 0.1 : 0, ease: CURVA }}
                        >
                          <Image
                            src={c.foto.src}
                            alt={c.foto.legenda}
                            fill
                            sizes="92vw"
                            loading={perto ? "eager" : "lazy"}
                            style={{ objectPosition: focoDaObra(c.foto.src) }}
                          />
                        </motion.div>
                        <figcaption>{c.foto.legenda}</figcaption>
                      </figure>
                    ) : (
                      <div className="acordeao__cena" aria-hidden="true">
                        <span className="palco__spot" />
                        <motion.svg
                          className="palco__icone"
                          viewBox="0 0 96 96"
                          initial={false}
                          animate={estaAberta ? "visivel" : "oculto"}
                        >
                          {tracosCategoria[c.icone].map((d, k) => (
                            <motion.path key={d} d={d} variants={desenho(k)} />
                          ))}
                        </motion.svg>
                      </div>
                    )}
                    <p className="acordeao__uso">{c.uso}</p>
                    <ul className="palco__exemplos" aria-label={`Modelos e opções de ${minusculo(c.nome)}`}>
                      {c.exemplos.map((ex) => (
                        <li key={ex}>{ex}</li>
                      ))}
                    </ul>
                    <div className="palco__acoes">
                      <Botao href={whatsapp(mensagens.produto(minusculo(c.nome)))} icone={<IconeWhatsapp />}>
                        Consultar pelo WhatsApp
                      </Botao>
                      <BotaoAdicionar produto={c.id} />
                    </div>
                  </div>
                </div>
              </div>
            </Surgir>
          );
        })}
      </ul>
    </section>
  );
}
