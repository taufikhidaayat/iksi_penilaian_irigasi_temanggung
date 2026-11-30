#!/usr/bin/env node
/**
 * Menyiapkan ikon tugu Temanggung untuk lencana judul bagian situs publik
 * (LencanaBagian di src/components/publik/beranda/judul-bagian.tsx), dari
 * gambar buatan user `tugu_tmg_tanpabg_icon.png` (30 November 2026): tugu
 * berjam dengan garis merah, isi krem, hiasan jam keemasan, latar transparan.
 *
 * Pendar merah di sekeliling tugu pada berkas sumber hanya sisa warna di
 * piksel yang alfanya 0, jadi cukup dipotong rapat ke piksel beralfa.
 *
 * Bentuk tugu dipertahankan persis; warnanya dipetakan ke paduan biru dan
 * kuning palet jagaTeman. Riwayat 30 November 2026: biru kobalt polos ditolak
 * ("kesannya kayak biru semua"), merah asli juga ("tiba-tiba merah, ga sesuai
 * color palet"); user lalu menunjukkan foto Tugu Jam Temanggung (badan putih
 * bergaris gelap, jam berbingkai kuning, mahkota merah-oranye di puncak, alas
 * warna-warni, pembatas hitam-putih) dan minta "perpaduan kuning dan biru".
 *
 * Keluaran tugu.webp, dipakai di medali putih lencana (latar terang maupun
 * gelap). Per bagian (BAGIAN, dalam proporsi tinggi tugu):
 *   - mahkota (antena, puncak, sayap): kuning emas;
 *   - badan: garis dan pita biru tua, isi putih;
 *   - hiasan jam: kuning emas (dikenali dari ronanya);
 *   - pelataran alas: bagian merah mudanya kuning emas;
 *   - cincin kotak-kotak paling bawah: biru tua dan putih.
 * Warna tiap piksel diinterpolasi menurut kecerahannya, dan bobot "emas"
 * dihitung dari rona dan kepekatan warna, jadi peralihan di tepi (antialias)
 * tetap halus. (Varian tugu-emas.webp untuk lencana tembus pandang di latar
 * gelap dihapus setelah lencana bermedali dipakai di semua latar.)
 *
 * Tinggi keluaran 160 px: medali menampilkannya setinggi 30 px, jadi tetap
 * tajam sampai layar 5x. Lebarnya mengikuti rasio sisi tugu (`w-auto`).
 *
 * Pemakaian:
 *   npm run ikon:tugu                     berkas di folder induk proyek
 *   npm run ikon:tugu -- "<berkas.png>"   berkas di tempat lain
 */
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TUJUAN = path.join(AKAR, "public", "img", "jagateman", "ikon");
const SUMBER = path.resolve(process.argv[2] ?? path.join(AKAR, "..", "tugu_tmg_tanpabg_icon.png"));
const TINGGI = 160;
const TEPI = 4;

/**
 * Batas bagian tugu dalam proporsi tinggi gambar yang sudah dipotong rapat
 * (diukur dari lebar tiap baris: sayap mahkota berakhir di 0,145, pelataran
 * alas mulai 0,838, cincin kotak-kotak mulai 0,925).
 */
const BAGIAN = { mahkota: 0.148, pelataran: 0.836, cincin: 0.924 };

/*
 * Palet. `gelap` = warna piksel tergelap (garis merah tua sumber, kecerahan
 * sekitar 0,15), `sedang` = merah terang (sekitar 0,35), `terang` = krem
 * (sekitar 0,96). Kuning emasnya sedikit lebih tua dari kuning logo PUPR
 * (#ffcd00) supaya tetap tampak di atas kapsul lencana yang kuning muda.
 */
const BIRU_TUA = [18, 49, 138];
const BIRU = [44, 96, 230];
const PUTIH = [255, 255, 255];
const EMAS_TUA = [200, 132, 0];
const EMAS = [245, 172, 0];
const EMAS_MUDA = [255, 214, 92];

