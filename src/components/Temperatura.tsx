"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  animate,
  type AnimationPlaybackControls,
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { faixasTemperatura, mensagens, whatsapp } from "@/lib/site";
import { ESCALAS, KELVINS, PESOS } from "@/lib/temperatura-dados";
import { useMeuProjeto } from "@/lib/meu-projeto";
import { Botao } from "./Botao";
import { BotaoAdicionar } from "./MeuProjeto";
import { IconeWhatsapp } from "./Icones";
import { CURVA, Palavras, Revelar, Surgir } from "./anim";

// A régua cobre só as temperaturas vendidas (2700 a 6500 K); as fotos vão de 2200 a 6500
const MIN = 2700;
const MAX = 6500;
const INICIAL = 3000;

const faixas = faixasTemperatura;
const faixaDe = (k: number) => faixas.find((f) => k <= f.ate)!;
const OPCOES = faixas.map((f) => f.k);

/** Cor da luz (régua, halo e botões), interpolada em mired: 1.000.000 / K */
const ANCORAS: [number, [number, number, number]][] = [
  [2200, [255, 138, 38]],
  [2700, [255, 160, 55]],
  [3000, [255, 194, 104]],
  [3500, [255, 218, 158]],
  [4000, [255, 238, 214]],
  [5000, [244, 245, 252]],
  [5700, [224, 238, 252]],
  [6500, [200, 224, 252]],
];

/** Fundo da seção: o papel claro levemente tingido pela luz */
const ANCORAS_FUNDO: [number, [number, number, number]][] = [
  [2200, [248, 220, 190]],
  [2700, [248, 225, 199]],
  [3000, [247, 230, 208]],
  [3500, [245, 235, 220]],
  [4000, [241, 238, 230]],
  [5000, [233, 237, 242]],
  [5700, [225, 233, 245]],
  [6500, [216, 228, 246]],
];

function interpolar(ancoras: [number, [number, number, number]][], k: number) {
  let cor = ancoras[ancoras.length - 1][1];
  for (let i = 0; i < ancoras.length - 1; i++) {
    const [ka, ca] = ancoras[i];
    const [kb, cb] = ancoras[i + 1];
    if (k <= kb) {
      const t = Math.max(0, (1e6 / ka - 1e6 / k) / (1e6 / ka - 1e6 / kb));
      cor = ca.map((v, j) => Math.round(v + (cb[j] - v) * t)) as [number, number, number];
      break;
    }
  }
  return `rgb(${cor[0]} ${cor[1]} ${cor[2]})`;
}
const corDaLuz = (k: number) => interpolar(ANCORAS, k);
const corDoFundo = (k: number) => interpolar(ANCORAS_FUNDO, k);
const pct = (k: number) => ((k - MIN) / (MAX - MIN)) * 100;
const limitar = (k: number) => Math.max(MIN, Math.min(MAX, k));
const GRADIENTE_REGUA = `linear-gradient(90deg, ${ANCORAS.map(([k, [r, g, b]]) => `rgb(${r} ${g} ${b}) ${pct(k).toFixed(1)}%`).join(", ")})`;

/**
 * Pesos das 3 camadas para uma temperatura qualquer: interpola entre as duas fotos vizinhas
 * (de 50 em 50 K), em níveis de 0–255 por unidade de (byte - 128).
 */
function pesosPara(k: number): [number, number, number] {
  const passo = KELVINS[1] - KELVINS[0];
  const x = (limitar(k) - KELVINS[0]) / passo;
  const i = Math.min(KELVINS.length - 2, Math.floor(x));
  const t = x - i;
  // Camada decodificada = (byte - 128) / 127 * ESCALA; o shader já trabalha em níveis 0–255
  return [0, 1, 2].map((c) => ((PESOS[i][c] * (1 - t) + PESOS[i + 1][c] * t) * ESCALAS[c]) / 127) as [
    number,
    number,
    number,
  ];
}

const VERTICE = `
attribute vec2 p;
varying vec2 uv;
void main() {
  uv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  gl_Position = vec4(p, 0.0, 1.0);
}`;

