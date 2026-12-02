#!/usr/bin/env node
/**
 * Menyiapkan dua gambar halaman Masuk (/masuk) dari berkas buatan user di
 * folder induk proyek (2 Desember 2026, desain ulang mengikuti rujukan halaman
 * masuk SITABA Kementerian PU: panel biru melengkung berilustrasi di kiri,
 * form di kanan, garis kontur samar di belakang form).
 *
 * 1. `icon_login_iksi.png` -> public/img/masuk/tokoh-iksi.webp
 *    Dua tokoh berompi IKSI dengan papan "Penilaian IKSI". Sumbernya RGB tanpa
 *    alfa berlatar putih; latarnya dibuang lewat buang-latar-putih.mjs.
 *
 * 2. `tugu_tmg_tanpabg_icon.png` -> public/img/masuk/tugu-garis.webp
 *    Tugu Jam Temanggung sebagai gambar garis, pengganti garis kontur pada
 *    rujukan (permintaan user). Garis merah tugu dipertahankan, isi kremnya
 *    jadi transparan. Keluarannya putih beralfa dan dipakai sebagai CSS mask,
 *    jadi warnanya diatur dari halaman (ikut tema terang/gelap).
 *
 * Pemakaian:
 *   npm run gambar:masuk
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import { buangLatarPutih } from "./buang-latar-putih.mjs";

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const INDUK = path.join(AKAR, "..");
const TUJUAN = path.join(AKAR, "public", "img", "masuk");

/** Lebar keluaran tokoh: tampil sampai sekitar 560 px, tajam di layar 2x. */
const LEBAR_TOKOH = 1200;
/** Tinggi keluaran tugu: tampil sampai sekitar 90% tinggi layar. */
const TINGGI_TUGU = 1100;

mkdirSync(TUJUAN, { recursive: true });

async function olahTokoh() {
  const tokoh = await buangLatarPutih(path.join(INDUK, "icon_login_iksi.png"));
  const hasil = await tokoh
    .resize({ width: LEBAR_TOKOH, withoutEnlargement: true })
    .webp({ quality: 88, alphaQuality: 100, effort: 6 })
    .toFile(path.join(TUJUAN, "tokoh-iksi.webp"));
  console.log(`tokoh-iksi.webp  ${hasil.width}x${hasil.height}  ${(hasil.size / 1024).toFixed(0)} KB`);
}

/** Peralihan halus 0..1 antara dua batas. */
const halus = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

async function olahTugu() {
  const sumber = path.join(INDUK, "tugu_tmg_tanpabg_icon.png");
  const { data, info } = await sharp(sumber).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const N = info.width * info.height;
  const keluar = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) {
    const a = data[i * 4 + 3] / 255;
    const kecerahan = (0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]) / 255;
    // Garis merah tua (sekitar 0,15) dan merah (0,35) penuh; krem (0,96) hilang.
    const garis = 1 - halus(0.45, 0.8, kecerahan);
    keluar[i * 4] = 255;
    keluar[i * 4 + 1] = 255;
    keluar[i * 4 + 2] = 255;
    keluar[i * 4 + 3] = Math.round(a * garis * 255);
  }

  const hasil = await sharp(keluar, { raw: { width: info.width, height: info.height, channels: 4 } })
    .trim({ threshold: 1 })
    .resize({ height: TINGGI_TUGU, withoutEnlargement: true })
    .webp({ quality: 90, alphaQuality: 90, effort: 6 })
    .toFile(path.join(TUJUAN, "tugu-garis.webp"));
  console.log(`tugu-garis.webp  ${hasil.width}x${hasil.height}  ${(hasil.size / 1024).toFixed(0)} KB`);
}

await olahTokoh();
await olahTugu();
