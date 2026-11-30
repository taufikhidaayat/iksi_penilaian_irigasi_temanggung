import type { Metadata } from "next";

import { KepalaHalaman } from "@/components/publik/kepala-halaman";
import { PetaInteraktif } from "@/components/publik/peta/peta-interaktif";

export const metadata: Metadata = {
  title: { absolute: "Peta Interaktif · jagaTeman Kabupaten Temanggung" },
  description:
    "Peta interaktif jaringan irigasi Kabupaten Temanggung: bendung, sadap dan bagi, bangunan ukur, talang, terjunan, gorong-gorong, pelimpah, jembatan, pengaman saluran, saluran irigasi, dan batas daerah irigasi.",
};

const satu = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

/**
 * Halaman peta, sejak 30 November 2026 berupa halaman biasa (kepala halaman,
 * peta, footer) seperti halaman Peta Wilayah Sungai yang dirujuk user: kartu
 * peta dengan kotak cari dan pilihan "Peta | Satelit", kartu Lapisan dan
 * Legenda di sampingnya. Dulu peta memenuhi layar di bawah navbar dan footer
 * disembunyikan.
 *
 * Parameter ?lapisan=, ?pilih=, dan ?cari= (dari kotak cari navbar) dibaca
 * di server supaya daftar lapisan dan kotak cari sudah benar sejak HTML
 * pertama, tanpa berkedip.
 */
export default async function HalamanPeta({ searchParams }: PageProps<"/peta">) {
  const sp = await searchParams;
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
          <PetaInteraktif
            varian="halaman"
            lapisanAwal={satu(sp.lapisan)}
            pilihAwal={satu(sp.pilih)}
            cariAwal={satu(sp.cari)}
          />
        </div>
      </div>
    </>
  );
}
