#!/usr/bin/env node
/**
 * Menyiapkan tokoh penari jathilan "Layanan" buatan user
 * (`iconmenu_layanan.png`, 29 November 2026) untuk pita ajakan MATUR di
 * beranda (AjakanMatur). Tokoh yang memegang papan layanan dengan balon
 * centang itu muncul melewati tepi atas kartu, seperti maskot di spanduk
 * portal Pemda DIY yang dirujuk user (30 November 2026).
 *
 * Berbeda dengan `npm run menu:gambar` (gambar yang sama untuk panel navbar,
 * labelnya tetap ada), di sini:
 *   - label "Layanan" (pita biru berhias awan emas) dibuang dengan memotong
 *     gambar tepat di garis atas pita (BARIS_POTONG). Pita itu menutupi kaki
 *     tokoh, jadi tepi bawah tokoh berupa garis lurus; di halaman, garis ini
 *     diletakkan tepat di tepi bawah kartu sehingga tokoh tampak duduk di
 *     dalam kartu;
 *   - latar putih yang bersambung dengan tepi gambar dibuat transparan (isian
 *     banjir dari tepi), termasuk bayangan abu-abu muda di bawah tokoh
 *     (mulai BARIS_BAYANGAN, ambang lebih longgar). Bagian putih di dalam
 *     garis tokoh (balon kata, papan) tetap utuh karena tidak bersambung
 *     dengan tepi;
 *   - piksel peralihan di sekeliling tokoh dijadikan semi transparan, supaya
 *     tidak berpinggiran putih di atas latar biru kartu;
 *   - dipotong rapat ke kiri, atas, dan kanan (tepi 6 px), tanpa tepi bawah.
 *
 * Keluaran: public/img/jagateman/ilustrasi/tokoh-matur.webp. Kalau ukurannya
 * berubah, sesuaikan juga UKURAN_TOKOH di ajakan-matur.tsx.
 *
 * Pemakaian:
 *   npm run ilustrasi:matur                     berkas di folder induk proyek
 *   npm run ilustrasi:matur -- "<berkas.png>"   berkas di tempat lain
 */
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TUJUAN = path.join(AKAR, "public", "img", "jagateman", "ilustrasi");
const SUMBER = path.resolve(process.argv[2] ?? path.join(AKAR, "..", "iconmenu_layanan.png"));

/** Baris pertama pita label (gambar 512 x 1024): baris ini dan di bawahnya dibuang. */
const BARIS_POTONG = 719;
/** Mulai baris ini, abu-abu muda bayangan tokoh ikut dianggap latar. */
const BARIS_BAYANGAN = 640;
const AMBANG_PUTIH = 238;
/** Bayangan: kanal terkecil minimal segini dan selisih kanal (kepekatan) paling banyak segini. */
const AMBANG_BAYANGAN = 178;
const SELISIH_BAYANGAN = 26;
const PITA = 2;
const TEPI = 6;

if (!existsSync(SUMBER)) {
  console.error(`Tidak ada: ${SUMBER}`);
  process.exit(1);
}

const { data, info } = await sharp(SUMBER).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w } = info;
const h = Math.min(info.height, BARIS_POTONG);
const n = w * h;

const latarCalon = (i) => {
  const p = i * 4;
  const min = Math.min(data[p], data[p + 1], data[p + 2]);
  if (min >= AMBANG_PUTIH) return true;
  if (i / w < BARIS_BAYANGAN) return false;
  const maks = Math.max(data[p], data[p + 1], data[p + 2]);
  return min >= AMBANG_BAYANGAN && maks - min <= SELISIH_BAYANGAN;
};

// Isian banjir dari tepi kiri, atas, dan kanan, serta dari baris potong
// (bayangan di kiri-kanan kaki bersambung dengan tepi bawah yang baru).
const latar = new Uint8Array(n);
const antre = new Int32Array(n);
let kepala = 0;
let ekor = 0;
const masuk = (i) => {
  if (!latar[i] && latarCalon(i)) {
    latar[i] = 1;
    antre[ekor++] = i;
  }
};
for (let x = 0; x < w; x++) {
  masuk(x);
  masuk((h - 1) * w + x);
}
for (let y = 0; y < h; y++) {
  masuk(y * w);
  masuk(y * w + w - 1);
}
while (kepala < ekor) {
  const i = antre[kepala++];
  const x = i % w;
  if (x > 0) masuk(i - 1);
  if (x < w - 1) masuk(i + 1);
  if (i >= w) masuk(i - w);
  if (i < n - w) masuk(i + w);
}

// Jarak ke latar (maks. PITA) untuk pita peralihan.
const jarak = new Uint8Array(n).fill(255);
for (let i = 0; i < n; i++) if (latar[i]) jarak[i] = 0;
for (let langkah = 1; langkah <= PITA; langkah++) {
  for (let i = 0; i < n; i++) {
    if (jarak[i] !== 255) continue;
    const x = i % w;
    const tetangga = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i >= w ? i - w : -1, i < n - w ? i + w : -1];
    if (tetangga.some((t) => t >= 0 && jarak[t] === langkah - 1)) jarak[i] = langkah;
  }
}

const keluar = Buffer.alloc(n * 4);
let [x0, y0, x1] = [w, h, -1];
for (let i = 0; i < n; i++) {
  const p = i * 4;
  if (latar[i]) continue;
  let [r, g, b, a] = [data[p], data[p + 1], data[p + 2], 255];
  if (jarak[i] <= PITA) {
    // Warna-ke-alfa terhadap putih.
    const t = Math.max(255 - r, 255 - g, 255 - b) / 255;
    if (t < 0.02) continue;
    const lepas = (c) => Math.round(Math.min(Math.max((c - (1 - t) * 255) / t, 0), 255));
    [r, g, b, a] = [lepas(r), lepas(g), lepas(b), Math.round(t * 255)];
  }
  keluar[p] = r;
  keluar[p + 1] = g;
  keluar[p + 2] = b;
  keluar[p + 3] = a;
  if (a > 10) {
    const x = i % w;
    const y = (i - x) / w;
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
  }
}

const kiri = Math.max(x0 - TEPI, 0);
const atas = Math.max(y0 - TEPI, 0);
const potong = { left: kiri, top: atas, width: Math.min(x1 + TEPI, w - 1) - kiri + 1, height: h - atas };
mkdirSync(TUJUAN, { recursive: true });
const hasil = await sharp(keluar, { raw: { width: w, height: h, channels: 4 } })
  .extract(potong)
  .webp({ quality: 90, alphaQuality: 100, effort: 6 })
  .toFile(path.join(TUJUAN, "tokoh-matur.webp"));
console.log(`tokoh-matur: ${hasil.width} x ${hasil.height}, ${(hasil.size / 1024).toFixed(1)} KB`);
