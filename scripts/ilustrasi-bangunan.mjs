#!/usr/bin/env node
/**
 * Pembuat ilustrasi bangunan irigasi jagaTeman: SVG gaya datar isometrik.
 *
 * Tiap bangunan digambar sebagai diorama yang dipotong rapat di sekitar
 * bangunannya, lalu diperbesar otomatis sampai memenuhi kanvas, supaya
 * bangunannya yang menonjol (bukan tanah di sekitarnya). Proyeksi, arah
 * cahaya, dan bahan sama untuk semua jenis; pembedanya bentuk bangunan dan
 * warna latar khas tiap jenis (TEMA). Keluaran per jenis:
 *   public/img/jagateman/bangunan/<kunci>.svg        dengan latar gumpalan berwarna
 *   public/img/jagateman/bangunan/<kunci>-polos.svg  tanpa latar (untuk hero gelap)
 * Ilustrasi lain dengan mesin yang sama (ILUSTRASI, mis. penilaian-iksi untuk
 * sorotan IKSI di beranda): public/img/jagateman/ilustrasi/<kunci>.svg.
 *
 * Sistem koordinat dunia: x ke kanan-bawah layar, y ke kiri-bawah, z ke atas.
 * Sisi yang terlihat: atas (+z), "kiri" (menghadap +y, tampak di kiri bawah),
 * dan "kanan" (menghadap +x, tampak di kanan bawah). Urutan gambar diatur
 * manual dari belakang ke depan (algoritma pelukis).
 *
 * Pemakaian: node scripts/ilustrasi-bangunan.mjs [kunci ...]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const KELUAR = path.join(AKAR, "public", "img", "jagateman", "bangunan");
const KELUAR_ILUSTRASI = path.join(AKAR, "public", "img", "jagateman", "ilustrasi");
const LEBAR = 480;
const TINGGI = 360;
/** Skala proyeksi dasar; ukuran akhir diatur otomatis saat SVG dirakit. */
const SKALA = 1.18;

/* ------------------------------------------------------------------ */
/* Palet                                                               */
/* ------------------------------------------------------------------ */

const P = {
  malam: "#0a1f5c",
  kobalt: "#1e50e6",
  azure: "#3b8cff",
  padi: "#ffb524",
};

/** Bahan: warna sisi atas, kiri (+y), dan kanan (+x). Beda terang antarsisi dibuat tegas supaya bentuk terbaca. */
const B = {
  rumput: { atas: "#4fcd8b", kiri: "#30ae6d", kanan: "#228f58" },
  tanah: { atas: "#4fcd8b", kiri: "#f3c27e", kanan: "#d9954a" },
  beton: { atas: "#f5f7fc", kiri: "#d0d9ec", kanan: "#a7b6d6" },
  betonGelap: { atas: "#dee5f2", kiri: "#bcc7df", kanan: "#98a9cd" },
  air: { atas: "url(#air)", kiri: "#2f80f2", kanan: "#1d62d8" },
  besi: { atas: "#4677f5", kiri: "#1e50e6", kanan: "#153bb0" },
  besiGelap: { atas: "#284a9e", kiri: "#16307a", kanan: "#0d2160" },
  aspal: { atas: "#454f7a", kiri: "#353f68", kanan: "#283254" },
  padi: { atas: "#ffc94d", kiri: "#ffb524", kanan: "#e38f00" },
  batu: { atas: "#eef1f8", kiri: "#d3d9e8", kanan: "#b4bed6" },
  pasir: { atas: "#ecc68a", kiri: "#dcae6c", kanan: "#c8924b" },
  jalan: { atas: "#f4e4c6", kiri: "#e3cb9f", kanan: "#d1b17c" },
};

/**
 * Warna latar khas tiap jenis: gumpalan utama dan gumpalan kecil. Sengaja
 * berbeda-beda supaya kesepuluh gambar mudah dibedakan, juga saat kecil di
 * menu dan daftar lapisan peta. Saluran sengaja hangat (aprikot): di beranda
 * kartunya diapit bendung dan sadap yang berlatar biru dan hijau muda.
 */
const TEMA = {
  bendung: { utama: "#d9e8ff", kedua: "#ffe3d3" },
  saluran: { utama: "#ffe9c9", kedua: "#d4ecfb" },
  sadap: { utama: "#d6f3e5", kedua: "#d9e8ff" },
  ukur: { utama: "#fff0c2", kedua: "#d6f3e5" },
  talang: { utama: "#e5defe", kedua: "#d9e8ff" },
  terjunan: { utama: "#d2f1f4", kedua: "#e5defe" },
  "gorong-gorong": { utama: "#ffe1d1", kedua: "#fff0c2" },
  pelimpah: { utama: "#ffdde8", kedua: "#d2f1f4" },
  jembatan: { utama: "#f1dcff", kedua: "#fff0c2" },
  pengaman: { utama: "#e2edd5", kedua: "#e9e6f2" },
};

/* ------------------------------------------------------------------ */
/* Mesin isometrik                                                     */
/* ------------------------------------------------------------------ */

const C30 = Math.cos(Math.PI / 6);
const proyeksi = ([x, y, z]) => [(x - y) * C30 * SKALA, ((x + y) * 0.5 - z) * SKALA];
const f1 = (v) => (Math.round(v * 10) / 10).toString();

