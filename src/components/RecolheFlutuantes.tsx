"use client";

import { useEffect } from "react";

const FLUTUANTES = ".projeto-flutuante, .barra-whatsapp";
const CONTROLES =
  'a[href], button, input, select, textarea, summary, label, [role="button"], [role="slider"], [tabindex]:not([tabindex="-1"])';
/** Folga em volta do atalho: recolhe um pouco antes de encostar e só volta com margem maior (evita piscar na borda). */
const FOLGA_ENTRA = 6;
const FOLGA_SAI = 14;

type Caixa = { left: number; top: number; right: number; bottom: number };
const cruza = (a: Caixa, b: Caixa, folga: number) =>
  a.left < b.right + folga && a.right > b.left - folga && a.top < b.bottom + folga && a.bottom > b.top - folga;

/**
 * Os atalhos fixos (Meu projeto e WhatsApp) nunca podem cobrir um botão ou link da página.
 * A cada quadro de rolagem mede os controles visíveis; o atalho que estiver sobre algum se recolhe
 * (data-recolhido: invisível, sem clique e fora do foco) e volta quando a área fica livre.
 */
export function RecolheFlutuantes() {
  useEffect(() => {
    let quadro = 0;

    const conferir = () => {
      quadro = 0;
      const flutuantes = [...document.querySelectorAll<HTMLElement>(FLUTUANTES)];
      if (!flutuantes.length) return;
      const alturaTela = window.innerHeight;
      // offset* ignora transform: mede o lugar final do atalho mesmo durante a entrada (escala) ou recolhido (deslocado)
      const caixas: Caixa[] = flutuantes.map((f) => ({
        left: f.offsetLeft,
        top: f.offsetTop,
        right: f.offsetLeft + f.offsetWidth,
        bottom: f.offsetTop + f.offsetHeight,
      }));
      // Só interessa o que está na faixa de baixo da tela, onde ficam os atalhos
      const faixa = Math.min(...caixas.map((c) => c.top)) - FOLGA_SAI;
      const controles: DOMRect[] = [];
      for (const el of document.querySelectorAll<HTMLElement>(CONTROLES)) {
        if (el.closest(FLUTUANTES)) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || r.bottom < faixa || r.top > alturaTela) continue;
        controles.push(r);
      }
      flutuantes.forEach((f, i) => {
        const recolhido = f.hasAttribute("data-recolhido");
        const folga = recolhido ? FOLGA_SAI : FOLGA_ENTRA;
        const cobre = controles.some((c) => cruza(caixas[i], c, folga));
        if (cobre !== recolhido) f.toggleAttribute("data-recolhido", cobre);
      });
    };

    const agendar = () => {
      if (!quadro) quadro = requestAnimationFrame(conferir);
    };

    // Rolagem e tamanho da tela; o intervalo cobre o que muda sem rolar (abas, filtros, atalho que acabou de aparecer)
    window.addEventListener("scroll", agendar, { passive: true });
    window.addEventListener("resize", agendar);
    const intervalo = window.setInterval(() => {
      if (!document.hidden) agendar();
    }, 500);
    // O atalho do WhatsApp entra e sai do DOM: confere já no quadro em que ele aparece, antes de cobrir algo
    const vigia = new MutationObserver(agendar);
    vigia.observe(document.body, { childList: true, subtree: true });
    agendar();

    return () => {
      vigia.disconnect();
      window.removeEventListener("scroll", agendar);
      window.removeEventListener("resize", agendar);
      window.clearInterval(intervalo);
      cancelAnimationFrame(quadro);
    };
  }, []);

  return null;
}
