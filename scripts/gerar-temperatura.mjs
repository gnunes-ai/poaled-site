// Prepara as 87 fotos de _ref/raw/variacoes-k (2200 K a 6500 K, de 50 em 50) para o site.
//
// Mandar 87 PNGs (~65 MB) para o navegador é inviável. Como entre uma foto e outra só muda
// a cor da luz das fitas, as 87 cabem quase exatamente em: foto média + 3 camadas de variação
// (componentes principais) + uma tabela de pesos por temperatura. O navegador remonta qualquer
// temperatura na placa de vídeo, inclusive os valores entre duas fotos, sem saltos.
//
// Saídas:
//   public/obras/temperatura/base.webp     foto média ampliada (nitidez como as fotos de obras)
//   public/obras/temperatura/camada-N.webp camadas de variação, 8 bits com sinal (128 = zero), sem perda
//   src/lib/temperatura-dados.ts           pesos de cada camada para cada uma das 87 fotos
//
// Uso: node scripts/gerar-temperatura.mjs
import sharp from "sharp";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const RAIZ = path.resolve(import.meta.dirname, "..");
const PASTA = path.resolve(RAIZ, "../_ref/raw/variacoes-k");
const SAIDA = path.join(RAIZ, "public/obras/temperatura");
const CAMADAS = 3;
const LADO_MAX = 2400;

const arquivos = readdirSync(PASTA)
  .filter((f) => /^\d+K\.png$/.test(f))
  .sort((a, b) => parseInt(a) - parseInt(b));
const kelvins = arquivos.map((f) => parseInt(f));
const N = arquivos.length;

let W = 0, H = 0;
const quadros = [];
for (const f of arquivos) {
  const { data, info } = await sharp(path.join(PASTA, f)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  W = info.width;
  H = info.height;
  quadros.push(data);
}
const D = W * H * 3;
console.log(`${N} fotos ${W}x${H} (${kelvins[0]} a ${kelvins[N - 1]} K)`);

// Média e dimensões que variam
const media = new Float64Array(D);
const ativos = [];
for (let d = 0; d < D; d++) {
  let s = 0, mn = 255, mx = 0;
  for (let i = 0; i < N; i++) {
    const v = quadros[i][d];
    s += v;
    if (v < mn) mn = v;
    if (v > mx) mx = v;
  }
  media[d] = s / N;
  if (mx !== mn) ativos.push(d);
}

// Matriz de Gram centrada (N x N) só nas dimensões que variam
const G = new Float64Array(N * N);
const v = new Float64Array(N);
for (const d of ativos) {
  const m = media[d];
  for (let i = 0; i < N; i++) v[i] = quadros[i][d] - m;
  for (let i = 0; i < N; i++) {
    const vi = v[i];
    if (vi === 0) continue;
    for (let j = i; j < N; j++) G[i * N + j] += vi * v[j];
  }
}
for (let i = 0; i < N; i++) for (let j = 0; j < i; j++) G[i * N + j] = G[j * N + i];

// Autovetores por Jacobi
function jacobi(A, n) {
  const V = new Float64Array(n * n);
  for (let i = 0; i < n; i++) V[i * n + i] = 1;
  for (let varre = 0; varre < 80; varre++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p * n + q] ** 2;
    if (off < 1e-10) break;
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) {
        const apq = A[p * n + q];
        if (Math.abs(apq) < 1e-14) continue;
        const theta = (A[q * n + q] - A[p * n + p]) / (2 * apq);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = A[k * n + p], akq = A[k * n + q];
          A[k * n + p] = c * akp - s * akq;
          A[k * n + q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = A[p * n + k], aqk = A[q * n + k];
          A[p * n + k] = c * apk - s * aqk;
          A[q * n + k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = V[k * n + p], vkq = V[k * n + q];
          V[k * n + p] = c * vkp - s * vkq;
          V[k * n + q] = s * vkp + c * vkq;
        }
      }
  }
  return { valores: Array.from({ length: n }, (_, i) => A[i * n + i]), V };
}
const { valores, V } = jacobi(G, N);
const ordem = valores.map((x, i) => [x, i]).sort((a, b) => b[0] - a[0]).slice(0, CAMADAS).map(([, i]) => i);

