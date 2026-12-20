/**
 * Logo PoaLed redesenhado em código.
 * Mantém a ideia do original (POA em contorno = apagado, LED preenchido = aceso,
 * blocos grafite e amarelo), mas com espaçamento menor e proporção mais compacta,
 * para funcionar pequeno no cabeçalho e no celular.
 */
export function Logo({ tamanho = "md" }: { tamanho?: "md" | "lg" }) {
  return (
    <span className={`logo logo--${tamanho}`} aria-hidden="true">
      <span className="logo__poa">POA</span>
      <span className="logo__led">LED</span>
    </span>
  );
}
