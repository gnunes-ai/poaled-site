// Gera as camadas do corredor que acende arco por arco no scroll.
// Uso: node scripts/gerar-corredor.mjs
//
// Os arcos de um túnel reto são cópias do mesmo arco em escalas diferentes em volta do ponto
// de fuga. Para cada pixel, o script calcula a escala s em que ele cai na seção do túnel
// (teto em arco + paredes + piso): s grande = perto de quem olha, s pequeno = fundo.
// Saídas:
//  - corredor-antes.webp: a foto sem LED, no tamanho da foto acesa;
//  - corredor-profundidade.png: s codificado em cinza (log), para o navegador recortar trechos;
//  - os limites de cada arco, impressos para colar em Corredor.tsx.
import sharp from "sharp";

const ANTES = "../_ref/raw/06-antes.png";
const DEPOIS = "public/obras/corredor-arcos.jpg";
const W = 736;
const H = 1308;

// Ponto de fuga e seção do túnel na escala de referência (2º arco), medidos na foto
const VP = { x: 424, y: 650 };
const CENTRO = { x: -67, y: -161 }; // centro do arco, relativo ao ponto de fuga
const RAIO = 243;
const PISO = 461; // piso abaixo do ponto de fuga

// Topo de cada arco (distância vertical ao ponto de fuga), medido na diferença acesa − apagada.
// Depois do 9º, segue a progressão da perspectiva (1/d cresce ~0,0012 por arco).
const medidos = [650, 404, 288, 220, 170, 142, 118, 102, 90];
const arcos = [...medidos];
while (arcos.length < 17) arcos.push(1 / (1 / arcos[arcos.length - 1] + 0.0012));
const escalas = arcos.map((d) => d / 404);

function dentro(vx, vy) {
  if (vy <= CENTRO.y) return Math.hypot(vx - CENTRO.x, vy - CENTRO.y) <= RAIO;
  return Math.abs(vx - CENTRO.x) <= RAIO && vy <= PISO;
}

// Menor s (mais fundo) em que o pixel ainda está dentro da seção escalada = profundidade
function profundidade(px, py) {
  const ux = px - VP.x;
  const uy = py - VP.y;
  let lo = 0.005;
  let hi = 40;
  for (let i = 0; i < 26; i++) {
    const s = Math.sqrt(lo * hi);
    if (dentro(ux / s, uy / s)) hi = s;
    else lo = s;
  }
  return hi;
}

// Codificação em 8 bits: log(s) entre S_MIN e S_MAX
const S_MIN = 0.02;
const S_MAX = 4;
const cod = (s) =>
  Math.round(
    Math.max(0, Math.min(1, (Math.log(s) - Math.log(S_MIN)) / (Math.log(S_MAX) - Math.log(S_MIN)))) * 255,
  );

const mapa = Buffer.alloc(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) mapa[y * W + x] = cod(profundidade(x, y));

await sharp(mapa, { raw: { width: W, height: H, channels: 1 } }).png().toFile("public/obras/corredor-profundidade.png");
await sharp(ANTES).resize(W, H).webp({ quality: 82 }).toFile("public/obras/corredor-antes.webp");

// Limites entre arcos (no meio, em 1/s) já codificados, do mais perto ao mais fundo
const limites = [];
for (let k = 0; k < escalas.length - 1; k++) {
  const meio = 2 / (1 / escalas[k] + 1 / escalas[k + 1]);
  limites.push(cod(meio));
}
console.log("LIMITES =", JSON.stringify(limites));

// Conferência visual opcional: anéis dos arcos desenhados sobre a foto acesa
if (process.argv.includes("--conferir")) {
  const foto = await sharp(DEPOIS).raw().toBuffer();
  const alvo = escalas.map(cod);
  for (let i = 0; i < W * H; i++) {
    if (alvo.some((v) => Math.abs(mapa[i] - v) < 1)) {
      foto[i * 3] = 255;
      foto[i * 3 + 1] = 0;
      foto[i * 3 + 2] = 60;
    }
  }
  await sharp(foto, { raw: { width: W, height: H, channels: 3 } })
    .jpeg({ quality: 85 })
    .toFile(process.argv[process.argv.indexOf("--conferir") + 1]);
}
