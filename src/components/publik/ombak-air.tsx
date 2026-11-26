import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

/**
 * Pembatas bagian berbentuk permukaan air yang bergerak.
 *
 * Beberapa lapis gelombang bertumpuk. Tiap lapis bergeser mendatar dengan
 * kecepatan dan arah sendiri, sambil mengalun naik turun (skala tegak yang
 * berpangkal di tepi bawah, jadi tepi bawahnya tidak pernah terangkat dan
 * tidak ada celah ke bagian berikutnya). Lapis terakhir diberi warna latar
 * bagian sesudahnya, sehingga ia yang menjadi garis batasnya.
 *
 * Cara kerjanya:
 *   - Bentuk gelombang = jumlah beberapa sinus. Frekuensinya WAJIB bilangan
 *     bulat, supaya bentuknya berulang persis tiap PERIODE.
 *   - SVG memuat tepat dua periode. Menggesernya -50% berarti maju tepat satu
 *     periode, jadi putarannya tersambung tanpa patahan, berapa pun lebar
 *     SVG-nya (lihat kelas lebar di bawah).
 *   - Yang dianimasikan elemen <svg> dan <div> pembungkusnya, bukan <path> di
 *     dalamnya. Transform pada elemen HTML dikerjakan compositor (GPU);
 *     transform pada isi SVG akan menggambar ulang tiap bingkai.
 *
 * Komponen server: jalurnya dihitung sekali di server. Jangan dijadikan
 * komponen klien, karena hasil Math.sin bisa berbeda di digit terakhir antar
 * mesin JavaScript dan memicu ketidakcocokan hidrasi.
 */

/** [amplitudo, frekuensi (bilangan bulat, per PERIODE), fase (radian)] */
type Sinus = [amplitudo: number, frekuensi: number, fase: number];

export interface LapisOmbak {
  /** Warna isi. */
  warna: string;
  opasitas?: number;
  /** Tinggi rata-rata permukaan, 0 (atas) sampai 200 (bawah). */
  dasar: number;
  gelombang: Sinus[];
  /** Detik untuk bergeser sejauh satu panjang gelombang. */
  durasi: number;
  arah?: "kiri" | "kanan";
  /** Alunan naik turun: skala tegak terbesar, lama satu ayunan, dan jeda awal (detik, boleh negatif). */
  alun?: { skala: number; durasi: number; jeda?: number };
  /** Garis cahaya tipis di sepanjang puncak gelombang. */
  kilau?: boolean;
}

const PERIODE = 1440;
const LEBAR = PERIODE * 2;
const TINGGI = 200;
/** Jarak antar-titik kurva. 90 = 16 ruas per periode, galatnya di bawah 0,1 satuan. */
const LANGKAH = 90;
/** Jalur dilebihkan ke luar viewBox, supaya garis kilau di sisi dan dasar tidak ikut tampil. */
const LEBIH_BAWAH = 60;

function jalurOmbak(lapis: LapisOmbak): string {
  const sudut = (x: number, f: number, fase: number) => (2 * Math.PI * f * x) / PERIODE + fase;
  const y = (x: number) => lapis.dasar + lapis.gelombang.reduce((s, [a, f, fase]) => s + a * Math.sin(sudut(x, f, fase)), 0);
  const kemiringan = (x: number) =>
    lapis.gelombang.reduce((s, [a, f, fase]) => s + a * ((2 * Math.PI * f) / PERIODE) * Math.cos(sudut(x, f, fase)), 0);
  const r = (v: number) => Math.round(v * 10) / 10;

  const awal = -LANGKAH;
  const akhir = LEBAR + LANGKAH;
  const bawah = TINGGI + LEBIH_BAWAH;

  // Kurva Bezier kubik dari nilai dan kemiringan di tiap titik (Hermite).
  let d = `M${awal} ${bawah}V${r(y(awal))}`;
  for (let x = awal; x < akhir; x += LANGKAH) {
    const x2 = x + LANGKAH;
    const sepertiga = LANGKAH / 3;
    d +=
      `C${r(x + sepertiga)} ${r(y(x) + kemiringan(x) * sepertiga)} ` +
      `${r(x2 - sepertiga)} ${r(y(x2) - kemiringan(x2) * sepertiga)} ${x2} ${r(y(x2))}`;
  }
  return `${d}V${bawah}Z`;
}