function campur(a, b, t) {
  if (a.startsWith("url") || b.startsWith("url")) return t < 0.5 ? a : b;
  const h = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const [x, y] = [h(a), h(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

class Adegan {
  constructor() {
    this.isi = [];
    this.batas = [Infinity, Infinity, -Infinity, -Infinity];
  }

  catat([sx, sy]) {
    this.batas[0] = Math.min(this.batas[0], sx);
    this.batas[1] = Math.min(this.batas[1], sy);
    this.batas[2] = Math.max(this.batas[2], sx);
    this.batas[3] = Math.max(this.batas[3], sy);
  }

  /** Elemen SVG mentah dalam koordinat layar. */
  mentah(s) {
    this.isi.push(s);
  }

  /** Poligon dari titik dunia. */
  poli(titik, isi, ekstra = "") {
    const layar = titik.map(proyeksi);
    layar.forEach((p) => this.catat(p));
    const d = layar.map(([a, b], i) => `${i ? "L" : "M"}${f1(a)} ${f1(b)}`).join("") + "Z";
    this.isi.push(`<path d="${d}" fill="${isi}"${ekstra ? ` ${ekstra}` : ""}/>`);
  }

  /** Garis dari titik dunia. */
  garis(titik, warna, tebal = 2, ekstra = "") {
    const layar = titik.map(proyeksi);
    const d = layar.map(([a, b], i) => `${i ? "L" : "M"}${f1(a)} ${f1(b)}`).join("");
    this.isi.push(
      `<path d="${d}" fill="none" stroke="${warna}" stroke-width="${tebal}" stroke-linecap="round" stroke-linejoin="round"${ekstra ? ` ${ekstra}` : ""}/>`,
    );
  }

  /** Balok: sudut (x,y,z), ukuran (w,d,h). `tanpa` = sisi yang tidak digambar. */
  kotak(x, y, z, w, d, h, bahan, { tanpa = [] } = {}) {
    if (!tanpa.includes("kiri")) this.poli([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], bahan.kiri);
    if (!tanpa.includes("kanan")) this.poli([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], bahan.kanan);
    if (!tanpa.includes("atas")) this.poli([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], bahan.atas);
  }

  /**
   * Prisma dari profil 2D yang direntang sepanjang sumbu `arah`.
   * arah "y": profil di bidang (x, z), direntang dari y0 ke y1 (tutup ujung di y1 tampak).
   * arah "x": profil di bidang (y, z), direntang dari x0 ke x1 (tutup ujung di x1 tampak).
   */
  prisma(arah, profil, a0, a1, bahan, { tutup = true, sisi = true } = {}) {
    const ke3 = (u, v, a) => (arah === "y" ? [u, a, v] : [a, u, v]);
    let luas = 0;
    for (let i = 0; i < profil.length; i++) {
      const [u1, v1] = profil[i];
      const [u2, v2] = profil[(i + 1) % profil.length];
      luas += u1 * v2 - u2 * v1;
    }
    const ccw = luas > 0;
    if (sisi) {
      const muka = [];
      for (let i = 0; i < profil.length; i++) {
        const [u1, v1] = profil[i];
        const [u2, v2] = profil[(i + 1) % profil.length];
        const du = u2 - u1;
        const dv = v2 - v1;
        let [nu, nv] = ccw ? [dv, -du] : [-dv, du];
        const pj = Math.hypot(nu, nv) || 1;
        nu /= pj;
        nv /= pj;
        const n = arah === "y" ? [nu, 0, nv] : [0, nu, nv];
        if (n[0] + n[1] + n[2] <= 0.0001) continue;
        const bobot = [Math.max(n[0], 0), Math.max(n[1], 0), Math.max(n[2], 0)];
        const total = bobot[0] + bobot[1] + bobot[2];
        let warna = bahan.atas;
        if (bobot[2] / total < 0.95) {
          const sisiWarna = bobot[0] >= bobot[1] ? bahan.kanan : bahan.kiri;
          warna = campur(sisiWarna, bahan.atas.startsWith("url") ? sisiWarna : bahan.atas, bobot[2] / total);
        }
        const kedalaman = (u1 + u2) / 2 + (v1 + v2) / 2;
        muka.push({ titik: [ke3(u1, v1, a0), ke3(u2, v2, a0), ke3(u2, v2, a1), ke3(u1, v1, a1)], warna, kedalaman });
      }
      muka.sort((p, q) => p.kedalaman - q.kedalaman);
      for (const m of muka) this.poli(m.titik, m.warna);
    }
    if (tutup) this.poli(profil.map(([u, v]) => ke3(u, v, a1)), arah === "y" ? bahan.kiri : bahan.kanan);
  }

  /** Riak air: garis putih pendek mengikuti arah aliran. */
  riak(x, y, z, panjang, arah = "x", opasitas = 0.8) {
    const titik = [];
    for (let t = 0; t <= 1.0001; t += 0.25) {
      const g = Math.sin(t * Math.PI * 2) * 1.2;
      titik.push(arah === "x" ? [x + t * panjang, y + g, z] : [x + g, y + t * panjang, z]);
    }
    this.garis(titik, "#ffffff", 1.6, `opacity="${opasitas}"`);
  }

  /** Buih: gugus lingkaran putih di titik dunia. */
  buih(x, y, z, jumlah = 5, sebar = 10, benih = 1) {
    let s = benih * 9301 + 49297;
    const acak = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < jumlah; i++) {
      const [sx, sy] = proyeksi([x + (acak() - 0.5) * sebar, y + (acak() - 0.5) * sebar * 1.4, z]);
      this.catat([sx, sy]);
      this.mentah(`<circle cx="${f1(sx)}" cy="${f1(sy)}" r="${f1(1.6 + acak() * 2.6)}" fill="#ffffff" opacity="${(0.75 + acak() * 0.25).toFixed(2)}"/>`);
    }
  }

  /** Pohon bulat: batang dan dua lingkaran tajuk. */
  pohon(x, y, z = 0, besar = 1, warna = "#2fbf7a") {
    const [sx, sy] = proyeksi([x, y, z]);
    const k = besar * SKALA;
    this.catat([sx - 14 * k, sy - 38 * k]);
    this.catat([sx + 14 * k, sy + 4 * k]);
    const gelap = campur(warna, "#0a5c3a", 0.35);
    const terang = campur(warna, "#ffffff", 0.3);
    this.mentah(
      `<g><ellipse cx="${f1(sx)}" cy="${f1(sy + 1 * k)}" rx="${f1(9 * k)}" ry="${f1(3.5 * k)}" fill="#0a1f5c" opacity="0.14"/>` +
        `<rect x="${f1(sx - 2 * k)}" y="${f1(sy - 14 * k)}" width="${f1(4 * k)}" height="${f1(15 * k)}" rx="${f1(2 * k)}" fill="#7a5640"/>` +
        `<circle cx="${f1(sx)}" cy="${f1(sy - 24 * k)}" r="${f1(13 * k)}" fill="${gelap}"/>` +
        `<circle cx="${f1(sx - 3 * k)}" cy="${f1(sy - 27 * k)}" r="${f1(11 * k)}" fill="${warna}"/>` +
        `<circle cx="${f1(sx - 6 * k)}" cy="${f1(sy - 31 * k)}" r="${f1(4.5 * k)}" fill="${terang}" opacity="0.9"/></g>`,
    );
  }

  /** Semak: tiga lingkaran rendah. */
  semak(x, y, z = 0, besar = 1, warna = "#34c47f") {
    const [sx, sy] = proyeksi([x, y, z]);
    const k = besar * SKALA;
    this.catat([sx - 12 * k, sy - 14 * k]);
    const gelap = campur(warna, "#0a5c3a", 0.3);
    this.mentah(
      `<g><ellipse cx="${f1(sx)}" cy="${f1(sy + 1 * k)}" rx="${f1(11 * k)}" ry="${f1(3 * k)}" fill="#0a1f5c" opacity="0.12"/>` +
        `<circle cx="${f1(sx - 6 * k)}" cy="${f1(sy - 4 * k)}" r="${f1(6 * k)}" fill="${gelap}"/>` +
        `<circle cx="${f1(sx + 5 * k)}" cy="${f1(sy - 4 * k)}" r="${f1(6.5 * k)}" fill="${gelap}"/>` +
        `<circle cx="${f1(sx)}" cy="${f1(sy - 8 * k)}" r="${f1(7.5 * k)}" fill="${warna}"/>` +
        `<circle cx="${f1(sx - 2.5 * k)}" cy="${f1(sy - 11 * k)}" r="${f1(2.6 * k)}" fill="#ffffff" opacity="0.35"/></g>`,
    );
  }

  /** Rumpun padi: helai daun dan malai kuning. */
  padi(x, y, z = 0, besar = 1) {
    const [sx, sy] = proyeksi([x, y, z]);
    const k = besar * SKALA;
    this.catat([sx - 8 * k, sy - 20 * k]);
    const helai = [
      [-6, -13, "#2a9f62"],
      [-2, -17, "#36b874"],
      [3, -16, "#2a9f62"],
      [6, -11, "#36b874"],
    ]
      .map(
        ([dx, dy, w]) =>
          `<path d="M${f1(sx)} ${f1(sy)} Q${f1(sx + dx * 0.3 * k)} ${f1(sy + dy * 0.55 * k)} ${f1(sx + dx * k)} ${f1(sy + dy * k)}" stroke="${w}" stroke-width="${f1(2 * k)}" fill="none" stroke-linecap="round"/>`,
      )
      .join("");
    const malai = `<path d="M${f1(sx - 1 * k)} ${f1(sy - 15 * k)} q${f1(-4 * k)} ${f1(2 * k)} ${f1(-5 * k)} ${f1(7 * k)}" stroke="#ffb524" stroke-width="${f1(2.2 * k)}" fill="none" stroke-linecap="round" stroke-dasharray="0.1 ${f1(2.4 * k)}"/>`;
    this.mentah(`<g>${helai}${malai}</g>`);
  }

  /**
   * Rakit SVG. Diorama diperbesar sampai memenuhi kanvas 480 x 360 (sisa tepi
   * kecil), lalu diberi gumpalan latar berwarna khas jenisnya dan kilau.
   */
  svg({ latar, tema, judul }) {
    const [x0, y0, x1, y1] = this.batas;
    const MX = 14;
    const MY = 12;
    const s = Math.min((LEBAR - 2 * MX) / (x1 - x0), (TINGGI - 2 * MY) / (y1 - y0));
    const tx = LEBAR / 2 - ((x0 + x1) / 2) * s;
    const ty = TINGGI / 2 - ((y0 + y1) / 2) * s;
    const [kx0, ky0, kx1, ky1] = [x0 * s + tx, y0 * s + ty, x1 * s + tx, y1 * s + ty];
    const lk = kx1 - kx0;
    const tk = ky1 - ky0;
    const cx = (kx0 + kx1) / 2;
    const cy = (ky0 + ky1) / 2;
    const jepit = (v, a, b) => Math.min(Math.max(v, a), b);
    const gumpalan = latar
      ? `<g aria-hidden="true">` +
        `<path d="${gumpal(cx + lk * 0.24, ky0 + tk * 0.2, lk * 0.2, tk * 0.22, 7)}" fill="${tema.kedua}"/>` +
        `<path d="${gumpal(cx - lk * 0.02, cy + tk * 0.04, lk * 0.5, tk * 0.47, 3)}" fill="${tema.utama}"/>` +
        `<circle cx="${f1(jepit(kx0 + lk * 0.02, 10, LEBAR - 10))}" cy="${f1(jepit(cy + tk * 0.22, 10, TINGGI - 10))}" r="5" fill="${tema.kedua}"/>` +
        `<circle cx="${f1(jepit(kx1 - lk * 0.04, 10, LEBAR - 10))}" cy="${f1(jepit(ky1 - tk * 0.1, 10, TINGGI - 10))}" r="6" fill="${tema.utama}"/></g>`
      : "";
    const kilauan = [
      [kx0 + lk * 0.08, ky0 + tk * 0.1, 7, P.padi],
      [kx1 - lk * 0.03, ky0 + tk * 0.34, 5, P.azure],
      [kx1 - lk * 0.14, ky1 - tk * 0.04, 4, P.padi],
    ]
      .map(([x, y, r, w]) => kilau(jepit(x, 10, LEBAR - 10), jepit(y, 10, TINGGI - 10), r, w))
      .join("");
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LEBAR} ${TINGGI}" width="${LEBAR}" height="${TINGGI}" role="img"><title>${judul}</title>` +
      `<defs><linearGradient id="air" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6bb6ff"/><stop offset="1" stop-color="#2a78f0"/></linearGradient></defs>` +
      gumpalan +
      `<g transform="translate(${f1(tx)} ${f1(ty)}) scale(${s.toFixed(4)})">${this.isi.join("")}</g>` +
      kilauan +
      `</svg>`
    );
  }
}

