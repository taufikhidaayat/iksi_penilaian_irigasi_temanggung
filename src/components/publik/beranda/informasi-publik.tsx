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
 */
const KARTU =
  "jt-muncul group relative isolate flex flex-col items-center overflow-hidden rounded-3xl p-8 text-center inset-ring-1 inset-ring-jt-malam/15 transition-shadow duration-300 hover:inset-ring-2 hover:inset-ring-[#ffcd00] sm:p-10";

/**
 * Kotak putih di tengah atas kartu, tempat logo. Di kartu biru kotak ini wajib:
 * tepi biru tua logo PUPR menyatu dengan latar biru kartu. Kartu putih memakai
 * kotak yang sama supaya kedua kartu seragam.
 */
const BINGKAI_LOGO = "grid size-24 place-items-center rounded-3xl bg-white ring-1 sm:size-28";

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

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <a
            href={DOKUMEN_OP}
            target="_blank"
            rel="noopener noreferrer"
            className={`${KARTU} bg-linear-to-br from-jt-kobalt to-jt-malam text-white`}
          >
            <div aria-hidden className="jt-kontur absolute inset-0 -z-10 opacity-10" />
            <span className={`${BINGKAI_LOGO} shadow-[0_20px_40px_-18px_rgba(0,0,0,0.55)] ring-white/40`}>
              <Image src={logoPupr} alt="" data-a11y-tetap className="h-16 w-auto sm:h-20" />
            </span>
            <h3 className="mt-6 text-2xl font-bold">O & P Irigasi</h3>
            <p className="mt-1 font-semibold text-jt-padi">Operasi dan Pemeliharaan</p>
            <p className="mt-3 max-w-md flex-1 text-white/75">
              Dokumen tentang cara air irigasi diatur dan dibagi (operasi), serta cara saluran dan bangunannya dirawat
              (pemeliharaan).
            </p>
            <span className="mt-6 inline-flex items-center gap-1.5 font-semibold">
              Buka di Google Drive
              <ChevronRight
                className="size-4 transition-transform group-hover:translate-x-1"
                aria-hidden
              />
            </span>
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
                className="h-18 w-auto sm:h-21"
              />
            </span>
            <h3 className="mt-6 text-2xl font-bold text-jt-tinta">Peraturan Irigasi</h3>
            <p className="mt-1 font-semibold text-jt-kobalt">Dasar Hukum</p>
            <p className="mt-3 max-w-md flex-1 text-jt-kabut">
              Kumpulan peraturan dan regulasi yang menjadi acuan pengelolaan irigasi.
            </p>
            <span className="mt-6 inline-flex items-center gap-1.5 font-semibold text-jt-kobalt">
              Buka di Google Drive
              <ChevronRight
                className="size-4 transition-transform group-hover:translate-x-1"
                aria-hidden
              />
            </span>
            <span className="sr-only"> (membuka tab baru)</span>
          </a>
        </div>
      </div>
    </section>
  );
}
