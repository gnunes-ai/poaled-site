import { avaliacoes, contato, horario, mensagens, whatsapp } from "@/lib/site";
import { Botao } from "./Botao";
import { IconePessoa, IconeRota, IconeWhatsapp } from "./Icones";
import { SeloLoja } from "./SeloLoja";
import { Palavras, Revelar, Surgir } from "./anim";

export function Loja() {
  return (
    <section id="loja" className="loja" aria-labelledby="titulo-loja">
      <div className="loja__info">
        <Palavras
          id="titulo-loja"
          className="titulo-secao"
          partes={["Visite nossa loja na Tristeza"]}
        />

        <Surgir atraso={0.05}>
          <a href={contato.mapsPerfil} target="_blank" rel="noopener" className="loja__nota">
            <span className="loja__nota-estrelas" aria-hidden="true">
              ★★★★★
            </span>
            <strong>{avaliacoes.nota}</strong> no Google · {avaliacoes.total} avaliações
          </a>
        </Surgir>

        <Surgir atraso={0.1}>
          <address className="loja__endereco">
            <span>{contato.endereco}</span>
            <span>{contato.complemento}</span>
            <span>{contato.cidade}</span>
          </address>
        </Surgir>

        <Surgir atraso={0.2}>
          <dl className="loja__dados">
            <div>
              <dt>Horário</dt>
              <dd>{horario.texto}</dd>
            </div>
            <div>
              <dt>Telefone e WhatsApp</dt>
              <dd>
                <a href={contato.telefoneHref} className="link-linha">
                  {contato.telefoneVisivel}
                </a>
              </dd>
            </div>
          </dl>
        </Surgir>

        <Surgir atraso={0.3} className="loja__acoes">
          <Botao href={contato.mapsRota} icone={<IconeRota />}>
            Como chegar
          </Botao>
          <Botao href={whatsapp(mensagens.visita)} icone={<IconeWhatsapp />} variante="claro">
            Falar no WhatsApp
          </Botao>
          <p className="loja__sem-hora">Não precisa agendar: é só vir no horário de atendimento.</p>
        </Surgir>

        <Surgir atraso={0.1}>
          <figure className="avaliacoes">
            <div className="avaliacoes__nota">
              {/* Nota fixa: contar a partir de 0,0 mostrava uma nota baixa a quem chegava rolando */}
              <strong>{avaliacoes.nota}</strong>
              <span className="avaliacoes__estrelas" aria-hidden="true">
                ★★★★★
              </span>
              <span>no Google · {avaliacoes.total} avaliações</span>
            </div>
            <ul>
              {avaliacoes.trechos.map((t, i) => (
                <Surgir key={t} como="li" className="avaliacoes__trecho" atraso={0.15 + i * 0.1} y={14}>
                  {/* Avatar genérico: indica que é a fala de um cliente, sem inventar rosto ou nome */}
                  <span className="avaliacoes__avatar" aria-hidden="true">
                    <IconePessoa />
                  </span>
                  <blockquote>“{t}”</blockquote>
                </Surgir>
              ))}
            </ul>
            <figcaption>
              Trechos de avaliações públicas.{" "}
              <a href={contato.mapsPerfil} target="_blank" rel="noopener" className="link-linha">
                Ver todas no Google
              </a>
            </figcaption>
          </figure>
        </Surgir>
      </div>

      <Revelar className="loja__mapa" direcao="lado">
        <iframe
          src={contato.mapsEmbed}
          title="Mapa: POALED Iluminação, Av. Wenceslau Escobar, 3057, Porto Alegre"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
        <SeloLoja />
      </Revelar>
    </section>
  );
}
