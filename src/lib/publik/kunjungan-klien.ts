import type { RingkasanKunjungan } from "./kunjungan";

/** Permintaan terakhir, dipakai bersama oleh pencatat di layout dan strip di beranda. */
let terakhir: { halaman: string; janji: Promise<RingkasanKunjungan | null> } | null = null;

/**
 * Mencatat kunjungan ke `halaman` lalu mengembalikan ringkasan angkanya.
 *
 * Satu halaman hanya dicatat sekali per kedatangan, walau dipanggil dari dua
 * tempat (pencatat di layout publik dan strip Statistik Pengunjung di
 * beranda) atau dua kali oleh React Strict Mode di server dev. Berpindah ke
 * halaman lain lalu kembali, atau memuat ulang, dicatat sebagai tayangan baru.
 *
 * `null` bila gagal; kegagalannya tidak pernah mengganggu halaman.
 */
export function catatKunjungan(halaman: string): Promise<RingkasanKunjungan | null> {
  if (terakhir?.halaman === halaman) return terakhir.janji;

  const janji = fetch("/api/kunjungan", { method: "POST", keepalive: true, cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<RingkasanKunjungan>) : null))
    .catch(() => null);
  terakhir = { halaman, janji };
  return janji;
}
