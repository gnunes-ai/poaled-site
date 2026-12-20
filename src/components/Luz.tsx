"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { MotionConfig } from "motion/react";

type LuzCtx = { acesa: boolean; alternar: () => void; definir: (v: boolean) => void };

const Ctx = createContext<LuzCtx | null>(null);

/**
 * Estado único "luz acesa/apagada".
 * A cordinha da lâmpada e o interruptor do cabeçalho controlam o mesmo estado,
 * espelhado em <html data-luz> para o CSS reagir sem re-renderizar a página inteira.
 * MotionConfig respeita a preferência "reduzir movimento" do sistema em todo o site.
 */
export function LuzProvider({ children }: { children: React.ReactNode }) {
  const [acesa, setAcesa] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.luz = acesa ? "acesa" : "apagada";
  }, [acesa]);

  const alternar = useCallback(() => setAcesa((v) => !v), []);
  const value = useMemo(() => ({ acesa, alternar, definir: setAcesa }), [acesa, alternar]);

  return (
    <Ctx.Provider value={value}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </Ctx.Provider>
  );
}

export function useLuz() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useLuz precisa estar dentro de <LuzProvider>");
  return ctx;
}
