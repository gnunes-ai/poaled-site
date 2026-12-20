"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { Palavras, useMenosMovimento } from "./anim";
import { Botao } from "./Botao";
import { IconeWhatsapp } from "./Icones";
import { whatsapp } from "@/lib/site";

const MENSAGEM_CORREDOR =
  "Olá! Vi no site da PoaLed o corredor com fita de LED nos arcos e quero transformar um ambiente meu. Posso mandar uma foto?";

/**
 * O corredor acende conforme o scroll, do arco mais próximo até o fundo, numa onda contínua.
 *
 * Duas fotos (sem LED e com LED) e um mapa de profundidade gerado por
 * scripts/gerar-corredor.mjs: cada pixel sabe a qual trecho do túnel pertence.
 * Um shader WebGL mistura as duas fotos a partir de um limite de profundidade que
 * desliza com o scroll (amortecido por mola), com borda suave e um leve brilho na frente da onda.
 */

// Limites entre arcos no mapa de profundidade (do mais perto ao mais fundo)
const LIMITES = [256, 198, 179, 165, 152, 142, 133, 125, 119, 113, 109, 105, 101, 97, 94, 90, 87];
const PASSOS = LIMITES.length - 1;

// Fundo do túnel (arcos minúsculos + porta): abaixo de 87 o mapa é contínuo até 0.
// Ganha ~3x mais scroll que um arco e é percorrido por uma curva que parte na mesma
// velocidade dos últimos arcos e desacelera ao chegar na porta (antes acendia tudo de uma vez).
const INICIO_FUNDO = 0.8276; // fração do progresso em que o último arco modelado acende
const BORDA = 7; // meia-largura da borda suave (unidades do mapa)
const BORDA_FUNDO = 11; // mais macia no fundo, onde os arcos ficam colados
const FIM = -(BORDA_FUNDO + 1); // abaixo de zero para a porta acender por inteiro

/** Meia-largura da borda para um dado limite: abre aos poucos ao entrar no fundo */
function bordaPara(limite: number) {
  const t = Math.max(0, Math.min(1, (LIMITES[PASSOS] - limite) / 40));
  return BORDA + (BORDA_FUNDO - BORDA) * t;
}

/** Limite de profundidade para um progresso 0–1, andando arco a arco de forma contínua */
function limitePara(p: number) {
  const q = Math.max(0, Math.min(1, p));
  if (q < INICIO_FUNDO) {
    const x = (q / INICIO_FUNDO) * PASSOS;
    const i = Math.min(PASSOS - 1, Math.floor(x));
    const t = x - i;
    return LIMITES[i] + (LIMITES[i + 1] - LIMITES[i]) * t;
  }
  // Hermite: começa com a velocidade do último arco e chega na porta com velocidade zero
  const t = (q - INICIO_FUNDO) / (1 - INICIO_FUNDO);
  const p0 = LIMITES[PASSOS];
  const passosNoFundo = (1 - INICIO_FUNDO) / (INICIO_FUNDO / PASSOS);
  const m0 = (LIMITES[PASSOS] - LIMITES[PASSOS - 1]) * passosNoFundo;
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * FIM;
}

const VERTICE = `
attribute vec2 p;
varying vec2 uv;
void main() {
  uv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const FRAGMENTO = `
