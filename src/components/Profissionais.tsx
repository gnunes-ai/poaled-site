import Image from "next/image";
import { mensagens, whatsapp } from "@/lib/site";
import { Botao } from "./Botao";
import { IconeWhatsapp } from "./Icones";
import { Palavras, Paralaxe, Revelar, Surgir } from "./anim";

export function Profissionais() {
  return (
    <section id="profissionais" className="profissionais" aria-labelledby="titulo-profissionais">
      <Revelar className="profissionais__foto">
        <Paralaxe className="profissionais__paralaxe" distancia={40}>
          <Image
            src="/obras/fachada-ripado.webp"
            alt="Fachada com ripado de madeira e linhas de LED embutidas"
            fill
            sizes="(max-width: 860px) 100vw, 40vw"
          />
        </Paralaxe>
      </Revelar>
      <div className="profissionais__texto">
        <Palavras
          id="titulo-profissionais"
          className="titulo-secao"
          partes={["Você projeta.", "A\u00a0PoaLed ajuda a\u00a0iluminar."]}
        />
        <Surgir atraso={0.15}>
          <p>
            Para arquitetos, engenheiros e construtoras. Já tem uma planta ou uma lista de materiais? Envie o projeto
            para consultar modelos, medidas e disponibilidade dos produtos.
          </p>
        </Surgir>
        <Surgir atraso={0.25}>
          <ul className="profissionais__lista">
            <li>Atendimento para projetos residenciais e comerciais</li>
            <li>Orientação na escolha dos produtos</li>
            <li>Consulta de materiais e medidas</li>
            <li>Integração com sistemas de automação</li>
          </ul>
        </Surgir>
        <Surgir atraso={0.35}>
          <Botao href={whatsapp(mensagens.profissional)} icone={<IconeWhatsapp />} variante="escuro">
            Enviar projeto pelo WhatsApp
          </Botao>
        </Surgir>
      </div>
    </section>
  );
}
