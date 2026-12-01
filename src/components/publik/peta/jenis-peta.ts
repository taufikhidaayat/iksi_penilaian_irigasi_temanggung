import type { KunciLapisan } from "@/lib/publik/lapisan-peta";

/** Tema warna penanda: terang untuk peta jalan, gelap untuk citra satelit. */
export type Tema = "terang" | "gelap";
export type Dasar = "peta" | "satelit";

/**
 * Properti fitur peta (lihat scripts/peta-impor.mjs): i = nomor urut unik
 * (juga id fitur di ubin vektor), l = lapisan, n = nama, s = subjenis,
 * di = daerah irigasi, d = pasangan [label, nilai], f = fungsi saluran,
 * luas/kode/kepmen = khusus daerah irigasi.
 */
export interface PropertiFitur {
  i: number;
  l: KunciLapisan;
  n?: string;
  s?: string;
  di?: string;
  d?: [string, string][];
  f?: string;
  luas?: number;
  kode?: string;
  kepmen?: string;
}

/**
 * Satu baris berkas public/data/peta/rincian-*.json: properti lengkap plus
 * hasil hitung geometri yang dibutuhkan halaman. Geometrinya sendiri tidak
 * ikut; peta menggambar dari ubin vektor.
 */
export interface RincianFitur extends PropertiFitur {
  /** Titik wakil [bujur, lintang]: titiknya sendiri, titik tengah garis, atau tengah kotak batas area. */
  t: [number, number];
  /** Kotak batas [barat, selatan, timur, utara], khusus garis dan area. */
  k?: [number, number, number, number];
  /** Panjang garis dari peta dalam meter, hanya bila berkas Dinas tidak mencantumkan Panjang. */
  pj?: number;
}

export interface FiturPeta {
  properti: RincianFitur;
}
