import { ArrowUpRight, FolderOpen, MapPinned, Scale } from "lucide-react";

import { DOKUMEN_OP, DOKUMEN_PERATURAN, PETA_GOOGLE } from "@/lib/publik/tautan";

import { JudulBagian } from "./judul-bagian";

export function InformasiPublik() {
  return (
    <section id="informasi" aria-labelledby="judul-informasi" className="scroll-mt-20 px-4 pt-28 sm:px-6 lg:px-8 lg:pt-32">
      <div className="mx-auto max-w-7xl">
        <JudulBagian
          label="Informasi publik"
          judul="Dokumen dan peta yang bisa dibuka siapa saja"
          deskripsi="Dokumen operasi dan pemeliharaan, peraturan irigasi, dan peta daerah irigasi di Google Maps."
          idJudul="judul-informasi"
        />

        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          <a
            href={DOKUMEN_OP}
            target="_blank"
            rel="noopener noreferrer"
            className="jt-muncul group relative isolate flex min-h-64 flex-col overflow-hidden rounded-3xl bg-linear-to-br from-jt-kobalt to-jt-malam p-8 text-white shadow-[0_30px_60px_-30px_rgba(30,80,230,0.6)]"
          >
            <div aria-hidden className="jt-kontur absolute inset-0 -z-10 opacity-10" />
            <FolderOpen className="size-10 text-jt-padi" aria-hidden />
            <h3 className="mt-6 text-2xl font-bold">O & P irigasi</h3>
            <p className="mt-2 flex-1 text-white/75">Dokumen operasi dan pemeliharaan jaringan irigasi Kabupaten Temanggung.</p>
            <span className="mt-6 inline-flex items-center gap-1.5 font-semibold">
              Buka di Google Drive
              <ArrowUpRight
                className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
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
              <ArrowUpRight
                className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden
              />
            </span>
            <span className="sr-only"> (membuka tab baru)</span>
          </a>

          <div className="jt-muncul flex flex-col rounded-3xl bg-jt-salju p-8 ring-1 ring-jt-garis">
            <span className="grid size-14 place-items-center rounded-2xl bg-white text-jt-kobalt ring-1 ring-jt-garis">
              <MapPinned className="size-7" aria-hidden />
            </span>
            <h3 className="mt-6 text-2xl font-bold text-jt-tinta">Peta di Google Maps</h3>
            <ul className="mt-4 space-y-2">
              {PETA_GOOGLE.map((p) => (
                <li key={p.href}>
                  <a
                    href={p.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 ring-1 ring-jt-garis transition-colors hover:ring-jt-kobalt/40"
                  >
                    <span>
                      <span className="block font-semibold text-jt-tinta group-hover:text-jt-kobalt">{p.label}</span>
                      <span className="block text-xs text-jt-kabut">{p.deskripsi}</span>
                    </span>
                    <ArrowUpRight className="size-4 shrink-0 text-jt-kabut group-hover:text-jt-kobalt" aria-hidden />
                    <span className="sr-only"> (membuka tab baru)</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