// Foto = média + soma das 3 camadas de variação ponderadas pela temperatura
const FRAGMENTO = `
precision mediump float;
varying vec2 uv;
uniform sampler2D base;
uniform sampler2D c1;
uniform sampler2D c2;
uniform sampler2D c3;
uniform vec3 pesos;
uniform vec4 recorte;
void main() {
  vec2 q = recorte.xy + uv * recorte.zw;
  const float ZERO = 128.0 / 255.0;
  vec3 cor = texture2D(base, q).rgb * 255.0;
  cor += pesos.x * (texture2D(c1, q).rgb - ZERO) * 255.0;
  cor += pesos.y * (texture2D(c2, q).rgb - ZERO) * 255.0;
  cor += pesos.z * (texture2D(c3, q).rgb - ZERO) * 255.0;
  gl_FragColor = vec4(clamp(cor / 255.0, 0.0, 1.0), 1.0);
}`;

const ARQUIVOS = ["base.webp", "camada-1.webp", "camada-2.webp", "camada-3.webp"].map((f) => `/obras/temperatura/${f}`);

type Textura = ImageBitmap | HTMLImageElement;

// ImageBitmap decodifica fora da thread principal: enviar as 4 texturas não trava a rolagem.
// Sem conversão de cor nem pré-multiplicação: os pixels chegam exatos ao shader (a PCA depende disso).
// Sem suporte, cai para <img> (aí valem os pixelStorei do criarPintor).
async function carregarImagem(src: string): Promise<Textura> {
  if (typeof createImageBitmap === "function") {
    try {
      const resposta = await fetch(src);
      return await createImageBitmap(await resposta.blob(), {
        colorSpaceConversion: "none",
        premultiplyAlpha: "none",
      });
    } catch {
      // segue para o <img>
    }
  }
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

type Pintor = { pintar: (k: number) => void; ajustar: () => void };

function criarPintor(canvas: HTMLCanvasElement, imgs: Textura[]): Pintor | null {
  const opcoes = { premultipliedAlpha: false, antialias: false, alpha: false };
  const gl2 = canvas.getContext("webgl2", opcoes);
  const gl = (gl2 ?? canvas.getContext("webgl", opcoes)) as WebGLRenderingContext | null;
  if (!gl) return null;

  const compilar = (tipo: number, codigo: string) => {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, codigo);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compilar(gl.VERTEX_SHADER, VERTICE));
  gl.attachShader(prog, compilar(gl.FRAGMENT_SHADER, FRAGMENTO));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  // As camadas guardam números, não cores: nada de conversão de perfil de cor no upload
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);

  ["base", "c1", "c2", "c3"].forEach((nome, i) => {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imgs[i]);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // Foto base em alta: mipmaps (WebGL2) para reduzir sem serrilhado
    if (i === 0 && gl2) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
    gl.uniform1i(gl.getUniformLocation(prog, nome), i);
  });

  const uPesos = gl.getUniformLocation(prog, "pesos");
  const uRecorte = gl.getUniformLocation(prog, "recorte");
  const base = imgs[0];
  const proporcao =
    base instanceof HTMLImageElement ? base.naturalWidth / base.naturalHeight : base.width / base.height;
  let ultimoK = INICIAL;

  const pintar = (k: number) => {
    ultimoK = k;
    gl.uniform3fv(uPesos, pesosPara(k));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  // Mesmo enquadramento do CSS (object-fit: cover; object-position: 50% 42%), na resolução da tela
  const ajustar = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    const caixa = w / h;
    const fw = caixa > proporcao ? 1 : caixa / proporcao;
    const fh = caixa > proporcao ? proporcao / caixa : 1;
    gl.uniform4f(uRecorte, (1 - fw) * 0.5, (1 - fh) * 0.42, fw, fh);
    pintar(ultimoK);
  };

  return { pintar, ajustar };
}

// O ponteiro pode já ter terminado (toque cancelado pelo sistema): sem captura, o arraste segue igual
function capturar(e: React.PointerEvent<Element>) {
  try {
    e.currentTarget.setPointerCapture(e.pointerId);
  } catch {}
}

