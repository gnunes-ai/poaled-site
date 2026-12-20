"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import {
  AMBIENTES,
  COR_DA_LUZ,
  EVENTO_ABRIR_PROJETO,
  LIMITE_MEDIDAS,
  LIMITE_OBSERVACOES,
  abrirMeuProjeto,
  alternar,
  atualizarProjeto,
  luzDoAmbiente,
  luzDoProjeto,
  mensagemDoProjeto,
  nomeDaTemperatura,
  projetoTemAlgo,
  projetoVazio,
  totalDoProjeto,
  useMeuProjeto,
} from "@/lib/meu-projeto";
import { categorias, faixasTemperatura, obras, whatsapp } from "@/lib/site";
import { Botao } from "./Botao";
import { IconeWhatsapp } from "./Icones";

export function IconeCoracao({ cheio }: { cheio: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M12 20s-7.5-4.6-9.2-9.4C1.7 7.4 3.8 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.2 0 5.3 2.9 4.2 6.1C19.5 15.4 12 20 12 20Z"
        fill={cheio ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Coração das fotos da galeria: guarda a obra como referência do projeto */
export function BotaoSalvar({ slug, titulo, className = "" }: { slug: string; titulo: string; className?: string }) {
  const p = useMeuProjeto();
  const salva = p.referencias.includes(slug);
  return (
    <button
      type="button"
      className={`salvar${salva ? " is-salva" : ""} ${className}`}
      aria-pressed={salva}
      aria-label={salva ? `${titulo}: salva no meu projeto (tocar remove)` : `Salvar ${titulo} no meu projeto`}
      onClick={() => atualizarProjeto((x) => ({ ...x, referencias: alternar(x.referencias, slug) }))}
    >
      <IconeCoracao cheio={salva} />
      <span className="salvar__texto" aria-hidden="true">
        {salva ? "Salva" : "Salvar"}
      </span>
    </button>
  );
}

/** "Adicionar ao meu projeto" para uma categoria do catálogo ou uma temperatura do simulador */
export function BotaoAdicionar({ produto, temperatura, className = "" }: { produto?: string; temperatura?: number; className?: string }) {
  const p = useMeuProjeto();
  const dentro = produto ? p.produtos.includes(produto) : p.temperatura === temperatura;
  const alvo = produto ? categorias.find((c) => c.id === produto)?.nome : temperatura ? `${temperatura} K` : "";
  // Só pulsa quando a pessoa acabou de adicionar (não ao carregar um projeto já salvo)
  const [acendeu, setAcendeu] = useState(false);
  return (
    <button
      type="button"
      className={`adicionar${dentro ? " is-dentro" : ""}${acendeu && dentro ? " is-acendeu" : ""} ${className}`}
      aria-pressed={dentro}
      onAnimationEnd={(e) => {
        if (e.animationName === "adicionar-acende") setAcendeu(false);
      }}
      onClick={() => {
        setAcendeu(!dentro);
        atualizarProjeto((x) =>
          produto
            ? { ...x, produtos: alternar(x.produtos, produto) }
            : { ...x, temperatura: x.temperatura === temperatura ? null : (temperatura ?? null) },
        );
      }}
    >
      <span className="adicionar__sinal" aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <g className="adicionar__mais">
            <path d="M7 12h10" />
            <path d="M12 7v10" />
          </g>
          <path className="adicionar__check" d="M6.8 12.6l3.4 3.3 7-7.4" pathLength={1} />
        </svg>
      </span>
      {/* Os dois textos ocupam a mesma célula: o botão não muda de largura na troca */}
      <span className="adicionar__rotulos">
        <span className="adicionar__rotulo adicionar__rotulo--fora" aria-hidden={dentro}>
          Adicionar ao meu projeto<span className="so-leitor">: {alvo}</span>
        </span>
        <span className="adicionar__rotulo adicionar__rotulo--dentro" aria-hidden={!dentro}>
          No meu projeto<span className="so-leitor">: {alvo} (tocar remove)</span>
        </span>
      </span>
    </button>
  );
}

/** Texto exato que vai para o WhatsApp: o resumo abrevia, aqui dá para ler tudo antes de enviar */
export function PreviaMensagem({ texto, className = "" }: { texto: string; className?: string }) {
  return (
    <details className={`previa ${className}`}>
      <summary>Ver a mensagem completa</summary>
      <p className="previa__texto">{texto}</p>
    </details>
  );
}

/** Atalho para abrir o painel em seções sem nada para salvar (rodapé, galeria) */
export function BotaoAbrirProjeto({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <button type="button" className={`abrir-projeto ${className}`} onClick={() => abrirMeuProjeto()}>
      {children}
    </button>
  );
}

function Escolhas({
  rotulo,
  itens,
  marcado,
  aoTocar,
}: {
  rotulo: string;
  itens: { valor: string; texto: string }[];
  marcado: (v: string) => boolean;
  aoTocar: (v: string) => void;
}) {
  return (
    <div className="projeto__escolhas" role="group" aria-label={rotulo}>
      {itens.map((i) => (
        <button key={i.valor} type="button" aria-pressed={marcado(i.valor)} onClick={() => aoTocar(i.valor)}>
          {i.texto}
        </button>
      ))}
    </div>
  );
}

/** Botão flutuante + painel com o projeto montado e o envio pelo WhatsApp */
export function MeuProjeto() {
  const p = useMeuProjeto();
  const total = totalDoProjeto(p);
  // Só com medidas ou observações ainda não há itens para contar, mas há projeto para continuar
  const temAlgo = projetoTemAlgo(p);
  const dialogo = useRef<HTMLDialogElement>(null);
  const [confirmarLimpeza, setConfirmarLimpeza] = useState(false);
  const idTitulo = useId();
  const idMedidas = useId();
  const idObs = useId();

  // Sinaliza para o CSS que há projeto em andamento (a abertura tira o convite para rolar do caminho do atalho)
  useEffect(() => {
    document.documentElement.toggleAttribute("data-projeto-ativo", temAlgo);
  }, [temAlgo]);

  useEffect(() => {
    const abrir = (e: Event) => {
      const d = dialogo.current;
      if (!d) return;
      if (!d.open) d.showModal();
      // Pedido de um bloco ("Editar ambientes"...): rola até ele e põe o foco no primeiro controle
      const bloco = (e as CustomEvent<string | undefined>).detail;
      const alvo = bloco ? d.querySelector<HTMLElement>(`[data-bloco="${bloco}"]`) : null;
      if (alvo) {
        alvo.scrollIntoView({ block: "start" });
        alvo.querySelector<HTMLElement>("button, input, textarea, a")?.focus({ preventScroll: true });
      }
    };
    window.addEventListener(EVENTO_ABRIR_PROJETO, abrir);
    return () => window.removeEventListener(EVENTO_ABRIR_PROJETO, abrir);
  }, []);

  const fechar = () => dialogo.current?.close();
  const irParaProjetos = () => {
    fechar();
    document.getElementById("obras")?.scrollIntoView({ behavior: "smooth" });
  };

  const refs = p.referencias.map((s) => obras.find((o) => o.slug === s)!).filter(Boolean);
  const luz = luzDoProjeto(p);
  const variosAmbientes = p.ambientes.length >= 2;
  const nomesProdutos = p.produtos.map((id) => categorias.find((c) => c.id === id)?.nome).filter(Boolean);

  return (
    <>
      {/* Aparece quando há algo salvo; a contagem refaz um pulso a cada item novo */}
      <button
        type="button"
        className={`projeto-flutuante${temAlgo ? " is-visivel" : ""}${total > 0 ? "" : " is-sem-conta"}`}
        onClick={() => abrirMeuProjeto()}
        aria-label={
          total > 0
            ? `Meu projeto de iluminação: ${total} ${total === 1 ? "item" : "itens"}`
            : "Continuar meu projeto de iluminação"
        }
        tabIndex={temAlgo ? 0 : -1}
        aria-hidden={!temAlgo}
      >
        <IconeCoracao cheio />
        <span>{total > 0 ? "Meu projeto" : "Continuar projeto"}</span>
        {total > 0 ? (
          <span key={total} className="projeto-flutuante__conta">
            {total}
          </span>
        ) : null}
      </button>

      <dialog
        ref={dialogo}
        className="projeto"
        aria-labelledby={idTitulo}
        onClose={() => setConfirmarLimpeza(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) fechar();
        }}
      >
        <div className="projeto__caixa">
          <header className="projeto__topo">
            <div>
              <h2 id={idTitulo}>Meu projeto de iluminação</h2>
              <p>Junte referências e preferências e mande tudo de uma vez. Fica salvo só neste aparelho, sem cadastro.</p>
            </div>
            <button type="button" className="projeto__fechar" onClick={fechar} aria-label="Fechar">
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </header>

          <section className="projeto__bloco" aria-label="Referências salvas" data-bloco="referencias">
            <h3>Referências salvas</h3>
            {refs.length ? (
              <ul className="projeto__refs">
                {refs.map((o) => (
                  <li key={o.slug}>
                    <Image src={o.src} alt="" width={120} height={150} sizes="120px" style={{ objectPosition: o.foco }} />
                    <span>{o.titulo}</span>
                    <button
                      type="button"
                      className="projeto__remover"
                      aria-label={`Remover ${o.titulo}`}
                      onClick={() => atualizarProjeto((x) => ({ ...x, referencias: x.referencias.filter((s) => s !== o.slug) }))}
                    >
                      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                        <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="projeto__vazio">
                Nenhuma ainda. Toque no coração das fotos em{" "}
                <button type="button" className="link-linha" onClick={irParaProjetos}>
                  Projetos
                </button>{" "}
                para guardar o que gostou.
              </p>
            )}
          </section>

          <section className="projeto__bloco" data-bloco="ambientes">
            <h3>Ambientes que quer iluminar</h3>
            <Escolhas
              rotulo="Ambientes"
              itens={AMBIENTES.map((a) => ({ valor: a, texto: a }))}
              marcado={(v) => p.ambientes.includes(v)}
              aoTocar={(v) => atualizarProjeto((x) => ({ ...x, ambientes: alternar(x.ambientes, v) }))}
            />
          </section>

          <section className="projeto__bloco" data-bloco="temperatura">
            <h3>Iluminação preferida</h3>
            {/* Com vários ambientes: uma escolha vale para todos e, abaixo, cada um pode ter a sua */}
            {variosAmbientes ? (
              <p className="projeto__luz-dica">Escolha uma luz para todos ou ajuste cada ambiente.</p>
            ) : null}
            {variosAmbientes ? <p className="projeto__luz-nome">Todos os ambientes</p> : null}
            <Escolhas
              rotulo={variosAmbientes ? "Temperatura de cor para todos os ambientes" : "Temperatura de cor"}
              itens={[
                ...faixasTemperatura.map((f) => ({ valor: String(f.k), texto: `${f.k} K · ${f.nome}` })),
                { valor: "nao-sei", texto: "Ainda não sei" },
              ]}
              // Ambientes com luzes diferentes: nenhuma opção geral fica marcada
              marcado={(v) => luz.tipo === "unica" && (v === "nao-sei" ? luz.k === null : luz.k === Number(v))}
              aoTocar={(v) =>
                atualizarProjeto((x) => ({ ...x, temperatura: v === "nao-sei" ? null : Number(v), luzPorAmbiente: {} }))
              }
            />
            {variosAmbientes ? (
              <ul className="projeto__luzes">
                {p.ambientes.map((a) => {
                  const k = luzDoAmbiente(p, a);
                  const escolher = (valor: number | null) =>
                    atualizarProjeto((x) => ({ ...x, luzPorAmbiente: { ...x.luzPorAmbiente, [a]: valor } }));
                  return (
                    <li key={a} className="projeto__luz">
                      <p className="projeto__luz-nome" aria-hidden="true">
                        {a}
                      </p>
                      <div className="projeto__escolhas projeto__escolhas--luz" role="group" aria-label={`Luz para ${a}`}>
                        {faixasTemperatura.map((f) => (
                          <button
                            key={f.k}
                            type="button"
                            aria-pressed={k === f.k}
                            aria-label={`${f.k} K, ${f.nome}`}
                            onClick={() => escolher(f.k)}
                          >
                            <span className="projeto__ponto" style={{ background: COR_DA_LUZ[f.k] }} aria-hidden="true" />
                            {f.k}
                          </button>
                        ))}
                        <button type="button" aria-pressed={k === null} onClick={() => escolher(null)}>
                          Não sei
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </section>

          <section className="projeto__bloco" data-bloco="produtos">
            <h3>Produtos de interesse</h3>
            <Escolhas
              rotulo="Produtos"
              itens={categorias.map((c) => ({ valor: c.id, texto: c.nome }))}
              marcado={(v) => p.produtos.includes(v)}
              aoTocar={(v) => atualizarProjeto((x) => ({ ...x, produtos: alternar(x.produtos, v) }))}
            />
          </section>

          <section className="projeto__bloco projeto__campos" data-bloco="detalhes">
            <label htmlFor={idMedidas}>
              Medidas aproximadas <span>(opcional)</span>
            </label>
            <input
              id={idMedidas}
              type="text"
              value={p.medidas}
              maxLength={LIMITE_MEDIDAS}
              placeholder="Ex.: sala de 4 × 5 m, escada com 15 degraus"
              onChange={(e) => atualizarProjeto((x) => ({ ...x, medidas: e.target.value }))}
            />
            <label htmlFor={idObs}>
              Observações <span>(opcional)</span>
            </label>
            <textarea
              id={idObs}
              rows={3}
              value={p.observacoes}
              maxLength={LIMITE_OBSERVACOES}
              placeholder="O que você imagina, prazo da obra, se já tem forro ou marcenaria…"
              onChange={(e) => atualizarProjeto((x) => ({ ...x, observacoes: e.target.value }))}
            />
          </section>

          <section className="projeto__resumo" aria-label="Resumo do projeto">
            <h3>Resumo</h3>
            <dl>
              <div>
                <dt>Ambientes</dt>
                <dd>{p.ambientes.length ? p.ambientes.join(", ") : "—"}</dd>
              </div>
              <div>
                <dt>Iluminação</dt>
                <dd>
                  {luz.tipo === "varia"
                    ? luz.ambientes.map((x) => `${x.ambiente}: ${x.k ? `${x.k} K` : "ainda não sei"}`).join(" · ")
                    : luz.k
                      ? nomeDaTemperatura(luz.k)
                      : "Ainda não sei"}
                </dd>
              </div>
              <div>
                <dt>Produtos</dt>
                <dd>{nomesProdutos.length ? nomesProdutos.join(", ") : "—"}</dd>
              </div>
              <div>
                <dt>Referências</dt>
                <dd>
                  {refs.length ? `${refs.length} ${refs.length === 1 ? "projeto" : "projetos"} da PoaLed` : "—"}
                </dd>
              </div>
            </dl>
            <Botao href={whatsapp(mensagemDoProjeto(p))} icone={<IconeWhatsapp />} className="projeto__enviar">
              Solicitar orçamento
            </Botao>
            <p className="projeto__nota">A mensagem já vai pronta, com os links das referências. Você revisa antes de enviar.</p>
            {total > 0 || p.medidas.trim() || p.observacoes.trim() ? <PreviaMensagem texto={mensagemDoProjeto(p)} /> : null}
            {total > 0 || p.medidas || p.observacoes ? (
              <button
                type="button"
                className="projeto__limpar"
                onClick={() => {
                  if (!confirmarLimpeza) return setConfirmarLimpeza(true);
                  projetoVazio();
                  setConfirmarLimpeza(false);
                }}
              >
                {confirmarLimpeza ? "Tocar de novo para apagar tudo" : "Limpar projeto"}
              </button>
            ) : null}
          </section>
        </div>
      </dialog>
    </>
  );
}
