"use client";

import { useSyncExternalStore } from "react";

/**
 * Pengaturan aksesibilitas situs publik dan posisi tombolnya.
 *
 * Disimpan di localStorage peramban pengunjung (hanya kenyamanan per orang,
 * bukan data penting), dibaca lewat useSyncExternalStore: saat render server
 * dan hidrasi nilainya bawaan, lalu berganti ke nilai tersimpan tanpa
 * ketidakcocokan hidrasi. Semua akses penyimpanan dibungkus try/catch karena
 * bisa ditolak di jendela privat atau saat data situs diblokir.
 */

/** -1 kecil, 0 normal, 1 sampai 3 makin besar. */
export type LevelTeks = -1 | 0 | 1 | 2 | 3;
export const SKALA_TEKS: Record<LevelTeks, number> = { [-1]: 87.5, 0: 100, 1: 112.5, 2: 125, 3: 140 };

/** Tinggi baris teks bacaan: bawaan, lalu 1,5 / 1,75 / 2 kali ukuran huruf. */
export type LevelBaris = 0 | 1 | 2 | 3;
export const NAMA_BARIS: Record<LevelBaris, string> = { 0: "Normal", 1: "1,5×", 2: "1,75×", 3: "2×" };

/** Spasi huruf dan kata. Tingkat 3 memakai nilai WCAG 1.4.12. */
export type LevelSpasi = 0 | 1 | 2 | 3;
export const NAMA_SPASI: Record<LevelSpasi, string> = { 0: "Normal", 1: "Kecil", 2: "Sedang", 3: "Besar" };

export type Rata = "normal" | "kiri" | "tengah" | "kanan" | "rata";

/** 0 normal, 1 tinggi (warna lebih tegas), 2 gelap (warna dibalik). */
export type LevelKontras = 0 | 1 | 2;
export const NAMA_KONTRAS: Record<LevelKontras, string> = { 0: "Normal", 1: "Tinggi", 2: "Gelap" };

/** 0 normal, 1 rendah, 2 tanpa warna (abu-abu), 3 tinggi. */
export type LevelSaturasi = 0 | 1 | 2 | 3;
export const NAMA_SATURASI: Record<LevelSaturasi, string> = { 0: "Normal", 1: "Rendah", 2: "Tanpa Warna", 3: "Tinggi" };

export interface PrefAksesibilitas {
  teks: LevelTeks;
  baris: LevelBaris;
  spasi: LevelSpasi;
  rata: Rata;
  kontras: LevelKontras;
  saturasi: LevelSaturasi;
  tebal: boolean;
  /** Sorot tautan: garis bawah dan bingkai. */
  tautan: boolean;
  disleksia: boolean;
  tanpaGambar: boolean;
  kursor: boolean;
  /** Panduan baca: pita terang mengikuti kursor, sisanya diredupkan. */
  panduan: boolean;
  /** Sorot fokus keyboard dengan bingkai tebal. */
  fokus: boolean;
  /** Bacakan teks yang disorot atau difokus (Web Speech API). */
  suara: boolean;
  /** Hentikan semua animasi, termasuk slider hero dan ombak. */
  diam: boolean;
}

export interface PosisiTombol {
  sisi: "kiri" | "kanan";
  /** Jarak tepi bawah tombol ke tepi bawah layar, dalam piksel. */
  bawah: number;
}

export type PosisiPreset = "kiri-atas" | "kanan-atas" | "kiri-bawah" | "kanan-bawah";

/**
 * Posisi siap pakai, untuk pengunjung yang sulit menggeser tombol. Nilai
 * `bawah` di sini sengaja ekstrem; tombol merapikannya sendiri ke batas
 * layar (atas: tepat di bawah navbar; kanan bawah: di atas tombol WhatsApp).
 */
export const POSISI_PRESET: Record<PosisiPreset, PosisiTombol> = {
  "kiri-atas": { sisi: "kiri", bawah: 99_999 },
  "kanan-atas": { sisi: "kanan", bawah: 99_999 },
  "kiri-bawah": { sisi: "kiri", bawah: 24 },
  "kanan-bawah": { sisi: "kanan", bawah: 0 },
};

interface Simpanan {
  pref: PrefAksesibilitas;
  posisi: PosisiTombol;
}

