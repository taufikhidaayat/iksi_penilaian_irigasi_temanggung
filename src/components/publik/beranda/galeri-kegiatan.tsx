import Link from "next/link";

import { ArrowRight } from "lucide-react";

import { ALBUM_GALERI } from "@/lib/publik/galeri";
import { TAUTAN_GALERI } from "@/lib/publik/tautan";

import { KorselGaleri } from "../galeri/korsel-galeri";
import { LatarGaleri } from "../galeri/latar-galeri";
import { JudulBagian } from "./judul-bagian";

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
      className="relative isolate mt-24 scroll-mt-20 overflow-hidden py-16 text-white lg:mt-28 lg:py-20"
    >
      <LatarGaleri />

      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8">
        <JudulBagian
          gelap
          label="Galeri & foto kegiatan"
          judul="Potret kerja menjaga irigasi Temanggung"
          deskripsi="Dokumentasi kegiatan Bidang Sumber Daya Air bersama petani dan masyarakat di lapangan."
          idJudul="judul-galeri"
          className="min-w-0 max-w-none"
        />
        {/* Satu tombol utuh: seluruh kapsul (teks dan panah) berubah saat
            disorot, bukan panahnya saja (permintaan user 28 November 2026). */}
        <Link
          href={TAUTAN_GALERI}
          className="jt-muncul group inline-flex shrink-0 items-center gap-3 self-start rounded-full py-1.5 pl-5 pr-1.5 font-semibold text-[#ffd27a] ring-1 ring-[#ffd27a]/45 transition-colors duration-200 hover:bg-[#ffd27a] hover:text-jt-malam hover:ring-[#ffd27a] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ffd27a]/50 lg:self-end"
        >
          Lihat semua
          <span className="grid size-9 place-items-center rounded-full bg-[#ffd27a]/15 transition-colors duration-200 group-hover:bg-jt-malam group-hover:text-[#ffd27a]">
            <ArrowRight
              className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
              aria-hidden
            />
          </span>
        </Link>
      </div>

      <KorselGaleri
        album={ALBUM_GALERI.slice(0, JUMLAH_DI_BERANDA)}
        jumlahSemua={ALBUM_GALERI.length}
        className="mt-8 lg:mt-10"
      />
    </section>
  );
}
