"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useLuz } from "./Luz";
import { Botao } from "./Botao";
import { IconeWhatsapp } from "./Icones";
import { Magnetico, Palavras, Surgir } from "./anim";
import { mensagens, whatsapp } from "@/lib/site";

const CORDA = 58; // comprimento da cordinha em repouso (px)
const PUXAO = 36; // quanto precisa puxar para acionar (px)
const LIMITE = PUXAO + 10; // até onde a cordinha acompanha o dedo; depois disso quase não estica (px)

// Easter egg: acender muitas vezes seguidas queima a lâmpada, como na vida real (estoura ao ligar).
// "Seguidas" = no máximo SERIE_MS entre um acionamento e o próximo; uma pausa zera a contagem.
const SERIE_MS = 1200;
const AVISO_EM = 6; // a partir daqui ela pisca ao acender, avisando
const ESTOURO_EM = 10; // no 10º acendimento seguido ela estoura e só volta recarregando a página

const FORMAS_CACO = [
  "polygon(0 0, 100% 30%, 40% 100%)",
  "polygon(20% 0, 100% 50%, 60% 100%, 0 70%)",
  "polygon(0 20%, 100% 0, 70% 100%)",
  "polygon(50% 0, 100% 100%, 0 80%)",
];
const TEMPOS_CACO = [0, 0.12, 0.3, 0.55, 0.8, 1];

type DadosEstouro = {
  cacos: { x: number[]; y: number[]; rot: number; tam: number; forma: string; dur: number }[];
  faiscas: { ang: number; dist: number; comp: number; dur: number }[];
  fumaca: { dx: number; sobe: number; tam: number; dur: number; atraso: number }[];
};

// Gerado no clique (não na renderização): cada estouro é diferente.
function gerarEstouro(): DadosEstouro {
  const sorteio = (a: number, b: number) => a + Math.random() * (b - a);
  const gravidade = 1100;
  return {
    cacos: Array.from({ length: 18 }, (_, i) => {
      // Vidro sai para baixo e para os lados; para cima a cúpula segura
      const ang = (sorteio(-15, 195) * Math.PI) / 180;
      const v = sorteio(170, 500);
      const vx = Math.cos(ang) * v;
      const vy = Math.sin(ang) * v - 120;
      const dur = sorteio(1.1, 1.8);
      return {
        x: TEMPOS_CACO.map((t) => Math.round(vx * t * dur)),
        y: TEMPOS_CACO.map((t) => Math.round(vy * t * dur + 0.5 * gravidade * (t * dur) ** 2)),
        rot: sorteio(-720, 720),
        tam: sorteio(4, 11),
        forma: FORMAS_CACO[i % FORMAS_CACO.length],
        dur,
      };
    }),
    faiscas: Array.from({ length: 16 }, () => ({
      ang: sorteio(-30, 210),
      dist: sorteio(50, 135),
      comp: sorteio(10, 26),
      dur: sorteio(0.35, 0.65),
    })),
    // Fiapos de fumaça que saem pela boca da cúpula e sobem pelas laterais
    fumaca: Array.from({ length: 8 }, (_, i) => ({
      dx: (i % 2 ? 1 : -1) * sorteio(30, 95),
      sobe: sorteio(90, 170),
      tam: sorteio(18, 34),
      dur: sorteio(2.4, 3.6),
      atraso: 0.15 + i * 0.12,
    })),
  };
}

