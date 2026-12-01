import Image from "next/image";

import { CircleCheck } from "lucide-react";

import { LOGO } from "@/lib/publik/logo";

import { JudulBagian } from "./judul-bagian";

const LAYANAN = [
  "Peta Geospasial Jaringan Irigasi",
  "Register Aset Bangunan Irigasi",
  "Dokumen O & P dan Peraturan Irigasi",
  "Penilaian Kinerja (IKSI) Tiap Triwulan",
];

export function Tentang() {
  return (
    <section id="tentang" aria-labelledby="judul-tentang" className="scroll-mt-20 px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8 lg:pt-24">
      <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-2 lg:gap-16">
        <div className="jt-muncul relative">
          {/* Logo tegak di kartu putih (permintaan user, 29 November 2026, pengganti
              foto sawah): J vektor di atas, tulisan logo di bawahnya. Di ponsel
              kartunya pendek dan kartu melayang memakan bagian bawah, jadi logo
              dinaikkan sedikit (pb-12) supaya tidak bersentuhan. Tulisan tanpa
              pengoptimal: PNG aslinya cuma 5 KB dan tepi hurufnya tetap tajam
              (WebP lossy bisa memberi bercak di tepi warna rata). Bayangan dua
              lapis supaya kartu putih tidak menyatu dengan latar putih: lingkar
              tipis di semua sisi, lalu bayangan lebar di bawah (permintaan user). */}
          <div
            role="img"
            aria-label="Logo jagaTeman, Jaringan Irigasi Temanggung"
            className="flex aspect-4/3 flex-col items-center justify-center rounded-4xl bg-white px-8 pb-12 shadow-[0_0_40px_-8px_rgba(10,31,92,0.14),0_30px_60px_-20px_rgba(10,31,92,0.32)] ring-1 ring-jt-malam/10 sm:pb-0"
          >
            <Image src={LOGO.ikonVektor} alt="" data-a11y-tetap data-a11y-logo className="h-24 w-auto sm:h-32" />
            <Image
              src={LOGO.tulisan}
              alt=""
              unoptimized
              data-a11y-tetap
              data-a11y-logo
              className="mt-6 h-auto w-56 sm:mt-8 sm:w-80"
            />
          </div>

          {/* Kartu melayang: identitas resmi pengelola. J sudah besar di kartu
              logo, jadi di sini lambang Kabupaten. Ponsel: di tengah tepi
              bawah kartu logo (di kanan ia nyaris menempel ke tepi layar);
              mulai sm kembali menjorok di pojok kanan bawah. */}
          <div className="absolute -bottom-8 left-1/2 flex w-max -translate-x-1/2 items-center gap-3 rounded-2xl bg-white p-4 shadow-[0_24px_50px_-24px_rgba(10,31,92,0.5)] ring-1 ring-jt-garis sm:left-auto sm:-right-6 sm:w-auto sm:translate-x-0">
            <Image
              src="/img/lambang-temanggung.png"
              alt=""
              width={320}
              height={487}
              data-a11y-tetap
              className="h-11 w-auto"
            />
            <div>
              <p className="text-sm font-bold text-jt-tinta">Dinas PUPR Kabupaten Temanggung</p>
              <p className="text-xs text-jt-kabut">Bidang Sumber Daya Air</p>
            </div>
          </div>
        </div>

        <div>
          <JudulBagian label="Tentang Kami" judul="jagaTeman, Jaringan Irigasi Temanggung" idJudul="judul-tentang" />
          <div className="jt-muncul mt-6 space-y-4 text-lg leading-relaxed text-jt-kabut">
            <p>
              jagaTeman adalah portal informasi jaringan irigasi Kabupaten Temanggung yang dikelola Bidang Sumber Daya
              Air, Dinas Pekerjaan Umum dan Penataan Ruang Kabupaten Temanggung.
            </p>
            <p>
              Di sini tersedia informasi daerah irigasi, bangunan pengambilan (bendung), bangunan pembawa (saluran),
              bangunan pembuang, dan bangunan pelengkap dalam bentuk peta geospasial, beserta dokumen operasi dan
              pemeliharaan irigasi serta peraturan yang terkait.
            </p>
          </div>
          {/* Ponsel juga dua kolom, dengan ubin dan huruf sedikit lebih kecil. */}
          <ul className="mt-8 grid grid-cols-2 gap-2.5 sm:gap-3">
            {LAYANAN.map((l) => (
              <li
                key={l}
                className="jt-muncul flex items-start gap-2 rounded-2xl bg-jt-salju p-3 ring-1 ring-jt-garis sm:gap-3 sm:p-4"
              >
                <CircleCheck className="mt-0.5 size-4.5 shrink-0 text-jt-daun sm:size-5" aria-hidden />
                <span className="text-[0.8rem]/snug font-semibold text-jt-tinta sm:text-sm">{l}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
