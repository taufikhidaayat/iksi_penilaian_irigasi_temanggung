/**
 * Definisi menu navigasi.
 *
 * Sengaja TIDAK mengimpor komponen ikon di sini. Berkas ini dipakai Server
 * Component untuk menyusun menu, lalu hasilnya dikirim ke Shell (client) —
 * dan hanya objek biasa yang boleh melewati batas itu. Komponen React (termasuk
 * ikon lucide, yang berupa objek forwardRef) akan gagal diserialisasi.
 * Karena itu `ikon` di sini hanyalah kunci string; pemetaannya ke komponen
 * dilakukan di dalam Shell.
 */

export type KunciIkon =
  | "dasbor"
  | "penilaian"
  | "hasil"
  | "rekap"
  | "daerahIrigasi"
  | "aset"
  | "asetDraf"
  | "pengguna";

export interface ItemNav {
  href: string;
  label: string;
  ikon: KunciIkon;
  /** Hanya tampil untuk admin. */
  adminSaja?: boolean;
  /** Cocokkan juga sub-rute di bawahnya. */
  prefix?: boolean;
}

/**
 * Dashboard aplikasi IKSI, sekaligus tujuan setelah masuk. Bukan "/" karena
 * akar situs adalah beranda publik jagaTeman.
 */
export const RUTE_DASBOR = "/dasbor";

export const MENU: ItemNav[] = [
  { href: RUTE_DASBOR, label: "Dashboard", ikon: "dasbor" },
  { href: "/penilaian", label: "Penilaian", ikon: "penilaian", prefix: true },
  // Tepat setelah Penilaian: selesai mengisi, petugas melihat hasilnya di sini
  // lalu mengunduhnya dalam format Form Penilaian file master Dinas.
  // Label terpanjang di menu (±149 px pada 14 px Inter, ruangnya ±178 px),
  // masih muat satu baris; Shell tetap menjaganya agar tidak pernah patah.
  { href: "/hasil", label: "Hasil Penilaian per D.I.", ikon: "hasil" },
  // Unduhan Excel rekapnya ada di halaman ini sendiri (tombol "Unduh Excel
  // Rekapitulasi"), bukan menu terpisah. Menu "Ekspor Excel" dihapus
  // 9 Desember 2026: namanya tidak menyebut berkas apa, padahal Hasil per
  // D.I. juga punya unduhan Excel, dan isinya cuma pratinjau tabel yang sama
  // dengan Rekapitulasi. Alamat /ekspor kini dialihkan ke /rekap.
  { href: "/rekap", label: "Rekapitulasi", ikon: "rekap" },
  { href: "/daerah-irigasi", label: "Daerah Irigasi", ikon: "daerahIrigasi" },
  { href: "/aset", label: "Aset Irigasi", ikon: "aset" },
  { href: "/aset-draf", label: "Data Aset Draf IKSI", ikon: "asetDraf", adminSaja: true, prefix: true },
  { href: "/pengguna", label: "Pengguna", ikon: "pengguna", adminSaja: true },
];

export function menuUntuk(isAdmin: boolean): ItemNav[] {
  return MENU.filter((m) => !m.adminSaja || isAdmin);
}

/**
 * Cookie penanda sidebar sedang diciutkan ("1") atau lebar ("0").
 *
 * Sengaja cookie, bukan localStorage: server ikut membacanya saat menyusun
 * layout, jadi sidebar langsung tergambar dengan lebar yang benar dan tidak
 * berkedip melebar lalu menciut setelah hidrasi.
 */
export const KUNCI_SIDEBAR = "siksi-sidebar";

export function aktif(pathname: string, item: ItemNav): boolean {
  return item.prefix ? pathname.startsWith(item.href) : pathname === item.href;
}