/** Clarão, cacos de vidro, faíscas e fumaça saindo da lâmpada. Roda uma vez e fica parado. */
function Estouro({ dados }: { dados: DadosEstouro }) {
  return (
    <span className="estouro" aria-hidden="true">
      <motion.span
        className="estouro__clarao"
        initial={{ scale: 0.4, opacity: 1 }}
        animate={{ scale: 4.2, opacity: 0 }}
        transition={{ duration: 0.8, ease: [0.1, 0.8, 0.3, 1] }}
      />
      {dados.faiscas.map((f, i) => (
        <span key={`f${i}`} className="estouro__raio" style={{ transform: `rotate(${f.ang}deg)` }}>
          <motion.span
            className="estouro__faisca"
            style={{ width: f.comp }}
            initial={{ x: 4, scaleX: 1, opacity: 1 }}
            animate={{ x: f.dist, scaleX: 0.15, opacity: [1, 1, 0] }}
            transition={{ duration: f.dur, ease: [0.15, 0.85, 0.3, 1] }}
          />
        </span>
      ))}
      {dados.cacos.map((c, i) => (
        <motion.span
          key={`c${i}`}
          className="estouro__caco"
          style={{ width: c.tam, height: c.tam * 1.3, clipPath: c.forma }}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
          animate={{ x: c.x, y: c.y, rotate: c.rot, opacity: [1, 1, 1, 1, 0.8, 0] }}
          transition={{ duration: c.dur, times: TEMPOS_CACO, ease: "linear" }}
        />
      ))}
      {dados.fumaca.map((f, i) => (
        <motion.span
          key={`m${i}`}
          className="estouro__fumaca"
          style={{ width: f.tam, height: f.tam, marginLeft: -f.tam / 2, marginTop: -f.tam / 2 }}
          initial={{ x: 0, y: 0, scale: 0.3, opacity: 0 }}
          animate={{ x: [0, f.dx * 0.55, f.dx], y: [0, 6, -f.sobe], scale: [0.4, 1.4, 2.6], opacity: [0, 0.7, 0] }}
          transition={{ duration: f.dur, delay: f.atraso, ease: "easeOut" }}
        />
      ))}
    </span>
  );
}

// Partículas de poeira no feixe: posições fixas para o HTML do servidor e do navegador coincidirem.
const POEIRA = Array.from({ length: 26 }, (_, i) => {
  const r = (n: number) => {
    const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
    return Math.round((v - Math.floor(v)) * 1000) / 1000;
  };
  return { x: 36 + r(1) * 28, y: 10 + r(5) * 80, dur: 7 + r(2) * 9, atraso: -r(3) * 12, tam: 1 + r(4) * 2.4 };
});

