import type { Metadata } from "next";

import { DaftarGaleri } from "@/components/publik/galeri/daftar-galeri";
import { KepalaHalaman } from "@/components/publik/kepala-halaman";

export const metadata: Metadata = {
  title: { absolute: "Galeri Kegiatan · jagaTeman Kabupaten Temanggung" },
  description:
    "Foto kegiatan pengelolaan irigasi Bidang Sumber Daya Air, Dinas PUPR Kabupaten Temanggung: Sidang Komisi Irigasi, pemeliharaan saluran, pemantauan, survei, dan penilaian kinerja irigasi.",
};

/**
 * Halaman "Lihat semua" galeri kegiatan.
 *
 * Kepala ringkas bersama halaman publik lain (KepalaHalaman). Kalimat
 * penjelasnya di bawah kepala, tepat di atas tombol saring, seperti halaman
 * galeri portal Pemda DIY yang dirujuk user.
 *
 * Album dibuka dalam modal lewat ?album=<slug>, dan alamat itulah yang
 * dibagikan.
 */
export default function HalamanGaleri() {
  return (
    <>
      <KepalaHalaman
        judul="Galeri Kegiatan"
        jejak={[{ label: "Informasi Publik" }, { label: "Galeri Kegiatan" }]}
        idJudul="judul-halaman-galeri"
      />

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
