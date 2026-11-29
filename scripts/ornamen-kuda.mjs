#!/usr/bin/env node
/**
 * Menyiapkan ornamen kuda lumping (jaran kepang) untuk latar biru malam
 * (LatarOrnamen: bagian Galeri di beranda dan kepala halaman /galeri, /iksi)
 * dari desain buatan user (`kuda_lumpingbaru.png`, 29 November 2026): siluet
 * abu-abu muda dengan garis hias putih seperti kertas potong, berlatar
 * transparan.
 *
 * Hasilnya masker, bukan gambar berwarna: kanal alfanya bentuk kuda dengan
 * tiga tingkat yang diturunkan dari kecerahan aslinya: isi siluet samar
 * (kecerahan sekitar 208), helai surai dan ekor sedang (sekitar 222), dan
 * garis hias penuh (252 ke atas). Warnanya diberikan CSS lewat mask-image
 * dengan background-color currentColor (OrnamenKudaLumping di
 * src/components/publik/ornamen-budaya.tsx), jadi warna dan kesamarannya tetap
 * diatur lewat kelas teks, sama seperti ornamen keris.
 *
 * Keluaran: public/img/jagateman/ornamen/kuda-lumping.webp, dipotong rapat ke
 * bentuk kudanya, lebar 1000 px. Kalau ukurannya berubah, sesuaikan juga
 * UKURAN_KUDA di ornamen-budaya.tsx (rasio sisi elemennya).
 *
 * Pemakaian:
 *   npm run ornamen:kuda                     berkas di folder induk proyek
 *   npm run ornamen:kuda -- "<berkas.png>"   berkas di tempat lain
 */
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TUJUAN = path.join(AKAR, "public", "img", "jagateman", "ornamen");
const SUMBER = path.resolve(process.argv[2] ?? path.join(AKAR, "..", "kuda_lumpingbaru.png"));
const LEBAR = 1000;
const TEPI = 8;

/** Kecerahan isi siluet dan garis hias di gambar sumber, serta kekuatan masker untuk isi siluet. */
const TERANG_ISI = 208;
const TERANG_GARIS = 252;
const KUAT_ISI = 0.3;

const landai = (a, b, x) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};
/** Kecerahan ke skala 0 (isi) sampai 1 (garis). */
const skala = (terang) => Math.min(Math.max((terang - TERANG_ISI) / (TERANG_GARIS - TERANG_ISI), 0), 1);

if (!existsSync(SUMBER)) {
  console.error(`Tidak ada: ${SUMBER}`);
  process.exit(1);
}

const { data, info } = await sharp(SUMBER).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;

// Kecerahan tiap piksel. Piksel transparan menyimpan sisa warna pendar yang
// terang; isi dengan kecerahan isi siluet supaya penyaring median di tepi
// siluet tidak menariknya masuk.
const terang = Buffer.alloc(w * h);
for (let i = 0; i < w * h; i++) {
  const p = i * 4;
  terang[i] = data[p + 3] >= 128 ? Math.round(0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2]) : TERANG_ISI;
}
// Isi siluet sumber berarsir silang tipis (sekitar 3 px) yang kecerahannya
// mirip helai surai. Median 7 px menghapus garis setipis itu tetapi
// mempertahankan helai surai dan ekor yang tebal.
const halus = await sharp(terang, { raw: { width: w, height: h, channels: 1 } }).median(7).extractChannel(0).raw().toBuffer();

const masker = Buffer.alloc(w * h * 4, 255);
let [x0, y0, x1, y1] = [w, h, -1, -1];
for (let i = 0; i < w * h; i++) {
  const p = i * 4;
  // Tiga tingkat: isi 0, helai surai dan ekor 0,45 (dari kecerahan yang sudah
  // disaring), garis hias 1 (dari kecerahan asli, supaya tetap tajam).
  const tingkat = Math.max(landai(0.6, 0.85, skala(terang[i])), 0.45 * landai(0.15, 0.28, skala(halus[i])));
  const alfa = Math.round(data[p + 3] * (KUAT_ISI + (1 - KUAT_ISI) * tingkat));
  masker[p + 3] = alfa;
  if (data[p + 3] >= 128) {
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
mkdirSync(TUJUAN, { recursive: true });
const hasil = await sharp(masker, { raw: { width: w, height: h, channels: 4 } })
  .extract(potong)
  .resize({ width: LEBAR })
  .webp({ quality: 90, alphaQuality: 90, effort: 6 })
  .toFile(path.join(TUJUAN, "kuda-lumping.webp"));
console.log(`kuda-lumping: ${hasil.width} x ${hasil.height}, ${Math.round(hasil.size / 1024)} KB`);