/** Bintang kilau empat sudut, koordinat kanvas. */
function kilau(sx, sy, r, warna) {
  const t = r * 0.28;
  return `<path d="M${f1(sx)} ${f1(sy - r)}Q${f1(sx + t)} ${f1(sy - t)} ${f1(sx + r)} ${f1(sy)}Q${f1(sx + t)} ${f1(sy + t)} ${f1(sx)} ${f1(sy + r)}Q${f1(sx - t)} ${f1(sy + t)} ${f1(sx - r)} ${f1(sy)}Q${f1(sx - t)} ${f1(sy - t)} ${f1(sx)} ${f1(sy - r)}Z" fill="${warna}"/>`;
}

/** Gumpalan organik: lingkaran yang jari-jarinya digoyang, dihaluskan dengan kurva Bezier. */
function gumpal(cx, cy, rx, ry, benih) {
  let s = benih * 7919;
  const acak = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const n = 8;
  const titik = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const g = 0.88 + acak() * 0.22;
    titik.push([cx + Math.cos(a) * rx * g, cy + Math.sin(a) * ry * g]);
  }
  // Catmull-Rom tertutup ke Bezier kubik.
  let d = `M${f1(titik[0][0])} ${f1(titik[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = titik[(i - 1 + n) % n];
    const p1 = titik[i];
    const p2 = titik[(i + 1) % n];
    const p3 = titik[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return `${d}Z`;
}

/* ------------------------------------------------------------------ */
/* Potongan diorama yang dipakai bersama                               */
/* ------------------------------------------------------------------ */

const TEBAL_TANAH = 28;
const RUMPUT_TEPI = 5;
/** Tebal lantai beton saluran. */
const LAPIS = 4;

/** Bongkah tanah berumput: sisi tanah dengan pita rumput di atasnya. */
function tanah(a, x, y, w, d, { atas = 0, bawah = -TEBAL_TANAH, tanpa = [] } = {}) {
  if (w <= 0 || d <= 0) return;
  const tinggiTanah = atas - bawah - RUMPUT_TEPI;
  if (tinggiTanah > 0) a.kotak(x, y, bawah, w, d, tinggiTanah, B.tanah, { tanpa: [...tanpa, "atas"] });
  a.kotak(x, y, atas - RUMPUT_TEPI, w, d, RUMPUT_TEPI, B.rumput, { tanpa });
}

/**
 * Saluran lurus sepanjang x dengan dinding beton: tanah seberang (mulai
 * `yAwal`), dinding seberang, lantai, air. Dinding dan tanah sisi dekat
 * digambar terpisah (tepiDekat) supaya adegan bisa menyisipkan bangunan dulu.
 */
function saluran(
  a,
  {
    x0,
    x1,
    yAwal = 0,
    yDalam = 50,
    lebar = 34,
    dinding = 6,
    lantai = -20,
    muka = -9,
    atas = 0,
    bawah = -TEBAL_TANAH,
    bibir = 0,
    ujungAir = true,
  },
) {
  const yLuar0 = yDalam - dinding;
  const yDalam1 = yDalam + lebar;
  const puncak = atas + bibir;
  tanah(a, x0, yAwal, x1 - x0, yLuar0 - yAwal, { atas, bawah });
  // Dinding seberang: sisi dalamnya (menghadap +y) tampak di atas air.
  a.kotak(x0, yLuar0, lantai - LAPIS, x1 - x0, dinding, puncak - lantai + LAPIS, B.beton);
  // Tanah di bawah saluran, lantai beton, lalu air.
  a.kotak(x0, yDalam, bawah, x1 - x0, lebar, lantai - LAPIS - bawah, B.tanah, { tanpa: ["kiri", "atas"] });
  a.kotak(x0, yDalam, lantai - LAPIS, x1 - x0, lebar, LAPIS, B.betonGelap, { tanpa: ["kiri"] });
  a.kotak(x0, yDalam, lantai, x1 - x0, lebar, muka - lantai, B.air, { tanpa: ujungAir ? ["kiri"] : ["kiri", "kanan"] });
  return { yLuar0, yDalam, yDalam1, yLuar1: yDalam1 + dinding, dinding, lantai, muka, atas, bawah, puncak, x0, x1 };
}

/** Dinding dekat dan tanah dekat untuk saluran lurus, sampai tepi depan `sampaiY`. */
function tepiDekat(a, s, { x0 = s.x0, x1 = s.x1, sampaiY }) {
  a.kotak(x0, s.yDalam1, s.lantai - LAPIS, x1 - x0, s.dinding, s.puncak - s.lantai + LAPIS, B.beton);
  tanah(a, x0, s.yLuar1, x1 - x0, sampaiY - s.yLuar1, { atas: s.atas, bawah: s.bawah });
}

/**
 * Saluran cabang sepanjang y, dari `y0` sampai tepi depan `yAkhir`.
 * Urutan pelukis: tanah kiri, dinding kiri, dasar, air, lalu (dipanggil
 * adegan) dinding kanan dan tanah kanan.
 */
function cabang(
  a,
  { x, lebar = 26, dinding = 6, y0, yAkhir, xAwal, xAkhir, lantai = -14, muka = -9, atas = 0, bawah = -TEBAL_TANAH, tanahKiri = true },
) {
  const xKiri = x - dinding;
  const xKanan = x + lebar;
  const panjang = yAkhir - y0;
  if (tanahKiri) tanah(a, xAwal, y0 + dinding, xKiri - xAwal, panjang - dinding, { atas, bawah });
  a.kotak(xKiri, y0, lantai - LAPIS, dinding, panjang, atas - lantai + LAPIS, B.beton);
  a.kotak(x, y0, bawah, lebar, panjang, lantai - LAPIS - bawah, B.tanah, { tanpa: ["kanan", "atas"] });
  a.kotak(x, y0, lantai - LAPIS, lebar, panjang, LAPIS, B.betonGelap, { tanpa: ["kanan"] });
  a.kotak(x, y0, lantai, lebar, panjang, muka - lantai, B.air, { tanpa: ["kanan"] });
  return {
    dindingKanan: () => a.kotak(xKanan, y0, lantai - LAPIS, dinding, panjang, atas - lantai + LAPIS, B.beton),
    tanahKanan: () => tanah(a, xKanan + dinding, y0 + dinding, xAkhir - xKanan - dinding, panjang - dinding, { atas, bawah }),
  };
}

/**
 * Pintu sorong: dua tiang, balok atas, daun pintu, ulir, dan roda pemutar
 * kuning. `alas` = ketinggian kaki tiang (puncak dinding tempatnya berdiri).
 */
function pintuAir(a, { x, y, sepanjang = "y", lebar = 34, bawah = -11, atas = 26, bukaan = 8, alas = 0 }) {
  const t = 4;
  const kotakSumbu = (u, v, z, du, dv, dz, bahan) =>
    sepanjang === "y" ? a.kotak(x + u, y + v, z, du, dv, dz, bahan) : a.kotak(x + v, y + u, z, dv, du, dz, bahan);
  kotakSumbu(-2, -t, alas, 4, t, atas - alas, B.besiGelap);
  kotakSumbu(-2, lebar, alas, 4, t, atas - alas, B.besiGelap);
  kotakSumbu(-2.5, -t, atas, 5, lebar + 2 * t, 4, B.besi);
  kotakSumbu(-1.2, 0, bawah + bukaan, 2.4, lebar, 18, B.besi);
  const [ux, uy] = sepanjang === "y" ? [x, y + lebar / 2] : [x + lebar / 2, y];
  a.garis([[ux, uy, bawah + bukaan + 18], [ux, uy, atas + 14]], P.malam, 2.2);
  const [sx, sy] = proyeksi([ux, uy, atas + 12]);
  a.catat([sx - 11, sy - 11]);
  a.mentah(
    `<g><ellipse cx="${f1(sx)}" cy="${f1(sy)}" rx="${f1(9.5 * SKALA)}" ry="${f1(4.9 * SKALA)}" fill="none" stroke="${P.padi}" stroke-width="${f1(2.8 * SKALA)}"/>` +
      `<path d="M${f1(sx - 9.5 * SKALA)} ${f1(sy)}H${f1(sx + 9.5 * SKALA)}M${f1(sx)} ${f1(sy - 4.9 * SKALA)}V${f1(sy + 4.9 * SKALA)}" stroke="#e38f00" stroke-width="${f1(1.7 * SKALA)}"/>` +
      `<circle cx="${f1(sx)}" cy="${f1(sy)}" r="${f1(2.1 * SKALA)}" fill="${P.malam}"/></g>`,
  );
}

/**
 * Lembar air terjun/limpahan: pita lengkung sepanjang `arah` antara a0..a1,
 * mengikuti profil [u, z] (u = x untuk arah "y", u = y untuk arah "x").
 */
function lembarAir(a, arah, profil, a0, a1, { langkah = 8, garis = true } = {}) {
  const ke3 = (u, z, t) => (arah === "y" ? [u, t, z] : [t, u, z]);
  for (let t = a0; t < a1 - 0.01; t += langkah) {
    const t1 = Math.min(t + langkah, a1);
    a.poli([...profil.map(([u, z]) => ke3(u, z, t)), ...profil.slice().reverse().map(([u, z]) => ke3(u, z, t1))], "#9fcfff", 'opacity="0.96"');
  }
  if (garis) {
    for (let t = a0 + langkah * 0.6; t < a1; t += langkah * 1.4) a.garis(profil.map(([u, z]) => ke3(u, z + 0.2, t)), "#ffffff", 1.4, 'opacity="0.9"');
  }
}

/** Tekstur pasangan batu pada bidang: sudut p00 (u=0,v=0), p10, p11, p01. */
function batuTalud(a, [p00, p10, p11, p01], { baris = 5, panjang = 22, benih = 3 } = {}) {
  let s = benih * 7919;
  const acak = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const titik = (u, v) => [0, 1, 2].map((i) => p00[i] * (1 - u) * (1 - v) + p10[i] * u * (1 - v) + p11[i] * u * v + p01[i] * (1 - u) * v);
  const panjangU = Math.hypot(p10[0] - p00[0], p10[1] - p00[1], p10[2] - p00[2]);
  const warna = ["#d3d9e8", "#c5cee3", "#dde2ee", "#b9c3db"];
  for (let r = 0; r < baris; r++) {
    const v0 = r / baris + 0.014;
    const v1 = (r + 1) / baris - 0.014;
    let u = r % 2 ? -panjang / 2 / panjangU : 0;
    while (u < 1) {
      const lebarU = (panjang * (0.75 + acak() * 0.5)) / panjangU;
      const ua = Math.max(u + 0.004, 0);
      const ub = Math.min(u + lebarU - 0.004, 1);
      if (ub > ua) a.poli([titik(ua, v0), titik(ub, v0), titik(ub, v1), titik(ua, v1)], warna[Math.floor(acak() * warna.length)]);
      u += lebarU;
    }
  }
}

/** Petugas berhelm kuning, digambar di layar pada titik dunia (x, y, z). */
function orang(a, x, y, z = 0, { besar = 1, papan = false } = {}) {
  const [sx, sy] = proyeksi([x, y, z]);
  const k = besar * SKALA;
  const n = (v) => f1(v);
  a.catat([sx - 9 * k, sy - 37 * k]);
  const kulit = "#f2c39f";
  const isi = [
    `<ellipse cx="${n(sx)}" cy="${n(sy + 1 * k)}" rx="${n(7 * k)}" ry="${n(2.4 * k)}" fill="#0a1f5c" opacity="0.16"/>`,
    `<rect x="${n(sx - 4 * k)}" y="${n(sy - 12 * k)}" width="${n(3.4 * k)}" height="${n(12 * k)}" rx="${n(1.6 * k)}" fill="#0a1f5c"/>`,
    `<rect x="${n(sx + 0.6 * k)}" y="${n(sy - 12 * k)}" width="${n(3.4 * k)}" height="${n(12 * k)}" rx="${n(1.6 * k)}" fill="#16307a"/>`,
    `<rect x="${n(sx - 5.5 * k)}" y="${n(sy - 25 * k)}" width="${n(11 * k)}" height="${n(14 * k)}" rx="${n(4 * k)}" fill="${P.kobalt}"/>`,
    `<rect x="${n(sx - 5.5 * k)}" y="${n(sy - 19.5 * k)}" width="${n(11 * k)}" height="${n(2.2 * k)}" fill="${P.padi}"/>`,
    `<circle cx="${n(sx)}" cy="${n(sy - 29.5 * k)}" r="${n(4.3 * k)}" fill="${kulit}"/>`,
    `<path d="M${n(sx - 5 * k)} ${n(sy - 30.5 * k)}a${n(5 * k)} ${n(5 * k)} 0 0 1 ${n(10 * k)} 0z" fill="${P.padi}"/>`,
    `<rect x="${n(sx - 6.2 * k)}" y="${n(sy - 31.2 * k)}" width="${n(12.4 * k)}" height="${n(1.7 * k)}" rx="${n(0.85 * k)}" fill="#e38f00"/>`,
  ];
  if (papan) {
    isi.push(
      `<rect x="${n(sx + 1.5 * k)}" y="${n(sy - 22.5 * k)}" width="${n(8 * k)}" height="${n(3 * k)}" rx="${n(1.5 * k)}" fill="${kulit}"/>`,
      `<rect x="${n(sx + 6 * k)}" y="${n(sy - 28 * k)}" width="${n(7.5 * k)}" height="${n(9.5 * k)}" rx="${n(1 * k)}" fill="#ffffff" stroke="#a7b6d6" stroke-width="${n(0.6 * k)}"/>`,
      `<path d="M${n(sx + 7.6 * k)} ${n(sy - 25.4 * k)}h${n(4.2 * k)}M${n(sx + 7.6 * k)} ${n(sy - 23.4 * k)}h${n(4.2 * k)}M${n(sx + 7.6 * k)} ${n(sy - 21.4 * k)}h${n(3 * k)}" stroke="${P.kobalt}" stroke-width="${n(0.75 * k)}"/>`,
    );
  } else {
    isi.push(`<rect x="${n(sx - 8 * k)}" y="${n(sy - 23.5 * k)}" width="${n(3 * k)}" height="${n(10 * k)}" rx="${n(1.5 * k)}" fill="${P.kobalt}"/>`);
    isi.push(`<rect x="${n(sx + 5 * k)}" y="${n(sy - 23.5 * k)}" width="${n(3 * k)}" height="${n(10 * k)}" rx="${n(1.5 * k)}" fill="#153bb0"/>`);
  }
  a.mentah(`<g>${isi.join("")}</g>`);
}

/** Mobil kecil yang melaju sepanjang y. */
function mobil(a, x, y, z) {
  a.kotak(x, y, z + 2, 13, 24, 6, B.padi);
  a.kotak(x + 1.5, y + 6, z + 8, 10, 11, 5, { atas: "#ffffff", kiri: "#bfe0ff", kanan: "#8fc4ff" });
  for (const [dy, gelap] of [[5, false], [19, true]]) {
    const [sx, sy] = proyeksi([x + 13, y + dy, z + 2.5]);
    a.mentah(`<ellipse cx="${f1(sx)}" cy="${f1(sy)}" rx="${f1(2.8 * SKALA)}" ry="${f1(3.4 * SKALA)}" fill="${gelap ? "#0a1f5c" : "#16307a"}"/>`);
  }
  const [lx, ly] = proyeksi([x + 6.5, y + 24, z + 5]);
  a.mentah(`<circle cx="${f1(lx - 3)}" cy="${f1(ly)}" r="1.4" fill="#fff6d8"/><circle cx="${f1(lx + 3)}" cy="${f1(ly - 2)}" r="1.4" fill="#fff6d8"/>`);
}

