import { TAUTAN_PETA } from "@/lib/publik/bangunan";

import { PetaInteraktif } from "../peta/peta-interaktif";
import { JudulBagian } from "./judul-bagian";
import { TautanLihatSemua } from "./tautan-lihat-semua";

/**
 * Bagian peta interaktif di beranda (30 November 2026). Menggantikan gambar
 * sebaran titik berlatar biru malam yang dikelilingi daftar kelompok, tombol
 * "Buka peta interaktif", dan sepuluh tombol jenis bangunan (user: "terlalu
 * banyak"). Sekarang peta sungguhan bergaya halaman Peta Wilayah Sungai yang
 * dirujuk user, dengan satu tautan ke halaman /peta di kanan atas petanya,
 * seperti "Lihat Semua" di judul bagian portal Pemda DIY.
 *
 * `id="peta"`: tautan lama /#peta (kotak cari situs) tetap mendarat di sini.
 */
export function PetaBeranda() {
  return (
    <section id="peta" aria-labelledby="judul-peta" className="scroll-mt-20 px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8 lg:pt-24">
      <div className="mx-auto max-w-7xl">
        <JudulBagian
          tengah
          label="Peta Interaktif"
          judul="Jelajahi Jaringan Irigasi Temanggung"
          deskripsi="Bangunan, saluran, dan batas daerah irigasi dari berkas GIS Dinas dalam satu peta. Cari atau klik di peta untuk melihat namanya."
          idJudul="judul-peta"
        />
        {/* "Lengkap" ditambahkan atas permintaan user (2 Desember 2026): peta
            di bawahnya versi ringkas, tombol ini ke halaman /peta. */}
        <div className="mt-8 flex justify-end lg:mt-6">
          <TautanLihatSemua href={TAUTAN_PETA}>Buka Peta Interaktif Lengkap</TautanLihatSemua>
        </div>
        <div className="jt-muncul mt-4">
          <PetaInteraktif varian="beranda" />
        </div>
      </div>
    </section>
  );
}
