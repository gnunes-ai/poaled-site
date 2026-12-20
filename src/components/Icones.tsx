import type { IconeCategoria } from "@/lib/site";

type P = { className?: string };

export function IconeWhatsapp({ className }: P) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.2-1.36A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.08.8.82-3-.2-.31a8.2 8.2 0 1 1 6.94 3.84Zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.56.12-.16.25-.64.8-.78.97-.14.16-.29.18-.53.06a6.7 6.7 0 0 1-3.32-2.9c-.25-.43.25-.4.71-1.33.08-.16.04-.3-.02-.43l-.76-1.83c-.2-.48-.4-.41-.56-.42h-.47a.9.9 0 0 0-.65.3 2.74 2.74 0 0 0-.86 2.04 4.76 4.76 0 0 0 1 2.53 10.9 10.9 0 0 0 4.17 3.68c1.55.67 2.16.73 2.94.61.47-.07 1.46-.6 1.66-1.17.2-.58.2-1.07.15-1.17-.06-.1-.22-.16-.47-.28Z" />
    </svg>
  );
}

export function IconeInstagram({ className }: P) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconePinterest({ className }: P) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-3.64 19.31c-.09-.79-.17-2 .03-2.87l1.17-4.97s-.3-.6-.3-1.48c0-1.39.8-2.42 1.8-2.42.85 0 1.26.64 1.26 1.4 0 .85-.54 2.12-.82 3.3-.24.99.5 1.8 1.47 1.8 1.77 0 3.13-1.87 3.13-4.56 0-2.38-1.71-4.05-4.16-4.05a4.31 4.31 0 0 0-4.5 4.32c0 .86.33 1.77.74 2.27.08.1.09.18.07.28l-.28 1.12c-.04.18-.14.22-.33.13-1.24-.58-2.02-2.4-2.02-3.86 0-3.14 2.28-6.03 6.58-6.03 3.46 0 6.14 2.46 6.14 5.75 0 3.43-2.16 6.2-5.17 6.2-1 0-1.96-.53-2.29-1.15l-.62 2.38c-.23.86-.83 1.95-1.24 2.61A10 10 0 1 0 12 2Z" />
    </svg>
  );
}

const linha = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function IconeRota({ className }: P) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...linha}>
      <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  );
}

export function IconeTelefone({ className }: P) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...linha}>
      <path d="M5 4h3.5l1.6 4-2.2 1.4a11 11 0 0 0 5.7 5.7l1.4-2.2 4 1.6V18a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z" />
    </svg>
  );
}

export function IconeRelogio({ className }: P) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...linha}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

export function IconeSeta({ className }: P) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...linha}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function IconeTopo({ className }: P) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...linha}>
      <path d="M12 19V5M6 11l6-6 6 6" />
    </svg>
  );
}

export function IconeChevron({ className }: P) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" {...linha} strokeWidth={2}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Ícones de categoria: desenhos de linha, um por família de produto.   */
/* Cada traço é um <path> separado para poder ser "desenhado" em cena.  */
/* ------------------------------------------------------------------ */

export const tracosCategoria: Record<IconeCategoria, string[]> = {
  perfil: [
    "M12 60 L60 34 L86 44 L38 70 Z",
    "M12 60 V68 L38 78 V70",
    "M38 78 L86 52 V44",
    "M22 61 L64 38",
  ],
  fita: [
    "M30 48 m-20 0 a20 20 0 1 0 40 0 a20 20 0 1 0 -40 0",
    "M30 48 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0",
    "M50 48 C62 48 66 34 76 34 C84 34 88 42 88 50",
    "M88 50 C88 62 76 66 70 76",
  ],
  lustre: [
    "M48 8 V30",
    "M48 46 m-34 0 a34 11 0 1 0 68 0 a34 11 0 1 0 -68 0",
    "M48 64 m-24 0 a24 8 0 1 0 48 0 a24 8 0 1 0 -48 0",
    "M48 80 m-13 0 a13 4.5 0 1 0 26 0 a13 4.5 0 1 0 -26 0",
    "M48 30 L18 44 M48 30 L78 44",
  ],
  spot: [
    "M14 22 H82",
    "M30 22 V52 H66 V22",
    "M30 52 C30 60 66 60 66 52",
    "M38 66 L30 84 M48 68 V86 M58 66 L66 84",
  ],
  trilho: [
    "M8 24 H88 M8 31 H88",
    "M26 31 V40 M66 31 V40",
    "M18 40 H34 L38 62 H14 Z",
    "M58 40 H74 L78 62 H54 Z",
    "M26 70 V82 M66 70 V82",
  ],
  balizador: [
    "M10 82 H86",
    "M48 82 V54",
    "M36 54 H60 L56 38 H40 Z",
    "M40 32 L32 14 M48 30 V10 M56 32 L64 14",
  ],
  refletor: [
    "M18 22 H78 V60 H18 Z",
    "M28 32 H68 M28 41 H68 M28 50 H68",
    "M48 60 V72 M48 72 C40 72 36 76 34 82 M48 72 C56 72 60 76 62 82",
    "M30 82 H66",
  ],
  lampada: [
    "M48 12 A22 22 0 0 1 61 52 V62 H35 V52 A22 22 0 0 1 48 12 Z",
    "M37 70 H59 M39 78 H57",
    "M42 52 L44 36 L48 42 L52 36 L54 52",
    "M44 86 H52",
  ],
  poste: [
    "M40 88 V22",
    "M40 22 C40 14 46 12 54 12 H72 C78 12 80 18 76 22 H40",
    "M58 30 L52 46 M66 30 V48 M74 30 L80 46",
    "M28 88 H52",
  ],
};

export function IconeCategoriaEstatico({ icone, className }: { icone: IconeCategoria; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 96 96" width="40" height="40" aria-hidden="true" {...linha} strokeWidth={3}>
      {tracosCategoria[icone].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

/** Silhueta genérica de pessoa (avatar de quem avaliou, sem identificar ninguém). */
export function IconePessoa({ className }: P) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">
      <circle cx="12" cy="8.6" r="4.1" />
      <path d="M3.8 21.5c.6-4.4 4-7.2 8.2-7.2s7.6 2.8 8.2 7.2Z" />
    </svg>
  );
}
