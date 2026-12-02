#!/usr/bin/env node
/**
 * Ilustrasi Penilaian IKSI untuk sorotan IKSI di beranda dan pengantar halaman
 * /iksi (2 Desember 2026, permintaan user), dari `icon_login_iksi_sdy.png`
 * buatan user di folder induk: dua tokoh berompi IKSI (papan nama "SUDIYONO,
 * S.T.") dan papan "IKSI". Menggantikan ilustrasi isometris
 * `penilaian-iksi.svg`.
 *
 * Latar putih sumbernya dibuang (buang-latar-putih.mjs), lalu tokoh ditaruh
 * di atas latar gumpalan bawaan gambar bergaya ilustrasi lama: gumpalan krem
 * di belakang tokoh, gumpalan biru muda di belakang papan, titik dan kilau
 * kecil. Latar krem itulah yang membuat celana dan topi biru tua tokoh tetap
 * terbaca di atas kartu hijau tua beranda, dan gambarnya tetap utuh di latar
 * putih halaman /iksi.
 *
 * Letak gumpalan dihitung dari kotak tokoh (pecahan lebar/tinggi tokoh), jadi
 * tetap pas bila gambar sumbernya diganti dengan komposisi serupa: tokoh di
 * kiri-tengah, papan di kanan atas.
 *
 * Pemakaian:
 *   npm run ilustrasi:iksi
 */
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import { buangLatarPutih } from "./buang-latar-putih.mjs";

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SUMBER = path.join(AKAR, "..", "icon_login_iksi_sdy.png");
const TUJUAN = path.join(AKAR, "public", "img", "jagateman", "ilustrasi", "penilaian-iksi.webp");

/** Tinggi tokoh di kanvas (px). Kanvas akhirnya sekitar 1250 px lebar: tampil sampai 600 px, tajam di layar 2x. */
const TINGGI_TOKOH = 960;
/** Ruang kanvas di sekeliling tokoh sebelum dipotong rapat. */
const TEPI = 200;

/** Warna latar, sama dengan ilustrasi lama (penilaian-iksi.svg) dan palet jagaTeman. */
const KREM = "#fff0c2";
const KREM_BAYANG = "#f6dd9b";
const BIRU_MUDA = "#d9e8ff";
const KUNING = "#ffb524";
const BIRU = "#4677f5";

/**
 * Gumpalan organik: elips yang jari-jarinya sedikit bergoyang (dua gelombang
 * sinus), dihaluskan jadi kurva Bezier tertutup (Catmull-Rom).
 */
function gumpalan(cx, cy, rx, ry, { fase = 0, goyang = 0.06, titik = 8 } = {}) {
  const p = [];
  for (let i = 0; i < titik; i++) {
    const t = (i / titik) * Math.PI * 2;
    const k = 1 + goyang * Math.sin(2 * t + fase) + (goyang / 2) * Math.sin(3 * t + 2 * fase);
    p.push([cx + rx * k * Math.cos(t), cy + ry * k * Math.sin(t)]);
  }
  const f = (n) => n.toFixed(1);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < titik; i++) {
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((j) => p[(i + j + titik) % titik]);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return `${d}Z`;
}

/** Kilau bersudut empat berukuran `s` berpusat di (x, y). */
const kilau = (x, y, s, warna) =>
  `<path transform="translate(${x - s / 2} ${y - s / 2}) scale(${s / 24})" fill="${warna}" ` +
  `d="M12 0c.7 6.2 3.6 9.6 12 12-8.4 2.4-11.3 5.8-12 12-.7-6.2-3.6-9.6-12-12 8.4-2.4 11.3-5.8 12-12Z"/>`;

const tokoh = await buangLatarPutih(SUMBER);
const { data: tokohPng, info } = await tokoh
  .resize({ height: TINGGI_TOKOH })
  .png()
  .toBuffer({ resolveWithObject: true });
const w = info.width;
const h = info.height;

// Kotak tokoh di kanvas, dan titik-titik acuan dalam pecahan kotak itu
// (diukur dari gambar sumber: tokoh 0-0,76 lebar, papan 0,73-0,93 lebar dan
// 0,05-0,40 tinggi, kaki di dasar).
const x0 = TEPI;
const y0 = TEPI;
const W = w + TEPI * 2;
const H = h + TEPI * 2;
const X = (fx) => x0 + fx * w;
const Y = (fy) => y0 + fy * h;

const latar = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <path fill="${BIRU_MUDA}" d="${gumpalan(X(0.84), Y(0.2), 0.19 * w, 0.2 * h, { fase: 0.8, goyang: 0.05 })}"/>
  <path fill="${KREM}" d="${gumpalan(X(0.39), Y(0.56), 0.47 * w, 0.5 * h, { fase: 2.1, goyang: 0.055 })}"/>
  <ellipse cx="${X(0.4)}" cy="${Y(0.985)}" rx="${0.36 * w}" ry="${0.03 * h}" fill="${KREM_BAYANG}"/>
  <circle cx="${X(-0.06)}" cy="${Y(0.74)}" r="${0.016 * w}" fill="${BIRU_MUDA}"/>
  <circle cx="${X(1.0)}" cy="${Y(0.86)}" r="${0.02 * w}" fill="${KREM}"/>
  ${kilau(X(-0.02), Y(0.2), 0.055 * w, KUNING)}
  ${kilau(X(1.03), Y(0.52), 0.035 * w, BIRU)}
  ${kilau(X(0.9), Y(0.97), 0.028 * w, KUNING)}
</svg>`;

const hasil = await sharp(Buffer.from(latar))
  .composite([{ input: tokohPng, left: x0, top: y0 }])
  .png()
  .toBuffer();

const akhir = await sharp(hasil)
  .trim({ threshold: 1 })
  .webp({ quality: 88, alphaQuality: 100, effort: 6 })
  .toFile(TUJUAN);
console.log(`penilaian-iksi.webp  ${akhir.width}x${akhir.height}  ${(akhir.size / 1024).toFixed(0)} KB`);