/* ------------------------------------------------------------------ */
/* Adegan: dipotong rapat di sekitar bangunan                          */
/* ------------------------------------------------------------------ */

const ADEGAN = {
  /**
   * Bendung: sungai dipotong di tepi depan supaya profil mercu bulatnya
   * tampak, air melimpah di atas mercu, dan pintu pengambilan di tebing seberang.
   */
  bendung() {
    const a = new Adegan();
    const bawah = -38;
    const dasar = -28;
    const hulu = -8;
    const hilir = -22;
    const X0 = 50;
    const X1 = 176;
    const Y0 = 14;
    const YD = 116;
    const o = { bawah };
    // Tebing seberang, terbelah oleh saluran pengambilan (x 68..84).
    tanah(a, X0, Y0, 12, 22, o);
    a.kotak(X0, 36, dasar - 4, 12, 6, 4 - dasar, B.beton);
    a.kotak(62, Y0, -16, 6, 28, 16, B.beton);
    a.kotak(68, Y0, -16, 16, 28, 4, B.betonGelap, { tanpa: ["kanan", "kiri"] });
    a.kotak(68, Y0, -12, 16, 28, hulu - 1 + 12, B.air, { tanpa: ["kanan", "kiri"] });
    a.riak(74, Y0 + 3, hulu - 1, 18, "y", 0.75);
    a.kotak(84, Y0, -16, 6, 28, 16, B.beton);
    tanah(a, 90, Y0, X1 - 90, 22, o);
    a.kotak(90, 36, dasar - 4, X1 - 90, 6, 4 - dasar, B.beton);
    // Hiasan tebing seberang digambar sebelum pintu, dan pohonnya dijauhkan dari pintu.
    for (const [x, y] of [[112, 20], [126, 27], [140, 20], [154, 27]]) a.padi(x, y, 0, 0.9);
    a.pohon(170, 20, 0, 0.85);
    pintuAir(a, { x: 68, y: 37, sepanjang: "x", lebar: 16, bawah: -9, atas: 24, bukaan: 5 });
    // Dasar sungai dan air hulu.
    a.kotak(X0, 42, bawah, X1 - X0, YD - 42, dasar - 4 - bawah, B.tanah, { tanpa: ["atas"] });
    a.kotak(X0, 42, dasar - 4, X1 - X0, YD - 42, 4, B.betonGelap);
    a.kotak(X0, 42, dasar, 96 - X0, YD - 42, hulu - dasar, B.air);
    // Tubuh bendung (profil mercu bulat) melintang sungai.
    const profil = [
      [96, dasar],
      [96, -11],
      [97.5, -7],
      [101, -5],
      [104.5, -6],
      [108, -9.5],
      [111.5, -14.5],
      [115, -19],
      [119, -22.2],
      [124, -23.6],
      [140, -24],
      [140, dasar],
    ];
    a.prisma("y", profil, 42, YD, B.beton, { tutup: false });
    a.kotak(122, 42, -24, 18, YD - 42, 1.4, B.air);
    a.kotak(140, 42, dasar, X1 - 140, YD - 42, hilir - dasar, B.air);
    const limpah = profil.slice(2, 10).map(([x, z]) => [x + 0.6, z + 1.8]);
    lembarAir(a, "y", limpah, 42, YD, { langkah: 10, garis: false });
    for (const y of [48, 60, 72, 84, 96, 108]) a.garis(limpah.map(([x, z]) => [x, y, z + 0.2]), "#ffffff", 1.4, 'opacity="0.9"');
    for (const [y, b] of [[52, 1], [72, 2], [92, 3], [110, 4]]) a.buih(129, y, -22.6, 7, 12, b);
    for (const [x, y] of [[58, 56], [74, 80], [62, 100]]) a.riak(x, y, hulu, 14);
    for (const [x, y] of [[150, 60], [162, 88], [152, 106]]) a.riak(x, y, hilir, 12);
    // Potongan depan: profil mercu tampak di tepi dekat.
    a.prisma("y", profil, 42, YD, B.beton, { sisi: false });
    return a;
  },

  /**
   * Saluran irigasi: saluran trapesium berlapis pasangan batu mengalir ke
   * arah pengamat di antara sawah, dipotong di tepi depan supaya penampangnya
   * (tanah, lapisan batu, air) tampak. Di tanggul dekat ada patok dan jalan
   * inspeksi yang dilalui petugas.
   *
   * Saluran sepanjang y, jadi penampangnya di bidang (x, z). Urutan pelukis:
   * tanggul jauh (x kecil), dasar, air, lalu tanggul dekat (x besar), karena
   * puncak tanggul dekat menutupi sebagian muka air.
   */
  saluran() {
    const a = new Adegan();
    const bawah = -34;
    const X0 = 30;
    const X1 = 178;
    const Y0 = 10;
    const YD = 116;
    // Muka dalam saluran: tepi atas, dasar, dan lereng (dx per satuan dalam).
    const kiri = 74;
    const kanan = 120;
    const dasar = -20;
    const b0 = 86;
    const b1 = 108;
    const lereng = (b0 - kiri) / -dasar;
    const muka = -11;
    // Lapisan pasangan batu setebal t, tegak lurus lereng: tepi luarnya bergeser t·√(1 + lereng²).
    const t = 4;
    const geser = t * Math.hypot(1, lereng);
    const luarKiri = (z) => kiri - geser - z * lereng;
    const luarKanan = (z) => kanan + geser + z * lereng;
    const rumput = -RUMPUT_TEPI;
    const lantai = dasar - t;
    const y = (profil, bahan, opsi) => a.prisma("y", profil, Y0, YD, bahan, opsi);
    // Tanah dan lapisan batu digambar per potongan TANPA muka depan; muka
    // depannya digambar terakhir sebagai satu bidang per bahan, supaya tidak
    // ada garis sambungan tipis di penampang.
    const sisi = { tutup: false };

    // Tanggul jauh: tanah, pita rumput, lalu sawah di atasnya. Tanah di bawah
    // saluran ikut potongan ini sampai sudut luar lapisan kanan: permukaannya
    // menghadap ke atas, jadi harus tergambar SEBELUM dasar dan air.
    const sudutKanan = luarKanan(lantai);
    y([[X0, bawah], [sudutKanan, bawah], [sudutKanan, lantai], [luarKiri(lantai), lantai], [luarKiri(rumput), rumput], [X0, rumput]], B.tanah, sisi);
    y([[X0, rumput], [luarKiri(rumput), rumput], [luarKiri(0), 0], [X0, 0]], B.rumput);
    a.pohon(44, 20, 0, 0.95);
    for (const [x, yy] of [[40, 44], [54, 50], [40, 62], [54, 68], [40, 80], [54, 86]]) a.padi(x, yy, 0, 0.9);
    a.semak(40, 104, 0, 0.85);
    // Lereng jauh berlapis batu (tampak di atas air), lalu dasar.
    y([[luarKiri(0), 0], [kiri, 0], [b0, dasar], [b0, lantai], [luarKiri(lantai), lantai]], B.batu, sisi);
    batuTalud(a, [[kiri + -muka * lereng, Y0, muka], [kiri + -muka * lereng, YD, muka], [kiri, YD, 0], [kiri, Y0, 0]], { baris: 3, panjang: 11, benih: 5 });
    y([[b0, dasar], [b1, dasar], [b1, lantai], [b0, lantai]], B.batu, sisi);
    // Air, riak mengalir ke depan.
    y([[b0, dasar], [b1, dasar], [kanan + muka * lereng, muka], [kiri - muka * lereng, muka]], B.air);
    for (const [x, yy, p] of [[90, 18, 14], [100, 40, 12], [91, 64, 14], [101, 86, 12]]) a.riak(x, yy, muka, p, "y", 0.85);
    // Tanggul dekat: lapisan batu, tanah, rumput.
    y([[b1, dasar], [kanan, 0], [luarKanan(0), 0], [luarKanan(lantai), lantai], [b1, lantai]], B.batu, sisi);
    y([[sudutKanan, bawah], [X1, bawah], [X1, rumput], [luarKanan(rumput), rumput], [sudutKanan, lantai]], B.tanah, sisi);
    y([[luarKanan(rumput), rumput], [X1, rumput], [X1, 0], [luarKanan(0), 0]], B.rumput);
    // Penampang depan: tanah dan lapisan batu masing-masing satu bidang.
    const muka0 = { sisi: false };
    y([[X0, bawah], [X1, bawah], [X1, rumput], [luarKanan(rumput), rumput], [sudutKanan, lantai], [luarKiri(lantai), lantai], [luarKiri(rumput), rumput], [X0, rumput]], B.tanah, muka0);
    y([[luarKiri(0), 0], [kiri, 0], [b0, dasar], [b1, dasar], [kanan, 0], [luarKanan(0), 0], [sudutKanan, lantai], [luarKiri(lantai), lantai]], B.batu, muka0);
    // Patok saluran, jalan inspeksi, sawah, dan petugas yang memeriksa.
    a.kotak(126.5, 30, 0, 2.6, 2.6, 9, B.beton);
    a.kotak(126.5, 30, 9, 2.6, 2.6, 2.6, B.besi);
    a.kotak(131, Y0, 0, 14, YD - Y0, 0.8, B.jalan);
    // Petugas sebelum padi: padi terdekat letaknya di depan kakinya.
    orang(a, 138, 62, 0.8, { papan: true, besar: 1.12 });
    for (const [x, yy] of [[156, 22], [168, 28], [156, 40], [168, 46], [156, 58], [168, 64], [156, 76], [168, 82], [160, 98], [172, 104]]) {
      a.padi(x, yy, 0, 0.9);
    }
    return a;
  },

  /** Sadap & bagi: saluran induk dengan pintu sadap ke saluran cabang dan pintu bagi melintang induk. */
  sadap() {
    const a = new Adegan();
    const X0 = 62;
    const X1 = 196;
    const YD = 122;
    const s = saluran(a, { x0: X0, x1: X1, yAwal: 20, yDalam: 42, lebar: 32 });
    for (const [x, y] of [[70, 52], [86, 64], [150, 50], [176, 62]]) a.riak(x, y, s.muka, 13);
    a.kotak(X0, s.yDalam1, s.lantai - LAPIS, 98 - X0, s.dinding, s.puncak - s.lantai + LAPIS, B.beton);
    const c = cabang(a, { x: 104, lebar: 26, y0: s.yDalam1, yAkhir: YD, xAwal: X0, xAkhir: X1, lantai: -14, muka: -9 });
    a.riak(113, 94, -9, 16, "y");
    a.riak(120, 108, -9, 10, "y");
    pintuAir(a, { x: 104, y: s.yDalam1 + 3, sepanjang: "x", lebar: 26, bawah: -9, atas: 26, bukaan: 9 });
    c.dindingKanan();
    a.kotak(136, s.yDalam1, s.lantai - LAPIS, X1 - 136, s.dinding, s.puncak - s.lantai + LAPIS, B.beton);
    c.tanahKanan();
    pintuAir(a, { x: 172, y: s.yDalam, sepanjang: "y", lebar: 32, bawah: s.muka, atas: 26, bukaan: 6 });
    a.pohon(74, 26, 0, 0.9);
    a.semak(78, 104, 0, 0.85);
    for (const [x, y] of [[152, 94], [166, 100], [180, 94], [158, 112], [172, 116], [186, 110]]) a.padi(x, y, 0, 0.95);
    return a;
  },

  /**
   * Bangunan ukur: saluran mengalir ke arah pengamat, melewati ambang tipis
   * berlekuk trapesium (Cipoletti). Papan duga di dinding hulu dibaca petugas.
   */
  ukur() {
    const a = new Adegan();
    const bawah = -34;
    const lantai = -18;
    const hulu = -3;
    const hilir = -10;
    const x0 = 104;
    const x1 = 138;
    const X0 = 68;
    const X1 = 174;
    const Y0 = 8;
    const YD = 122;
    tanah(a, X0, Y0, x0 - 6 - X0, YD - Y0, { bawah });
    a.kotak(x0 - 6, Y0, lantai - LAPIS, 6, YD - Y0, -lantai + LAPIS, B.beton);
    a.kotak(x0, Y0, bawah, x1 - x0, YD - Y0, lantai - LAPIS - bawah, B.tanah, { tanpa: ["kanan", "atas"] });
    a.kotak(x0, Y0, lantai - LAPIS, x1 - x0, YD - Y0, LAPIS, B.betonGelap, { tanpa: ["kanan"] });
    a.kotak(x0, Y0, lantai, x1 - x0, YD - Y0, hilir - lantai, B.air, { tanpa: ["kanan"] });
    a.kotak(x0, Y0, hilir, x1 - x0, 70 - Y0, hulu - hilir, B.air, { tanpa: ["kanan", "kiri"] });
    for (const [dx, y] of [[10, 14], [22, 32], [14, 50]]) a.riak(x0 + dx, y, hulu, 12, "y");
    // Papan duga menempel di sisi dalam dinding kiri (bagian bawah tertutup air).
    a.kotak(x0, 26, hulu, 1.8, 10, 32, { atas: "#ffffff", kiri: "#d0d9ec", kanan: "#ffffff" });
    for (let z = hulu + 2; z < hulu + 31; z += 3) {
      const panjang = (z - hulu) % 6 < 3 ? 6 : 3.6;
      a.poli([[x0 + 1.85, 26.8, z], [x0 + 1.85, 26.8 + panjang, z], [x0 + 1.85, 26.8 + panjang, z + 1.4], [x0 + 1.85, 26.8, z + 1.4]], P.kobalt);
    }
    a.poli([[x0 + 1.85, 33, hulu + 26], [x0 + 1.85, 35.4, hulu + 26], [x0 + 1.85, 35.4, hulu + 29], [x0 + 1.85, 33, hulu + 29]], "#e34948");
    // Ambang ukur melintang saluran, berlekuk trapesium di tengah.
    const tengah = (x0 + x1) / 2;
    const ambang = [
      [x0, lantai],
      [x1, lantai],
      [x1, 5],
      [tengah + 9.5, 5],
      [tengah + 6, -6],
      [tengah - 6, -6],
      [tengah - 9.5, 5],
      [x0, 5],
    ];
    a.prisma("y", ambang, 70, 74, B.beton);
    a.poli([[tengah - 6, 74.05, -6], [tengah + 6, 74.05, -6], [tengah + 7, 74.05, hulu - 0.4], [tengah - 7, 74.05, hulu - 0.4]], "#7cc0ff");
    lembarAir(a, "x", [[74, -5.6], [76.5, -6.4], [79, -7.6], [81, -8.8], [83, hilir]], tengah - 6, tengah + 6, { langkah: 3, garis: false });
    for (const dx of [-3.5, 0, 3.5]) a.garis([[tengah + dx, 74, -5.4], [tengah + dx, 76.5, -6.2], [tengah + dx, 79, -7.4], [tengah + dx, 81, -8.6]], "#ffffff", 1.3, 'opacity="0.9"');
    a.buih(tengah, 87, hilir, 7, 9, 5);
    for (const [dx, y] of [[8, 98], [22, 110]]) a.riak(x0 + dx, y, hilir, 10, "y");
    // Dinding kanan dan tanah kanan (sawah).
    a.kotak(x1, Y0, lantai - LAPIS, 6, YD - Y0, -lantai + LAPIS, B.beton);
    tanah(a, x1 + 6, Y0, X1 - x1 - 6, YD - Y0, { bawah });
    a.pohon(162, 16, 0, 0.85);
    a.semak(80, 104, 0, 0.85);
    for (const [x, y] of [[154, 60], [166, 68], [154, 84], [166, 92], [156, 108]]) a.padi(x, y, 0, 0.9);
    orang(a, 88, 34, 0, { papan: true, besar: 1.15 });
    return a;
  },

  /**
   * Talang: saluran beton yang ditinggikan, melintas di atas sungai dengan
   * dua tiang penyangga. Ujung depannya memperlihatkan penampang U talang.
   */
  talang() {
    const a = new Adegan();
    const bawah = -40;
    const dasar = -30;
    const X0 = 28;
    const X1 = 172;
    const Y0 = 36;
    const YD = 106;
    tanah(a, X0, Y0, 74 - X0, YD - Y0, { bawah });
    a.kotak(74, Y0, bawah, 52, YD - Y0, dasar - 4 - bawah, B.tanah, { tanpa: ["atas"] });
    a.kotak(74, Y0, dasar - 4, 52, YD - Y0, 4, B.pasir);
    a.kotak(74, Y0, dasar, 52, YD - Y0, 7, B.air);
    for (const [x, y] of [[86, 42], [104, 60], [92, 88]]) a.riak(x, y, dasar + 7, 12, "y");
    a.kotak(88, 60, dasar, 7, 14, 32, B.betonGelap);
    a.kotak(106, 60, dasar, 7, 14, 32, B.betonGelap);
    tanah(a, 126, Y0, X1 - 126, YD - Y0, { bawah });
    // Talang sepanjang x, ditinggikan di atas daratan dan sungai.
    a.kotak(X0, 56, 2, X1 - X0, 4, 14, B.beton);
    a.kotak(X0, 60, 2, X1 - X0, 18, 4, B.betonGelap, { tanpa: ["kiri"] });
    a.kotak(X0, 60, 6, X1 - X0, 18, 5, B.air, { tanpa: ["kiri"] });
    for (const [x, y] of [[36, 64], [70, 71], [104, 64], [140, 71]]) a.riak(x, y, 11, 13);
    a.kotak(X0, 78, 2, X1 - X0, 4, 14, B.beton);
    for (const x of [40, 60, 140, 158]) a.kotak(x, 62, 0, 6, 14, 2, B.betonGelap);
    a.pohon(40, 44, 0, 0.9);
    a.semak(52, 96, 0, 0.8);
    a.pohon(158, 46, 0, 0.85, "#28b56f");
    for (const [x, y] of [[138, 92], [152, 98], [166, 92]]) a.padi(x, y, 0, 0.9);
    return a;
  },

  /** Terjunan: saluran yang turun bertingkat mengikuti lereng, air terjun di tiap undakan. */
  terjunan() {
    const a = new Adegan();
    const bawah = -54;
    const YD = 110;
    const tingkat = [
      { x0: 18, x1: 72, atas: 0 },
      { x0: 72, x1: 130, atas: -12 },
      { x0: 130, x1: 186, atas: -24 },
    ];
    let sebelumnya = null;
    tingkat.forEach((t, i) => {
      const lantai = t.atas - 18;
      const muka = t.atas - 9;
      const s = saluran(a, { x0: t.x0, x1: t.x1, yAwal: 22, yDalam: 44, lebar: 30, lantai, muka, atas: t.atas, bawah, ujungAir: i === tingkat.length - 1 });
      if (sebelumnya) {
        a.kotak(t.x0 - 4, s.yDalam, lantai - LAPIS, 4, 30, sebelumnya.lantai - lantai + LAPIS, B.beton, { tanpa: ["kiri"] });
        const x = t.x0;
        const z0 = sebelumnya.muka;
        lembarAir(a, "y", [[x - 0.5, z0], [x + 1.5, z0 - 1.5], [x + 3.5, z0 - 5], [x + 5, z0 - 9], [x + 6, muka]], s.yDalam, s.yDalam1, { langkah: 7.5 });
        a.buih(x + 9, 52, muka, 6, 9, i * 3);
        a.buih(x + 9, 66, muka, 6, 9, i * 3 + 1);
      }
      for (const [dx, y] of [[18, 52], [32, 64]]) if (t.x0 + dx + 12 < t.x1) a.riak(t.x0 + dx, y, muka, 12);
      tepiDekat(a, s, { sampaiY: YD });
      sebelumnya = s;
    });
    a.pohon(30, 28, 0, 0.95);
    a.semak(100, 30, -12, 0.85);
    a.pohon(172, 30, -24, 0.85, "#28b56f");
    for (const [x, y] of [[142, 88], [156, 96], [170, 88], [150, 104], [164, 108]]) a.padi(x, y, -24, 0.9);
    return a;
  },

  /** Gorong-gorong: saluran masuk ke bawah jalan lewat lubang beton persegi. */
  "gorong-gorong"() {
    const a = new Adegan();
    const X0 = 44;
    const X1 = 196;
    const Y0 = 16;
    const YD = 120;
    const opsi = { yAwal: Y0, yDalam: 42, lebar: 32 };
    const s1 = saluran(a, { ...opsi, x0: X0, x1: 88 });
    for (const [x, y] of [[52, 52], [66, 64]]) a.riak(x, y, s1.muka, 13);
    tepiDekat(a, s1, { sampaiY: YD });
    a.pohon(56, 24, 0, 0.9);
    // Timbunan jalan beraspal di atas gorong-gorong.
    a.kotak(88, Y0, -TEBAL_TANAH, 48, YD - Y0, TEBAL_TANAH + 1, B.tanah, { tanpa: ["atas"] });
    a.kotak(88, Y0, 1, 48, YD - Y0, 3, B.rumput, { tanpa: ["atas"] });
    a.kotak(88, Y0, 4, 48, YD - Y0, 4, B.aspal);
    a.garis([[92, Y0, 8.05], [92, YD, 8.05]], "#ffffff", 1.3, 'opacity="0.8"');
    a.garis([[132, Y0, 8.05], [132, YD, 8.05]], "#ffffff", 1.3, 'opacity="0.8"');
    for (let y = Y0 + 4; y < YD; y += 18) a.garis([[112, y, 8.05], [112, Math.min(y + 9, YD), 8.05]], "#ffd27a", 1.8);
    mobil(a, 114, 26, 8);
    // Saluran di hilir jalan, lalu dinding kepala beton dengan lubang gorong-gorong.
    const s2 = saluran(a, { ...opsi, x0: 136, x1: X1 });
    a.kotak(136, 36, -24, 5, 44, 32, B.beton);
    a.poli([[141.05, 45, -20], [141.05, 73, -20], [141.05, 73, -2], [141.05, 45, -2]], "#16245a");
    a.poli([[141.05, 47.5, -17], [141.05, 70.5, -17], [141.05, 70.5, -4.5], [141.05, 47.5, -4.5]], "#0c1a48");
    a.poli([[141.06, 45, -20], [141.06, 73, -20], [141.06, 73, -9.5], [141.06, 45, -9.5]], "#4fa3ff", 'opacity="0.94"');
    a.garis([[141.1, 48, -10.5], [141.1, 56, -10.5]], "#ffffff", 1.4, 'opacity="0.85"');
    for (const [x, y] of [[156, 54], [174, 66]]) a.riak(x, y, s2.muka, 12);
    a.buih(146, 58, s2.muka, 5, 10, 7);
    tepiDekat(a, s2, { sampaiY: YD });
    for (const [x, y] of [[152, 92], [166, 98], [180, 92], [158, 110], [172, 112]]) a.padi(x, y, 0, 0.9);
    return a;
  },

  /** Pelimpah: dinding saluran direndahkan sehingga kelebihan air melimpah ke saluran pembuang. */
  pelimpah() {
    const a = new Adegan();
    const bawah = -42;
    const X0 = 52;
    const X1 = 194;
    const YD = 122;
    const s = saluran(a, { x0: X0, x1: X1, yAwal: 20, yDalam: 42, lebar: 32, bawah });
    for (const [x, y] of [[60, 52], [72, 64], [164, 52], [178, 64]]) a.riak(x, y, s.muka, 12);
    // Dinding dekat kiri, ambang pelimpah yang lebih rendah, lalu tanah kiri.
    a.kotak(X0, s.yDalam1, s.lantai - LAPIS, 82 - X0, s.dinding, -s.lantai + LAPIS, B.beton);
    a.kotak(82, s.yDalam1, s.lantai - LAPIS, 72, s.dinding, -12 - s.lantai + LAPIS, B.beton);
    a.kotak(82, s.yDalam1, -12, 72, s.dinding, 2.4, B.air, { tanpa: ["kiri"] });
    tanah(a, X0, s.yLuar1, 82 - X0, YD - s.yLuar1, { bawah });
    // Saluran pembuang di depan ambang (lebih dalam).
    const c = cabang(a, { x: 88, lebar: 60, y0: s.yLuar1, yAkhir: YD, xAwal: X0, xAkhir: X1, lantai: -30, muka: -25, bawah, tanahKiri: false });
    lembarAir(a, "x", [[80, -9.6], [82, -11.2], [84.5, -15], [86.5, -20], [88.5, -24], [90, -25]], 88, 148, { langkah: 7.5 });
    for (const [x, b] of [[96, 1], [114, 2], [132, 3]]) a.buih(x, 94, -25, 6, 10, b);
    a.riak(104, 104, -25, 14, "y");
    a.riak(124, 110, -25, 10, "y");
    c.dindingKanan();
    a.kotak(154, s.yDalam1, s.lantai - LAPIS, X1 - 154, s.dinding, -s.lantai + LAPIS, B.beton);
    tanah(a, 154, s.yLuar1, X1 - 154, YD - s.yLuar1, { bawah });
    a.pohon(62, 26, 0, 0.9);
    a.semak(64, 104, 0, 0.8);
    for (const [x, y] of [[166, 96], [180, 102], [172, 114]]) a.padi(x, y, 0, 0.9);
    return a;
  },

  /** Jembatan: jembatan beton berpagar kuning melintas di atas saluran. */
  jembatan() {
    const a = new Adegan();
    const X0 = 56;
    const X1 = 168;
    const Y0 = 14;
    const YD = 118;
    const s = saluran(a, { x0: X0, x1: X1, yAwal: Y0, yDalam: 46, lebar: 30 });
    for (const [x, y] of [[62, 56], [76, 66], [138, 54], [152, 66]]) a.riak(x, y, s.muka, 12);
    tepiDekat(a, s, { sampaiY: YD });
    // Pohon di tebing seberang digambar sebelum jembatan (letaknya di belakang).
    a.pohon(64, 22, 0, 0.9);
    a.semak(150, 24, 0, 0.85);
    a.kotak(98, Y0, 0, 22, 28 - Y0, 0.8, B.jalan);
    a.kotak(98, 92, 0, 22, YD - 92, 0.8, B.jalan);
    // Kepala jembatan dan lantainya.
    a.kotak(95, 28, 0, 28, 12, 4, B.betonGelap);
    a.kotak(95, 82, 0, 28, 10, 4, B.betonGelap);
    a.kotak(95, 30, 4, 28, 62, 4, B.beton);
    const pagar = (x) => {
      for (let y = 32; y <= 90; y += 9.5) a.kotak(x, y, 8, 1.8, 1.8, 10, B.padi);
      a.kotak(x - 0.2, 31, 17, 2.2, 61, 2, B.padi);
    };
    pagar(95.6);
    orang(a, 108, 56, 8, { besar: 1.05 });
    pagar(120.8);
    for (const [x, y] of [[136, 96], [150, 102], [164, 96], [142, 112], [156, 114]]) a.padi(x, y, 0, 0.9);
    return a;
  },

  /** Pengaman saluran: talud pasangan batu menahan tebing tinggi di sisi saluran. */
  pengaman() {
    const a = new Adegan();
    const bawah = -36;
    const X0 = 22;
    const X1 = 164;
    const YD = 114;
    // Tebing tinggi di seberang.
    tanah(a, X0, 0, X1 - X0, 30, { atas: 22, bawah });
    // Talud miring pasangan batu dari dasar saluran sampai bibir tebing.
    const talud = [
      [30, bawah],
      [50, bawah],
      [50, -20],
      [35, 22],
      [30, 22],
    ];
    a.prisma("x", talud, X0, X1, B.batu, { tutup: false });
    batuTalud(a, [[X0, 50, -20], [X1, 50, -20], [X1, 35, 22], [X0, 35, 22]], { baris: 6, panjang: 19 });
    // Saluran: tanah dasar, lantai, air.
    a.kotak(X0, 50, bawah, X1 - X0, 36, -24 - bawah, B.tanah, { tanpa: ["atas", "kiri"] });
    a.kotak(X0, 50, -24, X1 - X0, 36, LAPIS, B.betonGelap, { tanpa: ["kiri"] });
    a.kotak(X0, 50, -20, X1 - X0, 36, 11, B.air, { tanpa: ["kiri"] });
    for (const [x, y] of [[30, 62], [62, 74], [100, 60], [134, 72]]) a.riak(x, y, -9, 13);
    a.prisma("x", talud, X0, X1, B.batu, { sisi: false });
    // Dinding dan tanah sisi dekat (sempit supaya talud dan air tetap tampak).
    a.kotak(X0, 86, -24, X1 - X0, 6, 24, B.beton);
    tanah(a, X0, 92, X1 - X0, YD - 92, { bawah });
    a.pohon(36, 10, 22, 1);
    a.pohon(116, 12, 22, 0.95);
    a.semak(76, 16, 22, 0.9);
    a.semak(150, 14, 22, 0.8);
    for (const [x, y] of [[112, 98], [126, 104], [140, 98], [154, 104], [118, 110], [146, 110]]) a.padi(x, y, 0, 0.9);
    return a;
  },
};

