import { useSyncExternalStore } from "react";
import { categorias, faixasTemperatura, linkDaObra, obras } from "./site";

/**
 * "Meu projeto de iluminação": referências, ambientes, produtos e preferências que o visitante
 * junta pelo site, guardados só no navegador dele (localStorage), sem cadastro.
 * No fim vira uma mensagem pronta para o WhatsApp da loja.
 */
export type MeuProjeto = {
  referencias: string[]; // slugs das obras
  ambientes: string[];
  produtos: string[]; // ids das categorias
  /** Luz preferida geral (do simulador ou do painel). Vale para todo ambiente sem luz própria */
  temperatura: number | null;
  /** Com 2 ou mais ambientes: a luz própria de cada um (null = "ainda não sei" só naquele ambiente) */
  luzPorAmbiente: Record<string, number | null>;
  medidas: string;
  observacoes: string;
};

export const AMBIENTES = [
  "Sala de estar",
  "Cozinha",
  "Quarto",
  "Banheiro",
  "Escritório",
  "Escada",
  "Fachada",
  "Jardim",
  "Área da piscina",
  "Loja ou espaço comercial",
];

export const LIMITE_MEDIDAS = 200;
export const LIMITE_OBSERVACOES = 600;

const CHAVE = "poaled:meu-projeto:v1";
const VAZIO: MeuProjeto = {
  referencias: [],
  ambientes: [],
  produtos: [],
  temperatura: null,
  luzPorAmbiente: {},
  medidas: "",
  observacoes: "",
};

const slugs = new Set(obras.map((o) => o.slug));
const idsCategoria = new Set(categorias.map((c) => c.id));
const kelvins = new Set(faixasTemperatura.map((f) => f.k));

/** O que vem do localStorage pode estar velho ou alterado: só passa o que o site conhece */
function limpar(bruto: unknown): MeuProjeto {
  if (!bruto || typeof bruto !== "object") return VAZIO;
  const b = bruto as Record<string, unknown>;
  const lista = (v: unknown, validos: Set<string> | string[]) => {
    const ok = validos instanceof Set ? (x: string) => validos.has(x) : (x: string) => validos.includes(x);
    return Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && ok(x)))] : [];
  };
  const texto = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
  const kelvin = (v: unknown) => (typeof v === "number" && kelvins.has(v) ? v : null);
  const ambientes = lista(b.ambientes, AMBIENTES);
  let temperatura = kelvin(b.temperatura);
  // Só ambientes escolhidos (na ordem deles) e só temperaturas vendidas ou "ainda não sei" (null)
  let luzPorAmbiente: Record<string, number | null> = {};
  const porAmbiente = b.luzPorAmbiente;
  if (porAmbiente && typeof porAmbiente === "object" && !Array.isArray(porAmbiente)) {
    const bruto = porAmbiente as Record<string, unknown>;
    for (const a of ambientes) {
      if (!Object.prototype.hasOwnProperty.call(bruto, a)) continue;
      const v = bruto[a];
      if (v === null || kelvin(v) !== null) luzPorAmbiente[a] = v as number | null;
    }
  }
  // Com um ambiente só, a luz dele passa a ser a luz do projeto (não existe "por ambiente" com um)
  if (ambientes.length < 2) {
    const unico = ambientes[0];
    if (unico && Object.prototype.hasOwnProperty.call(luzPorAmbiente, unico)) temperatura = luzPorAmbiente[unico];
    luzPorAmbiente = {};
  }
  return {
    referencias: lista(b.referencias, slugs),
    ambientes,
    produtos: lista(b.produtos, idsCategoria),
    temperatura,
    luzPorAmbiente,
    medidas: texto(b.medidas, LIMITE_MEDIDAS),
    observacoes: texto(b.observacoes, LIMITE_OBSERVACOES),
  };
}

let atual: MeuProjeto = VAZIO;
let carregado = false;
const ouvintes = new Set<() => void>();

function ler(): MeuProjeto {
  if (!carregado && typeof window !== "undefined") {
    carregado = true;
    try {
      atual = limpar(JSON.parse(window.localStorage.getItem(CHAVE) ?? "null"));
    } catch {
      atual = VAZIO;
    }
  }
  return atual;
}

function assinar(avisar: () => void) {
  ouvintes.add(avisar);
  // Outra aba mexeu no projeto: acompanha
  const deOutraAba = (e: StorageEvent) => {
    if (e.key !== CHAVE) return;
    carregado = false;
    avisar();
  };
  window.addEventListener("storage", deOutraAba);
  return () => {
    ouvintes.delete(avisar);
    window.removeEventListener("storage", deOutraAba);
  };
}

export function atualizarProjeto(mudar: (p: MeuProjeto) => MeuProjeto) {
  atual = limpar(mudar(ler()));
  try {
    window.localStorage.setItem(CHAVE, JSON.stringify(atual));
  } catch {
    // modo privativo sem armazenamento: o projeto vale até fechar a página
  }
  ouvintes.forEach((o) => o());
}

export const projetoVazio = () => atualizarProjeto(() => VAZIO);

/** No servidor e na hidratação o projeto é vazio; o salvo aparece logo depois */
export function useMeuProjeto() {
  return useSyncExternalStore(assinar, ler, () => VAZIO);
}

export function alternar<T>(lista: T[], valor: T) {
  return lista.includes(valor) ? lista.filter((v) => v !== valor) : [...lista, valor];
}

