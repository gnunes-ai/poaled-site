"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { CURVA } from "./anim";

/** Versão ampliada gerada por scripts/gerar-obras-hd.mjs */
export function fotoHD(src: string) {
  return src.replace("/obras/", "/obras/hd/").replace(/\.\w+$/, ".webp");
}

type Props = {
  /** Foto original (a lupa usa a versão HD dela) */
  src: string;
  zoom?: number;
  tamanho?: number;
  /** Mesmo object-position da foto de baixo, para a lente mostrar o ponto certo */
  foco?: string;
};

/**
 * Lupa que segue o mouse sobre a foto. Só aparece com mouse (no toque não faz sentido).
 * A posição vai por motion values, sem re-render do React a cada movimento.
 */
export function Lupa({ src, zoom = 2, tamanho = 180, foco }: Props) {
  const [ativa, setAtiva] = useState(false);
  // Só abre quando o mouse descansa sobre a foto: passar por cima a caminho de outro lugar não acende a lente
  const espera = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(espera.current), []);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const hd = fotoHD(src);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  // Mola curta: a lente acompanha o mouse com um leve amortecimento, sem atraso perceptível
  const x = useSpring(mx, { stiffness: 700, damping: 50, mass: 0.4 });
  const y = useSpring(my, { stiffness: 700, damping: 50, mass: 0.4 });
  const raio = tamanho / 2;
  const lenteX = useTransform(x, (v) => v - raio);
  const lenteY = useTransform(y, (v) => v - raio);
  const fotoX = useTransform(x, (v) => raio - v * zoom);
  const fotoY = useTransform(y, (v) => raio - v * zoom);

  // Pré-carrega a versão HD da foto atual para a lente não abrir vazia,
  // no tempo ocioso do navegador (não disputa banda com a abertura da página)
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const carregar = () => {
      const img = new window.Image();
      img.src = hd;
    };
    // Safari pode não ter requestIdleCallback
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(carregar, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(carregar, 1200);
    return () => window.clearTimeout(t);
  }, [hd]);

  function posicionar(e: React.PointerEvent<HTMLDivElement>, pular = false) {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    mx.set(px);
    my.set(py);
    if (pular) {
      x.jump(px);
      y.jump(py);
    }
  }

  return (
    <div
      className={`lupa${ativa ? " is-ativa" : ""}`}
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        setArea({ w: r.width, h: r.height });
        posicionar(e, true);
        window.clearTimeout(espera.current);
        espera.current = window.setTimeout(() => setAtiva(true), 320);
      }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        // Enquanto a lente não abriu, ela vai direto para o ponto do mouse (sem a mola atrasada)
        posicionar(e, !ativa);
        if (!ativa) {
          window.clearTimeout(espera.current);
          espera.current = window.setTimeout(() => setAtiva(true), 320);
        }
      }}
      onPointerLeave={() => {
        window.clearTimeout(espera.current);
        setAtiva(false);
      }}
      aria-hidden="true"
    >
      <AnimatePresence>
        {ativa && area.w > 0 ? (
          <motion.div
            className="lupa__lente"
            style={{ x: lenteX, y: lenteY, width: tamanho, height: tamanho }}
            initial={{ opacity: 0, scale: 0.55 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7 }}
            transition={{ duration: 0.35, ease: CURVA }}
          >
            <motion.div className="lupa__foto" style={{ x: fotoX, y: fotoY, width: area.w * zoom, height: area.h * zoom }}>
              <Image src={hd} alt="" fill unoptimized className="lupa__img" style={{ objectPosition: foco }} />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