/* ------------------------------------------------------------------ */
/* Ilustrasi lain (bukan jenis bangunan)                               */
/* ------------------------------------------------------------------ */

/** Warna kategori IKSI di situs (token kat-* di globals.css), urut dari jelek sampai sangat baik. */
const WARNA_KATEGORI = ["#e11d48", "#d97706", "#0284c7", "#059669"];

/**
 * Papan penilaian raksasa di atas alas beton, mukanya menghadap +y: papan
 * biru, kertas putih, penjepit logam, pengukur setengah lingkaran empat warna
 * kategori IKSI dengan jarum di "sangat baik", lalu daftar periksa (dua sudah
 * dicentang, satu masih kosong: penilaian sedang berjalan). Isi kertas
 * digambar di bidang muka papan, jadi ikut miring isometrik.
 */
function papanPenilaian(a, { x, y, lebar = 46, tinggi = 66, tebal = 3 }) {
  const alas = 3;
  const atas = alas + tinggi;
  a.kotak(x - 4, y - 3, 0, lebar + 8, tebal + 7, alas, B.beton);
  a.kotak(x, y, alas, lebar, tebal, tinggi, B.besi);
  // Titik pada bidang tegak y = yb: u sepanjang x, v = ketinggian.
  const bidang = (yb) => (u, v) => [u, yb, v];
  const t = bidang(y + tebal + 0.05);
  const persegi = (u0, v0, u1, v1, warna) => a.poli([t(u0, v0), t(u1, v0), t(u1, v1), t(u0, v1)], warna);
  const busur = (titik, cu, cv, r, s0, s1, n = 10) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const s = s0 + ((s1 - s0) * i) / n;
      return titik(cu + r * Math.cos(s), cv + r * Math.sin(s));
    });
  persegi(x + 3.5, alas + 3.5, x + lebar - 3.5, atas - 5, "#ffffff");

  // Pengukur: empat busur bercelah tipis, kiri (jelek) sampai kanan (sangat baik).
  const gu = x + lebar / 2;
  const gv = atas - 25;
  const r = 14;
  const cincin = 4.8;
  const celah = 0.05;
  WARNA_KATEGORI.forEach((warna, i) => {
    const s0 = Math.PI - (i * Math.PI) / 4 - celah;
    const s1 = Math.PI - ((i + 1) * Math.PI) / 4 + celah;
    a.poli([...busur(t, gu, gv, r, s0, s1), ...busur(t, gu, gv, r - cincin, s1, s0)], warna);
  });
  const sudut = Math.PI * 0.16;
  const [nu, nv] = [-Math.sin(sudut) * 1.5, Math.cos(sudut) * 1.5];
  a.poli([t(gu + nu, gv + nv), t(gu + (r - 2.5) * Math.cos(sudut), gv + (r - 2.5) * Math.sin(sudut)), t(gu - nu, gv - nv)], P.malam);
  a.poli(busur(t, gu, gv, 2.6, 0, Math.PI * 2, 16), P.malam);

  // Daftar periksa: kotak centang dan garis kerangka.
  const ku = x + 7;
  [
    [true, 17],
    [true, 13],
    [false, 19],
  ].forEach(([centang, panjang], i) => {
    const v = gv - 12 - i * 9.5;
    if (centang) {
      persegi(ku, v, ku + 6.5, v + 6.5, "#10b981");
      a.garis([t(ku + 1.5, v + 3.4), t(ku + 2.9, v + 1.8), t(ku + 5.2, v + 5)], "#ffffff", 1.3);
    } else {
      persegi(ku, v, ku + 6.5, v + 6.5, "#c5cee3");
      persegi(ku + 1, v + 1, ku + 5.5, v + 5.5, "#ffffff");
    }
    persegi(ku + 10, v + 2, ku + 10 + panjang, v + 4.6, "#dfe5f0");
  });

  // Penjepit logam di tepi atas kertas, dengan lubang gantungan.
  a.kotak(gu - 7, y + tebal, atas - 7, 14, 2.2, 9, B.batu);
  a.poli(busur(bidang(y + tebal + 2.25), gu, atas - 0.5, 1.6, 0, Math.PI * 2, 12), "#98a9cd");
}