/** Luz de um ambiente: a própria, se escolhida, senão a luz geral do projeto */
export const luzDoAmbiente = (p: MeuProjeto, ambiente: string) =>
  Object.prototype.hasOwnProperty.call(p.luzPorAmbiente, ambiente) ? p.luzPorAmbiente[ambiente] : p.temperatura;

export type LuzDoProjeto =
  | { tipo: "unica"; k: number | null }
  | { tipo: "varia"; ambientes: { ambiente: string; k: number | null }[] };

/** Uma luz para o projeto todo, ou a lista por ambiente quando eles têm luzes diferentes */
export function luzDoProjeto(p: MeuProjeto): LuzDoProjeto {
  if (p.ambientes.length < 2) return { tipo: "unica", k: p.temperatura };
  const ambientes = p.ambientes.map((ambiente) => ({ ambiente, k: luzDoAmbiente(p, ambiente) }));
  return ambientes.every((a) => a.k === ambientes[0].k) ? { tipo: "unica", k: ambientes[0].k } : { tipo: "varia", ambientes };
}

/** Há alguma temperatura escolhida no projeto (geral ou de algum ambiente) */
export function projetoTemLuz(p: MeuProjeto) {
  const luz = luzDoProjeto(p);
  return luz.tipo === "varia" ? luz.ambientes.some((a) => a.k !== null) : luz.k !== null;
}

/** Cor de cada temperatura vendida (as mesmas âncoras do simulador) */
export const COR_DA_LUZ: Record<number, string> = {
  2700: "rgb(255 160 55)",
  3000: "rgb(255 194 104)",
  4000: "rgb(255 238 214)",
  6500: "rgb(200 224 252)",
};

export function totalDoProjeto(p: MeuProjeto) {
  return p.referencias.length + p.ambientes.length + p.produtos.length + (projetoTemLuz(p) ? 1 : 0);
}

/** Abre o painel "Meu projeto" de qualquer lugar da página, opcionalmente já num bloco */
export type BlocoProjeto = "referencias" | "ambientes" | "temperatura" | "produtos" | "detalhes";
export const EVENTO_ABRIR_PROJETO = "poaled:abrir-projeto";
export const abrirMeuProjeto = (bloco?: BlocoProjeto) =>
  window.dispatchEvent(new CustomEvent<BlocoProjeto | undefined>(EVENTO_ABRIR_PROJETO, { detail: bloco }));

/** Projeto com o essencial para a loja orçar: onde (ambientes) e ao menos uma pista do que (o resto é opcional) */
export function projetoSuficiente(p: MeuProjeto) {
  const pista = p.referencias.length + p.produtos.length + (projetoTemLuz(p) ? 1 : 0) + (p.medidas.trim() || p.observacoes.trim() ? 1 : 0);
  return p.ambientes.length > 0 && pista > 0;
}

export const projetoTemAlgo = (p: MeuProjeto) => totalDoProjeto(p) > 0 || Boolean(p.medidas.trim() || p.observacoes.trim());

export const nomeDaTemperatura = (k: number) => {
  const f = faixasTemperatura.find((x) => x.k === k);
  return f ? `${k} K, ${f.nome.toLowerCase()}` : `${k} K`;
};

const juntar = (itens: string[]) =>
  itens.length <= 1 ? (itens[0] ?? "") : `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`;

/** Mensagem do WhatsApp com tudo o que o visitante escolheu, inclusive os links das referências */
export function mensagemDoProjeto(p: MeuProjeto) {
  // Nada escolhido ainda: não dá para dizer que montou um projeto
  if (totalDoProjeto(p) === 0 && !p.medidas.trim() && !p.observacoes.trim()) {
    return "Olá! Vim pelo site da PoaLed e quero ajuda para montar um projeto de iluminação. Posso enviar fotos do local?";
  }
  const linhas = ["Olá! Montei meu projeto de iluminação no site da PoaLed e gostaria de um orçamento."];
  const blocos: string[] = [];
  // "Ainda não sei" é a temperatura vazia: a loja precisa saber que deve orientar
  const luz = luzDoProjeto(p);
  const textoDaLuz = (k: number | null) => (k ? nomeDaTemperatura(k) : "ainda não sei, preciso de orientação");
  if (luz.tipo === "varia") {
    blocos.push("Ambientes e iluminação preferida:");
    for (const a of luz.ambientes) blocos.push(`• ${a.ambiente}: ${textoDaLuz(a.k)}`);
    // Linha em branco depois da lista, para o que vem a seguir não parecer mais um item dela
    blocos.push("");
  } else {
    if (p.ambientes.length) blocos.push(`Ambientes: ${juntar(p.ambientes)}.`);
    blocos.push(`Iluminação preferida: ${textoDaLuz(luz.k)}.`);
  }
  if (p.produtos.length) {
    const nomes = p.produtos.map((id) => categorias.find((c) => c.id === id)?.nome).filter(Boolean) as string[];
    blocos.push(`Produtos de interesse: ${juntar(nomes)}.`);
  }
  if (p.medidas.trim()) blocos.push(`Medidas aproximadas: ${p.medidas.trim()}`);
  if (p.observacoes.trim()) blocos.push(`Observações: ${p.observacoes.trim()}`);
  while (blocos.at(-1) === "") blocos.pop();
  if (blocos.length) linhas.push("", ...blocos);
  const refs = p.referencias.map((s) => obras.find((o) => o.slug === s)).filter(Boolean);
  if (refs.length) {
    linhas.push("", "Referências que salvei:");
    for (const o of refs) linhas.push(`• ${o!.titulo}: ${linkDaObra(o!.slug)}`);
  }
  linhas.push("", "Posso enviar fotos do local?");
  return linhas.join("\n");
}
