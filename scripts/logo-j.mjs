#!/usr/bin/env node
/**
 * Tanda "J" jagaTeman, dibuat ulang sebagai vektor dari gambar rujukan yang
 * dikirim user (27 November 2026): J berpalang atas, bagian atas (palang dan
 * batang) hijau, lengkung bawah biru, dipisah celah gelombang yang meruncing
 * (tipis di tepi kanan batang, melebar ke arah ekor hijau). Ujung lengkung
 * kiri terpotong lurus. Warnanya disesuaikan dengan palet situs (jt-daun dan
 * jt-azure/jt-kobalt), atas izin user.
 *
 * Koordinat geometri di bawah = piksel gambar rujukan (843 x 842), diukur per
 * baris dan per kolom dari gambar itu. Kurva dicocokkan dengan Bezier kubik
 * (kuadrat terkecil, garis singgung ujung ditetapkan), jadi bentuknya mulus
 * tanpa ikut derau JPEG.
 *
 * Keluaran (J lama diganti; tulisan JAGATEMAN dan garis pemisah TIDAK disentuh):
 *   public/img/jagateman/logo.png        logo untuk latar terang
 *   public/img/jagateman/logo-putih.png  logo untuk latar gelap (putih semua, J juga)
 *   public/img/jagateman/ikon.png        J saja
 *   public/img/jagateman/ikon-j.svg      vektor induk J
 *   public/img/jagateman/tulisan.png     tulisan logo saja (tanpa J dan garis pemisah), untuk logo tegak
 *   src/app/icon.png                     ikon tab browser
 *   src/app/apple-icon.png               ikon layar utama ponsel
 *
 * Pemakaian: node scripts/logo-j.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import sharp from "sharp";

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/* ------------------------------------------------------------------ */
/* Warna                                                               */
/* ------------------------------------------------------------------ */

/** Hijau dari jt-daun, biru dari jt-azure ke jt-kobalt; gradasi tipis memberi kedalaman. */
export const WARNA = {
  hijau: ["#2cc884", "#1ea86a"],
  biru: ["#4a9dff", "#1e5ae6"],
};

/* ------------------------------------------------------------------ */
/* Pencocokan Bezier                                                   */
/* ------------------------------------------------------------------ */

const tambah = (a, b) => [a[0] + b[0], a[1] + b[1]];
const kurang = (a, b) => [a[0] - b[0], a[1] - b[1]];
const kali = (a, s) => [a[0] * s, a[1] * s];
const titikKali = (a, b) => a[0] * b[0] + a[1] * b[1];
const satuan = (a) => kali(a, 1 / Math.hypot(a[0], a[1]));

function bezier([p0, p1, p2, p3], t) {
  const m = 1 - t;
  return tambah(tambah(kali(p0, m * m * m), kali(p1, 3 * m * m * t)), tambah(kali(p2, 3 * m * t * t), kali(p3, t * t * t)));
}
function turunan1([p0, p1, p2, p3], t) {
  const m = 1 - t;
  return tambah(tambah(kali(kurang(p1, p0), 3 * m * m), kali(kurang(p2, p1), 6 * m * t)), kali(kurang(p3, p2), 3 * t * t));
}
function turunan2([p0, p1, p2, p3], t) {
  return tambah(kali(tambah(kurang(p2, kali(p1, 2)), p0), 6 * (1 - t)), kali(tambah(kurang(p3, kali(p2, 2)), p1), 6 * t));
}

/**
 * Bezier kubik melalui titik pertama dan terakhir `titik`, dengan arah garis
 * singgung ujung ditetapkan: `awal` mengarah masuk ke kurva, `akhir` dari
 * titik akhir kembali ke kurva (metode Schneider, parameter diperhalus Newton).
 */
