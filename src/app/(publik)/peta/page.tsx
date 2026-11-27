import type { Metadata } from "next";

import { PetaInteraktif } from "@/components/publik/peta/peta-interaktif";

export const metadata: Metadata = {
  title: { absolute: "Peta Irigasi · jagaTeman Kabupaten Temanggung" },
  description:
    "Peta interaktif jaringan irigasi Kabupaten Temanggung: bendung, sadap dan bagi, bangunan ukur, talang, terjunan, gorong-gorong, pelimpah, jembatan, pengaman saluran, saluran irigasi, dan batas daerah irigasi.",
};

const satu = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

/**
 * Halaman peta. Peta memenuhi layar di bawah navbar (navbar `fixed`, 5rem)
 * dan footer disembunyikan lewat `[data-halaman-peta]` di globals.css.
 * Parameter ?lapisan=, ?pilih=, dan ?cari= (dari kotak cari navbar) dibaca
 * di server supaya daftar lapisan dan kotak cari sudah benar sejak HTML
 * pertama, tanpa berkedip.
 */
export default async function HalamanPeta({ searchParams }: PageProps<"/peta">) {
  const sp = await searchParams;
  return (
    <div data-halaman-peta className="h-dvh pt-20">
      <PetaInteraktif lapisanAwal={satu(sp.lapisan)} pilihAwal={satu(sp.pilih)} cariAwal={satu(sp.cari)} />
    </div>
  );
}
