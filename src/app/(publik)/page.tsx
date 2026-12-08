import type { Metadata } from "next";

import { AjakanMatur } from "@/components/publik/beranda/ajakan-matur";
import { GaleriKegiatan } from "@/components/publik/beranda/galeri-kegiatan";
import { HeroBeranda, type SlideHero } from "@/components/publik/beranda/hero";
import { InformasiPublik } from "@/components/publik/beranda/informasi-publik";
import { KenaliBangunan } from "@/components/publik/beranda/kenali-bangunan";
import { PetaBeranda } from "@/components/publik/beranda/peta-beranda";
import { SorotanIksi } from "@/components/publik/beranda/sorotan-iksi";
import { StatistikBerandaBagian } from "@/components/publik/beranda/statistik";
import { StatistikPengunjung } from "@/components/publik/beranda/statistik-pengunjung";
import { Tentang } from "@/components/publik/beranda/tentang";
import { OMBAK_HERO, OmbakAir } from "@/components/publik/ombak-air";
import { ambilStatistikBeranda } from "@/lib/data/beranda";

export const metadata: Metadata = {
  title: { absolute: "jagaTeman · Jaringan Irigasi Kabupaten Temanggung" },
  description:
    "Portal informasi jaringan irigasi Kabupaten Temanggung: peta bangunan irigasi, dokumen O & P, peraturan, dan penilaian kinerja sistem irigasi (IKSI).",
};

/** Angka dibangun ulang paling sering sekali per jam. */
export const revalidate = 3600;

export default async function Beranda() {
  const statistik = await ambilStatistikBeranda();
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
      judul: "Menjaga Setiap Aliran Air sampai ke Petak Sawah",
      latar: { src: "/img/jagateman/hero/aliran-bambu.jpg", posisi: "60% 45%" },
    },
    {
      id: "sawah",
      label: "Hijau Sawah Temanggung",
      judul: "Irigasi yang Terawat untuk Panen yang Berkelanjutan",
      latar: { src: "/img/jagateman/hero/petani-tanam-padi.jpg", posisi: "70% 55%" },
    },
    {
      id: "peta",
      label: statistik ? `Satu Peta, ${fmt.format(statistik.jumlahDi)} Daerah Irigasi` : "Satu Peta Jaringan Irigasi",
      judul: "Mengenal Jaringan Irigasi dari Hulu sampai Hilir",
      latar: { src: "/img/jagateman/hero/sungai-hulu-hilir.jpg", posisi: "60% 50%" },
    },
    {
      id: "kinerja",
      label: "Kinerja yang Terukur",
      judul: "Setiap Daerah Irigasi Dinilai agar Air Terbagi Adil",
      latar: { src: "/img/jagateman/hero/saluran-gunung.jpg", posisi: "62% 50%" },
    },
  ];

  return (
    <>
      {/* Urutan sejak 29 November 2026 (user: IKSI bukan bagian utama
          jagaTeman; sepuluh jenis bangunan tepat di bawah hero): bangunan,
          peta interaktif, angka, sorotan IKSI (rinciannya di /iksi), galeri,
          tentang, informasi publik, ajakan MATUR, lalu statistik pengunjung
          tepat di atas footer (8 Desember 2026).

          Ombak hero berakhir putih, warna latar bagian Kenali bangunan.
          -bottom-px: lapis terakhir menutup sampai baris piksel terakhir hero,
          jadi sambungannya tidak bergaris. */}
      <HeroBeranda
        slide={slide}
        ombak={<OmbakAir lapis={OMBAK_HERO} className="absolute inset-x-0 -bottom-px h-32 sm:h-40 lg:h-48" />}
      />
      <KenaliBangunan diBawahHero />
      <PetaBeranda />
      {statistik && <StatistikBerandaBagian statistik={statistik} />}
      <SorotanIksi />
      <GaleriKegiatan />
      <Tentang />
      <InformasiPublik />
      <AjakanMatur />
      <StatistikPengunjung />
    </>
  );
}