function cocokkan(titik, awal, akhir) {
  const p0 = titik[0];
  const p3 = titik[titik.length - 1];
  const [t0, t3] = [satuan(awal), satuan(akhir)];
  let u = [0];
  for (let i = 1; i < titik.length; i++) u.push(u[i - 1] + Math.hypot(...kurang(titik[i], titik[i - 1])));
  u = u.map((v) => v / u[u.length - 1]);
  let kurva;
  for (let ulang = 0; ulang < 12; ulang++) {
    let [c00, c01, c11, x0, x1] = [0, 0, 0, 0, 0];
    titik.forEach((d, i) => {
      const t = u[i];
      const m = 1 - t;
      const [b0, b1, b2, b3] = [m * m * m, 3 * m * m * t, 3 * m * t * t, t * t * t];
      const a1 = kali(t0, b1);
      const a2 = kali(t3, b2);
      const sisa = kurang(d, tambah(kali(p0, b0 + b1), kali(p3, b2 + b3)));
      c00 += titikKali(a1, a1);
      c01 += titikKali(a1, a2);
      c11 += titikKali(a2, a2);
      x0 += titikKali(a1, sisa);
      x1 += titikKali(a2, sisa);
    });
    const det = c00 * c11 - c01 * c01;
    const a = (x0 * c11 - x1 * c01) / det;
    const b = (c00 * x1 - c01 * x0) / det;
    kurva = [p0, tambah(p0, kali(t0, a)), tambah(p3, kali(t3, b)), p3];
    u = u.map((t, i) => {
      const beda = kurang(bezier(kurva, t), titik[i]);
      const d1 = turunan1(kurva, t);
      const penyebut = titikKali(d1, d1) + titikKali(beda, turunan2(kurva, t));
      return penyebut ? Math.min(1, Math.max(0, t - titikKali(beda, d1) / penyebut)) : t;
    });
  }
  const galat = Math.max(...titik.map((d, i) => Math.hypot(...kurang(bezier(kurva, u[i]), d))));
  return { kurva, galat };
}

/* ------------------------------------------------------------------ */
/* Geometri (piksel gambar rujukan)                                    */
/* ------------------------------------------------------------------ */

/** Palang atas dan batang: tepi kanan satu garis lurus x = 681. */
const PALANG = { kiri: 198, kanan: 681, atas: 29, bawah: 197 };
const BATANG_KIRI = 466;
/** Garis potong ujung lengkung: x = 709,3 - 0,8444 y (tegak lurus lengan). */
const UJUNG_LUAR = [114, 705.5];
const UJUNG_DALAM = [232.6, 564.5];
const DASAR_LUAR = [390, 819.8];
const DASAR_DALAM = [365, 645.6];
const AWAL_LENGKUNG = 528;

/** Tepi luar lengkung, dari tepi kanan batang ke dasar, lalu ke ujung kiri. */
const LUAR_KANAN = [
  [681, 548], [680, 562], [679, 576], [676.5, 590], [674.5, 605], [671.5, 620], [668.5, 630], [665.5, 640],
  [663.5, 650], [660.5, 656], [650.5, 680], [645.5, 690], [630.5, 714], [615.5, 734], [600.5, 749], [585.5, 762],
  [570.5, 772], [555.5, 781], [540.5, 789], [525.5, 795], [510.5, 801], [495.5, 805], [480.5, 810], [465.5, 812],
  [450.5, 815], [435.5, 817], [420.5, 818], DASAR_LUAR,
];
const LUAR_KIRI = [
  DASAR_LUAR, [360.5, 819.5], [345.5, 818.5], [330.5, 817.5], [315.5, 814.5], [300.5, 811.5], [290.5, 810.5],
  [275.5, 805.5], [260.5, 802.5], [245.5, 797.5], [230.5, 790.5], [215.5, 784.5], [200.5, 776.5], [185.5, 768.5],
  [170.5, 758.5], [155.5, 747.5], [140.5, 735.5], [125.5, 719.5], UJUNG_LUAR,
];
/** Tepi dalam (mangkuk), dari ujung potong ke dasar, lalu naik ke batang. */
const DALAM_KIRI = [
  UJUNG_DALAM, [236.5, 569.5], [244.5, 579.5], [254.5, 589.5], [264.5, 599.5], [274.5, 609.5], [288.5, 619.5],
  [299.5, 626.5], [314.5, 633.5], [329.5, 639.5], [344.5, 642.5], DASAR_DALAM,
];
const DALAM_KANAN = [
  DASAR_DALAM, [375, 645.2], [421, 601], [432.5, 590], [443.5, 580], [451.5, 570], [457.5, 560], [461.5, 550],
  [464.5, 540], [BATANG_KIRI, AWAL_LENGKUNG],
];
/** Celah gelombang: tepi bawah hijau (atas celah) dan tepi atas biru (bawah celah). */
const PUNCAK_ATAS = [622, 476.6];
const UJUNG_EKOR = [421, 601.5];
const CELAH_ATAS_1 = [[690, 487.2], [681, 486.3], [675, 485.2], [660, 482.8], [645, 479.4], [630, 477.2], PUNCAK_ATAS];
const CELAH_ATAS_2 = [
  PUNCAK_ATAS, [615, 477], [600, 479.8], [585, 483.8], [570, 488.8], [555, 496.8], [540, 505.8], [525, 517.8],
  [510, 531.8], [495, 545.8], [480, 561.8], [465, 574.8], [450, 586.8], [435, 595.8], UJUNG_EKOR,
];
const PUNCAK_BAWAH = [637, 483.2];
const CELAH_BAWAH_1 = [[690, 489.8], [681, 489], [675, 488], [660, 484.6], PUNCAK_BAWAH];
const CELAH_BAWAH_2 = [
  PUNCAK_BAWAH, [630, 483.3], [615, 485], [600, 488], [585, 494], [570, 501], [555, 510], [540, 523], [525, 537],
  [510, 554], [495, 572], [480, 590], [465, 605], [450, 617], [435, 626], [420, 634], [405, 640], [390, 643.5],
  [375, 645.3], DASAR_DALAM,
];