/**
 * Penilaian IKSI (sorotan IKSI di beranda): papan penilaian raksasa di
 * tanggul saluran, petugas mencatat di sebelahnya, dan pintu air pada
 * saluran yang dinilai. Saluran sepanjang x; tanggul jauh (kanan atas
 * gambar) memuat papan dan petugas supaya tetap tampak walau kiri bawah
 * gambar ditutupi kartu dasbor mini di beranda.
 *
 * Urutan pelukis: tanggul jauh beserta isinya, lalu dinding jauh, dasar, dan
 * air (saluran() tanpa tanah seberang), tanggul dekat, pintu air.
 */
function penilaianIksi() {
  const a = new Adegan();
  const bawah = -34;
  const X0 = 40;
  const X1 = 196;
  const Y0 = 10;
  const YD = 124;
  const yDalam = 72;
  const dinding = 6;
  const lebar = 30;

  tanah(a, X0, Y0, X1 - X0, yDalam - dinding - Y0, { bawah });
  a.pohon(54, 20, 0, 0.95);
  for (const [x, y] of [[66, 40], [78, 34], [70, 54], [84, 48], [90, 60]]) a.padi(x, y, 0, 0.9);
  papanPenilaian(a, { x: 104, y: 26 });
  orang(a, 174, 44, 0, { papan: true, besar: 1.25 });
  a.semak(188, 20, 0, 0.8);

  const s = saluran(a, { x0: X0, x1: X1, yAwal: yDalam - dinding, yDalam, lebar, dinding, bawah });
  for (const [x, y] of [[84, 92], [112, 80], [146, 92], [176, 80]]) a.riak(x, y, s.muka, 13);
  tepiDekat(a, s, { sampaiY: YD });
  pintuAir(a, { x: 58, y: s.yDalam, sepanjang: "y", lebar, bawah: s.muka, atas: 26, bukaan: 6 });
  a.buih(66, 88, s.muka, 6, 10, 2);
  a.semak(52, 116, 0, 0.85);
  for (const [x, y] of [[76, 114], [90, 120], [104, 114], [118, 120]]) a.padi(x, y, 0, 0.85);
  return a;
}

