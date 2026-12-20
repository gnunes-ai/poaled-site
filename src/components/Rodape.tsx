"use client";

import { EVENTO_CATEGORIA, categorias, contato, horario, mensagens, navegacao, whatsapp } from "@/lib/site";
import { Logo } from "./Logo";
import { IconeInstagram, IconePinterest, IconeRota, IconeTelefone, IconeTopo, IconeWhatsapp } from "./Icones";
import { Surgir } from "./anim";

export function Rodape() {
  return (
    <footer className="rodape">
      <div className="rodape__grade">
        <Surgir className="rodape__col rodape__col--marca">
          <a href="#inicio" className="rodape__logo" aria-label="POALED, voltar ao início">
            <Logo tamanho="lg" />
          </a>
          <p className="rodape__descricao">
            Loja de iluminação e projetos de luz para casas, fachadas, jardins e espaços comerciais, na Zona Sul de Porto
            Alegre.
          </p>
          <div className="rodape__redes">
            <a href={contato.instagram} target="_blank" rel="noopener" aria-label="Instagram da PoaLed">
              <IconeInstagram />
            </a>
            <a href={contato.pinterest} target="_blank" rel="noopener" aria-label="Pinterest da PoaLed">
              <IconePinterest />
            </a>
            <a href={whatsapp(mensagens.orcamento)} target="_blank" rel="noopener" aria-label="WhatsApp da PoaLed">
              <IconeWhatsapp />
            </a>
          </div>
        </Surgir>

        <Surgir className="rodape__col rodape__col--nav" atraso={0.08}>
          <p className="rodape__rotulo">Navegação</p>
          <ul>
            {navegacao.map((n) => (
              <li key={n.href}>
                <a href={n.href} className="rodape__link">
                  <span>{n.rotulo}</span>
                </a>
              </li>
            ))}
          </ul>
        </Surgir>

        <Surgir className="rodape__col rodape__col--produtos" atraso={0.16}>
          <p className="rodape__rotulo">Produtos</p>
          <ul>
            {categorias.map((c, i) => (
              <li key={c.id}>
                <a
                  href="#produtos"
                  className="rodape__link"
                  onClick={() => window.dispatchEvent(new CustomEvent(EVENTO_CATEGORIA, { detail: i }))}
                >
                  <span>{c.nome}</span>
                </a>
              </li>
            ))}
          </ul>
        </Surgir>

        <Surgir className="rodape__col rodape__col--loja" atraso={0.24}>
          <p className="rodape__rotulo">Loja</p>
          <address className="rodape__endereco">
            {contato.endereco}
            <br />
            {contato.complemento}
            <br />
            {contato.cidade} · CEP {contato.cep}
          </address>
          <ul>
            <li>
              <a href={contato.telefoneHref} className="rodape__link rodape__link--icone">
                <IconeTelefone />
                <span>{contato.telefoneVisivel}</span>
              </a>
            </li>
            <li>
              <a href={contato.mapsRota} target="_blank" rel="noopener" className="rodape__link rodape__link--icone">
                <IconeRota />
                <span>Como chegar</span>
              </a>
            </li>
          </ul>
          <p className="rodape__horario">{horario.texto}. Fechada aos fins de semana.</p>
        </Surgir>
      </div>

      <div className="rodape__base">
        <p>© POALED Iluminação · Porto Alegre, RS</p>
        <p className="rodape__credito">Site criado pela Vorcex</p>
        <a href="#inicio" className="rodape__topo">
          <span>Voltar ao topo</span>
          <span className="rodape__topo-icone">
            <IconeTopo />
          </span>
        </a>
      </div>
    </footer>
  );
}