export function OmbakAir({ lapis, className }: { lapis: LapisOmbak[]; className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none overflow-hidden", className)}>
      {lapis.map((l, i) => (
        <div
          key={i}
          className={cn("absolute inset-0 origin-bottom", l.alun && "motion-safe:animate-jt-alun")}
          style={
            l.alun
              ? ({
                  "--alun": l.alun.skala,
                  animationDuration: `${l.alun.durasi}s`,
                  animationDelay: `${l.alun.jeda ?? 0}s`,
                } as CSSProperties)
              : undefined
          }
        >
          {/* Di layar sempit SVG dibuat lebih lebar (400%), supaya panjang
              gelombangnya tidak ikut menyempit jadi riak rapat. */}
          <svg
            viewBox={`0 0 ${LEBAR} ${TINGGI}`}
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 h-full w-[400%] motion-safe:animate-jt-ombak sm:w-[300%] lg:w-[200%]"
            style={{
              animationDuration: `${l.durasi}s`,
              animationDirection: l.arah === "kanan" ? "reverse" : "normal",
            }}
          >
            <path
              d={jalurOmbak(l)}
              fill={l.warna}
              fillOpacity={l.opasitas ?? 1}
              {...(l.kilau
                ? { stroke: "#ffffff", strokeOpacity: 0.45, strokeWidth: 1.5, vectorEffect: "non-scaling-stroke" }
                : {})}
            />
          </svg>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Susunan lapis yang dipakai situs                                    */
/* ------------------------------------------------------------------ */

/*
 * Catatan untuk yang mengubah angka di bawah:
 *   - Frekuensi utama sengaja 2 atau 3, bukan 1. Lebar SVG mengikuti lebar
 *     layar, jadi dengan frekuensi 1 gelombangnya sepanjang layar dan tampak
 *     nyaris datar di monitor lebar.
 *   - Puncak tertinggi lapis belakang, setelah dikali skala alun, harus tetap
 *     di dalam wadah (di atas 0). Kalau tidak, puncaknya terpotong rata.
 */

/**
 * Kaki hero: dua lapis biru tembus pandang yang bergerak berlawanan arah,
 * lalu lapis putih (warna latar bagian sesudah hero) sebagai garis batas.
 * Lembah terdalam lapis putih paling jauh di 109 dari 200; section Penilaian
 * IKSI menumpang ke bagian putih padat di bawahnya (lihat margin negatif di
 * penilaian-iksi.tsx).
 */
export const OMBAK_HERO: LapisOmbak[] = [
  {
    warna: "#5aa2ff",
    opasitas: 0.38,
    dasar: 44,
    gelombang: [
      [18, 2, 0.6],
      [8, 3, 2.2],
      [5, 1, 4.1],
    ],
    durasi: 30,
    alun: { skala: 1.05, durasi: 7, jeda: -2 },
    kilau: true,
  },
  {
    warna: "#b9d6ff",
    opasitas: 0.45,
    dasar: 68,
    gelombang: [
      [15, 3, 3.6],
      [8, 2, 0.9],
    ],
    durasi: 22,
    arah: "kanan",
    alun: { skala: 1.06, durasi: 5.5, jeda: -4 },
    kilau: true,
  },
  {
    warna: "#ffffff",
    dasar: 86,
    gelombang: [
      [13, 2, 4.4],
      [6, 3, 1.3],
      [4, 1, 2.7],
    ],
    durasi: 18,
    alun: { skala: 1.05, durasi: 6.5, jeda: -1 },
  },
];

/**
 * Warna tepi atas section Penilaian IKSI: hijau sangat muda, titik awal
 * GRADASI_IKSI di penilaian-iksi.tsx. Lapis terakhir ombak hero memakai warna
 * yang sama, jadi hijaunya sudah mulai tepat di bawah garis ombak.
 */
export const WARNA_ATAS_IKSI = "#e8f6ef";

/** Kaki hero di beranda: sama dengan OMBAK_HERO, lapis terakhirnya WARNA_ATAS_IKSI. */
export const OMBAK_HERO_KE_IKSI: LapisOmbak[] = OMBAK_HERO.map((lapis, i, semua) =>
  i === semua.length - 1 ? { ...lapis, warna: WARNA_ATAS_IKSI } : lapis,
);

/**
 * Latar di dalam footer: tiga lapis sangat samar (opasitas 3 sampai 6 persen)
 * yang bergerak sangat pelan di belakang tautan dan teks. Tidak ada lapis
 * penutup, jadi warna footer tetap terlihat di antaranya.
 */
export const OMBAK_LATAR_FOOTER: LapisOmbak[] = [
  {
    warna: "#3b8cff",
    opasitas: 0.06,
    dasar: 46,
    gelombang: [
      [24, 2, 0.8],
      [10, 3, 2.4],
    ],
    durasi: 70,
    arah: "kanan",
    alun: { skala: 1.04, durasi: 9, jeda: -2 },
  },
  {
    warna: "#ffffff",
    opasitas: 0.035,
    dasar: 96,
    gelombang: [
      [22, 2, 3.0],
      [9, 3, 0.5],
    ],
    durasi: 56,
    alun: { skala: 1.04, durasi: 8, jeda: -5 },
  },
  {
    warna: "#3b8cff",
    opasitas: 0.05,
    dasar: 146,
    gelombang: [
      [18, 3, 4.6],
      [8, 2, 1.7],
    ],
    durasi: 46,
    arah: "kanan",
    alun: { skala: 1.03, durasi: 7, jeda: -3 },
  },
];

/** Tepi atas footer: versi lebih tenang, berakhir di warna footer (jt-malam). */
export const OMBAK_FOOTER: LapisOmbak[] = [
  {
    warna: "#1e50e6",
    opasitas: 0.16,
    dasar: 58,
    gelombang: [
      [26, 2, 1.1],
      [10, 3, 4.0],
    ],
    durasi: 38,
    arah: "kanan",
    alun: { skala: 1.06, durasi: 8, jeda: -3 },
  },
  {
    warna: "#1e50e6",
    opasitas: 0.3,
    dasar: 96,
    gelombang: [
      [22, 3, 3.2],
      [9, 2, 0.4],
    ],
    durasi: 30,
    alun: { skala: 1.05, durasi: 6.5, jeda: -5 },
  },
  {
    warna: "#0a1f5c",
    dasar: 132,
    gelombang: [
      [18, 2, 5.3],
      [8, 3, 2.0],
    ],
    durasi: 24,
    alun: { skala: 1.04, durasi: 7.5, jeda: -1 },
  },
];