const arahDari = (a, b) => kurang(b, a);

export function bangunGeometri() {
  const ruas = {
    luarKanan: cocokkan(LUAR_KANAN, [0, 1], [1, 0]),
    luarKiri: cocokkan(LUAR_KIRI, [-1, 0], arahDari(UJUNG_LUAR, [125.5, 719.5])),
    dalamKiri: cocokkan(DALAM_KIRI, arahDari(UJUNG_DALAM, [244.5, 579.5]), [-1, 0]),
    dalamKanan: cocokkan(DALAM_KANAN, [1, 0], [0, 1]),
    celahAtas1: cocokkan(CELAH_ATAS_1, [-1, -0.12], [1, 0]),
    celahAtas2: cocokkan(CELAH_ATAS_2, [-1, 0], arahDari(UJUNG_EKOR, [435, 595.8])),
    celahBawah1: cocokkan(CELAH_BAWAH_1, [-1, -0.15], [1, 0]),
    celahBawah2: cocokkan(CELAH_BAWAH_2, [-1, 0], [1, 0]),
  };
  const c = (r) => {
    const [, p1, p2, p3] = ruas[r].kurva;
    return `C${[p1, p2, p3].map((p) => p.map((v) => v.toFixed(2)).join(" ")).join(" ")}`;
  };
  const { kiri, kanan, atas, bawah } = PALANG;
  const j =
    `M${kiri} ${atas}H${kanan}V${LUAR_KANAN[0][1]}${c("luarKanan")}${c("luarKiri")}` +
    `L${UJUNG_DALAM.join(" ")}${c("dalamKiri")}${c("dalamKanan")}V${bawah}H${kiri}Z`;
  // Daerah di atas celah (hijau) dan di bawahnya (biru). Batas lain berada di
  // ruang kosong di luar J, jadi tidak ikut memotong bentuknya.
  const atasCelah =
    `M900 ${CELAH_ATAS_1[0][1]}L${CELAH_ATAS_1[0].join(" ")}${c("celahAtas1")}${c("celahAtas2")}` +
    `L400 560L380 300L60 300L60 -60L900 -60Z`;
  const bawahCelah =
    `M900 ${CELAH_BAWAH_1[0][1]}L${CELAH_BAWAH_1[0].join(" ")}${c("celahBawah1")}${c("celahBawah2")}` +
    `L300 600L230 540L60 540L60 900L900 900Z`;
  const galat = Object.fromEntries(Object.entries(ruas).map(([k, v]) => [k, Number(v.galat.toFixed(2))]));
  return { j, atasCelah, bawahCelah, galat, kotak: [UJUNG_LUAR[0], PALANG.atas, PALANG.kanan, DASAR_LUAR[1]] };
}

