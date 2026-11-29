import Image from "next/image";

import { ChevronRight } from "lucide-react";

import { DOKUMEN_OP, DOKUMEN_PERATURAN } from "@/lib/publik/tautan";

// Static import: alamatnya berisi hash isi berkas, jadi kalau logonya diganti
// tidak tertahan cache pengoptimal gambar (gotcha 47 PROGRESS.md).
import logoPupr from "../../../../public/img/logo-pupr.png";

import { JudulBagian } from "./judul-bagian";

/**
 * Kartu "cekung" (permintaan user: "bukan menonjol tapi malah memiliki kesan
 * kedalaman"). Tidak ada bayangan luar: bayangan dalam di tepi atas dan garis
 * terang tipis di tepi bawah membuat kartu tampak masuk ke halaman. Kotak logo
 * di dalamnya justru terangkat, jadi ada dua lapis kedalaman.
 *
 * Saat disorot (atau difokus keyboard), kartu tidak bergerak: cekungannya
 * sedikit lebih dalam, cahaya lembut turun dari atas, dan kotak logo naik.
 */
const KARTU =
  "jt-muncul group relative isolate flex flex-col items-center overflow-hidden rounded-3xl p-8 text-center ring-1 transition-shadow duration-500 ease-out sm:p-10";

/** Cahaya dari atas yang muncul saat kartu disorot (warnanya diisi per kartu). */
const CAHAYA =
  "pointer-events-none absolute inset-x-0 top-0 -z-10 h-3/4 opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100";

/**
 * Kotak putih tempat logo. Di kartu biru kotak ini wajib: tepi biru tua logo
 * PUPR menyatu dengan latar biru kartu. Kartu putih memakai kotak yang sama
 * supaya kedua kartu seragam.
 */
const BINGKAI_LOGO =
  "grid size-24 place-items-center rounded-3xl bg-white ring-1 transition-[translate,box-shadow] duration-500 ease-out motion-safe:group-hover:-translate-y-1.5 motion-safe:group-focus-visible:-translate-y-1.5 sm:size-28";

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
    <section id="informasi" aria-labelledby="judul-informasi" className="scroll-mt-20 px-4 pt-28 sm:px-6 lg:px-8 lg:pt-32">
      <div className="mx-auto max-w-7xl">
        <JudulBagian
          label="Informasi publik"
          judul="Dokumen yang bisa dibuka siapa saja"
          deskripsi="Dokumen operasi dan pemeliharaan serta peraturan irigasi Kabupaten Temanggung."
          idJudul="judul-informasi"
          // Sedikit lebih lebar dari bawaan (max-w-2xl) supaya kata "saja" tidak turun sendirian.
          className="max-w-3xl"
        />

        <div className="mt-12 grid gap-5 md:grid-cols-2">
          <a
            href={DOKUMEN_OP}
            target="_blank"
            rel="noopener noreferrer"
            className={`${KARTU} bg-linear-to-br from-jt-kobalt to-jt-malam text-white shadow-[inset_0_3px_10px_rgba(6,19,59,0.5),inset_0_28px_56px_-28px_rgba(6,19,59,0.75),inset_0_-1px_0_rgba(255,255,255,0.12)] ring-jt-malam/30 hover:shadow-[inset_0_4px_14px_rgba(6,19,59,0.6),inset_0_40px_72px_-28px_rgba(6,19,59,0.85),inset_0_-1px_0_rgba(255,255,255,0.14)]`}
          >
            <div aria-hidden className="jt-kontur absolute inset-0 -z-10 opacity-10" />
            <span
              aria-hidden
              className={`${CAHAYA} bg-[radial-gradient(55%_70%_at_50%_0%,rgba(255,255,255,0.16),transparent)]`}
            />
            <span
              className={`${BINGKAI_LOGO} shadow-[0_20px_40px_-18px_rgba(0,0,0,0.55)] ring-white/40 group-hover:shadow-[0_30px_50px_-20px_rgba(0,0,0,0.6)]`}
            >
              <Image src={logoPupr} alt="" data-a11y-tetap className="h-16 w-auto sm:h-20" />
            </span>
            <h3 className="mt-6 text-2xl font-bold">O & P irigasi</h3>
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
            className={`${KARTU} bg-linear-to-b from-[#eef2f9] to-jt-salju shadow-[inset_0_2px_6px_rgba(10,31,92,0.07),inset_0_24px_48px_-28px_rgba(10,31,92,0.2),inset_0_-1px_0_#fff] ring-jt-malam/8 hover:shadow-[inset_0_3px_8px_rgba(10,31,92,0.09),inset_0_36px_64px_-28px_rgba(10,31,92,0.26),inset_0_-1px_0_#fff]`}
          >
            <span
              aria-hidden
              className={`${CAHAYA} bg-[radial-gradient(55%_70%_at_50%_0%,rgba(255,255,255,0.95),transparent)]`}
            />
            <span
              className={`${BINGKAI_LOGO} shadow-[0_20px_40px_-24px_rgba(10,31,92,0.45)] ring-jt-garis group-hover:shadow-[0_30px_50px_-24px_rgba(10,31,92,0.5)]`}
            >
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
            <h3 className="mt-6 text-2xl font-bold text-jt-tinta">Peraturan irigasi</h3>
            <p className="mt-1 font-semibold text-jt-kobalt">Dasar hukum</p>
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
