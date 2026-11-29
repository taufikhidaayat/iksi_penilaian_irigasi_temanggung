/**
 * Alamat tautan dan isi menu situs publik jagaTeman.
 *
 * Semua alamat dikumpulkan di sini. Peta sudah menjadi halaman sendiri
 * (/peta, dari berkas GIS Dinas); dokumen masih menunjuk ke folder Google
 * Drive Dinas. Begitu halaman dokumen versi baru dibangun, cukup ganti
 * alamatnya di berkas ini.
 *
 * Berkas ini dipakai komponen server maupun klien, jadi isinya hanya data
 * biasa. Ikon ditulis sebagai kunci string dan dipetakan ke komponen di sisi
 * pemakainya (alasan yang sama dengan `src/lib/nav.ts`).
 */

import { RUTE_DASBOR } from "@/lib/nav";

import { BANGUNAN, TAUTAN_PETA, tautanPeta } from "./bangunan";
import indeks from "./peta-indeks.json";

/**
 * Nomor WhatsApp MATUR, dari situs jagaTeman lama. Hanya dipakai di tautan
 * wa.me; nomornya sengaja tidak ditampilkan sebagai teks di halaman
 * (permintaan user, 29 November 2026).
 */
export const NOMOR_MATUR = "6285199661300";
export const TAUTAN_MATUR = `https://wa.me/${NOMOR_MATUR}?text=${encodeURIComponent(
  "Halo MATUR Bidang SDA Temanggung, ",
)}`;

/** Beranda jagaTeman di akar situs. Alamat lama `/beranda` dialihkan ke sini (next.config.ts). */
export const TAUTAN_BERANDA = "/";
export const TAUTAN_MASUK = "/masuk";
/**
 * Halaman publik Penilaian IKSI: cara kerja, alur, bobot, dan kategori, plus
 * tombol "Mulai menilai" ke aplikasi. Sejak 29 November 2026 beranda hanya
 * memuat sorotan singkatnya (user: IKSI bukan bagian utama jagaTeman).
 */
export const TAUTAN_IKSI = "/iksi";
/**
 * Aplikasi Penilaian IKSI (dashboardnya). Pengunjung yang belum masuk
 * otomatis diarahkan ke halaman Masuk lebih dulu, lalu kembali ke sini.
 */
export const TAUTAN_MASUK_IKSI = RUTE_DASBOR;

/** Galeri foto kegiatan (isi di `galeri.ts`). */
export const TAUTAN_GALERI = "/galeri";

export { TAUTAN_PETA };

export const DOKUMEN_OP =
  "https://drive.google.com/drive/folders/1kipJPT0s6cFWx2Q8p8cAjfxCetKmlPXS?usp=sharing";
export const DOKUMEN_PERATURAN =
  "https://drive.google.com/drive/folders/1OzJBvHPZU722OlCfDiaSUXsSuS9BTK6b?usp=sharing";

/** Google My Maps dari situs lama, memakai alamat tampilan (bukan alamat sunting). */
export const PETA_GOOGLE = [
  {
    label: "Peta Bendung",
    deskripsi: "Sebaran bendung se-Kabupaten Temanggung.",
    href: "https://www.google.com/maps/d/viewer?mid=1hTG_4YZNYBRSQ7PqoJnoqqWcNusiDdA",
  },
  {
    label: "D.I. Aji Jaya",
    deskripsi: "Jaringan Daerah Irigasi Aji Jaya.",
    href: "https://www.google.com/maps/d/viewer?mid=1aQ5d3mznibBKZv5D4gD1IDnINFhIfaA",
  },
  {
    label: "D.I. Aji Watubuan",
    deskripsi: "Jaringan Daerah Irigasi Aji Watubuan.",
    href: "https://www.google.com/maps/d/viewer?mid=1erNJzISqC4byvjrN4s4wSWjcwltO-7Q",
  },
] as const;

/* ------------------------------------------------------------------ */
/* Menu navigasi                                                       */
/* ------------------------------------------------------------------ */

export type KunciIkonPublik = "peta" | "wilayah" | "iksi" | "wa" | "dokumen" | "peraturan" | "google" | "galeri";

