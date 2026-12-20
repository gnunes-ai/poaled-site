"use client";

import { Fragment, useRef, useSyncExternalStore } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type Variants,
} from "motion/react";

/** Curva padrão do site: entra rápido e assenta devagar. */
export const CURVA = [0.22, 1, 0.36, 1] as const;

const semAssinatura = () => () => {};

/**
 * "Reduzir movimento" seguro para o que muda o HTML renderizado. O servidor não conhece a
 * preferência: até hidratar, devolve false (igual ao servidor) e só depois o valor real.
 * Para uso só em efeitos e eventos, useReducedMotion direto basta.
 */
export function useMenosMovimento() {
  const hidratado = useSyncExternalStore(semAssinatura, () => true, () => false);
  return useReducedMotion() === true && hidratado;
}

/* ------------------------------------------------------------------ */
/* Surgir: bloco que sobe e ganha nitidez ao entrar na tela             */
/* ------------------------------------------------------------------ */

export function Surgir({
  children,
  atraso = 0,
  y = 28,
  className,
  como = "div",
}: {
  children: React.ReactNode;
  atraso?: number;
  y?: number;
  className?: string;
  como?: "div" | "p" | "li" | "span";
}) {
  const Comp = { div: motion.div, p: motion.p, li: motion.li, span: motion.span }[como];
  return (
    <Comp
      className={className}
      initial={{ opacity: 0, y, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.6, delay: atraso, ease: CURVA }}
    >
      {children}
    </Comp>
  );
}

/* ------------------------------------------------------------------ */
/* Palavras: título que surge palavra por palavra, de baixo para cima   */
/* ------------------------------------------------------------------ */

type Parte = string | { texto: string; classe?: string };

const varPai: Variants = { oculto: {}, visivel: {} };
const varPalavra: Variants = {
  oculto: { y: "112%", rotate: 3 },
  visivel: { y: "0%", rotate: 0, transition: { duration: 0.7, ease: CURVA } },
};

export function Palavras({
  partes,
  como = "h2",
  className,
  id,
  atraso = 0,
  imediato = false,
  intervalo = 0.045,
}: {
  partes: Parte[];
  como?: "h1" | "h2" | "p";
  className?: string;
  id?: string;
  atraso?: number;
  imediato?: boolean;
  intervalo?: number;
}) {
  const Comp = { h1: motion.h1, h2: motion.h2, p: motion.p }[como];
  const palavras = partes.flatMap((p) => {
    const texto = typeof p === "string" ? p : p.texto;
    const classe = typeof p === "string" ? undefined : p.classe;
    return texto
      .split(" ")
      .filter(Boolean)
      .map((w) => ({ w, classe }));
  });

  // Imediato (abertura): a mesma subida, em CSS. Começa na primeira pintura da página, sem esperar o
  // JavaScript carregar; com pressa, quem chega já lê o título. Mesmo HTML no servidor e no navegador.
  if (imediato) {
    const Tag = como;
    return (
      <Tag id={id} className={className}>
        {palavras.map((p, i) => (
          <Fragment key={`${p.w}-${i}`}>
            <span className={`palavra${p.classe ? ` ${p.classe}` : ""}`}>
              <span
                className="palavra__in entra-palavra"
                style={{ animationDelay: `${(atraso + i * intervalo).toFixed(3)}s` }}
              >
                {p.w}
              </span>
            </span>
            {i < palavras.length - 1 ? " " : null}
          </Fragment>
        ))}
      </Tag>
    );
  }

  const gatilho = { whileInView: "visivel" as const, viewport: { once: true, amount: 0.35 } };

  return (
    <Comp
      id={id}
      className={className}
      variants={varPai}
      initial="oculto"
      {...gatilho}
      transition={{ staggerChildren: intervalo, delayChildren: atraso }}
    >
      {palavras.map((p, i) => (
        <Fragment key={`${p.w}-${i}`}>
          <span className={`palavra${p.classe ? ` ${p.classe}` : ""}`}>
            <motion.span className="palavra__in" variants={varPalavra}>
              {p.w}
            </motion.span>
          </span>
          {i < palavras.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Comp>
  );
}

/* ------------------------------------------------------------------ */
/* Revelar: foto que abre de baixo para cima com leve zoom de saída     */
/* ------------------------------------------------------------------ */

export function Revelar({
  children,
  className,
  atraso = 0,
  direcao = "cima",
}: {
  children: React.ReactNode;
  className?: string;
  atraso?: number;
  direcao?: "cima" | "lado";
}) {
  const inicio = direcao === "cima" ? "inset(100% 0% 0% 0% round 18px)" : "inset(0% 100% 0% 0% round 18px)";
  // O observador fica no contêiner sem recorte: um alvo totalmente recortado por clip-path nunca "entra" na tela.
  return (
    <motion.div className={className} initial="oculto" whileInView="visivel" viewport={{ once: true, amount: 0.2 }}>
      <motion.div
        className="revelar__mascara"
        variants={{
          oculto: { clipPath: inicio },
          visivel: { clipPath: "inset(0% 0% 0% 0% round 18px)", transition: { duration: 0.85, delay: atraso, ease: CURVA } },
        }}
      >
        <motion.div
          className="revelar__escala"
          variants={{
            oculto: { scale: 1.18 },
            visivel: { scale: 1, transition: { duration: 1.1, delay: atraso, ease: CURVA } },
          }}
        >
          {children}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Paralaxe: desloca o conteúdo levemente conforme o scroll             */
/* ------------------------------------------------------------------ */

export function Paralaxe({
  children,
  className,
  distancia = 60,
}: {
  children: React.ReactNode;
  className?: string;
  distancia?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduzir = useMenosMovimento();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [distancia, -distancia]);
  return (
    <motion.div ref={ref} className={className} style={reduzir ? undefined : { y }}>
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Magnetico: botão que se inclina na direção do cursor                 */
/* ------------------------------------------------------------------ */

export function Magnetico({ children, forca = 0.12 }: { children: React.ReactNode; forca?: number }) {
  const reduzir = useReducedMotion();
  const x = useSpring(0, { stiffness: 220, damping: 16, mass: 0.6 });
  const y = useSpring(0, { stiffness: 220, damping: 16, mass: 0.6 });

  return (
    <motion.span
      className="magnetico"
      style={{ x, y }}
      onPointerMove={(e) => {
        if (reduzir || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        const limite = 7;
        const lim = (v: number) => Math.max(-limite, Math.min(limite, v));
        x.set(lim((e.clientX - (r.left + r.width / 2)) * forca));
        y.set(lim((e.clientY - (r.top + r.height / 2)) * forca));
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.span>
  );
}
