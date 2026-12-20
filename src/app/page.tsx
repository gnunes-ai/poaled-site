import { Cabecalho } from "@/components/Cabecalho";
import { Abertura } from "@/components/Abertura";
import { Obras } from "@/components/Obras";
import { Corredor } from "@/components/Corredor";
import { Temperatura } from "@/components/Temperatura";
import { Catalogo } from "@/components/Catalogo";
import { Profissionais } from "@/components/Profissionais";
import { Loja } from "@/components/Loja";
import { Rodape } from "@/components/Rodape";
import { ConviteProjeto } from "@/components/ConviteProjeto";
import { BarraWhatsapp } from "@/components/BarraWhatsapp";
import { MeuProjeto } from "@/components/MeuProjeto";
import { RecolheFlutuantes } from "@/components/RecolheFlutuantes";
import { DadosEstruturados } from "@/components/DadosEstruturados";

export default function Home() {
  return (
    <>
      <a className="pular" href="#conteudo">
        Pular para o conteúdo
      </a>
      <Cabecalho />
      <main id="conteudo">
        <Abertura />
        <Obras />
        <Corredor />
        <Temperatura />
        <Catalogo />
        <Profissionais />
        <Loja />
        <ConviteProjeto />
      </main>
      <Rodape />
      <BarraWhatsapp />
      <MeuProjeto />
      <RecolheFlutuantes />
      <DadosEstruturados />
    </>
  );
}
