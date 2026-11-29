import type { Metadata } from "next";
import Link from "next/link";

import { ChevronRight, ClipboardCheck } from "lucide-react";

import { JudulBagian } from "@/components/publik/beranda/judul-bagian";
import {
  AlurIksi,
  BobotKategoriIksi,
  GRADASI_IKSI,
  JUMLAH_INDIKATOR_IKSI,
  KATEGORI_IKSI,
  KOMPONEN_IKSI,
} from "@/components/publik/iksi/rincian-iksi";
import { KepalaHalaman } from "@/components/publik/kepala-halaman";
import { TAUTAN_MASUK_IKSI } from "@/lib/publik/tautan";

export const metadata: Metadata = {
  title: { absolute: "Penilaian IKSI · jagaTeman Kabupaten Temanggung" },
  description:
    "Cara kerja Penilaian Indeks Kinerja Sistem Irigasi (IKSI) di Kabupaten Temanggung: alur penilaian, bobot enam komponen, dan kategori kinerja menurut Permen PUPR Nomor 12/PRT/M/2015.",
};

const ANGKA = [
  { nilai: KOMPONEN_IKSI.length, label: "komponen penilaian" },
  { nilai: JUMLAH_INDIKATOR_IKSI, label: "indikator tiap daerah irigasi" },
  { nilai: KATEGORI_IKSI.length, label: "kategori kinerja" },
];

/**
 * Halaman Penilaian IKSI (29 November 2026). User: IKSI bukan bagian utama
 * jagaTeman, jadi beranda cukup memuat sorotannya (SorotanIksi) dan rinciannya
 * pindah ke sini: pengantar, kartu aplikasi dengan tombol "Mulai menilai",
 * lalu pita hijau berisi alur penilaian serta bobot dan kategori kinerja (dulu
 * section tepat di bawah hero beranda).
 *
 * Tanpa kata "petugas" di halaman publik (user, 29 November 2026: "masuk
 * petugas" terasa aneh); yang menilai disebut UPT Regional, tombolnya
 * "Mulai menilai".
 *
 * Kepala halaman bersama halaman publik lain (KepalaHalaman). Rute aplikasi
 * IKSI sendiri tetap di /dasbor, /penilaian, dst. (wajib masuk); alamat
 * /iksi sengaja beda dari /penilaian supaya tidak tertukar dengan rute
 * aplikasi itu.
 */
export default function HalamanIksi() {
  const fmt = new Intl.NumberFormat("id-ID");

  return (
    <>
      <KepalaHalaman
        judul="Penilaian IKSI"
        jejak={[{ label: "Layanan" }, { label: "Penilaian IKSI" }]}
        idJudul="judul-halaman-iksi"
      />

      <section aria-labelledby="judul-apa-itu-iksi" className="px-4 pt-12 sm:px-6 lg:px-8 lg:pt-16">
        <div className="mx-auto grid max-w-7xl items-start gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <JudulBagian
              label="Indeks Kinerja Sistem Irigasi"
              judul="Apa itu IKSI?"
              idJudul="judul-apa-itu-iksi"
              className="max-w-none"
            />
            <div className="jt-muncul mt-6 space-y-4 text-lg leading-relaxed text-jt-kabut">
              <p>
                IKSI menggambarkan kondisi dan kinerja sebuah daerah irigasi dalam satu nilai 0 sampai 100. Nilainya
                disusun dari enam komponen, mulai dari prasarana fisik sampai perkumpulan petani pemakai air, mengikuti
                Permen PUPR Nomor 12/PRT/M/2015.
              </p>
              <p>
                Di Kabupaten Temanggung, penilaian diisi langsung di jagaTeman oleh UPT Regional tiap triwulan, tidak
                lagi lewat berkas Excel terpisah. Administrator memeriksa setiap penilaian sebelum masuk rekap
                kabupaten.
              </p>
            </div>
            <dl className="jt-muncul mt-8 grid grid-cols-3 gap-3 sm:gap-4">
              {ANGKA.map((a) => (
                <div key={a.label} className="flex flex-col rounded-2xl bg-jt-salju p-4 ring-1 ring-jt-garis sm:p-5">
                  <dt className="text-xs font-medium leading-snug text-jt-kabut sm:text-sm">{a.label}</dt>
                  <dd className="order-first mb-1 text-3xl font-extrabold tracking-[-0.02em] text-jt-kobalt sm:text-4xl">
                    {fmt.format(a.nilai)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <aside
            aria-labelledby="judul-aplikasi-iksi"
            className="jt-muncul relative isolate overflow-hidden rounded-3xl bg-linear-to-br from-jt-kobalt to-jt-malam p-7 text-white shadow-[0_30px_60px_-30px_rgba(30,80,230,0.6)] sm:p-8 lg:col-span-5 lg:mt-2"
          >
            <div aria-hidden className="jt-kontur absolute inset-0 -z-10 opacity-10" />
            <span className="grid size-12 place-items-center rounded-2xl bg-white/12 ring-1 ring-white/20">
              <ClipboardCheck className="size-6 text-[#ffd27a]" aria-hidden />
            </span>
            <h2 id="judul-aplikasi-iksi" className="mt-5 text-2xl font-bold">
              Aplikasi Penilaian IKSI
            </h2>
            <p className="mt-2 leading-relaxed text-white/80">
              UPT Regional mengisi penilaian dan Administrator memeriksanya langsung di jagaTeman.
            </p>
            <Link
              href={TAUTAN_MASUK_IKSI}
              className="group mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 font-bold text-jt-malam transition-all hover:-translate-y-0.5 hover:bg-jt-embun focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ffd27a]"
            >
              Mulai menilai
              <ChevronRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
            <p className="mt-3 text-center text-sm text-white/70">Perlu akun UPT Regional atau Administrator.</p>
          </aside>
        </div>
      </section>

      <section
        aria-labelledby="judul-alur-iksi"
        className="relative isolate mt-16 overflow-hidden pb-20 pt-14 sm:pb-24 lg:mt-20 lg:pb-28 lg:pt-16"
        style={{ backgroundImage: GRADASI_IKSI }}
      >
        <div aria-hidden className="absolute inset-0 -z-10">
          {/* Semburat biru di kiri bawah dan cahaya putih di kanan, supaya hijaunya tidak rata. */}
          <div className="absolute inset-0 bg-[radial-gradient(45%_30%_at_0%_82%,rgba(59,140,255,0.25),transparent_70%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(40%_25%_at_100%_58%,rgba(255,255,255,0.28),transparent_70%)]" />
          {/* Pola kontur bergaris putih, makin jelas ke bawah seiring hijaunya. */}
          <div className="jt-kontur absolute inset-0 opacity-[0.16] mask-[linear-gradient(to_bottom,transparent_20%,#000_60%)]" />
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <JudulBagian
            tengah
            label="Alur penilaian"
            judul="Dari lapangan sampai rekap kabupaten"
            deskripsi="Empat langkah yang dilalui setiap penilaian, lalu bobot komponen dan kategori yang menentukan nilainya."
            // Lebih gelap dari jt-kabut bawaan: abu-abu itu turun di bawah
            // 4,5 : 1 begitu latarnya mulai hijau.
            kelasDeskripsi="text-jt-tinta/80"
            idJudul="judul-alur-iksi"
          />
          <AlurIksi className="mt-12" />
          <BobotKategoriIksi className="mt-5" />
        </div>
      </section>
    </>
  );
}
