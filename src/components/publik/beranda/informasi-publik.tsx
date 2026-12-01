import Image from "next/image";

import { ChevronRight } from "lucide-react";

import { DOKUMEN_OP, DOKUMEN_PERATURAN } from "@/lib/publik/tautan";

// Static import: alamatnya berisi hash isi berkas, jadi kalau logonya diganti
// tidak tertahan cache pengoptimal gambar (gotcha 47 PROGRESS.md).
import logoPupr from "../../../../public/img/logo-pupr.png";

import { JudulBagian } from "./judul-bagian";

/**
 * Kartu datar bergaris luar. Keputusan user 29 November 2026 setelah mencoba
 * bayangan luar lalu kartu cekung ("kok kayak aneh yaa. yaudah datar aja deh
 * kayak awal tadi, tapi dengan garis luar"). Tanpa bayangan dan kartu tidak
 * bergerak; saat disorot muncul garis kuning emas di sisi dalam tepi kartu dan
 * panahnya bergeser.
 *
 * Kuningnya kuning logo PUPR (#ffcd00), yang memang berpasangan dengan biru;
 * `jt-padi` (#ffb524) dinilai user "aneh" karena condong ke oranye.
 *
 * Garis tepi dan garis sorot adalah SATU garis di sisi dalam tepi kartu
 * (inset-ring): saat disorot ia menebal dan berganti warna. Dulu garis tepi
 * (ring, di luar) dan garis kuning (di dalam) terpisah sehingga tampak dobel
 * (keluhan user). Di sisi dalam pula garis kuning di kartu biru menempel pada
 * biru, bukan pada latar putih.
 *
 * Ponsel (1 Desember 2026, user: kartu "gede trus panjang"): kartu mendatar,
 * logo di kiri dan tulisan rata kiri di kanannya, jadi tingginya kira-kira
 * separuh kartu tegak. Mulai sm kartu kembali tegak dan rata tengah seperti
 * semula.
 */
const KARTU =
  "jt-muncul group relative isolate flex items-start gap-4 overflow-hidden rounded-3xl p-5 text-left inset-ring-1 inset-ring-jt-malam/15 transition-shadow duration-300 hover:inset-ring-2 hover:inset-ring-[#ffcd00] sm:flex-col sm:items-center sm:gap-0 sm:p-10 sm:text-center";

/**
 * Kotak putih tempat logo (di tengah atas kartu, atau di kiri kartu di
 * ponsel). Di kartu biru kotak ini wajib: tepi biru tua logo PUPR menyatu
 * dengan latar biru kartu. Kartu putih memakai kotak yang sama supaya kedua
 * kartu seragam.
 */
const BINGKAI_LOGO = "grid size-16 shrink-0 place-items-center rounded-2xl bg-white ring-1 sm:size-28 sm:rounded-3xl";

/** Judul sampai tautan. flex-1 + deskripsi flex-1: tautan kedua kartu sejajar di dasar kartu. */
const ISI = "flex min-w-0 flex-1 flex-col items-start sm:items-center";

/**
 * Informasi publik: dua dokumen di Google Drive Dinas. Kartu "Peta di Google
 * Maps" (tiga Google My Maps situs lama) dihapus 29 November 2026 atas
 * permintaan user, karena isinya sudah ada di peta /peta.
 *
 * Hari yang sama ikon kedua kartu diganti logo di tengah (permintaan user):
 * logo PUPR untuk O & P, lambang Kabupaten Temanggung untuk peraturan.
 * Kepanjangan O & P ditulis di bawah judulnya karena orang awam belum tentu
 * tahu singkatan itu; kartu peraturan diberi baris yang sama supaya sejajar.
 */
export function InformasiPublik() {
  return (
    // Jarak atas 16 px lebih besar dari bagian lain: kartu melayang di bawah
    // logo bagian Tentang menjorok 32 px keluar dari kolomnya.
    <section id="informasi" aria-labelledby="judul-informasi" className="scroll-mt-20 px-4 pt-20 sm:px-6 sm:pt-24 lg:px-8 lg:pt-28">
      <div className="mx-auto max-w-7xl">
        <JudulBagian
          label="Informasi Publik"
          judul="Dokumen yang Bisa Dibuka Siapa Saja"
          deskripsi="Dokumen operasi dan pemeliharaan serta peraturan irigasi Kabupaten Temanggung."
          idJudul="judul-informasi"
          // Sedikit lebih lebar dari bawaan (max-w-2xl) supaya kata "saja" tidak turun sendirian.
          className="max-w-3xl"
        />

        <div className="mt-10 grid gap-3 sm:gap-5 md:grid-cols-2">
          <a
            href={DOKUMEN_OP}
            target="_blank"
            rel="noopener noreferrer"
            className={`${KARTU} bg-linear-to-br from-jt-kobalt to-jt-malam text-white`}
          >
            <div aria-hidden className="jt-kontur absolute inset-0 -z-10 opacity-10" />
            <span className={`${BINGKAI_LOGO} shadow-[0_20px_40px_-18px_rgba(0,0,0,0.55)] ring-white/40`}>
              <Image src={logoPupr} alt="" data-a11y-tetap className="h-11 w-auto sm:h-20" />
            </span>
            <div className={ISI}>
              <h3 className="text-lg font-bold sm:mt-6 sm:text-2xl">O & P Irigasi</h3>
              <p className="mt-0.5 text-sm font-semibold text-jt-padi sm:mt-1 sm:text-base">Operasi dan Pemeliharaan</p>
              <p className="mt-2 max-w-md flex-1 text-sm/relaxed text-white/75 sm:mt-3 sm:text-base">
                Dokumen tentang cara air irigasi diatur dan dibagi (operasi), serta cara saluran dan bangunannya dirawat
                (pemeliharaan).
              </p>
              <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold sm:mt-6 sm:text-base">
                Buka di Google Drive
                <ChevronRight
                  className="size-4 transition-transform group-hover:translate-x-1"
                  aria-hidden
                />
              </span>
            </div>
            <span className="sr-only"> (membuka tab baru)</span>
          </a>

          <a
            href={DOKUMEN_PERATURAN}
            target="_blank"
            rel="noopener noreferrer"
            className={`${KARTU} bg-white`}
          >
            <span className={`${BINGKAI_LOGO} shadow-[0_20px_40px_-24px_rgba(10,31,92,0.45)] ring-jt-garis`}>
              {/* Lambang lebih tinggi dari logo PUPR karena bentuknya ramping (320x487). */}
              <Image
                src="/img/lambang-temanggung.png"
                alt=""
                width={320}
                height={487}
                data-a11y-tetap
                className="h-12 w-auto sm:h-21"
              />
            </span>
            <div className={ISI}>
              <h3 className="text-lg font-bold text-jt-tinta sm:mt-6 sm:text-2xl">Peraturan Irigasi</h3>
              <p className="mt-0.5 text-sm font-semibold text-jt-kobalt sm:mt-1 sm:text-base">Dasar Hukum</p>
              <p className="mt-2 max-w-md flex-1 text-sm/relaxed text-jt-kabut sm:mt-3 sm:text-base">
                Kumpulan peraturan dan regulasi yang menjadi acuan pengelolaan irigasi.
              </p>
              <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-jt-kobalt sm:mt-6 sm:text-base">
                Buka di Google Drive
                <ChevronRight
                  className="size-4 transition-transform group-hover:translate-x-1"
                  aria-hidden
                />
              </span>
            </div>
            <span className="sr-only"> (membuka tab baru)</span>
          </a>
        </div>
      </div>
    </section>
  );
}
