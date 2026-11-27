import type { Metadata } from "next";

import { AjakanMatur } from "@/components/publik/beranda/ajakan-matur";
import { AksesCepat } from "@/components/publik/beranda/akses-cepat";
import { GaleriKegiatan } from "@/components/publik/beranda/galeri-kegiatan";
import { HeroBeranda, type SlideHero } from "@/components/publik/beranda/hero";
import { InformasiPublik } from "@/components/publik/beranda/informasi-publik";
import { KenaliBangunan } from "@/components/publik/beranda/kenali-bangunan";
import { PenilaianIksi } from "@/components/publik/beranda/penilaian-iksi";
import { PetaSebaran } from "@/components/publik/beranda/peta-sebaran";
import { StatistikBerandaBagian } from "@/components/publik/beranda/statistik";
import { Tentang } from "@/components/publik/beranda/tentang";
import { OMBAK_HERO_KE_IKSI, OmbakAir } from "@/components/publik/ombak-air";
import { ambilStatistikBeranda, ambilTitikSebaran } from "@/lib/data/beranda";
import { KATALOG_INDIKATOR } from "@/lib/iksi/catalog";

export const metadata: Metadata = {
  title: { absolute: "jagaTeman · Jaringan Irigasi Kabupaten Temanggung" },
  description:
    "Portal informasi jaringan irigasi Kabupaten Temanggung: peta bangunan irigasi, dokumen O & P, peraturan, dan penilaian kinerja sistem irigasi (IKSI).",
};

/** Angka dan peta dibangun ulang paling sering sekali per jam. */
export const revalidate = 3600;

/** Indikator yang benar-benar diisi petugas (daun katalog), bukan node induknya. */
const JUMLAH_INDIKATOR = KATALOG_INDIKATOR.filter((n) => n.agregasi === "leaf").length;

export default async function Beranda() {
  const [statistik, titik] = await Promise.all([ambilStatistikBeranda(), ambilTitikSebaran()]);
  const fmt = new Intl.NumberFormat("id-ID");

  /*
   * Hero sederhana bergaya situs DSDA: kalimat pendek + judul besar di atas
   * foto. Foto dari berkas user: slide 1 `carousel_coba.jpg`, slide 2
   * `carousel slide 2.png`, slide 3 `carousel 3.jpeg`, slide 4
   * `carousel 4.jpg`. Semuanya dipotong rasio 1,6 supaya subjeknya (petani,
   * rumah tani, ujung saluran) berada di sisi kanan yang bening, jauh dari
   * judul; `posisi` menjaga subjek itu tetap terlihat di layar ponsel. Slide
   * tanpa `latar` memakai gradien biru jagaTeman.
   */
  const slide: SlideHero[] = [
    {
      id: "aliran",
      label: "Air untuk Kehidupan",
      judul: "Menjaga setiap aliran air sampai ke petak sawah",
      latar: { src: "/img/jagateman/hero/aliran-bambu.jpg", posisi: "60% 45%" },
    },
    {
      id: "sawah",
      label: "Hijau Sawah Temanggung",
      judul: "Irigasi yang terawat untuk panen yang berkelanjutan",
      latar: { src: "/img/jagateman/hero/petani-tanam-padi.jpg", posisi: "70% 55%" },
    },
    {
      id: "peta",
      label: statistik ? `Satu Peta, ${fmt.format(statistik.jumlahDi)} Daerah Irigasi` : "Satu Peta Jaringan Irigasi",
      judul: "Mengenal jaringan irigasi dari hulu sampai hilir",
      latar: { src: "/img/jagateman/hero/sungai-hulu-hilir.jpg", posisi: "60% 50%" },
    },
    {
      id: "kinerja",
      label: "Kinerja yang Terukur",
      judul: "Setiap daerah irigasi dinilai agar air terbagi adil",
      latar: { src: "/img/jagateman/hero/saluran-gunung.jpg", posisi: "62% 50%" },
    },
  ];

  return (
    <>
      {/* Ombak hero berakhir di hijau sangat muda, warna tepi atas section
          IKSI, jadi gradasi hijaunya mulai tepat di bawah garis ombak.
          -bottom-px: lapis terakhir menutup sampai baris piksel terakhir hero,
          jadi sambungannya tidak bergaris. */}
      <HeroBeranda
        slide={slide}
        ombak={<OmbakAir lapis={OMBAK_HERO_KE_IKSI} className="absolute inset-x-0 -bottom-px h-32 sm:h-40 lg:h-48" />}
      />
      <PenilaianIksi jumlahIndikator={JUMLAH_INDIKATOR} />
      <AksesCepat />
      {statistik && <StatistikBerandaBagian statistik={statistik} />}
      <PetaSebaran titik={titik} />
      <KenaliBangunan />
      <GaleriKegiatan />
      <Tentang jumlahUpt={statistik?.jumlahUpt ?? null} />
      <InformasiPublik />
      <AjakanMatur />
    </>
  );
}
