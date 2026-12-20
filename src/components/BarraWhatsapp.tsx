"use client";

import { useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { mensagens, whatsapp } from "@/lib/site";
import { IconeWhatsapp } from "./Icones";
import { CURVA } from "./anim";

/** Atalho fixo (botão redondo no canto inferior direito): aparece depois da abertura e fica até o fim da página. */
export function BarraWhatsapp() {
  const { scrollY } = useScroll();
  const [visivel, setVisivel] = useState(false);

  // Na abertura o botão grande de orçamento já está na tela; dali em diante o atalho fica fixo
  useMotionValueEvent(scrollY, "change", (y) => {
    setVisivel(y > window.innerHeight * 0.8);
  });

  return (
    <AnimatePresence>
      {visivel ? (
        <motion.a
          className="barra-whatsapp"
          href={whatsapp(mensagens.orcamento)}
          target="_blank"
          rel="noopener"
          aria-label="Pedir orçamento no WhatsApp"
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.4, opacity: 0 }}
          transition={{ duration: 0.4, ease: CURVA }}
          whileTap={{ scale: 0.92 }}
        >
          <IconeWhatsapp />
        </motion.a>
      ) : null}
    </AnimatePresence>
  );
}
