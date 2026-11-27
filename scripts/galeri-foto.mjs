#!/usr/bin/env node
/**
 * Menyiapkan foto kegiatan untuk galeri jagaTeman (/galeri dan bagian Galeri
 * di beranda).
 *
 * Tiap foto di folder sumber:
 *   - diputar sesuai tanda orientasi EXIF dari kamera/ponsel;
 *   - diperkecil sampai sisi terpanjangnya 1600 px (foto kecil tidak diperbesar);
 *   - disimpan sebagai WebP mutu 75. Ini berkas induk: next/image masih
 *     mengecilkannya lagi sesuai lebar layar pengunjung. Foto sumber yang sudah
 *     terkompresi (mis. kiriman WhatsApp) tidak bertambah bagus dengan mutu lebih
 *     tinggi, hanya berkasnya yang membengkak;
 *   - metadata dibuang, termasuk koordinat GPS yang sering ikut tersimpan oleh ponsel.
 * Hasilnya di src/assets/galeri/<nama>.webp. Nama dibuat dari nama berkas asli:
 * huruf kecil, spasi dan tanda baca jadi tanda hubung. Jadi beri nama berkas
 * yang rapi sebelum menjalankan skrip ini, mis. "Sidang Komisi Irigasi 3.jpg".
 *
 * Setelah itu daftarkan fotonya di src/lib/publik/galeri.ts (album baru, atau
 * foto tambahan di album yang sudah ada). Urutan album di berkas itu = urutan
 * tampil, yang paling atas dianggap paling baru.
 *
 * Pemakaian:
 *   npm run galeri:foto -- "<folder foto>"           foto yang sudah ada dilewati
 *   npm run galeri:foto -- "<folder foto>" --timpa   semua ditulis ulang
 */
import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TUJUAN = path.join(AKAR, "src", "assets", "galeri");
const SISI_TERPANJANG = 1600;
const MUTU = 75;
const EKSTENSI = /\.(jpe?g|png|webp|heic|heif|tiff?)$/i;

const argumen = process.argv.slice(2);
const timpa = argumen.includes("--timpa");
const sumber = argumen.find((a) => !a.startsWith("--"));

if (!sumber || !existsSync(sumber) || !statSync(sumber).isDirectory()) {
  console.error('Pemakaian: npm run galeri:foto -- "<folder foto>" [--timpa]');
  process.exit(1);
}

/** "Sidang Komisi Irigasi 2.jpeg" -> "sidang-komisi-irigasi-2" */
function namaRapi(berkas) {
  return path
    .parse(berkas)
    .name.normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const kb = (bita) => `${Math.round(bita / 1024).toLocaleString("id-ID")} KB`;

mkdirSync(TUJUAN, { recursive: true });

const daftar = readdirSync(sumber)
  .filter((f) => EKSTENSI.test(f))
  .sort((a, b) => a.localeCompare(b, "id"));

if (!daftar.length) {
  console.error(`Tidak ada foto di ${sumber}`);
  process.exit(1);
}

const dipakai = new Map();
let ditulis = 0;
let dilewati = 0;

for (const berkas of daftar) {
  const nama = namaRapi(berkas);
  if (!nama) {
    console.warn(`  ! ${berkas}: nama berkas tidak bisa dijadikan nama foto, dilewati`);
    continue;
  }
  if (dipakai.has(nama)) {
    console.warn(`  ! ${berkas}: nama "${nama}" sudah dipakai ${dipakai.get(nama)}, dilewati`);
    continue;
  }
  dipakai.set(nama, berkas);

  const keluaran = path.join(TUJUAN, `${nama}.webp`);
  if (existsSync(keluaran) && !timpa) {
    dilewati++;
    continue;
  }

  const asal = path.join(sumber, berkas);
  const info = await sharp(asal)
    .rotate()
    .resize({ width: SISI_TERPANJANG, height: SISI_TERPANJANG, fit: "inside", withoutEnlargement: true })
    .webp({ quality: MUTU, effort: 6 })
    .toFile(keluaran);
  ditulis++;
  console.log(
    `  ${nama}.webp  ${info.width}x${info.height}  ${kb(statSync(asal).size)} -> ${kb(info.size)}`,
  );
}

console.log(
  `\nSelesai: ${ditulis} foto ditulis, ${dilewati} sudah ada (dilewati${timpa ? "" : "; pakai --timpa untuk menulis ulang"}).`,
);
console.log(`Folder: ${path.relative(AKAR, TUJUAN)}`);
console.log("Langkah berikutnya: daftarkan fotonya di src/lib/publik/galeri.ts.");