// Camadas (vetores unitários no espaço das imagens), quantizadas em 8 bits com sinal
mkdirSync(SAIDA, { recursive: true });
const decodificadas = [];
const escalas = [];
for (let c = 0; c < CAMADAS; c++) {
  const col = ordem[c];
  const u = new Float64Array(D);
  for (const d of ativos) {
    let s = 0;
    for (let i = 0; i < N; i++) s += V[i * N + col] * (quadros[i][d] - media[d]);
    u[d] = s;
  }
  let norma = 0;
  for (const d of ativos) norma += u[d] * u[d];
  norma = Math.sqrt(norma);
  let maxAbs = 0;
  for (const d of ativos) {
    u[d] /= norma;
    maxAbs = Math.max(maxAbs, Math.abs(u[d]));
  }
  const q = Buffer.alloc(D);
  const dec = new Float64Array(D);
  for (let d = 0; d < D; d++) {
    const val = Math.max(-127, Math.min(127, Math.round((u[d] / maxAbs) * 127)));
    q[d] = val + 128;
    dec[d] = (val / 127) * maxAbs;
  }
  escalas.push(maxAbs);
  decodificadas.push(dec);
  await sharp(q, { raw: { width: W, height: H, channels: 3 } })
    // WebP sem perda: valores exatos, metade do tamanho do PNG
    .webp({ lossless: true, effort: 6 })
    .toFile(path.join(SAIDA, `camada-${c + 1}.webp`));
}

// Pesos de cada foto, calculados sobre as camadas já quantizadas (compensa o arredondamento)
const pesos = [];
for (let i = 0; i < N; i++) {
  const linha = [];
  for (let c = 0; c < CAMADAS; c++) {
    let s = 0, n2 = 0;
    const dec = decodificadas[c];
    for (const d of ativos) {
      s += dec[d] * (quadros[i][d] - media[d]);
      n2 += dec[d] * dec[d];
    }
    linha.push(s / n2);
  }
  pesos.push(linha);
}

// Conferência: erro da reconstrução contra cada foto original
let piorMax = 0, somaQ = 0, cont = 0;
for (let i = 0; i < N; i++) {
  for (const d of ativos) {
    let r = Math.round(media[d]);
    for (let c = 0; c < CAMADAS; c++) r += pesos[i][c] * decodificadas[c][d];
    const e = Math.abs(Math.max(0, Math.min(255, r)) - quadros[i][d]);
    if (e > piorMax) piorMax = e;
    somaQ += e * e;
    cont++;
  }
}
console.log(`erro médio ${Math.sqrt(somaQ / cont).toFixed(3)} níveis, pior pixel ${piorMax.toFixed(1)} níveis (de 255)`);

// Foto base: média, ampliada com lanczos + nitidez leve
const base = Buffer.alloc(D);
for (let d = 0; d < D; d++) base[d] = Math.round(media[d]);
const fator = Math.min(2, LADO_MAX / Math.max(W, H));
const infoBase = await sharp(base, { raw: { width: W, height: H, channels: 3 } })
  .resize(Math.round(W * fator), Math.round(H * fator), { kernel: "lanczos3" })
  .sharpen({ sigma: 0.9, m1: 0.4, m2: 1.6 })
  .webp({ quality: 92, smartSubsample: true, effort: 6 })
  .toFile(path.join(SAIDA, "base.webp"));
console.log(`base.webp ${infoBase.width}x${infoBase.height} ${Math.round(infoBase.size / 1024)} KB`);

const ts = `// Gerado por scripts/gerar-temperatura.mjs a partir das ${N} fotos de _ref/raw/variacoes-k. Não editar à mão.
/** Temperaturas das fotos de origem, em kelvin */
export const KELVINS = ${JSON.stringify(kelvins)};
/** Valor máximo absoluto de cada camada (decodificação dos PNGs de 8 bits) */
export const ESCALAS = ${JSON.stringify(escalas.map((x) => +x.toPrecision(6)))};
/** Peso de cada camada em cada foto (níveis de 0–255 por unidade da camada) */
export const PESOS: number[][] = ${JSON.stringify(pesos.map((l) => l.map((x) => +x.toFixed(3))))};
`;
writeFileSync(path.join(RAIZ, "src/lib/temperatura-dados.ts"), ts);
console.log("src/lib/temperatura-dados.ts gravado");
