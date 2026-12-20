# PoaLed · site de projeto de iluminação e loja de LED

Proposta de site para a **PoaLed**, loja de iluminação LED e escritório de projetos de iluminação na Zona Sul de Porto Alegre.

**Ver ao vivo:** [poaled.vercel.app](https://poaled.vercel.app)

![Abertura do site com a luminária acesa](docs/capturas/desktop-abertura.jpg)

> Projeto conceitual, feito para apresentação ao proprietário. Ainda não é o site oficial da loja: o endereço de demonstração fica fora do Google de propósito, e o domínio oficial não foi alterado.

## O problema

A PoaLed vende dois serviços que o cliente costuma confundir: o **projeto** (desenhar a luz de uma casa, fachada ou loja) e os **produtos** para executá-lo (perfis, fitas, spots, lustres). Quase todo pedido chega pelo WhatsApp com informação solta, e a dúvida mais comum no balcão é qual cor de luz escolher.

O site foi pensado para responder isso antes da conversa e entregar à loja um pedido já organizado.

## O que o visitante encontra

**A luz como assinatura.** O site abre apagado. Puxar a cordinha da luminária, ou tocar nela, acende a página. A ideia vem do próprio logotipo da marca, em que "POA" aparece em contorno e "LED" preenchido, como luz apagada e acesa.

**Projetos reais.** 14 obras da loja, filtradas por residencial, externo e comercial. Cada uma tem:
- descrição do efeito;
- os produtos que geram aquele efeito;
- lupa e tela cheia;
- link direto para a obra;
- botão "Quero uma iluminação assim", que abre o WhatsApp já citando a obra.

<p>
  <img src="docs/capturas/desktop-obras.jpg" alt="Galeria de obras com filtros e descrição" width="49%">
  <img src="docs/capturas/desktop-simulador.jpg" alt="Simulador de temperatura de cor" width="49%">
</p>

**Simulador de temperatura de cor.** Arrastando a régua, ou a própria foto, o visitante vê o mesmo ambiente de 2700 K a 6500 K, renderizado em WebGL. Ao soltar, a régua desliza até a temperatura vendida mais próxima. A temperatura escolhida vai para o projeto do cliente.

**Meu projeto de iluminação.** O visitante monta o pedido enquanto navega: obras de referência, temperatura, produtos, ambientes, medidas e observações. No final, o site gera uma mensagem de WhatsApp completa e legível, que pode ser conferida antes do envio. Não há cadastro. O projeto fica salvo no próprio aparelho.

<p>
  <img src="docs/capturas/celular-abertura.jpg" alt="Abertura no celular" width="32%">
  <img src="docs/capturas/celular-meu-projeto.jpg" alt="Meu projeto no celular" width="32%">
</p>

## Decisões de engenharia

- **Sem backend, de propósito.** O site é estático e não guarda dados pessoais, então não há custo de servidor nem superfície de ataque. O pedido sai pelo canal que a loja já usa, o WhatsApp.
- **Celular primeiro.** Botões com área de toque mínima de 44 px e um detector que recolhe os botões flutuantes quando eles cobririam outro controle. Há um layout próprio para celular deitado.
- **Acessibilidade.** Todos os controles funcionam pelo teclado, com foco visível e rótulos para leitor de tela. A régua anda entre as temperaturas vendidas pelas setas. Quem prefere menos movimento recebe as animações reduzidas.
- **Desempenho.**
  - As imagens são responsivas, via `next/image`.
  - O WebGL do simulador só carrega quando a seção se aproxima.
  - As animações usam apenas `transform` e `opacity`.
  - Nos quadros de rolagem, o detector de sobreposição custa cerca de 1 ms.
- **SEO e busca por IA.**
  - Dados estruturados `LocalBusiness` com endereço, horário, categorias e serviços, só com informação visível na página.
  - Sitemap com as imagens das obras, Open Graph e região geográfica.
  - [`llms.txt`](public/llms.txt) para assistentes de IA.
- **Prévia segura.** Uma única variável (`NEXT_PUBLIC_LINK_BASE`) liga o modo de demonstração. Nele:
  - os links compartilhados apontam para o endereço de prévia;
  - a página e as imagens recebem `noindex`;
  - o sitemap sai do `robots.txt`.

  Sem a variável, o SEO completo do domínio oficial volta sozinho.

## Qualidade

Validado no build de produção em 1920×1080, 1366×768, 1024×768, 768×1024, 844×390, 430×932, 390×844, 375×812 e 360×740. Em cada tamanho foram testados:
- as 14 fotos em tela cheia;
- os filtros;
- os botões flutuantes;
- o simulador;
- o pedido completo, com projeto vazio, parcial e completo.

O console ficou sem erros e a página não teve rolagem lateral em nenhum dos tamanhos. TypeScript em modo estrito e ESLint passam sem avisos.

## Tecnologia

| | |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| Animação | Motion para mola, gestos e entrada; CSS para o resto |
| Gráficos | WebGL puro no simulador de temperatura, sem biblioteca |
| Estilo | CSS próprio, com tokens de cor, espaço e curva |
| Hospedagem | Vercel |

## Rodar localmente

Requer Node.js 20 ou mais recente.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # build de produção
npm run lint
```

Variável opcional, para usar num endereço de demonstração (só aceita `https` público):

```bash
NEXT_PUBLIC_LINK_BASE=https://seu-endereco-de-previa
```

## Estrutura

```
src/
  app/            layout, metadados, robots, sitemap e estilos globais
  components/     uma seção por arquivo (Abertura, Obras, Temperatura, Catalogo, MeuProjeto...)
  lib/
    site.ts           todo o conteúdo editável: contato, horário, obras e categorias
    meu-projeto.ts    estado do projeto do cliente (localStorage) e mensagem do WhatsApp
    temperatura-dados.ts  dados das camadas do simulador
public/           fotos das obras, imagem de compartilhamento e llms.txt
scripts/          geração das imagens do simulador, do corredor e das fotos ampliadas (sharp)
```

O conteúdo fica concentrado em `src/lib/site.ts`, então trocar uma obra, um produto ou o horário não exige mexer em componente.

## Direitos

O código é de Gabriel ([gnunes-ai](https://github.com/gnunes-ai)), com todos os direitos reservados. A marca, o logotipo, as fotografias das obras e as informações comerciais pertencem à PoaLed e aparecem aqui apenas como parte desta proposta.