export function Abertura() {
  const { acesa, definir } = useLuz();
  const reduzir = useReducedMotion();
  const y = useMotionValue(0);
  const altura = useTransform(y, (v) => CORDA + Math.max(0, v));
  const balanco = useSpring(0, { stiffness: 32, damping: 3.6, mass: 1.3 });
  const arrastando = useRef(false);
  const fimDoArrasto = useRef(0);
  const assentar = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [mexeu, setMexeu] = useState(false);
  // Estado lido em sequência rápida (vários toques antes de um novo render): fica num ref
  const acesaAgora = useRef(acesa);
  const serie = useRef({ ultima: 0, acendimentos: 0 });
  const [esforco, setEsforco] = useState<"medio" | "alto" | "estouro" | null>(null);
  const estourando = useRef(false);
  const [queimada, setQueimada] = useState<DadosEstouro | null>(null);
  // "Puxe para acender" só com a luz apagada e antes da primeira mexida; depois não volta até
  // recarregar. O aviso de lâmpada queimada é a exceção.
  const mostrarDica = queimada ? true : !mexeu && !acesa;

  // Fora da tela, as animações contínuas da abertura (poeira, pulsos) param: não custam nada
  // enquanto o visitante navega pelo resto da página
  const secao = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = secao.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => el.toggleAttribute("data-fora", !e.isIntersecting));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Puxar a cordinha nunca arrasta a página junto: um toque que começou nela não rola a tela.
  // (touch-action: none já cuida disso; este bloqueio cobre navegadores que ainda rolam mesmo assim.
  // Só o movimento é bloqueado: o toque simples continua virando clique e acende a luz.)
  const cordinha = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = cordinha.current;
    if (!el) return;
    const segurar = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
    };
    el.addEventListener("touchmove", segurar, { passive: false });
    return () => el.removeEventListener("touchmove", segurar);
  }, []);

  // A abertura sempre começa com a luz apagada (e com a dica)
  useEffect(() => {
    acesaAgora.current = false;
    definir(false);
  }, [definir]);

  // Enquanto ninguém puxa, a cordinha dá um pequeno puxão de tempos em tempos.
  useEffect(() => {
    if (reduzir || mexeu) return;
    const puxinho = () => animate(y, [0, 18, 0], { duration: 0.9, ease: "easeInOut" });
    const t = setTimeout(puxinho, 2600);
    const i = setInterval(puxinho, 6500);
    return () => {
      clearTimeout(t);
      clearInterval(i);
    };
  }, [reduzir, mexeu, y]);

  // A cada 10 s a luminária balança sozinha, como numa corrente de ar (alternando o lado).
  // Não roda com a aba escondida nem com a abertura fora da tela.
  useEffect(() => {
    if (reduzir) return;
    let lado = 1;
    const ventinho = () => {
      if (document.hidden || window.scrollY > window.innerHeight) return;
      // Empurrão curto na mola: dá uns 3° a 4° de balanço, que vão morrendo em ~3 s
      balanco.set(lado * 8);
      lado = -lado;
      if (assentar.current) clearTimeout(assentar.current);
      assentar.current = setTimeout(() => balanco.set(0), 120);
    };
    const primeiro = setTimeout(ventinho, 4000);
    const repetir = setInterval(ventinho, 10000);
    return () => {
      clearTimeout(primeiro);
      clearInterval(repetir);
    };
  }, [reduzir, balanco]);

  function empurrar(forca: number) {
    if (reduzir) return;
    balanco.set(Math.max(-9, Math.min(9, balanco.get() + forca)));
    if (assentar.current) clearTimeout(assentar.current);
    assentar.current = setTimeout(() => balanco.set(0), 110);
  }

  function estourar() {
    acesaAgora.current = false;
    estourando.current = true;
    // Como na vida real: acende forte por um instante e aí estoura, cortando a luz de uma vez
    if (!reduzir) {
      setEsforco("estouro");
      definir(true);
    }
    setTimeout(
      () => {
        definir(false);
        setEsforco(null);
        setQueimada(gerarEstouro());
        if (reduzir) return;
        // O tranco do estouro joga a luminária para um lado
        balanco.set(Math.random() < 0.5 ? -14 : 14);
        if (assentar.current) clearTimeout(assentar.current);
        assentar.current = setTimeout(() => balanco.set(0), 140);
      },
      reduzir ? 0 : 180,
    );
  }

  function acionar() {
    setMexeu(true);
    // Queimada: a cordinha ainda estala e a luminária balança, mas não acende mais
    if (queimada || estourando.current) {
      empurrar(2.5);
      return;
    }
    const agora = performance.now();
    const s = serie.current;
    if (agora - s.ultima > SERIE_MS) s.acendimentos = 0;
    s.ultima = agora;
    const vaiAcender = !acesaAgora.current;
    if (vaiAcender) s.acendimentos += 1;
    if (vaiAcender && s.acendimentos >= ESTOURO_EM) {
      estourar();
      return;
    }
    setEsforco(s.acendimentos >= ESTOURO_EM - 2 ? "alto" : s.acendimentos >= AVISO_EM ? "medio" : null);
    acesaAgora.current = vaiAcender;
    definir(vaiAcender);
    empurrar(s.acendimentos >= AVISO_EM ? 5 : 3.5);
  }

  function clique() {
    // Um gesto = um acionamento. Se houve arrasto, quem aciona é o fim do arrasto; o clique nativo
    // que às vezes vem junto (antes ou logo depois dele) é ignorado.
    if (arrastando.current || performance.now() - fimDoArrasto.current < 350) return;
    if (!reduzir) animate(y, [0, PUXAO + 6, 0], { duration: 0.5, ease: "easeOut" });
    acionar();
  }

  return (
    <section
      ref={secao}
      id="inicio"
      className="abertura"
      aria-labelledby="titulo-abertura"
      onPointerMove={(e) => {
        if (e.pointerType === "mouse" && Math.abs(e.movementX) > 2) empurrar(e.movementX * 0.05);
      }}
    >
      <div className="abertura__parede" aria-hidden="true" />

      {/* Poeira fica fora da luminária: a lâmpada balança, as partículas não */}
      <span className="poeira" aria-hidden="true">
        {POEIRA.map((p, i) => (
          <span
            key={i}
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: p.tam,
              height: p.tam,
              animationDuration: `${p.dur}s`,
              animationDelay: `${p.atraso}s`,
            }}
          />
        ))}
      </span>

      {/* Clarão do estouro na abertura inteira, como um flash */}
      {queimada && !reduzir ? (
        <motion.div
          className="abertura__clarao"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.55, 0] }}
          transition={{ duration: 0.5, times: [0, 0.12, 1] }}
        />
      ) : null}

      <motion.div
        // A descida com mola é CSS (entra-luminaria), para começar junto com o título
        className={"luminaria entra-luminaria" + (queimada ? " is-queimada" : "")}
        data-esforco={esforco ?? undefined}
        style={{ rotate: balanco }}
      >
        <span className="luminaria__fio" aria-hidden="true" />
        <div className="luminaria__corpo">
          <div className="luminaria__cone" aria-hidden="true">
            <span className="luminaria__feixe" />
            <span className="luminaria__nucleo" />
            <span className="luminaria__poca" />
          </div>


          {/* Tocar na cúpula também liga e desliga (a caixa inteira do desenho é a área de toque).
              Para teclado e leitor de tela o controle continua sendo a cordinha (switch) */}
          <svg className="luminaria__cupula" viewBox="0 0 300 190" aria-hidden="true" onClick={clique}>
            <defs>
              <linearGradient id="cupula-metal" x1="0" x2="1">
                <stop offset="0" stopColor="#1f2022" />
                <stop offset=".38" stopColor="#4a4b50" />
                <stop offset=".55" stopColor="#3a3b3f" />
                <stop offset="1" stopColor="#18191b" />
              </linearGradient>
              <radialGradient id="cupula-lampada" cx=".45" cy=".4" r=".6">
                <stop offset="0" stopColor="#ffffff" />
                <stop offset="1" stopColor="#ffe48a" />
              </radialGradient>
            </defs>
            {/* Canopla e pescoço */}
            <rect x="138" y="0" width="24" height="26" rx="3" fill="#2b2c2f" />
            <rect x="130" y="24" width="40" height="14" rx="4" fill="#323337" />
            {/* Cúpula em domo */}
            <path d="M24 160 C24 92 80 38 150 38 C220 38 276 92 276 160 Z" fill="url(#cupula-metal)" />
            <path d="M60 104 C82 70 112 54 150 52" fill="none" stroke="rgb(255 255 255 / .16)" strokeWidth="3" strokeLinecap="round" />
            {/* Anel amarelo da marca */}
            <path d="M118 46 C128 42 140 40 150 40 C160 40 172 42 182 46" fill="none" stroke="var(--amarelo)" strokeWidth="5" strokeLinecap="round" />
            {/* Boca da cúpula e lâmpada */}
            <ellipse className="luminaria__boca" cx="150" cy="160" rx="126" ry="16" />
            {/* Lâmpada apontada para baixo: rosca metálica + bulbo de vidro, um pouco recolhida na cúpula */}
            <g transform="translate(0 -8)">
              <rect x="141" y="152" width="18" height="14" rx="2" fill="#77787d" />
              <path d="M141 156.5h18M141 160.5h18" stroke="#55565a" strokeWidth="1.4" />
              {queimada ? (
                // Sobrou o colarinho de vidro quebrado e o filamento torto, com uma brasa esfriando
                <g>
                  <path
                    d="M143 165 C143 169 139 171 137 175 L140.5 173.5 L141.5 178 L145 174 L147.5 179.5 L150.5 174.5 L153.5 178.5 L155.5 173 L159 176.5 L162.5 174.5 C161 171 157 169 157 165 Z"
                    fill="rgb(220 225 230 / .16)"
                    stroke="rgb(255 255 255 / .38)"
                    strokeWidth=".8"
                    strokeLinejoin="round"
                  />
                  <path d="M147.5 166 L146 172 L148.5 177.5 M152.5 166 L154 171.5 L151.5 176.5" fill="none" stroke="#8a8b90" strokeWidth="1" strokeLinecap="round" />
                  <circle className="luminaria__brasa" cx="148.5" cy="177.5" r="1.5" />
                  <circle className="luminaria__brasa" cx="151.5" cy="176.5" r="1.2" />
                </g>
              ) : (
                <path
                  className="luminaria__lampada"
                  d="M143 165 C143 172 133 176 132 188 C131 199 140 206 150 206 C160 206 169 199 168 188 C167 176 157 172 157 165 Z"
                  fill="url(#cupula-lampada)"
                />
              )}
            </g>
          </svg>
          {queimada && !reduzir ? <Estouro dados={queimada} /> : null}
          <span className="luminaria__halo" aria-hidden="true" />

          <div ref={cordinha} className="cordinha">
            <motion.span className="cordinha__fio" style={{ height: altura }} aria-hidden="true" />
            <motion.button
              type="button"
              role="switch"
              aria-checked={acesa}
              aria-disabled={queimada ? true : undefined}
              aria-label={queimada ? "Lâmpada queimada. Recarregue a página para trocar" : acesa ? "Apagar a luz" : "Acender a luz"}
              className="cordinha__puxador"
              style={{ y, top: CORDA }}
              drag="y"
              dragConstraints={{ top: 0, bottom: LIMITE }}
              dragElastic={{ top: 0, bottom: 0.05 }}
              dragSnapToOrigin
              whileHover={{ scale: 1.15 }}
              whileTap={{ scale: 0.92 }}
              onDragStart={() => {
                arrastando.current = true;
                // O puxãozinho de dica não pode disputar a cordinha com o dedo
                y.stop();
                setMexeu(true);
              }}
              onDragEnd={(_, info) => {
                arrastando.current = false;
                fimDoArrasto.current = performance.now();
                // Qualquer puxão para baixo vale, até um toque em que o dedo escorregou alguns pixels.
                // Só não conta empurrar para cima ou deslizar de lado por cima da cordinha.
                if (info.offset.y > -8 && Math.abs(info.offset.x) < 48) acionar();
              }}
              onClick={clique}
            />
            <motion.span
              key={queimada ? "queimada" : "dica"}
              className={"cordinha__dica" + (queimada ? " is-queimada" : "")}
              aria-hidden="true"
              style={{ top: CORDA }}
              initial={queimada ? { opacity: 0, x: 10 } : false}
              animate={{ opacity: mostrarDica ? 1 : 0, x: mostrarDica ? 0 : 10 }}
              transition={{ duration: 0.4, delay: queimada ? 1.6 : 0 }}
            >
              <span className="cordinha__pulso" />
              {queimada ? "Queimou! Recarregue a página" : "Puxe para acender"}
            </motion.span>
            <span className="so-leitor" role="status">
              {queimada ? "A lâmpada estourou. Recarregue a página para trocar." : ""}
            </span>
          </div>
        </div>
      </motion.div>

      <div className="abertura__conteudo">
        <Palavras
          id="titulo-abertura"
          como="h1"
          imediato
          atraso={0.15}
          intervalo={0.065}
          className="abertura__titulo"
          partes={["Projeto de", { texto: "iluminação", classe: "contorno" }, "e loja de", { texto: "LED", classe: "aceso" }]}
        />
        {/* Entrada em CSS (globals.css, "Entrada da abertura"): começa na primeira pintura, sem esperar o JS */}
        <p className="abertura__contexto entra-sobe">
          <span className="abertura__onde">Na Tristeza, Zona Sul de Porto Alegre.</span> Desenhamos a luz de casas,
          fachadas e jardins
          {/* No celular a frase termina aqui: subtítulo menor, para não disputar com o título */}
          <span className="abertura__so-amplo"> e temos na loja os perfis, fitas, spots e lustres para executar o projeto</span>.
        </p>
        <div className="abertura__acoes entra-nitido">
          <Magnetico>
            <Botao href={whatsapp(mensagens.orcamento)} icone={<IconeWhatsapp />} tamanho="lg">
              Pedir orçamento<span className="abertura__so-leitor-celular"> no WhatsApp</span>
            </Botao>
          </Magnetico>
          <Botao href="#obras" variante="contorno" tamanho="lg" externo={false}>
            Ver projetos
          </Botao>
        </div>
        <p className="abertura__envie entra-nitido">Mande uma foto do local ou a planta pelo WhatsApp.</p>
      </div>

      <Surgir className="abertura__rolar" atraso={1.3} y={10}>
        <a href="#obras">
          <span className="abertura__trilho" aria-hidden="true">
            <span />
          </span>
          Role para ver os projetos
        </a>
      </Surgir>
    </section>
  );
}
