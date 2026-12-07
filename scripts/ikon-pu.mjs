#!/usr/bin/env node
/**
 * Tanda PU bergaris: garis tepi bidang BIRU logo PUPR, yaitu bentuk "kaki
 * tiga" di antara P, U, dan setengah lingkaran kuning (satu kaki ke atas di
 * antara P dan U, satu ke kiri bawah, satu ke kanan bawah). Tanpa isi, tanpa
 * kuning, tanpa bingkai. Sumbernya `public/img/logo-pupr.png`; keluarannya
 * SVG bergaris putih public/img/jagateman/ikon/tanda-pu-garis.svg, dipakai
 * sebagai cetakan (CSS mask) ikon emas di tombol "Buka Aplikasi Penilaian"
 * halaman /iksi.
 *
 * Riwayat (user, 2 Desember 2026): ikon dasbor diganti "logo PU ... ttp
 * warnanya emas"; tanda berisi kuning penuh dinilai "jelek"; garis tepi
 * bentuk KUNING (P, U, setengah lingkaran) bukan yang dimaksud ("tanpa
 * kuning, jadi hanya yg kayak kaki 3 itu aja, cuman kasih outline"); versi
 * raster dengan garis 1,75 px di sisi DALAM bentuk tampak "nabrak nabrak",
 * karena di bagian kaki yang sempit garis kiri dan kanannya bertemu.
 *
 * Caranya:
 *   1. bidang biru = kebalikan bagian kuning logo, dikenali dari
 *      (R + G) / 2 - B, sebagai alfa lembut (tepi antialias logo terpakai);
 *   2. tepinya ditelusuri marching squares pada ambang 0,5 dengan interpolasi
 *      linear, jadi titiknya presisi di bawah piksel; bantalan 1 px kosong
 *      menutup ujung kaki di tepi potongan dengan garis lurus;
 *   3. disederhanakan Ramer-Douglas-Peucker (toleransi RDP px sumber);
 *   4. ditulis sebagai path SVG dengan garis di TENGAH tepi (bawaan stroke
 *      SVG), setebal TEBAL_TAMPIL px bila SVG tampil selebar LEBAR_TAMPIL px.
 * Bingkai kuning di dalam tepi logo dibuang lebih dulu (POTONG, per sisi).
 *
 * Pemakaian:
 *   npm run ikon:pu
 */
import { existsSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SUMBER = path.join(AKAR, "public", "img", "logo-pupr.png");
const FOLDER = path.join(AKAR, "public", "img", "jagateman", "ikon");
const TUJUAN = path.join(FOLDER, "tanda-pu-garis.svg");

/**
 * Potongan per sisi (px) pada logo 540 x 535: tepi biru ±14 px lalu bingkai
 * kuning yang tebalnya tidak sama (diukur: kiri x 15 sampai 22, atas y 14
 * sampai 18, bawah y 511 sampai 521), ditambah 1 sampai 4 px untuk antialias.
 */
const POTONG = { kiri: 24, kanan: 24, atas: 20, bawah: 26 };
/** Lebar tampil SVG di tombol (px) dan tebal garis yang diinginkan pada ukuran itu. */
const LEBAR_TAMPIL = 26;
const TEBAL_TAMPIL = 1.5;
/** Toleransi penyederhanaan garis, dalam piksel sumber (±0,05 px saat tampil). */
const RDP = 0.75;
const AMBANG = 0.5;

const halus = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// 1. Alfa lembut bidang biru, dengan bantalan 1 px bernilai 0 (luar).
const meta = await sharp(SUMBER).metadata();
const L = meta.width - POTONG.kiri - POTONG.kanan;
const T = meta.height - POTONG.atas - POTONG.bawah;
const { data } = await sharp(SUMBER)
  .extract({ left: POTONG.kiri, top: POTONG.atas, width: L, height: T })
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const LB = L + 2;
const TB = T + 2;
const alfa = new Float64Array(LB * TB);
for (let y = 0; y < T; y++) {
  for (let x = 0; x < L; x++) {
    const i = (y * L + x) * 3;
    alfa[(y + 1) * LB + (x + 1)] = 1 - halus(20, 200, (data[i] + data[i + 1]) / 2 - data[i + 2]);
  }
}
const nilai = (x, y) => alfa[y * LB + x];

// 2. Marching squares: tiap sel menyumbang ruas di antara titik-titik pada sisi
// selnya; titik dikenali dari sisi sel tempatnya (h = sisi mendatar, v = tegak),
// jadi ruas sel bertetangga tersambung tepat di titik yang sama.
const titik = new Map();
const tetangga = new Map();
function titikSisi(kunci, x0, y0, x1, y1, v0, v1) {
  if (!titik.has(kunci)) {
    const t = (AMBANG - v0) / (v1 - v0);
    titik.set(kunci, [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]);
  }
  return kunci;
}
function sambung(k1, k2) {
  for (const [a, b] of [
    [k1, k2],
    [k2, k1],
  ]) {
    if (!tetangga.has(a)) tetangga.set(a, []);
    tetangga.get(a).push(b);
  }
}
for (let y = 0; y < TB - 1; y++) {
  for (let x = 0; x < LB - 1; x++) {
    const va = nilai(x, y);
    const vb = nilai(x + 1, y);
    const vc = nilai(x + 1, y + 1);
    const vd = nilai(x, y + 1);
    const kasus = (va >= AMBANG ? 8 : 0) | (vb >= AMBANG ? 4 : 0) | (vc >= AMBANG ? 2 : 0) | (vd >= AMBANG ? 1 : 0);
    if (kasus === 0 || kasus === 15) continue;
    const atas = () => titikSisi(`h${x},${y}`, x, y, x + 1, y, va, vb);
    const kanan = () => titikSisi(`v${x + 1},${y}`, x + 1, y, x + 1, y + 1, vb, vc);
    const bawah = () => titikSisi(`h${x},${y + 1}`, x, y + 1, x + 1, y + 1, vd, vc);
    const kiri = () => titikSisi(`v${x},${y}`, x, y, x, y + 1, va, vd);
    const tengahDalam = (va + vb + vc + vd) / 4 >= AMBANG;
    switch (kasus) {
      case 1:
      case 14:
        sambung(kiri(), bawah());
        break;
      case 2:
      case 13:
        sambung(bawah(), kanan());
        break;
      case 3:
      case 12:
        sambung(kiri(), kanan());
        break;
      case 4:
      case 11:
        sambung(atas(), kanan());
        break;
      case 6:
      case 9:
        sambung(atas(), bawah());
        break;
      case 7:
      case 8:
        sambung(kiri(), atas());
        break;
      case 5: // b dan d di dalam
        if (tengahDalam) {
          sambung(kiri(), atas());
          sambung(bawah(), kanan());
        } else {
          sambung(atas(), kanan());
          sambung(kiri(), bawah());
        }
        break;
      case 10: // a dan c di dalam
        if (tengahDalam) {
          sambung(atas(), kanan());
          sambung(kiri(), bawah());
        } else {
          sambung(kiri(), atas());
          sambung(bawah(), kanan());
        }
        break;
    }
  }
}

// Rangkai ruas jadi lingkar tertutup, ambil yang luasnya terbesar (bidang biru).
const sudah = new Set();
const lingkar = [];
for (const awal of tetangga.keys()) {
  if (sudah.has(awal)) continue;
  const jalur = [];
  let sebelum = null;
  let kini = awal;
  while (kini && !sudah.has(kini)) {
    sudah.add(kini);
    jalur.push(titik.get(kini));
    const [n1, n2] = tetangga.get(kini);
    const berikut = n1 !== sebelum ? n1 : n2;
    sebelum = kini;
    kini = berikut;
  }
  lingkar.push(jalur);
}
const luas = (p) => Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)) / 2;
lingkar.sort((a, b) => luas(b) - luas(a));
const tepi = lingkar[0];

