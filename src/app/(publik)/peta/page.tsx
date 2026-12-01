import type { Metadata } from "next";
import { Suspense } from "react";

import { KepalaHalaman } from "@/components/publik/kepala-halaman";
import { KerangkaPeta, PetaDariAlamat } from "@/components/publik/peta/peta-dari-alamat";

export const metadata: Metadata = {
  title: { absolute: "Peta Interaktif · jagaTeman Kabupaten Temanggung" },
  description:
    "Peta interaktif jaringan irigasi Kabupaten Temanggung: bendung, sadap dan bagi, bangunan ukur, talang, terjunan, gorong-gorong, pelimpah, jembatan, pengaman saluran, saluran irigasi, dan batas daerah irigasi.",
};

/**
 * Halaman peta, sejak 30 November 2026 berupa halaman biasa (kepala halaman,
 * peta, footer) seperti halaman Peta Wilayah Sungai yang dirujuk user: kartu
 * peta dengan kotak cari dan pilihan "Peta | Satelit", kartu Lapisan dan
 * Legenda di sampingnya. Dulu peta memenuhi layar di bawah navbar dan footer
 * disembunyikan.
 *
 * Halaman ini STATIS (1 Desember 2026): dulu ?lapisan=, ?pilih=, dan ?cari=
 * dibaca di server supaya HTML pertama sudah benar, tetapi itu membuat /peta
 * dirender server setiap kali dibuka (0,4 sampai 1,4 detik sebelum bita
 * pertama, halaman publik lain ±0,13 detik dari CDN). Kini parameternya
 * dibaca di browser (PetaDariAlamat), dan HTML awal memuat kerangka seukuran
 * peta. Petanya sendiri memang baru bisa tampil setelah JavaScript berjalan.
 */
export default function HalamanPeta() {
  return (
    <>
      <KepalaHalaman
        judul="Peta Interaktif"
        deskripsi="Peta interaktif jaringan irigasi Kabupaten Temanggung. Klik bangunan, saluran, atau daerah irigasi untuk melihat rinciannya."
        jejak={[{ label: "Peta Irigasi" }, { label: "Peta Interaktif" }]}
        idJudul="judul-halaman-peta"
      />
      <div className="px-4 pt-8 sm:px-6 lg:px-8 lg:pt-10">
        <div className="mx-auto max-w-7xl">
          <Suspense fallback={<KerangkaPeta />}>
            <PetaDariAlamat />
          </Suspense>
        </div>
      </div>
    </>
  );
}