/**
 * SVG tanda J. `warna`: "penuh" (hijau dan biru) atau warna tunggal, mis.
 * "#ffffff" untuk versi satu warna di latar gelap. `tinggi` = tinggi gambar
 * dalam piksel.
 */
export function svgJ({ warna = "penuh", tinggi = 790, tepi = 0 } = {}) {
  const g = bangunGeometri();
  const [x0, y0, x1, y1] = g.kotak;
  const vb = [x0 - tepi, y0 - tepi, x1 - x0 + 2 * tepi, y1 - y0 + 2 * tepi];
  const lebar = (tinggi * vb[2]) / vb[3];
  const isi = (bagian) => (warna === "penuh" ? `url(#gradasi-${bagian})` : warna);
  const biru = WARNA.biru;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map((v) => +v.toFixed(2)).join(" ")}" width="${lebar.toFixed(2)}" height="${tinggi}">` +
    `<defs>` +
    `<linearGradient id="gradasi-hijau" gradientUnits="userSpaceOnUse" x1="0" y1="${y0}" x2="0" y2="610"><stop offset="0" stop-color="${WARNA.hijau[0]}"/><stop offset="1" stop-color="${WARNA.hijau[1]}"/></linearGradient>` +
    `<linearGradient id="gradasi-biru" gradientUnits="userSpaceOnUse" x1="660" y1="480" x2="200" y2="820"><stop offset="0" stop-color="${biru[0]}"/><stop offset="1" stop-color="${biru[1]}"/></linearGradient>` +
    `<clipPath id="atas-celah"><path d="${g.atasCelah}"/></clipPath>` +
    `<clipPath id="bawah-celah"><path d="${g.bawahCelah}"/></clipPath>` +
    `</defs>` +
    `<path d="${g.j}" fill="${isi("hijau")}" clip-path="url(#atas-celah)"/>` +
    `<path d="${g.j}" fill="${isi("biru")}" clip-path="url(#bawah-celah)"/>` +
    `</svg>`
  );
}

/** PNG tanda J setinggi `tinggi` piksel. */
export function pngJ(opsi) {
  const svg = svgJ(opsi);
  return sharp(Buffer.from(svg)).png().toBuffer();
}

/* ------------------------------------------------------------------ */
/* Aset                                                                */
/* ------------------------------------------------------------------ */

/**
 * Letak J di logo 778 x 133: kolom 2..98, baris 2..130 (J lama). Tulisan mulai kolom 150 ke kanan disalin apa adanya.
 * Garis pemisah di kolom 170..175, huruf pertama tulisan mulai kolom 204; `tulisanMulai` ada di sela keduanya.
 */
const LOGO = { lebar: 778, tinggi: 133, kananJ: 98, atasJ: 2, tinggiJ: 129, salinMulai: 150, tulisanMulai: 190 };

/** `opsiJ` diteruskan ke `svgJ` (mis. `{ warna: "#ffffff" }`). */
async function gantiJDiLogo(berkas, opsiJ) {
  const asal = readFileSync(berkas);
  const tulisan = await sharp(asal)
    .extract({ left: LOGO.salinMulai, top: 0, width: LOGO.lebar - LOGO.salinMulai, height: LOGO.tinggi })
    .png()
    .toBuffer();
  const j = await pngJ({ ...opsiJ, tinggi: LOGO.tinggiJ });
  const { width: lebarJ } = await sharp(j).metadata();
  const hasil = await sharp({ create: { width: LOGO.lebar, height: LOGO.tinggi, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([
      { input: tulisan, left: LOGO.salinMulai, top: 0 },
      { input: j, left: LOGO.kananJ + 1 - lebarJ, top: LOGO.atasJ },
    ])
    .png({ compressionLevel: 9 })
    .toBuffer();
  writeFileSync(berkas, hasil);
  return lebarJ;
}

/**
 * Tulisan logo saja (JAGATEMAN dan JARINGAN IRIGASI TEMANGGUNG), tanpa J dan
 * garis pemisah, dipotong pas sampai piksel terluar. Dipakai logo tegak di
 * bagian Tentang kami beranda: J vektor di atas, tulisan ini di bawahnya
 * (permintaan user, 29 November 2026).
 */
async function potongTulisan(asal, keluar) {
  const area = { left: LOGO.tulisanMulai, top: 0, width: LOGO.lebar - LOGO.tulisanMulai, height: LOGO.tinggi };
  const { data, info } = await sharp(asal).extract(area).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let [kiri, atas, kanan, bawah] = [info.width, info.height, -1, -1];
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * 4 + 3] === 0) continue;
      kiri = Math.min(kiri, x);
      kanan = Math.max(kanan, x);
      atas = Math.min(atas, y);
      bawah = Math.max(bawah, y);
    }
  }
  const pas = { left: area.left + kiri, top: atas, width: kanan - kiri + 1, height: bawah - atas + 1 };
  writeFileSync(keluar, await sharp(asal).extract(pas).png({ compressionLevel: 9 }).toBuffer());
  return pas;
}