export const PREF_AWAL: PrefAksesibilitas = {
  teks: 0,
  baris: 0,
  spasi: 0,
  rata: "normal",
  kontras: 0,
  saturasi: 0,
  tebal: false,
  tautan: false,
  disleksia: false,
  tanpaGambar: false,
  kursor: false,
  panduan: false,
  fokus: false,
  suara: false,
  diam: false,
};

/** Pojok kiri bawah: sisi kanan bawah sudah dipakai tombol WhatsApp dan "kembali ke atas". */
export const POSISI_AWAL: PosisiTombol = POSISI_PRESET["kiri-bawah"];

const KUNCI = "jagateman-aksesibilitas";
const SIMPANAN_SERVER: Simpanan = { pref: PREF_AWAL, posisi: POSISI_AWAL };

let simpanan: Simpanan | null = null;
const pendengar = new Set<() => void>();

function pilih<T>(nilai: unknown, daftar: readonly T[], cadangan: T): T {
  return daftar.includes(nilai as T) ? (nilai as T) : cadangan;
}

/**
 * Rapikan isi penyimpanan, termasuk format versi sebelumnya: `baris`,
 * `spasi`, dan `kontras` dulu nyala/mati (dipetakan ke tingkat setara),
 * `rataKiri` dulu nyala/mati, dan `abu` dulu pengganti saturasi tanpa warna.
 */
function rapikan(mentah: unknown): Simpanan {
  const s = (mentah && typeof mentah === "object" ? mentah : {}) as Partial<Simpanan>;
  const p = (s.pref ?? {}) as Record<string, unknown>;
  const pos = (s.posisi ?? {}) as Partial<PosisiTombol>;
  const bool = (v: unknown) => v === true;
  return {
    pref: {
      teks: pilih(p.teks, [-1, 0, 1, 2, 3] as const, 0),
      baris: p.baris === true ? 3 : pilih(p.baris, [0, 1, 2, 3] as const, 0),
      spasi: p.spasi === true ? 3 : pilih(p.spasi, [0, 1, 2, 3] as const, 0),
      rata: p.rataKiri === true ? "kiri" : pilih(p.rata, ["normal", "kiri", "tengah", "kanan", "rata"] as const, "normal"),
      kontras: p.kontras === true ? 1 : pilih(p.kontras, [0, 1, 2] as const, 0),
      saturasi: p.abu === true ? 2 : pilih(p.saturasi, [0, 1, 2, 3] as const, 0),
      tebal: bool(p.tebal),
      tautan: bool(p.tautan),
      disleksia: bool(p.disleksia),
      tanpaGambar: bool(p.tanpaGambar),
      kursor: bool(p.kursor),
      panduan: bool(p.panduan),
      fokus: bool(p.fokus),
      suara: bool(p.suara),
      diam: bool(p.diam),
    },
    posisi: {
      sisi: pos.sisi === "kanan" ? "kanan" : "kiri",
      bawah: typeof pos.bawah === "number" && Number.isFinite(pos.bawah) ? pos.bawah : POSISI_AWAL.bawah,
    },
  };
}

function baca(): Simpanan {
  if (simpanan) return simpanan;
  let mentah: unknown = null;
  try {
    mentah = JSON.parse(window.localStorage.getItem(KUNCI) ?? "null");
  } catch {
    mentah = null;
  }
  simpanan = rapikan(mentah);
  return simpanan;
}

function tulis(baru: Simpanan) {
  simpanan = baru;
  try {
    window.localStorage.setItem(KUNCI, JSON.stringify(baru));
  } catch {
    // Penyimpanan ditolak: pengaturan tetap berlaku sampai halaman ditutup.
  }
  for (const cb of pendengar) cb();
}

function langganan(cb: () => void) {
  pendengar.add(cb);
  return () => {
    pendengar.delete(cb);
  };
}

export function useSimpananAksesibilitas(): Simpanan {
  return useSyncExternalStore(langganan, baca, () => SIMPANAN_SERVER);
}

export function ubahPref(ubah: Partial<PrefAksesibilitas>) {
  const s = baca();
  tulis({ ...s, pref: { ...s.pref, ...ubah } });
}

export function aturUlangPref() {
  tulis({ ...baca(), pref: PREF_AWAL });
}

export function ubahPosisi(posisi: PosisiTombol) {
  tulis({ ...baca(), posisi });
}