/**
 * Peta warna tiap varian, per bagian. `pelataran.sedangMulai`: di pelataran,
 * merah terang (bukan hanya garis tua) yang menjadi kuning, jadi batas
 * gelap-ke-sedang digeser lebih tinggi.
 */
const VARIAN = {
  tugu: {
    mahkota: { gelap: EMAS_TUA, sedang: EMAS, terang: EMAS_MUDA },
    badan: { gelap: BIRU_TUA, sedang: BIRU, terang: PUTIH },
    pelataran: { gelap: BIRU_TUA, sedang: EMAS, terang: PUTIH, sedangMulai: [0.24, 0.32] },
    cincin: { gelap: BIRU_TUA, sedang: BIRU, terang: PUTIH },
    emasGelap: EMAS_TUA,
    emasTerang: EMAS_MUDA,
  },
};

/** Bagian tugu untuk baris proporsi `ry` (0 = puncak antena, 1 = dasar). */
const bagianDari = (ry) =>
  ry < BAGIAN.mahkota ? "mahkota" : ry < BAGIAN.pelataran ? "badan" : ry < BAGIAN.cincin ? "pelataran" : "cincin";

const landai = (a, b, x) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};
const campur = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** Rona (derajat), kepekatan (0..1), dan nilai (0..1) model HSV. */
function hsv(r, g, b) {
  const maks = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = maks - min;
  let h = 0;
  if (d > 0) {
    if (maks === r) h = ((g - b) / d) % 6;
    else if (maks === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: maks === 0 ? 0 : d / maks, v: maks / 255 };
}

if (!existsSync(SUMBER)) {
  console.error(`Tidak ada: ${SUMBER}`);
  process.exit(1);
}

const { data, info } = await sharp(SUMBER).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;

let [x0, y0, x1, y1] = [w, h, -1, -1];
for (let i = 0; i < w * h; i++) {
  if (data[i * 4 + 3] > 8) {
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
for (const [kunci, p] of Object.entries(VARIAN)) {
  const keluar = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const q = i * 4;
    const a = data[q + 3];
    if (a === 0) continue;
    const [r, g, b] = [data[q], data[q + 1], data[q + 2]];
    // Alfa sumber 253..254 untuk badan tugu: dibulatkan penuh.
    keluar[q + 3] = a >= 250 ? 255 : a;
    const { h: rona, s, v } = hsv(r, g, b);
    // Kecerahan relatif (garis merah tua sekitar 0,15, merah terang 0,35, krem 0,96).
    const terang = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    // Emas: rona 25..60 derajat yang cukup pekat. Krem juga berona sekitar 40
    // derajat tetapi kepekatannya rendah (di bawah 0,15).
    const emas = landai(18, 30, rona) * (1 - landai(55, 70, rona)) * landai(0.2, 0.38, s) * landai(0.45, 0.65, v);
    const y = (i - (i % w)) / w;
    const pal = p[bagianDari((y - y0) / (y1 - y0))];
    const [m0, m1] = pal.sedangMulai ?? [0.08, 0.3];
    const dasar =
      terang < m1
        ? campur(pal.gelap, pal.sedang, landai(m0, m1, terang))
        : campur(pal.sedang, pal.terang, landai(Math.max(m1, 0.42), 0.88, terang));
    const kuning = campur(p.emasGelap, p.emasTerang, landai(0.45, 0.8, terang));
    const warna = campur(dasar, kuning, emas);
    keluar[q] = Math.round(warna[0]);
    keluar[q + 1] = Math.round(warna[1]);
    keluar[q + 2] = Math.round(warna[2]);
  }
  const hasil = await sharp(keluar, { raw: { width: w, height: h, channels: 4 } })
    .extract(potong)
    .resize({ height: TINGGI, kernel: "lanczos3" })
    .webp({ quality: 92, alphaQuality: 100, effort: 6, smartSubsample: true })
    .toFile(path.join(TUJUAN, `${kunci}.webp`));
  console.log(`${kunci}: ${hasil.width} x ${hasil.height}, ${(hasil.size / 1024).toFixed(1)} KB`);
}
