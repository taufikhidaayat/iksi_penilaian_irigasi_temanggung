#!/usr/bin/env node
/**
 * Menyiapkan gambar tokoh di panel dropdown navbar (Peta Irigasi, Layanan,
 * Informasi Publik) dari gambar buatan user (`iconmenu_*.png`, 29 November
 * 2026): tokoh penari jathilan berlatar putih polos, dengan ruang kosong
 * besar di atas dan bawahnya.
 *
 * Tiap gambar:
 *   - latar putih yang bersambung dengan tepi gambar dibuat transparan (isian
 *     banjir dari tepi). Bagian putih di dalam garis tokoh, seperti kertas
 *     peta dan balon kata, tetap utuh karena tidak bersambung dengan tepi;
 *   - piksel peralihan di sekeliling tokoh (campuran garis dan putih) dijadikan
 *     semi transparan, supaya tidak ada pinggiran putih di atas latar panel
 *     yang kebiruan;
 *   - dipotong rapat ke isinya, menyisakan tepi 12 px;
 *   - disimpan sebagai WebP mutu 90 di public/img/jagateman/menu/<kunci>.webp.
 *     Ini berkas induk; next/image masih mengecilkannya sesuai layar.
 *
 * Pemakaian:
 *   npm run menu:gambar                     berkas di folder induk proyek
 *   npm run menu:gambar -- "<folder>"       berkas di folder lain
 */
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TUJUAN = path.join(AKAR, "public", "img", "jagateman", "menu");
const SUMBER = path.resolve(process.argv[2] ?? path.join(AKAR, ".."));

/** Nama berkas sumber -> kunci keluaran (dipakai `gambar` di src/lib/publik/tautan.ts). */
const BERKAS = {
  "iconmenu_peta_irigasi.png": "peta-irigasi",
  "iconmenu_layanan.png": "layanan",
  "iconmenu_informasi_publik.png": "informasi-publik",
};

/** Piksel dianggap latar putih bila ketiga kanalnya minimal segini. */
const AMBANG_PUTIH = 238;
/** Lebar pita peralihan di sekeliling latar yang dijadikan semi transparan, dalam piksel. */
const PITA = 2;
const TEPI = 12;

async function olah(berkas, kunci) {
  const { data, info } = await sharp(berkas).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const n = w * h;
  const putih = (i) => Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) >= AMBANG_PUTIH;

  // Isian banjir dari semua piksel tepi yang putih.
  const latar = new Uint8Array(n);
  const antre = new Int32Array(n);
  let kepala = 0;
  let ekor = 0;
  const masuk = (i) => {
    if (!latar[i] && putih(i)) {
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

  // Latar jadi transparan; pita peralihan: warna-ke-alfa terhadap putih.
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    if (latar[i]) {
      data[p + 3] = 0;
      continue;
    }
    if (jarak[i] <= PITA) {
      const [r, g, b] = [data[p], data[p + 1], data[p + 2]];
      const a = Math.max(255 - r, 255 - g, 255 - b) / 255;
      if (a < 0.02) {
        data[p + 3] = 0;
        continue;
      }
      const lepas = (c) => Math.round(Math.min(Math.max((c - (1 - a) * 255) / a, 0), 255));
      data[p] = lepas(r);
      data[p + 1] = lepas(g);
      data[p + 2] = lepas(b);
      data[p + 3] = Math.round(a * 255);
    }
    if (data[p + 3] > 10) {
      const x = i % w;
      const y = (i - x) / w;
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  }

  const kiri = Math.max(x0 - TEPI, 0);
  const atas = Math.max(y0 - TEPI, 0);
  const potong = { left: kiri, top: atas, width: Math.min(x1 + TEPI, w - 1) - kiri + 1, height: Math.min(y1 + TEPI, h - 1) - atas + 1 };
  const keluar = path.join(TUJUAN, `${kunci}.webp`);
  await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .extract(potong)
    .webp({ quality: 90, alphaQuality: 100, effort: 6 })
    .toFile(keluar);
  console.log(`${kunci}: ${potong.width} x ${potong.height}`);
}

mkdirSync(TUJUAN, { recursive: true });
for (const [nama, kunci] of Object.entries(BERKAS)) {
  const berkas = path.join(SUMBER, nama);
  if (!existsSync(berkas)) {
    console.error(`Tidak ada: ${berkas}`);
    process.exitCode = 1;
    continue;
  }
  await olah(berkas, kunci);
}