export function Temperatura() {
  const secao = useRef<HTMLElement>(null);
  const foto = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const leitura = useRef<HTMLSpanElement>(null);
  const legenda = useRef<HTMLSpanElement>(null);
  const pintor = useRef<Pintor | null>(null);
  const quadro = useRef(0);
  const arrasto = useRef<{ x: number; k: number; largura: number } | null>(null);

  const reduzir = useReducedMotion();
  const perto = useInView(secao, { once: true, margin: "900px 0px" });
  const [pronto, setPronto] = useState(false);
  const [faixa, setFaixa] = useState(() => faixaDe(INICIAL));
  // Temperatura guardada no Meu Projeto (vem do painel, da ficha ou do botão daqui)
  const salva = useMeuProjeto().temperatura;
  const mexeu = useRef(false);
  const sincronizou = useRef(false);

  // Valor pedido (régua, botões, arrasto na foto) e valor exibido, amortecido por mola
  const kAlvo = useMotionValue(INICIAL);
  const kMola = useSpring(kAlvo, { stiffness: 260, damping: 34, mass: 0.7 });
  const preenchido = useTransform(kMola, (k) => `${pct(k)}%`);

  function exibir(k: number) {
    const redondo = Math.round(k / 10) * 10;
    if (leitura.current) leitura.current.textContent = String(redondo);
    if (legenda.current) legenda.current.textContent = String(redondo);
    secao.current?.style.setProperty("--luz-k", corDaLuz(k));
    secao.current?.style.setProperty("--fundo-k", corDoFundo(k));
    const f = faixaDe(k);
    setFaixa((atual) => (atual.k === f.k ? atual : f));
    cancelAnimationFrame(quadro.current);
    quadro.current = requestAnimationFrame(() => pintor.current?.pintar(k));
  }

  useMotionValueEvent(kMola, "change", (k) => {
    if (!reduzir) exibir(k);
  });
  // Ao soltar fora de uma temperatura vendida, o botão da régua desliza de onde foi solto até ela
  const deslize = useRef<AnimationPlaybackControls | null>(null);
  useEffect(() => () => deslize.current?.stop(), []);
  useMotionValueEvent(kAlvo, "change", (k) => {
    if (reduzir) exibir(k);
    const el = entrada.current;
    if (el) el.setAttribute("aria-valuetext", `${Math.round(k / 10) * 10} kelvin, ${faixaDe(k).nome}`);
  });

  function definir(k: number, sincronizarRegua = true, suave = false) {
    mexeu.current = true;
    const v = limitar(k);
    deslize.current?.stop();
    deslize.current = null;
    kAlvo.set(v);
    const el = entrada.current;
    if (!sincronizarRegua || !el) return;
    const de = Number(el.value);
    if (suave && !reduzir && Math.abs(de - v) > 10) {
      deslize.current = animate(de, v, {
        type: "spring",
        stiffness: 170,
        damping: 26,
        mass: 0.9,
        onUpdate: (x) => {
          el.value = String(Math.round(x));
        },
      });
    } else el.value = String(Math.round(v));
  }

  // Durante o arraste a luz muda contínua; ao soltar, assenta na temperatura vendida da faixa
  // (a mesma do nome exibido). Número, foto, opção marcada e botão do WhatsApp ficam iguais.
  function assentar() {
    definir(faixaDe(kAlvo.get()).k, true, true);
  }

  // Quem já salvou uma temperatura volta a ver a mesma luz: o simulador começa nela (uma vez, sem animar
  // e só se a pessoa ainda não mexeu). Depois disso a exploração é livre e a nota abaixo oferece voltar a ela.
  useEffect(() => {
    if (sincronizou.current || salva == null) return;
    sincronizou.current = true;
    if (mexeu.current) return;
    kAlvo.set(salva);
    kMola.jump(salva);
    if (entrada.current) entrada.current.value = String(salva);
  }, [salva, kAlvo, kMola]);

  // Teclado: as setas andam de uma temperatura vendida para a próxima
  const reguaTecla = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const i = OPCOES.indexOf(faixaDe(kAlvo.get()).k);
    let alvo: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "PageUp") alvo = OPCOES[Math.min(OPCOES.length - 1, i + 1)];
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown" || e.key === "PageDown") alvo = OPCOES[Math.max(0, i - 1)];
    else if (e.key === "Home") alvo = OPCOES[0];
    else if (e.key === "End") alvo = OPCOES[OPCOES.length - 1];
    if (alvo === null) return;
    e.preventDefault();
    definir(alvo);
  };

  // Mouse na régua nativa: o evento "change" do navegador só dispara ao soltar
  useEffect(() => {
    const el = entrada.current;
    if (!el) return;
    const aoSoltarRegua = () => definir(faixaDe(Number(el.value)).k, true, true);
    el.addEventListener("change", aoSoltarRegua);
    return () => el.removeEventListener("change", aoSoltarRegua);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Carrega as camadas quando a seção se aproxima da tela
  useEffect(() => {
    if (!perto) return;
    let vivo = true;
    Promise.all(ARQUIVOS.map(carregarImagem))
      .then((imgs) => {
        if (!vivo || !canvas.current) return;
        const p = criarPintor(canvas.current, imgs);
        if (!p) return; // sem WebGL: fica a foto original por baixo
        pintor.current = p;
        p.ajustar();
        p.pintar(reduzir ? kAlvo.get() : kMola.get());
        setPronto(true);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [perto, reduzir, kAlvo, kMola]);

  // Mantém a nitidez e o enquadramento quando o tamanho da foto muda
  useEffect(() => {
    const el = canvas.current;
    if (!el || !pronto) return;
    const obs = new ResizeObserver(() => pintor.current?.ajustar());
    obs.observe(el);
    return () => obs.disconnect();
  }, [pronto]);

  useEffect(() => () => cancelAnimationFrame(quadro.current), []);

  // Arrastar na própria foto (mouse ou dedo): horizontal muda a temperatura, vertical rola a página
  const aoPressionar = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    arrasto.current = { x: e.clientX, k: kAlvo.get(), largura: e.currentTarget.getBoundingClientRect().width };
    capturar(e);
  };
  const aoMover = (e: React.PointerEvent<HTMLDivElement>) => {
    const a = arrasto.current;
    if (!a) return;
    definir(a.k + ((e.clientX - a.x) / a.largura) * (MAX - MIN) * 0.9);
  };
  const aoSoltar = () => {
    if (!arrasto.current) return;
    arrasto.current = null;
    assentar();
  };

  // Régua no dedo: no iPhone a régua nativa só responde se o toque começar no botão redondo.
  // Aqui o trilho inteiro responde (posição absoluta, como no Android). Só começa a arrastar
  // com movimento horizontal, para um deslize vertical continuar rolando a página.
  const toqueRegua = useRef<{ x: number; y: number; arrastando: boolean } | null>(null);
  const kNaRegua = (e: React.PointerEvent<HTMLInputElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const metadeBotao = 20; // o botão da régua tem 40px
    const p = Math.min(1, Math.max(0, (e.clientX - b.left - metadeBotao) / (b.width - metadeBotao * 2)));
    return Math.round((MIN + p * (MAX - MIN)) / 10) * 10;
  };
  const reguaPressionar = (e: React.PointerEvent<HTMLInputElement>) => {
    if (e.pointerType === "mouse") return;
    toqueRegua.current = { x: e.clientX, y: e.clientY, arrastando: false };
  };
  const reguaMover = (e: React.PointerEvent<HTMLInputElement>) => {
    const t = toqueRegua.current;
    if (!t) return;
    if (!t.arrastando) {
      const dx = Math.abs(e.clientX - t.x);
      if (dx < 6 || dx < Math.abs(e.clientY - t.y)) return;
      t.arrastando = true;
      capturar(e);
    }
    definir(kNaRegua(e));
  };
  const reguaSoltar = (e: React.PointerEvent<HTMLInputElement>) => {
    const t = toqueRegua.current;
    toqueRegua.current = null;
    if (!t) return;
    // Toque parado: vai para a temperatura vendida da faixa tocada; arraste: assenta ao soltar
    if (!t.arrastando && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 8) definir(faixaDe(kNaRegua(e)).k);
    else if (t.arrastando) assentar();
  };

  return (
    <section
      ref={secao}
      id="temperatura"
      className="temperatura"
      aria-labelledby="titulo-temperatura"
      style={{ "--luz-k": corDaLuz(INICIAL), "--fundo-k": corDoFundo(INICIAL) } as React.CSSProperties}
    >
      <div className="temperatura__texto">
        <Palavras
          id="titulo-temperatura"
          className="titulo-secao"
          partes={["Qual luz combina com seu ambiente?"]}
        />
        <Surgir atraso={0.15}>
          <p className="temperatura__intro">
            A mesma fita de LED existe em várias temperaturas de cor. Arraste a régua ou a própria foto e veja a
            diferença no ambiente.
          </p>
        </Surgir>

        <Surgir atraso={0.25} className="regua">
          <div className="regua__leitura" aria-hidden="true">
            <span className="regua__k">
              <span ref={leitura}>{INICIAL}</span>
              <small> K</small>
            </span>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={faixa.nome}
                className="regua__nome"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
              >
                {faixa.nome}
              </motion.span>
            </AnimatePresence>
          </div>

          <div className="regua__trilho" style={{ backgroundImage: GRADIENTE_REGUA }}>
            <input
              ref={entrada}
              type="range"
              min={MIN}
              max={MAX}
              step={10}
              defaultValue={INICIAL}
              onInput={(e) => definir(Number(e.currentTarget.value), false)}
              onPointerDown={reguaPressionar}
              onPointerMove={reguaMover}
              onPointerUp={reguaSoltar}
              onPointerCancel={() => {
                if (toqueRegua.current?.arrastando) assentar();
                toqueRegua.current = null;
              }}
              onKeyDown={reguaTecla}
              aria-label="Temperatura de cor"
              aria-valuetext={`${INICIAL} kelvin, ${faixaDe(INICIAL).nome}`}
              className="regua__input"
            />
            <motion.span className="regua__preenchido" style={{ width: preenchido }} aria-hidden="true" />
          </div>

          <div className="regua__extremos" aria-hidden="true">
            <span>Quente</span>
            <span>Frio</span>
          </div>

          <div className="regua__atalhos" role="group" aria-label="Temperaturas comuns">
            {faixas.map((f) => (
              <button
                key={f.k}
                type="button"
                aria-pressed={faixa.k === f.k}
                style={{ "--cor": corDaLuz(f.k) } as React.CSSProperties}
                onClick={() => definir(f.k)}
              >
                {f.k} K
              </button>
            ))}
          </div>
        </Surgir>

        <div className="temperatura__uso" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={faixa.nome}
              initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
              transition={{ duration: 0.35, ease: CURVA }}
            >
              {faixa.uso}
            </motion.p>
          </AnimatePresence>
        </div>

        <Surgir atraso={0.1} className="temperatura__acoes">
          <Botao href={whatsapp(mensagens.temperatura(faixa.k, faixa.nome))} icone={<IconeWhatsapp />} variante="escuro">
            {`Tirar dúvida sobre ${faixa.k} K`}
          </Botao>
          <BotaoAdicionar temperatura={faixa.k} />
        </Surgir>
        {salva != null && salva !== faixa.k ? (
          <p className="temperatura__salva">
            <span>
              No seu projeto · <strong>{salva} K</strong>
            </span>
            <button type="button" onClick={() => definir(salva)}>
              Ver esta luz<span className="so-leitor"> no simulador</span>
            </button>
          </p>
        ) : null}
      </div>

      <figure className="temperatura__figura">
        <Revelar className="temperatura__foto">
          {/*
            87 fotos reais de 2200 K a 6500 K (scripts/gerar-temperatura.mjs), remontadas na placa de vídeo:
            foto média + 3 camadas de variação. Sem WebGL, fica a foto original.
          */}
          <div
            ref={foto}
            className="temperatura__palco"
            onPointerDown={aoPressionar}
            onPointerMove={aoMover}
            onPointerUp={aoSoltar}
            onPointerCancel={aoSoltar}
          >
            <Image
              src="/obras/estante-madeira.jpg"
              alt="Estante de madeira iluminada com fita de LED sob as prateleiras"
              fill
              sizes="(max-width: 860px) 100vw, 44vw"
              className="temperatura__img"
            />
            <canvas ref={canvas} className={`temperatura__canvas${pronto ? " is-pronto" : ""}`} aria-hidden="true" />
          </div>
        </Revelar>
        <figcaption>
          <span className="temperatura__ponto" aria-hidden="true" />
          <span>
            Simulação ilustrativa sobre foto de obra · <span ref={legenda}>{INICIAL}</span> K
            <small className="temperatura__aviso">A cor real varia conforme a tela e a luz do ambiente.</small>
          </span>
        </figcaption>
      </figure>
    </section>
  );
}
