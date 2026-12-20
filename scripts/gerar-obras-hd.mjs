// Gera versões ampliadas das fotos de obras (public/obras/hd/*.webp).
//
// As fotos vieram do Pinterest em 736 px e já bem comprimidas. Não dá para inventar detalhe,
// mas ampliar aqui com lanczos3 + nitidez leve fica bem melhor do que deixar o navegador
// esticar a imagem (bilinear), e a lupa passa a ter pixels de verdade para mostrar.
//
// Uso: node scripts/gerar-obras-hd.mjs
import sharp from "sharp";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

const RAIZ = path.resolve(import.meta.dirname, "..");
const SITE = readFileSync(path.join(RAIZ, "src/lib/site.ts"), "utf8");
const fotos = [...new Set([...SITE.matchAll(/src: "(\/obras\/[^"]+)"/g)].map((m) => m[1]))];

const LADO_MAX = 2400; // maior lado da versão ampliada
mkdirSync(path.join(RAIZ, "public/obras/hd"), { recursive: true });

for (const src of fotos) {
  const entrada = path.join(RAIZ, "public", src);
  const { width, height } = await sharp(entrada).metadata();
  // Fotos que já vieram grandes (>= 1500 px) só são recomprimidas
  const fator = Math.max(width, height) >= 1500 ? 1 : Math.min(2, LADO_MAX / Math.max(width, height));
  const saida = path.join(RAIZ, "public/obras/hd", path.basename(src).replace(/\.\w+$/, ".webp"));

  let img = sharp(entrada);
  if (fator > 1) {
    img = img
      // Suaviza levemente os blocos do JPEG antes de ampliar, para a nitidez não realçá-los
      .blur(0.45)
      .resize(Math.round(width * fator), Math.round(height * fator), { kernel: "lanczos3" })
      .sharpen({ sigma: 0.9, m1: 0.4, m2: 1.6 });
  }
  const info = await img.webp({ quality: 90, smartSubsample: true, effort: 5 }).toFile(saida);
  console.log(path.basename(saida), `${info.width}x${info.height}`, `${Math.round(info.size / 1024)} KB`);
}
