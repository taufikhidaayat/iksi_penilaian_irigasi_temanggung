/**
 * Logika paginasi, dipisah dari komponennya supaya bisa diuji tanpa browser.
 */

/** Satu kepingan deret nomor halaman: nomor yang bisa diklik, atau celah "…". */
export type KepingHalaman = number | "celah-kiri" | "celah-kanan";

/**
 * Deret nomor halaman yang ditampilkan, mis. `1 … 4 5 6 … 24`.
 *
 * Halaman pertama dan terakhir selalu tampil, ditambah `tetangga` halaman di
 * kiri-kanan halaman aktif. Jarak yang hanya melompati SATU halaman ditulis
 * nomornya, bukan "…": celah yang menyembunyikan satu angka saja cuma menambah
 * klik tanpa menghemat tempat.
 *
 * Panjang deretnya dijaga tetap selama jumlah halaman cukup banyak, yaitu
 * `2 × tetangga + 5` keping. Kalau panjangnya berubah-ubah, tombol
 * "Berikutnya" ikut bergeser tiap kali diklik, dan klik kedua jatuh ke tombol
 * yang salah.
 *
 * `halaman` dihitung mulai 1.
 */
export function deretHalaman(halaman: number, jumlah: number, tetangga = 1): KepingHalaman[] {
  if (jumlah <= 0) return [];

  const kini = Math.min(Math.max(1, Math.trunc(halaman) || 1), jumlah);
  const slot = 2 * tetangga + 5;

  // Semua muat tanpa celah.
  if (jumlah <= slot) return rentang(1, jumlah);

  // Di dekat ujung kiri: 1 2 3 4 5 … 24
  if (kini <= tetangga + 3) {
    return [...rentang(1, slot - 2), "celah-kanan", jumlah];
  }

  // Di dekat ujung kanan: 1 … 20 21 22 23 24
  if (kini >= jumlah - tetangga - 2) {
    return [1, "celah-kiri", ...rentang(jumlah - slot + 3, jumlah)];
  }

  // Di tengah: 1 … 9 10 11 … 24
  return [1, "celah-kiri", ...rentang(kini - tetangga, kini + tetangga), "celah-kanan", jumlah];
}

function rentang(dari: number, sampai: number): number[] {
  return Array.from({ length: sampai - dari + 1 }, (_, i) => dari + i);
}

/** Pilihan jumlah baris per halaman untuk tabel yang datanya ribuan baris. */
export const PILIHAN_PER_HALAMAN = [25, 50, 100] as const;

export const PER_HALAMAN_BAKU = 50;

/**
 * Membaca `?per=` dari URL.
 *
 * Hanya angka di `PILIHAN_PER_HALAMAN` yang diterima. Angka bebas akan
 * membiarkan siapa pun meminta 100.000 baris sekaligus lewat alamat, padahal
 * batas PostgREST memang 1.000 baris per permintaan.
 */
export function bacaPerHalaman(nilai: string | undefined): number {
  const n = Number(nilai);
  return (PILIHAN_PER_HALAMAN as readonly number[]).includes(n) ? n : PER_HALAMAN_BAKU;
}

/**
 * Halaman tempat baris ke-`baris` (mulai 1) berada bila tiap halaman berisi
 * `perHalaman` baris.
 *
 * Dipakai saat jumlah baris per halaman diganti: petugas yang sedang membaca
 * baris 120 tetap mendarat di halaman yang memuat baris itu, bukan dilempar
 * kembali ke halaman 1.
 */
export function halamanUntukBaris(baris: number, perHalaman: number): number {
  return Math.max(1, Math.ceil(Math.max(1, baris) / perHalaman));
}
