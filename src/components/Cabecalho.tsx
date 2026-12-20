"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from "motion/react";
import { Logo } from "./Logo";
import { Botao } from "./Botao";
import {
  IconeCategoriaEstatico,
  IconeChevron,
  IconeInstagram,
  IconePinterest,
  IconeRelogio,
  IconeRota,
  IconeSeta,
  IconeTelefone,
  IconeWhatsapp,
} from "./Icones";
import { CURVA } from "./anim";
import { EVENTO_CATEGORIA, categorias, contato, horario, mensagens, navegacao, whatsapp } from "@/lib/site";

function abrirCategoria(i: number) {
  window.dispatchEvent(new CustomEvent(EVENTO_CATEGORIA, { detail: i }));
}

export function Cabecalho() {
  const { scrollY, scrollYProgress } = useScroll();
  const progresso = useSpring(scrollYProgress, { stiffness: 180, damping: 30, mass: 0.4 });
  const [rolado, setRolado] = useState(false);
  const [oculto, setOculto] = useState(false);
  const [mega, setMega] = useState(false);
  const [menu, setMenu] = useState(false);
  const fecharMega = useRef<ReturnType<typeof setTimeout> | null>(null);

  useMotionValueEvent(scrollY, "change", (y) => {
    const anterior = scrollY.getPrevious() ?? 0;
    setRolado(y > 30);
    setOculto(y > anterior && y > 520 && !mega && !menu);
  });

  // Esc fecha menus; menu do celular trava o scroll da página.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMega(false);
        setMenu(false);
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("sem-scroll", menu);
  }, [menu]);

  const abrirMega = () => {
    if (fecharMega.current) clearTimeout(fecharMega.current);
    setMega(true);
  };
  // O menu de produtos só fica aberto com o mouse sobre "Produtos" ou sobre o próprio painel.
  // A folga curta deixa o mouse descer do botão até o painel sem fechar no caminho.
  const agendarFechar = () => {
    if (fecharMega.current) clearTimeout(fecharMega.current);
    fecharMega.current = setTimeout(() => setMega(false), 220);
  };
  const fecharAgora = () => {
    if (fecharMega.current) clearTimeout(fecharMega.current);
    setMega(false);
  };

  return (
    <motion.header
      className={`cabecalho${rolado ? " is-rolado" : ""}${menu ? " is-menu" : ""}`}
      animate={{ y: oculto ? "-100%" : "0%" }}
      transition={{ duration: 0.5, ease: CURVA }}
      onMouseLeave={agendarFechar}
    >
      {/* Faixa de contato: recolhe ao rolar a página */}
      <div className="faixa" aria-hidden={rolado}>
        <div className="faixa__dentro">
          <a href={contato.mapsRota} target="_blank" rel="noopener" className="faixa__item" tabIndex={rolado ? -1 : 0}>
            <IconeRota />
            {contato.endereco} · {contato.complemento}
          </a>
          <span className="faixa__item faixa__item--meio">
            <IconeRelogio />
            {horario.curto}
          </span>
          <span className="faixa__direita">
            <a href={contato.telefoneHref} className="faixa__item" tabIndex={rolado ? -1 : 0}>
              <IconeTelefone />
              {contato.telefoneVisivel}
            </a>
            <a href={contato.instagram} target="_blank" rel="noopener" aria-label="Instagram" className="faixa__rede" tabIndex={rolado ? -1 : 0}>
              <IconeInstagram />
            </a>
            <a href={contato.pinterest} target="_blank" rel="noopener" aria-label="Pinterest" className="faixa__rede" tabIndex={rolado ? -1 : 0}>
              <IconePinterest />
            </a>
          </span>
        </div>
      </div>

      <div className="barra">
        <a href="#inicio" className="barra__marca" aria-label="POALED, voltar ao início" onClick={() => setMenu(false)}>
          <Logo />
        </a>

        <nav className="barra__nav" aria-label="Principal">
          <a href="#obras" className="nav-link" onMouseEnter={fecharAgora}>
            Projetos
          </a>
          <button
            type="button"
            className={`nav-link nav-link--botao${mega ? " is-aberto" : ""}`}
            aria-expanded={mega}
            aria-controls="mega-produtos"
            onMouseEnter={abrirMega}
            onMouseLeave={agendarFechar}
            // Com o mouse em cima o menu já abriu pelo hover: o clique confirma em vez de fechar.
            // Teclado (detail 0) e toque alternam.
            onClick={(e) => (e.detail > 0 && e.currentTarget.matches(":hover") ? abrirMega() : setMega((v) => !v))}
          >
            Produtos
            <IconeChevron className="nav-link__chevron" />
          </button>
          <a href="#temperatura" className="nav-link" onMouseEnter={fecharAgora}>
            Simular iluminação
          </a>
          <a href="#profissionais" className="nav-link" onMouseEnter={fecharAgora}>
            Profissionais
          </a>
          <a href="#loja" className="nav-link" onMouseEnter={fecharAgora}>
            Visite a loja
          </a>
        </nav>

        <div className="barra__acoes">
          <Botao href={whatsapp(mensagens.orcamento)} icone={<IconeWhatsapp />} tamanho="sm" className="barra__cta" rolar={false}>
            Orçamento
          </Botao>

          <button
            type="button"
            className="hamburguer"
            aria-expanded={menu}
            aria-controls="menu-celular"
            aria-label={menu ? "Fechar menu" : "Abrir menu"}
            onClick={() => setMenu((v) => !v)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>

      {/* Linha de LED: progresso da leitura */}
      <motion.span className="cabecalho__led" style={{ scaleX: progresso }} aria-hidden="true" />

      {/* Menu de produtos */}
      <AnimatePresence>
        {mega ? (
          <motion.div
            id="mega-produtos"
            className="mega"
            initial={{ opacity: 0, y: -12, clipPath: "inset(0 0 100% 0)" }}
            animate={{ opacity: 1, y: 0, clipPath: "inset(0 0 0% 0)" }}
            exit={{ opacity: 0, y: -8, clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.45, ease: CURVA }}
            onMouseEnter={abrirMega}
            onMouseLeave={agendarFechar}
          >
            <ul className="mega__lista">
              {categorias.map((c, i) => (
                <motion.li
                  key={c.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 + i * 0.035, duration: 0.45, ease: CURVA }}
                >
                  <a
                    href="#produtos"
                    className="mega__item"
                    onClick={() => {
                      abrirCategoria(i);
                      setMega(false);
                    }}
                  >
                    <IconeCategoriaEstatico icone={c.icone} className="mega__icone" />
                    <span>
                      <span className="mega__nome">{c.nome}</span>
                      <span className="mega__curto">{c.curto}</span>
                    </span>
                  </a>
                </motion.li>
              ))}
            </ul>
            <motion.div
              className="mega__lado"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15, duration: 0.5, ease: CURVA }}
            >
              <p className="mega__titulo">Não achou o que procura?</p>
              <p className="mega__texto">
                A loja tem mais modelos do que cabem aqui. Mande uma foto ou a medida e a gente confirma.
              </p>
              <Botao href={whatsapp(mensagens.procura)} icone={<IconeWhatsapp />} tamanho="sm">
                Perguntar no WhatsApp
              </Botao>
              <a href="#produtos" className="mega__todos" onClick={() => setMega(false)}>
                Ver todas as categorias <IconeSeta />
              </a>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Menu do celular */}
      <AnimatePresence>
        {menu ? (
          <motion.div
            id="menu-celular"
            className="menu-celular"
            initial={{ clipPath: "circle(0% at calc(100% - 2.5rem) 2rem)" }}
            animate={{ clipPath: "circle(150% at calc(100% - 2.5rem) 2rem)" }}
            exit={{ clipPath: "circle(0% at calc(100% - 2.5rem) 2rem)" }}
            transition={{ duration: 0.7, ease: CURVA }}
          >
            <nav aria-label="Menu">
              <ul>
                {navegacao.map((n, i) => (
                  <motion.li
                    key={n.href}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 + i * 0.06, duration: 0.6, ease: CURVA }}
                  >
                    <a href={n.href} onClick={() => setMenu(false)}>
                      {n.rotulo}
                    </a>
                  </motion.li>
                ))}
              </ul>
            </nav>
            <motion.div
              className="menu-celular__rodape"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.6, ease: CURVA }}
            >
              <Botao href={whatsapp(mensagens.orcamento)} icone={<IconeWhatsapp />} tamanho="lg">
                Pedir orçamento
              </Botao>
              <p>
                {contato.endereco}
                <br />
                {contato.complemento} · {contato.cidade}
                <br />
                <a href={contato.telefoneHref}>{contato.telefoneVisivel}</a>
              </p>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.header>
  );
}