/**
 * Ilustrasi selain jenis bangunan, dengan mesin dan gaya yang sama.
 * Keluaran: public/img/jagateman/ilustrasi/<kunci>.svg (berlatar gumpalan).
 */
const ILUSTRASI = {
  "penilaian-iksi": {
    buat: penilaianIksi,
    tema: { utama: "#fff0c2", kedua: "#d9e8ff" },
    judul: "Ilustrasi penilaian kinerja sistem irigasi",
  },
};

/* ------------------------------------------------------------------ */
/* Tulis berkas                                                        */
/* ------------------------------------------------------------------ */

const JUDUL = {
  bendung: "Ilustrasi bendung",
  saluran: "Ilustrasi saluran irigasi",
  sadap: "Ilustrasi bangunan sadap dan bagi",
  ukur: "Ilustrasi bangunan ukur",
  talang: "Ilustrasi talang",
  terjunan: "Ilustrasi bangunan terjunan",
  "gorong-gorong": "Ilustrasi gorong-gorong",
  pelimpah: "Ilustrasi bangunan pelimpah",
  jembatan: "Ilustrasi jembatan",
  pengaman: "Ilustrasi bangunan pengaman saluran",
};

mkdirSync(KELUAR, { recursive: true });
const pilihan = process.argv.slice(2);
for (const [kunci, buat] of Object.entries(ADEGAN)) {
  if (pilihan.length && !pilihan.includes(kunci)) continue;
  const adegan = buat();
  const opsi = { tema: TEMA[kunci], judul: JUDUL[kunci] };
  writeFileSync(path.join(KELUAR, `${kunci}.svg`), adegan.svg({ ...opsi, latar: true }));
  writeFileSync(path.join(KELUAR, `${kunci}-polos.svg`), adegan.svg({ ...opsi, latar: false }));
  console.log(`${kunci}: ok`);
}

mkdirSync(KELUAR_ILUSTRASI, { recursive: true });
for (const [kunci, { buat, tema, judul }] of Object.entries(ILUSTRASI)) {
  if (pilihan.length && !pilihan.includes(kunci)) continue;
  writeFileSync(path.join(KELUAR_ILUSTRASI, `${kunci}.svg`), buat().svg({ latar: true, tema, judul }));
  console.log(`${kunci}: ok`);
}
