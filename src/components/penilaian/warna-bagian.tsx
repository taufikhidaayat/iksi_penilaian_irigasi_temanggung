import { ANAK_BY_PARENT, NODE_BY_KODE } from "@/lib/iksi/scoring";
import { cn } from "@/lib/utils";

/**
 * Warna penanda sub-bagian indikator (user, 8 Desember 2026: "kasih warna
 * lain dong biar ga bingung pas nilai").
 *
 * Aturannya satu, di tab per D.I. maupun Per Bangunan: judul yang langsung
 * membawahi kartu indikator mendapat lencana nomor berwarna, dan setiap kartu
 * di bawahnya bergaris tebal sewarna di tepi kiri. Kartu yang terlihat tanpa
 * judulnya pun tetap ketahuan bagiannya, misalnya tiga "Lapisan permukaan
 * mengelupas" pada bendung yang masing-masing milik Mercu, Sayap, dan Lantai
 * Bendung.
 *
 * Warnanya mengikuti urutan bagian di antara saudaranya (a nila, b fuchsia,
 * c biru, d ungu, lalu berulang), jadi bagian yang bersebelahan selalu beda
 * warna dan bagian yang sama berwarna sama di kedua tab. Merah, kuning, biru
 * muda, dan hijau sengaja tidak dipakai: keempatnya warna kondisi Jelek,
 * Sedang, Baik, dan Baik Sekali di dalam kartu.
 */
export interface WarnaBagian {
  /** Latar lencana nomor; teksnya putih. */
  lencana: string;
  /** Warna tulisan judul bagian. */
  judul: string;
  /** Warna garis tepi kiri kartu indikator (dipasang bersama `border-l-4`). */
  garis: string;
}

const PALET: readonly WarnaBagian[] = [
  { lencana: "bg-indigo-500", judul: "text-indigo-700 dark:text-indigo-300", garis: "border-l-indigo-400" },
  { lencana: "bg-fuchsia-500", judul: "text-fuchsia-700 dark:text-fuchsia-300", garis: "border-l-fuchsia-400" },
  { lencana: "bg-blue-500", judul: "text-blue-700 dark:text-blue-300", garis: "border-l-blue-400" },
  { lencana: "bg-violet-500", judul: "text-violet-700 dark:text-violet-300", garis: "border-l-violet-400" },
];

/** Warna sebuah bagian menurut urutannya di antara node bersaudara. */
export function warnaBagian(kode: string): WarnaBagian {
  const induk = NODE_BY_KODE.get(kode)?.parent ?? null;
  const saudara = ANAK_BY_PARENT.get(induk) ?? [];
  return PALET[Math.max(0, saudara.indexOf(kode)) % PALET.length];
}

/**
 * Apakah node ini langsung membawahi kartu indikator. Di pohon indikator
 * tidak ada node yang anaknya campuran daun dan cabang, jadi cukup melihat
 * apakah seluruh anaknya daun.
 */
export function berisiDaunLangsung(kode: string): boolean {
  const anak = ANAK_BY_PARENT.get(kode) ?? [];
  return anak.length > 0 && anak.every((k) => NODE_BY_KODE.get(k)?.agregasi === "leaf");
}

/** Nomor bagian di dalam lencana berwarna, mis. "a", "2.1", "a.3". */
export function LencanaNomor({ nomor, warna }: { nomor: string; warna: WarnaBagian }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md px-1 font-mono text-[11px] font-semibold text-white",
        warna.lencana,
      )}
    >
      {nomor}
    </span>
  );
}