/**
 * Ikon persegi seperti ikon semula: ubin bergradasi diagonal jt-kobalt ke
 * jt-malam (sudut membulat bila `radius`), J putih di tengah (permintaan user,
 * 27 November 2026: "yang di tab browser putih juga").
 */
export async function ikonPersegi(sisi, { radius = 0, tepi = 0.2 } = {}) {
  const r = radius * sisi;
  const ubin =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${sisi}" height="${sisi}" viewBox="0 0 ${sisi} ${sisi}">` +
    `<defs><linearGradient id="u" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e50e6"/><stop offset="1" stop-color="#0a1f5c"/></linearGradient></defs>` +
    `<rect width="${sisi}" height="${sisi}" rx="${r}" fill="url(#u)"/></svg>`;
  const tinggiJ = Math.round(sisi * (1 - 2 * tepi));
  const j = await pngJ({ warna: "#ffffff", tinggi: tinggiJ });
  const { width: lebarJ } = await sharp(j).metadata();
  return sharp(Buffer.from(ubin))
    .composite([{ input: j, left: Math.round((sisi - lebarJ) / 2), top: Math.round((sisi - tinggiJ) / 2) }])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

async function utama() {
  const g = bangunGeometri();
  console.log("galat pencocokan kurva (px gambar rujukan):", g.galat);
  const keluar = (rel) => path.join(AKAR, rel);
  writeFileSync(keluar("public/img/jagateman/ikon-j.svg"), svgJ({ tinggi: 790 }));
  const lebarJ = await gantiJDiLogo(keluar("public/img/jagateman/logo.png"), {});
  // Logo putih (navbar di atas hero dan footer): putih semua termasuk J, seperti
  // logo putih semula (permintaan user, 27 November 2026); celah gelombangnya tembus pandang.
  await gantiJDiLogo(keluar("public/img/jagateman/logo-putih.png"), { warna: "#ffffff" });
  const ikon = await pngJ({ tinggi: 129 });
  const { width: lebarIkon } = await sharp(ikon).metadata();
  // ikon.png: kanvas 101 x 133 seperti semula, J rata kanan pada kolom 98.
  writeFileSync(
    keluar("public/img/jagateman/ikon.png"),
    await sharp({ create: { width: 101, height: 133, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: ikon, left: 99 - lebarIkon, top: 2 }])
      .png({ compressionLevel: 9 })
      .toBuffer(),
  );
  writeFileSync(keluar("src/app/icon.png"), await ikonPersegi(96, { radius: 0.22, tepi: 0.14 }));
  writeFileSync(keluar("src/app/apple-icon.png"), await ikonPersegi(180, { tepi: 0.2 }));
  const tulisan = await potongTulisan(keluar("public/img/jagateman/logo.png"), keluar("public/img/jagateman/tulisan.png"));
  console.log(`J di logo selebar ${lebarJ} px (tinggi ${LOGO.tinggiJ}); logo, logo-putih, ikon, icon, apple-icon ditulis.`);
  console.log(`tulisan.png ${tulisan.width} x ${tulisan.height} px (kolom ${tulisan.left}, baris ${tulisan.top} di logo).`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await utama();