precision mediump float;
varying vec2 uv;
uniform sampler2D antes;
uniform sampler2D depois;
uniform sampler2D mapa;
uniform float limite;
uniform float borda;
uniform float apagar;
void main() {
  float codigo = texture2D(mapa, uv).r * 255.0;
  // Borda larga e suave: a luz escorre de um arco para o próximo
  float aceso = smoothstep(limite - borda, limite + borda, codigo);
  vec3 a = texture2D(antes, uv).rgb;
  vec3 d = texture2D(depois, uv).rgb;
  // Brilho discreto na frente da onda, como a fita ganhando força
  float frente = aceso * (1.0 - aceso) * 4.0;
  vec3 cor = mix(a, d, aceso) * (1.0 + 0.14 * frente);
  // Comparação antes/depois: apaga a foto inteira por cima da onda
  cor = mix(cor, a, apagar);
  gl_FragColor = vec4(cor, 1.0);
}`;

// ImageBitmap decodifica fora da thread principal: enviar a textura ao WebGL não trava a rolagem.
// Sem suporte (navegador antigo), cai para <img>.
async function carregarImagem(src: string): Promise<TexImageSource> {
  if (typeof createImageBitmap === "function") {
    try {
      const resposta = await fetch(src);
      return await createImageBitmap(await resposta.blob());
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

type Pintor = (limite: number, apagar: number) => void;

function criarPintor(canvas: HTMLCanvasElement, imgs: TexImageSource[]): Pintor | null {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: false, antialias: false });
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

  ["antes", "depois", "mapa"].forEach((nome, i) => {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imgs[i]);
    gl.uniform1i(gl.getUniformLocation(prog, nome), i);
  });

  const uLimite = gl.getUniformLocation(prog, "limite");
  const uBorda = gl.getUniformLocation(prog, "borda");
  const uApagar = gl.getUniformLocation(prog, "apagar");
  gl.viewport(0, 0, canvas.width, canvas.height);

  return (limite, apagar) => {
    gl.uniform1f(uLimite, limite);
    gl.uniform1f(uApagar, apagar);
    gl.uniform1f(uBorda, bordaPara(limite));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}

export function Corredor() {
  const ref = useRef<HTMLElement>(null);
  const trilho = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pintor = useRef<Pintor | null>(null);
  const quadro = useRef(0);
  // O que está na tela agora: limite da onda e quanto a comparação "antes" apaga a foto
  const tela = useRef({ limite: limitePara(0), apagar: 0 });
  const reprise = useRef<ReturnType<typeof animate> | null>(null);
  const troca = useRef<ReturnType<typeof animate> | null>(null);
  const reduzir = useMenosMovimento();
  const [pronto, setPronto] = useState(false);
  const [fimScroll, setFimScroll] = useState(false);
  const [antes, setAntes] = useState(false);
  // Imagens e WebGL só quando a seção se aproxima: não disputam banda e processador com a abertura
  const perto = useInView(ref, { once: true, margin: "900px 0px" });

  // A onda é medida num trilho mais curto que a seção: quando ele acaba, o corredor
  // continua fixo e todo aceso por mais um trecho, para ser apreciado (e mostrar o botão)
  const { scrollYProgress } = useScroll({ target: trilho, offset: ["start start", "end end"] });
  // Mola: o scroll da roda chega em degraus; a luz anda macia por cima deles
  const suave = useSpring(scrollYProgress, { stiffness: 70, damping: 22, mass: 0.6 });
  // A luz começa a correr em 6% do trilho e chega à porta em 97%
  const progressoLuz = useTransform(suave, [0.06, 0.97], [0, 1], { clamp: true });
  const textoApagado = useTransform(suave, [0.12, 0.28], [1, 0]);
  const textoAceso = useTransform(suave, [0.3, 0.46], [0, 1]);
  const zoom = useTransform(suave, [0, 1], [1, 1.1]);
  const fim = reduzir || fimScroll;

  const desenhar = () => {
    cancelAnimationFrame(quadro.current);
    quadro.current = requestAnimationFrame(() => pintor.current?.(tela.current.limite, tela.current.apagar));
  };

  const pararComparacao = () => {
    troca.current?.stop();
    tela.current.apagar = 0;
    setAntes(false);
  };

  useMotionValueEvent(progressoLuz, "change", (p) => {
    if (reduzir) return;
    // Rolar durante a reprise devolve o controle ao scroll
    if (reprise.current) {
      reprise.current.stop();
      reprise.current = null;
    }
    tela.current.limite = limitePara(p);
    desenhar();
    if (p >= 0.985) setFimScroll(true);
    else if (p < 0.85) {
      setFimScroll(false);
      if (tela.current.apagar > 0) pararComparacao();
    }
  });

  /** Refaz a onda do primeiro arco até a porta, sem mexer no scroll */
  const rever = () => {
    pararComparacao();
    reprise.current?.stop();
    reprise.current = animate(0, 1, {
      duration: 3.2,
      ease: [0.45, 0, 0.25, 1],
      onUpdate: (p) => {
        tela.current.limite = limitePara(p);
        desenhar();
      },
      onComplete: () => {
        reprise.current = null;
      },
    });
  };

  /** Antes/depois: troca rápida da foto inteira, para comparar */
  const comparar = (verAntes: boolean) => {
    reprise.current?.stop();
    reprise.current = null;
    tela.current.limite = limitePara(1);
    setAntes(verAntes);
    troca.current?.stop();
    troca.current = animate(tela.current.apagar, verAntes ? 1 : 0, {
      duration: reduzir ? 0 : 0.45,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        tela.current.apagar = v;
        desenhar();
      },
    });
  };

  useEffect(() => {
    if (!perto) return;
    let vivo = true;
    Promise.all([
      carregarImagem("/obras/corredor-antes.webp"),
      carregarImagem("/obras/corredor-arcos.jpg"),
      carregarImagem("/obras/corredor-profundidade.png"),
    ])
      .then((imgs) => {
        if (!vivo || !canvas.current) return;
        pintor.current = criarPintor(canvas.current, imgs);
        if (!pintor.current) return; // sem WebGL: fica a foto estática por baixo
        tela.current.limite = limitePara(reduzir ? 1 : progressoLuz.get());
        pintor.current(tela.current.limite, tela.current.apagar);
        setPronto(true);
      })
      .catch(() => {});
    return () => {
      vivo = false;
      cancelAnimationFrame(quadro.current);
      reprise.current?.stop();
      troca.current?.stop();
    };
  }, [perto, reduzir, progressoLuz]);

  return (
    <section ref={ref} className="corredor" aria-labelledby="titulo-corredor">
      <div ref={trilho} className="corredor__trilho" aria-hidden="true" />
      <div className="corredor__palco">
        <div className="corredor__texto">
          <Palavras
            id="titulo-corredor"
            className="titulo-secao"
            partes={["A luz certa muda o", { texto: "espaço", classe: "contorno" }, "inteiro"]}
          />
          <div className="corredor__frases">
            <motion.p style={reduzir ? { opacity: 0 } : { opacity: textoApagado }}>
              Sem luz, é só uma passagem.
            </motion.p>
            <motion.p style={reduzir ? { opacity: 1 } : { opacity: textoAceso }}>
              Com fita de LED contornando cada arco, o corredor vira um caminho que conduz o olhar até o fim.
            </motion.p>
          </div>
          {/* A régua de progresso dá lugar ao botão quando o corredor termina de acender */}
          <div className={`corredor__desfecho${fim ? " is-fim" : ""}`}>
            <div className="corredor__regua" aria-hidden="true">
              <motion.span style={{ scaleX: reduzir ? 1 : progressoLuz }} />
            </div>
            <div className="corredor__cta" inert={!fim}>
              <Botao href={whatsapp(MENSAGEM_CORREDOR)} icone={<IconeWhatsapp />} tamanho="md">
                Quero transformar meu ambiente
              </Botao>
            </div>
          </div>
        </div>

        <div className="corredor__foto">
          <motion.div className="corredor__zoom" style={reduzir ? undefined : { scale: zoom }}>
            <Image
              src={reduzir ? "/obras/corredor-arcos.jpg" : "/obras/corredor-antes.webp"}
              alt="Corredor coberto com arcos contornados por fita de LED, em perspectiva até uma porta iluminada ao fundo"
              fill
              sizes="(max-width: 860px) 100vw, 40vw"
              className="corredor__img"
            />
            <canvas
              ref={canvas}
              width={736}
              height={1308}
              className={`corredor__canvas${pronto ? " is-pronto" : ""}`}
              aria-hidden="true"
            />
          </motion.div>
          {pronto ? (
            <div className={`corredor__controles${fim ? " is-fim" : ""}`} inert={!fim}>
              <div className="corredor__comparar" role="group" aria-label="Comparar o corredor sem e com LED">
                <button type="button" aria-pressed={antes} onClick={() => comparar(true)}>
                  Antes
                </button>
                <button type="button" aria-pressed={!antes} onClick={() => comparar(false)}>
                  Depois
                </button>
              </div>
              {reduzir ? null : (
                <button type="button" className="corredor__rever" onClick={rever}>
                  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                    <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Rever
                </button>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
