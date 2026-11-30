import { ALBUM_GALERI } from "@/lib/publik/galeri";
import { TAUTAN_GALERI } from "@/lib/publik/tautan";

import { KorselGaleri } from "../galeri/korsel-galeri";
import { LatarOrnamen } from "../latar-ornamen";
import { JudulBagian } from "./judul-bagian";
import { TautanLihatSemua } from "./tautan-lihat-semua";

/** Album terbaru yang tampil di korsel beranda; selebihnya lewat "Lihat semua". */
const JUMLAH_DI_BERANDA = 10;

/**
 * Bagian Galeri & foto kegiatan di beranda (rujukan user: bagian galeri
 * portal Pemda DIY, warnanya disesuaikan dengan palet jagaTeman). Pita biru
 * malam selebar layar dengan ornamen kuda lumping dan keris yang samar, judul,
 * tombol "Lihat semua" ke /galeri, dan korsel album yang bergeser sendiri.
 *
 * Dibuat pendek (28 November 2026, user: "biar ga terlalu lebar atas
 * bawah"): judul dan deskripsi masing-masing satu baris di layar lebar
 * (`max-w-none`), dan kontrol korsel berupa panah di celah kiri-kanan kartu,
 * bukan baris tersendiri di bawahnya. Korsel sengaja di luar wadah
 * max-w-7xl: celah panahnya memakai sisa lebar layar di kiri-kanan isi.
 */
export function GaleriKegiatan() {
  return (
    <section
      id="galeri"
      aria-labelledby="judul-galeri"
      className="relative isolate mt-16 scroll-mt-20 overflow-hidden py-12 text-white sm:mt-20 sm:py-14 lg:mt-24 lg:py-16"
    >
      <LatarOrnamen />

      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8">
        <JudulBagian
          gelap
          label="Galeri & Foto Kegiatan"
          judul="Potret Kerja Menjaga Irigasi Temanggung"
          deskripsi="Dokumentasi kegiatan Bidang Sumber Daya Air bersama petani dan masyarakat di lapangan."
          idJudul="judul-galeri"
          className="min-w-0 max-w-none"
        />
        <TautanLihatSemua gelap href={TAUTAN_GALERI} className="jt-muncul shrink-0 self-start lg:self-end">
          Lihat Semua
        </TautanLihatSemua>
      </div>

      <KorselGaleri
        album={ALBUM_GALERI.slice(0, JUMLAH_DI_BERANDA)}
        jumlahSemua={ALBUM_GALERI.length}
        className="mt-8 lg:mt-10"
      />
    </section>
  );
}
