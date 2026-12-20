/**
 * Botão-link com três respostas ao mouse:
 * o fundo sobe por trás, o texto rola para cima e o ícone gira de leve.
 */
export function Botao({
  href,
  children,
  icone,
  variante = "primario",
  tamanho = "md",
  externo = true,
  className = "",
  onClick,
  rolar = true,
}: {
  href: string;
  children: React.ReactNode;
  icone?: React.ReactNode;
  variante?: "primario" | "contorno" | "claro" | "escuro";
  tamanho?: "sm" | "md" | "lg";
  externo?: boolean;
  className?: string;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
  rolar?: boolean;
}) {
  return (
    <a
      href={href}
      className={`botao botao--${variante} botao--${tamanho} ${className}`}
      {...(externo ? { target: "_blank", rel: "noopener" } : {})}
      onClick={onClick}
    >
      {icone ? <span className="botao__icone">{icone}</span> : null}
      {rolar ? <Rolar>{children}</Rolar> : <span>{children}</span>}
    </a>
  );
}

/** Texto que rola para cima no hover (a cópia de baixo é decorativa). */
export function Rolar({ children }: { children: React.ReactNode }) {
  return (
    <span className="rolar">
      <span className="rolar__a">{children}</span>
      <span className="rolar__b" aria-hidden="true">
        {children}
      </span>
    </span>
  );
}
