"use client";

import { useSyncExternalStore } from "react";
import { contato, lojaAberta } from "@/lib/site";

// Confere o horário a cada 30 s: o LED acende e apaga sozinho na virada do turno
function assinar(avisar: () => void) {
  const id = window.setInterval(avisar, 30_000);
  return () => window.clearInterval(id);
}

/**
 * Selo sobre o mapa. O LED fica aceso (amarelo, pulsando) com a loja aberta e apagado com ela fechada.
 * No servidor a hora de quem visita é desconhecida: o LED nasce apagado e acende depois de carregar.
 */
export function SeloLoja() {
  const aberta = useSyncExternalStore(
    assinar,
    () => lojaAberta(new Date()),
    () => null,
  );

  return (
    <a href={contato.mapsRota} target="_blank" rel="noopener" className={`loja__selo${aberta ? " is-aberta" : ""}`}>
      <span className="loja__selo-led" aria-hidden="true" />
      POALED · Spazio Mall
      {aberta === null ? null : <span className="so-leitor">{aberta ? " (aberta agora)" : " (fechada agora)"}</span>}
    </a>
  );
}
