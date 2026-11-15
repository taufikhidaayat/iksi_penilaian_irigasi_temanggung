/**
 * Pemberitahuan: penilaian yang menunggu tindakan seseorang.
 *
 * Tidak ada tabel pemberitahuan tersendiri. Isinya diturunkan langsung dari
 * status penilaian, jadi tidak pernah ada pemberitahuan basi yang menunjuk ke
 * pekerjaan yang sudah beres: begitu sebuah pengajuan diperiksa, ia hilang
 * sendiri dari daftar dan angkanya ikut turun.
 *
 * - Administrator: penilaian berstatus "diajukan", menunggu verifikasi.
 * - Petugas UPT: penilaian berstatus "revisi", dikembalikan untuk diperbaiki,
 *   ditambah kabar penilaian yang baru disetujui.
 *
 * Berkas ini murni (tanpa next/headers) supaya bisa dipakai komponen klien.
 * Pengambil datanya ada di `src/lib/data/pemberitahuan.ts`.
 */

import type { PeriodeTriwulan, StatusPenilaian } from "@/lib/supabase/types";
import { formatTanggal } from "@/lib/utils";

export interface ItemPemberitahuan {
  /** id penilaian, tujuan tautan `/penilaian/[id]`. */
  id: string;
  status: StatusPenilaian;
  namaDi: string;
  kodeDi: string;
  namaUpt: string;
  tahun: number;
  triwulan: PeriodeTriwulan;
  total: number | null;
  diajukanPada: string | null;
  /** Waktu keputusan Administrator terakhir: disetujui atau dikembalikan. */
  diverifikasiPada: string | null;
}

export interface JumlahPerPeriode {
  tahun: number;
  triwulan: PeriodeTriwulan;
  diajukan: number;
  revisi: number;
}

export interface DataPemberitahuan {
  /**
   * Jam server saat data diambil (ISO). Dipakai sebagai acuan "x menit lalu"
   * selama hidrasi, supaya tulisan di server dan di browser sama persis, dan
   * sebagai patokan kejadian mana yang benar-benar baru.
   */
  diambilPada: string;
  /** Hitungan seluruh periode, bukan hanya periode yang sedang dibuka. */
  jumlah: { diajukan: number; revisi: number };
  /** Rincian `jumlah` per periode, terbaru dulu. */
  perPeriode: JumlahPerPeriode[];
  /** Pengajuan yang paling lama menunggu verifikasi, terlama dulu. */
  antrean: ItemPemberitahuan[];
  /**
   * Kejadian terakhir: pengajuan masuk, pengembalian untuk revisi, dan
   * persetujuan dalam `HARI_KABAR_DISETUJUI` hari terakhir. Belum berurutan;
   * urutkan dengan `ringkasUntuk()`.
   */
  terbaru: ItemPemberitahuan[];
}

/** Berapa hari kabar "disetujui" masih ditampilkan ke petugas UPT. */
export const HARI_KABAR_DISETUJUI = 14;

/** Kapan kejadian yang diwakili item ini terjadi. */
export function waktuKejadian(item: ItemPemberitahuan): string | null {
  return item.status === "diajukan" ? item.diajukanPada : item.diverifikasiPada;
}

function msKejadian(item: ItemPemberitahuan): number {
  const t = Date.parse(waktuKejadian(item) ?? "");
  return Number.isNaN(t) ? 0 : t;
}

/** Pengajuan yang pernah dikembalikan (atau disetujui) lalu diajukan lagi. */
export function diajukanUlang(item: ItemPemberitahuan): boolean {
  if (item.status !== "diajukan" || !item.diajukanPada || !item.diverifikasiPada) return false;
  return Date.parse(item.diverifikasiPada) < Date.parse(item.diajukanPada);
}

/**
 * "baru saja", "5 menit lalu", "3 jam lalu", "2 hari lalu", lalu tanggal.
 *
 * `sekarang` sengaja diterima dari pemanggil, bukan dibaca sendiri: selama
 * hidrasi nilainya jam server saat data diambil, sehingga tulisan yang
 * dirender server dan browser tidak berbeda.
 */
export function waktuRelatif(iso: string | null, sekarang: number): string {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const menit = Math.floor(Math.max(0, sekarang - t) / 60_000);
  if (menit < 1) return "baru saja";
  if (menit < 60) return `${menit} menit lalu`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  const hari = Math.floor(jam / 24);
  if (hari < 7) return `${hari} hari lalu`;
  return formatTanggal(iso);
}

export interface RingkasanPeran {
  /** Jumlah yang menunggu tindakan pengguna ini, angka yang tampil di lencana. */
  jumlah: number;
  /** Kata keterangan angka itu, mis. "3 menunggu verifikasi". */
  label: string;
  /** Item yang perlu ditindak, terbaru dulu. */
  tindakan: ItemPemberitahuan[];
  /** Kabar tanpa tindakan (UPT: baru disetujui), terbaru dulu. */
  kabar: ItemPemberitahuan[];
}

/**
 * Sudut pandang satu peran atas data yang sama.
 *
 * Datanya sudah disaring RLS (petugas UPT hanya melihat UPT-nya), jadi yang
 * dipilih di sini tinggal status mana yang menjadi urusan peran itu.
 */
export function ringkasUntuk(isAdmin: boolean, data: DataPemberitahuan): RingkasanPeran {
  const terbaruDulu = (a: ItemPemberitahuan, b: ItemPemberitahuan) => msKejadian(b) - msKejadian(a);
  const berstatus = (s: StatusPenilaian) =>
    data.terbaru.filter((i) => i.status === s).sort(terbaruDulu);

  return isAdmin
    ? {
        jumlah: data.jumlah.diajukan,
        label: "menunggu verifikasi",
        tindakan: berstatus("diajukan"),
        kabar: [],
      }
    : {
        jumlah: data.jumlah.revisi,
        label: "perlu direvisi",
        tindakan: berstatus("revisi"),
        kabar: berstatus("disetujui"),
      };
}

/**
 * Kejadian yang ada di `baru` tetapi belum ada di `lama`, bahan toast.
 *
 * Hanya kejadian yang memang ditujukan ke peran ini: Administrator diberi tahu
 * pengajuan yang masuk, petugas UPT diberi tahu penilaiannya dikembalikan atau
 * disetujui. Aksi sendiri karena itu tidak pernah memicu toast: Administrator
 * tidak mengajukan, dan petugas UPT tidak memverifikasi.
 *
 * Kuncinya memuat waktu kejadian, jadi pengajuan ulang setelah revisi terhitung
 * kejadian baru walau penilaiannya sama. Batas waktunya menyaring baris lama
 * yang sekadar baru masuk jendela `terbaru` (mis. karena disunting), dengan
 * kelonggaran dua menit untuk baris yang tersimpan tepat saat pengambilan
 * sebelumnya berjalan.
 */
export function kejadianBaru(
  isAdmin: boolean,
  lama: DataPemberitahuan,
  baru: DataPemberitahuan,
): ItemPemberitahuan[] {
  const kunci = (i: ItemPemberitahuan) => `${i.id}|${i.status}|${waktuKejadian(i) ?? ""}`;
  const dikenal = new Set(lama.terbaru.map(kunci));
  const batas = Date.parse(lama.diambilPada) - 2 * 60_000;

  return baru.terbaru.filter((i) => {
    const untukPeranIni = isAdmin ? i.status === "diajukan" : i.status === "revisi" || i.status === "disetujui";
    return untukPeranIni && !dikenal.has(kunci(i)) && msKejadian(i) > batas;
  });
}
