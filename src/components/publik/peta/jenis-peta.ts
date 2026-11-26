import type { KunciLapisan } from "@/lib/publik/lapisan-peta";

/** Tema warna penanda: terang untuk peta jalan, gelap untuk citra satelit. */
export type Tema = "terang" | "gelap";
export type Dasar = "peta" | "satelit";

/**
 * Properti fitur di berkas public/data/peta/*.geojson (lihat
 * scripts/peta-impor.mjs): i = nomor urut unik, l = lapisan, n = nama,
 * s = subjenis, di = daerah irigasi, d = pasangan [label, nilai],
 * f = fungsi saluran, luas/kode/kepmen = khusus daerah irigasi.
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

export interface FiturPeta {
  properti: PropertiFitur;
  geometri: GeoJSON.Geometry;
}