// 3. Ramer-Douglas-Peucker pada lingkar tertutup (titik awal diulang di akhir).
function rdp(p, e) {
  if (p.length < 3) return p;
  const [x1, y1] = p[0];
  const [x2, y2] = p[p.length - 1];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const pj = Math.hypot(dx, dy);
  let maks = 0;
  let idx = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const [px, py] = p[i];
    const d = pj > 1e-9 ? Math.abs(dy * px - dx * py + x2 * y1 - y2 * x1) / pj : Math.hypot(px - x1, py - y1);
    if (d > maks) {
      maks = d;
      idx = i;
    }
  }
  if (maks <= e) return [p[0], p[p.length - 1]];
  return rdp(p.slice(0, idx + 1), e).slice(0, -1).concat(rdp(p.slice(idx), e));
}
const ringkas = rdp([...tepi, tepi[0]], RDP).slice(0, -1);

// 4. SVG: viewBox = kotak batas tepi + setengah tebal garis + 1, tebal garis
// dihitung supaya TEBAL_TAMPIL px saat SVG tampil LEBAR_TAMPIL px.
const xs = ringkas.map((p) => p[0]);
const ys = ringkas.map((p) => p[1]);
const lebarTepi = Math.max(...xs) - Math.min(...xs);
const tebal = (TEBAL_TAMPIL * (lebarTepi + 2)) / (LEBAR_TAMPIL - TEBAL_TAMPIL);
const sela = tebal / 2 + 1;
const kotak = [Math.min(...xs) - sela, Math.min(...ys) - sela, lebarTepi + sela * 2, Math.max(...ys) - Math.min(...ys) + sela * 2];
const f = (n) => n.toFixed(1).replace(/\.0$/, "");
const d = `M${ringkas.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}Z`;
const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${kotak.map(f).join(" ")}">` +
  `<path d="${d}" fill="none" stroke="#fff" stroke-width="${f(tebal)}" stroke-linejoin="round"/></svg>\n`;
writeFileSync(TUJUAN, svg);

// Cetakan raster versi sebelumnya tidak dipakai lagi.
const lama = path.join(FOLDER, "tanda-pu-garis.png");
if (existsSync(lama)) rmSync(lama);

console.log(
  `tanda-pu-garis.svg  ${(svg.length / 1024).toFixed(1)} KB, ${tepi.length} titik tepi -> ${ringkas.length} setelah RDP, tebal ${f(tebal)} satuan`,
);
