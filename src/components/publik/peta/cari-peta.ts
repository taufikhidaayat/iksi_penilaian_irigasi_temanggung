import { infoLapisan } from "@/lib/publik/lapisan-peta";

import type { PropertiFitur } from "./jenis-peta";

/**
 * Pencarian fitur peta, dipakai bersama oleh kotak cari di /peta dan kotak
 * cari situs di navbar (`cari-situs.tsx`), supaya hasil keduanya sama.
 */

/** Huruf kecil tanpa aksen, spasi, dan tanda baca: "Sd.Blk 01" -> "sdblk01". */
export const normal = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]/g, "");

export interface Tercari {
  /** Semua bagian yang bisa dicari, dinormalkan dan digabung. */
  teks: string;
  /** Nama, dinormalkan: kueri yang mengawali nama didahulukan. */
  nama: string;
  /** Nama jenis, dinormalkan: kueri "talang" mendahulukan bangunan talang. */
  jenis: string;
  /** Sambungan kata nama mulai dari tiap kata (lihat `awalanNama`). */
  awalan: string[];
  /** Skor tambahan bila nama cocok di awal kata, mis. D.I. didahulukan dari bangunannya. */
  bobot?: number;
}

/**
 * Nama disambung mulai dari tiap kata: "DI Kali Pacar" -> ["dikalipacar",
 * "kalipacar", "pacar"], "Sd.Kpc.30" -> ["sdkpc30", "kpc30", "30"]. Kueri
 * "kalipacar" atau "kpc" lalu dikenali sebagai kecocokan nama yang kuat,
 * walau nama Dinas memakai awalan "DI"/"BD" atau dipisah spasi.
 */
export function awalanNama(nama: string): string[] {
  const kata = nama.split(/[^\p{L}\p{N}]+/u).map(normal).filter(Boolean);
  return kata.map((_, i) => kata.slice(i).join(""));
}

export interface EntriPeta extends Tercari {
  properti: PropertiFitur;
}

/** Bahan cari satu fitur: nama, subjenis, fungsi saluran, D.I., nama jenis, kode D.I., nomenklatur, kode aset. */
export function entriPeta(p: PropertiFitur): EntriPeta {
  const kode = (p.d ?? []).filter(([l]) => l === "Nomenklatur" || l === "Kode aset").map(([, v]) => v);
  const fungsi = p.f && p.f !== "lainnya" ? p.f : null;
  const jenis = infoLapisan(p.l).nama;
  const bagian = [p.n, p.s, fungsi, p.di, jenis, p.kode, ...kode];
  return {
    teks: normal(bagian.filter(Boolean).join(" ")),
    nama: normal(p.n ?? ""),
    jenis: normal(jenis),
    awalan: awalanNama(p.n ?? ""),
    // D.I. adalah tempat: saat namanya cocok, tampil sebelum bendung bernama sama.
    bobot: p.l === "daerah-irigasi" ? 0.5 : 0,
    properti: p,
  };
}

/**
 * Semua kata kueri harus ada di `teks`. Urutan hasil: jenis yang diawali kata
 * pertama (+2), nama yang diawali kata itu (+1), tiap kata kueri yang cocok di
 * awal salah satu kata nama (+1, ditambah `bobot`). Null bila kueri kosong.
 */
export function cari<T extends Tercari>(daftar: readonly T[], kueri: string, batas: number) {
  const token = kueri.trim().split(/\s+/).map(normal).filter(Boolean);
  if (!token.length) return null;
  const skor = (x: T) => {
    const cocokKata = token.filter((t) => x.awalan.some((a) => a.startsWith(t))).length;
    return (
      (x.jenis.startsWith(token[0]) ? 2 : 0) +
      (x.nama.startsWith(token[0]) ? 1 : 0) +
      cocokKata +
      (cocokKata ? (x.bobot ?? 0) : 0)
    );
  };
  const cocok = daftar.filter((x) => token.every((t) => x.teks.includes(t))).map((x) => ({ x, s: skor(x) }));
  cocok.sort((a, b) => b.s - a.s);
  return { total: cocok.length, hasil: cocok.slice(0, batas).map(({ x }) => x) };
}