export interface ItemMenu {
  label: string;
  href: string;
  deskripsi?: string;
  ikon?: KunciIkonPublik;
  /** Gambar kecil di samping label (ilustrasi bangunan). */
  gambar?: string;
  /** Membuka situs lain di tab baru. */
  eksternal?: boolean;
}

export interface BagianMenu {
  judul?: string;
  item: ItemMenu[];
}

export interface GrupMenu {
  label: string;
  /** Diisi untuk menu tanpa turunan. */
  href?: string;
  bagian?: BagianMenu[];
  /** Kalimat di bawah judul panel dropdown. */
  deskripsi?: string;
  /**
   * Tokoh di sisi kiri panel dropdown (layar lebar). Gambar buatan user
   * (penari jathilan, 29 November 2026), disiapkan `npm run menu:gambar`.
   */
  gambar?: string;
}

const fmt = new Intl.NumberFormat("id-ID");
const gambarMenu = (kunci: string) => `/img/jagateman/menu/${kunci}.webp`;

export const MENU_PUBLIK: GrupMenu[] = [
  { label: "Beranda", href: TAUTAN_BERANDA },
  {
    label: "Peta Irigasi",
    deskripsi: "Peta bangunan dan jaringan irigasi se-Kabupaten Temanggung dari berkas GIS Dinas.",
    gambar: gambarMenu("peta-irigasi"),
    bagian: [
      {
        judul: "Peta interaktif",
        item: [
          {
            label: "Peta irigasi lengkap",
            href: TAUTAN_PETA,
            deskripsi: "Semua bangunan, saluran, dan batas daerah irigasi dalam satu peta.",
            ikon: "peta",
          },
          {
            label: "Daerah irigasi",
            href: tautanPeta("daerah-irigasi"),
            deskripsi: `Batas ${fmt.format(indeks.lapisan["daerah-irigasi"].jumlah)} daerah irigasi se-kabupaten.`,
            ikon: "wilayah",
          },
        ],
      },
      {
        judul: "Peta per jenis bangunan",
        item: BANGUNAN.map((b) => ({
          label: b.nama,
          href: b.peta,
          deskripsi: `${fmt.format(b.jumlah)} ${b.satuan}`,
          gambar: b.gambar.src,
        })),
      },
    ],
  },
  {
    label: "Layanan",
    deskripsi: "Penilaian kinerja daerah irigasi, dan saluran tanya-lapor untuk masyarakat.",
    gambar: gambarMenu("layanan"),
    bagian: [
      {
        item: [
          {
            label: "Penilaian IKSI",
            href: TAUTAN_IKSI,
            deskripsi: "Cara kerja penilaian kinerja daerah irigasi, sekaligus tempat mulai menilai.",
            ikon: "iksi",
          },
          {
            label: "MATUR",
            href: TAUTAN_MATUR,
            deskripsi: "Tanya dan lapor ke Bidang SDA lewat WhatsApp.",
            ikon: "wa",
            eksternal: true,
          },
        ],
      },
    ],
  },
  {
    label: "Informasi Publik",
    deskripsi: "Galeri kegiatan, dokumen operasi dan pemeliharaan, serta regulasi irigasi yang terbuka untuk umum.",
    gambar: gambarMenu("informasi-publik"),
    bagian: [
      {
        item: [
          {
            label: "Galeri kegiatan",
            href: TAUTAN_GALERI,
            deskripsi: "Foto kegiatan pengelolaan irigasi di lapangan.",
            ikon: "galeri",
          },
          {
            label: "O & P Irigasi",
            href: DOKUMEN_OP,
            deskripsi: "Dokumen operasi dan pemeliharaan jaringan irigasi.",
            ikon: "dokumen",
            eksternal: true,
          },
          {
            label: "Peraturan Irigasi",
            href: DOKUMEN_PERATURAN,
            deskripsi: "Kumpulan regulasi terkait irigasi.",
            ikon: "peraturan",
            eksternal: true,
          },
        ],
      },
    ],
  },
  { label: "Tentang Kami", href: `${TAUTAN_BERANDA}#tentang` },
];
