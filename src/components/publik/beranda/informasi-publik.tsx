import { ChevronRight, FolderOpen, Scale } from "lucide-react";

import { DOKUMEN_OP, DOKUMEN_PERATURAN } from "@/lib/publik/tautan";

import { JudulBagian } from "./judul-bagian";

/**
 * Informasi publik: dua dokumen di Google Drive Dinas. Kartu "Peta di Google
 * Maps" (tiga Google My Maps situs lama) dihapus 29 November 2026 atas
 * permintaan user, karena isinya sudah ada di peta /peta.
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
            className="jt-muncul group relative isolate flex min-h-64 flex-col overflow-hidden rounded-3xl bg-linear-to-br from-jt-kobalt to-jt-malam p-8 text-white shadow-[0_30px_60px_-30px_rgba(30,80,230,0.6)]"
          >
            <div aria-hidden className="jt-kontur absolute inset-0 -z-10 opacity-10" />
            {/* Kotak ikon seukuran kartu Peraturan (size-14), jadi judul kedua kartu sejajar. */}
            <span className="grid size-14 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/20">
              <FolderOpen className="size-7 text-jt-padi" aria-hidden />
            </span>
            <h3 className="mt-6 text-2xl font-bold">O & P irigasi</h3>
            <p className="mt-2 flex-1 text-white/75">Dokumen operasi dan pemeliharaan jaringan irigasi Kabupaten Temanggung.</p>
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
            className="jt-muncul group flex min-h-64 flex-col rounded-3xl bg-white p-8 ring-1 ring-jt-garis transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(10,31,92,0.4)]"
          >
            <span className="grid size-14 place-items-center rounded-2xl bg-jt-embun text-jt-kobalt">
              <Scale className="size-7" aria-hidden />
            </span>
            <h3 className="mt-6 text-2xl font-bold text-jt-tinta">Peraturan irigasi</h3>
            <p className="mt-2 flex-1 text-jt-kabut">Kumpulan peraturan dan regulasi yang menjadi acuan pengelolaan irigasi.</p>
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
