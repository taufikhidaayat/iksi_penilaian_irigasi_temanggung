import type { KartuPenilaian } from "@/lib/data/penilaian";
import { INFO_STATUS } from "@/lib/tampilan";

/**
 * Saringan status dan pilihan D.I. bawaan di halaman Hasil Penilaian per D.I.
 *
 * Dipisah dari halamannya supaya aturan bawaannya bisa diuji: aturan inilah
 * yang menentukan hasil siapa yang pertama kali dilihat petugas.
 */

/** Pilihan saringan, urut mengikuti alur penilaian. */
export const SARINGAN = [
  { nilai: "dinilai", label: "Semua yang Dinilai" },
  { nilai: "draft", label: INFO_STATUS.draft.label },
  { nilai: "diajukan", label: INFO_STATUS.diajukan.label },
  { nilai: "revisi", label: INFO_STATUS.revisi.label },
  { nilai: "disetujui", label: INFO_STATUS.disetujui.label },
  { nilai: "belum", label: "Belum Dinilai" },
] as const;

export type Saringan = (typeof SARINGAN)[number]["nilai"];

export function cocok(k: KartuPenilaian, s: Saringan): boolean {
  if (s === "dinilai") return k.penilaianId !== null;
  if (s === "belum") return k.penilaianId === null;
  return k.status === s;
}

/**
 * D.I. yang dibuka bila belum ada yang dipilih: untuk "Diajukan" yang paling
 * akhir diajukan, untuk status lain yang paling akhir diperbarui, dan untuk
 * "Belum Dinilai" yang pertama menurut abjad.
 */
export function pilihanBawaan(daftar: KartuPenilaian[], s: Saringan): KartuPenilaian | null {
  if (s === "belum") return daftar[0] ?? null;
  const waktu = (k: KartuPenilaian) => (s === "diajukan" ? k.diajukanPada : k.diperbarui) ?? "";
  return [...daftar].sort((a, b) => waktu(b).localeCompare(waktu(a)))[0] ?? null;
}

export interface PilihanHasil {
  saringan: Saringan;
  /** D.I. yang lolos saringan, urutannya sama dengan `daftar` (urut nama). */
  tersaring: KartuPenilaian[];
  terpilih: KartuPenilaian | null;
  jumlah: Record<Saringan, number>;
  /** `?di=` berisi kode yang tidak ada di daftar pengguna ini. */
  diTidakDitemukan: boolean;
  /** Bawaan "Diajukan" kosong, jadi jatuh ke semua yang sudah dinilai. */
  jatuhKeSemua: boolean;
  /** Terpilih karena aturan bawaan, bukan diminta lewat `?di=`. */
  bawaan: boolean;
}

/**
 * Menentukan saringan dan D.I. yang dibuka.
 *
 * - D.I. yang diminta lewat URL (tombol "Lihat Hasil" di form, tautan yang
 *   dibagikan) selalu dibuka. Bila statusnya tidak cocok dengan saringan di
 *   URL, mis. sisa saat ganti periode, saringannya yang mengikuti D.I. itu.
 * - Tanpa pilihan apa pun, bawaannya "Diajukan" dan yang dibuka paling akhir
 *   diajukan: hasil yang sudah selesai diisi dan menunggu verifikasi. Bila
 *   pada periode ini belum ada yang diajukan, jatuh ke semua yang sudah
 *   dinilai, supaya halaman tidak kosong padahal hasilnya ada.
 */
export function tentukanPilihan(
  daftar: KartuPenilaian[],
  param: { di: string; status: string },
): PilihanHasil {
  const jumlah = Object.fromEntries(
    SARINGAN.map((s) => [s.nilai, daftar.filter((k) => cocok(k, s.nilai)).length]),
  ) as Record<Saringan, number>;

  const saringanUrl = SARINGAN.find((s) => s.nilai === param.status)?.nilai ?? null;
  const diminta = param.di ? (daftar.find((k) => k.kode === param.di) ?? null) : null;

  let saringan: Saringan;
  let jatuhKeSemua = false;
  if (diminta) {
    saringan =
      saringanUrl && cocok(diminta, saringanUrl)
        ? saringanUrl
        : diminta.penilaianId
          ? "dinilai"
          : "belum";
  } else if (saringanUrl) {
    saringan = saringanUrl;
  } else if (jumlah.diajukan > 0) {
    saringan = "diajukan";
  } else {
    saringan = "dinilai";
    jatuhKeSemua = jumlah.dinilai > 0;
  }

  const tersaring = daftar.filter((k) => cocok(k, saringan));
  const terpilih = param.di ? diminta : pilihanBawaan(tersaring, saringan);

  return {
    saringan,
    tersaring,
    terpilih,
    jumlah,
    diTidakDitemukan: Boolean(param.di) && !diminta,
    jatuhKeSemua,
    bawaan: !param.di && terpilih !== null,
  };
}
