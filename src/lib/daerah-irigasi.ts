import type { Urutan } from "./urutan";

/**
 * Kolom tabel master Daerah Irigasi yang bisa diurutkan. Dipakai halaman
 * (server) untuk memeriksa `?urut=` dan tabelnya (klien) untuk judul kolom,
 * jadi tinggal di modul biasa, bukan di berkas "use client".
 */
export const KOLOM_URUT_DI = [
  "kode",
  "nama",
  "kecamatan",
  "luas_baku",
  "luas_potensial",
  "luas_fungsional",
] as const;

export type KolomUrutDi = (typeof KOLOM_URUT_DI)[number];

/** Urutan bawaan sama dengan sebelum kolomnya bisa diurutkan: nama, A ke Z. */
export const URUTAN_BAKU_DI: Urutan<KolomUrutDi> = { kolom: "nama", naik: true };

/** Satu baris tabel master yang dikirim ke browser. */
export interface BarisDi {
  id: number;
  kode: string;
  nama: string;
  kecamatan: string | null;
  desa: string | null;
  luasBaku: number | null;
  luasPotensial: number | null;
  luasFungsional: number | null;
  uptNama: string | null;
}
