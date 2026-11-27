import type { Metadata } from "next";
import Link from "next/link";

import { ChevronRight } from "lucide-react";

import { DaftarGaleri } from "@/components/publik/galeri/daftar-galeri";
import { LatarGaleri } from "@/components/publik/galeri/latar-galeri";
import { TAUTAN_BERANDA } from "@/lib/publik/tautan";

export const metadata: Metadata = {
  title: { absolute: "Galeri Kegiatan · jagaTeman Kabupaten Temanggung" },
  description:
    "Foto kegiatan pengelolaan irigasi Bidang Sumber Daya Air, Dinas PUPR Kabupaten Temanggung: Sidang Komisi Irigasi, pemeliharaan saluran, pemantauan, survei, dan penilaian kinerja irigasi.",
};

/**
 * Halaman "Lihat semua" galeri kegiatan.
 *
 * Kepalanya pita biru malam yang ringkas, cukup judul dan jejak halaman
 * (28 November 2026, rujukan user: kepala halaman Agenda Kegiatan situs DSDA
 * Jakarta; versi pertama yang setinggi hero dinilai "terlalu lebar"). Navbar
 * transparan di atasnya (HALAMAN_HERO_GELAP di navbar.tsx). Kalimat
 * penjelasnya di bawah kepala, tepat di atas tombol saring, seperti halaman
 * galeri portal Pemda DIY.
 *
 * Album dibuka dalam modal lewat ?album=<slug>, dan alamat itulah yang
 * dibagikan.
 */
export default function HalamanGaleri() {
  return (
    <>
      <section
        aria-labelledby="judul-halaman-galeri"
        className="relative isolate overflow-hidden px-4 pb-14 pt-32 text-center text-white sm:px-6 lg:pb-16 lg:pt-36"
      >
        <LatarGaleri kepalaHalaman />

        <h1
          id="judul-halaman-galeri"
          className="jt-naik text-4xl font-extrabold leading-tight tracking-[-0.02em] sm:text-5xl lg:text-6xl"
        >
          Galeri kegiatan
        </h1>
        <nav aria-label="Jejak halaman" className="jt-naik mt-4" style={{ animationDelay: "80ms" }}>
          <ol className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm font-semibold text-white/80 sm:text-base">
            <li>
              <Link
                href={TAUTAN_BERANDA}
                className="rounded transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd27a]"
              >
                Beranda
              </Link>
            </li>
            <li className="flex items-center gap-2">
              <ChevronRight className="size-4 text-[#ffd27a]" aria-hidden />
              Informasi Publik
            </li>
            <li className="flex items-center gap-2">
              <ChevronRight className="size-4 text-[#ffd27a]" aria-hidden />
              <span aria-current="page" className="text-white">
                Galeri kegiatan
              </span>
            </li>
          </ol>
        </nav>
      </section>

      <section aria-labelledby="judul-daftar-galeri" className="px-4 pt-10 sm:px-6 lg:px-8 lg:pt-12">
        <div className="mx-auto max-w-7xl">
          <h2 id="judul-daftar-galeri" className="sr-only">
            Daftar kegiatan
          </h2>
          <p className="max-w-3xl text-base leading-relaxed text-jt-kabut sm:text-lg">
            Dokumentasi kegiatan Bidang Sumber Daya Air, Dinas PUPR Kabupaten Temanggung, bersama petani dan masyarakat
            dalam menjaga jaringan irigasi.
          </p>
          <div className="mt-8">
            <DaftarGaleri />
          </div>
        </div>
      </section>
    </>
  );
}
