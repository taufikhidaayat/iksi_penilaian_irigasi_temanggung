import Image from "next/image";
import Link from "next/link";

import { ChevronRight, MapPinned } from "lucide-react";

import { hitungPerKelompok, type TitikSebaran } from "@/lib/data/beranda";
import { BANGUNAN, TAUTAN_PETA } from "@/lib/publik/bangunan";
import { KELOMPOK_PETA, ukuranSvgSebaran } from "@/lib/publik/svg-sebaran";

import { JudulBagian } from "./judul-bagian";

/**
 * Peta sebaran titik bangunan irigasi. Gambarnya SVG terpisah
 * (`/sebaran.svg`); bagian ini hanya menyusun keterangan, jumlah
 * per kelompok, dan tautan ke peta per jenis.
 */
export function PetaSebaran({ titik }: { titik: TitikSebaran[] | null }) {
  const fmt = new Intl.NumberFormat("id-ID");
  const ada = titik && titik.length > 0;
  const jumlah = ada ? hitungPerKelompok(titik) : null;
  const ukuran = ukuranSvgSebaran(titik ?? []);

  return (
    <section id="peta" aria-labelledby="judul-peta" className="scroll-mt-20 px-4 pt-24 sm:px-6 lg:px-8">
      <div className="relative isolate mx-auto max-w-7xl overflow-hidden rounded-4xl bg-jt-malam px-6 py-12 text-white sm:px-10 lg:px-14 lg:py-16">
        <div aria-hidden className="jt-kontur absolute inset-0 -z-10 opacity-[0.07]" />
        <div aria-hidden className="absolute -right-32 -top-32 -z-10 size-112 rounded-full bg-jt-kobalt/35 blur-3xl" />

        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <JudulBagian
              gelap
              label="Peta jaringan irigasi"
              judul="Sebaran bangunan irigasi di Temanggung"
              deskripsi="Setiap titik adalah satu bangunan dari register aset, digambar menurut koordinatnya."
              idJudul="judul-peta"
            />

            {jumlah && (
              <ul className="mt-8 divide-y divide-white/10 rounded-2xl bg-white/5 px-5 ring-1 ring-white/10">
                {KELOMPOK_PETA.map((k) => (
                  <li key={k.kunci} className="flex items-center gap-3 py-3.5">
                    <span
                      aria-hidden
                      className="size-3 shrink-0 rounded-full ring-2 ring-jt-malam"
                      style={{ backgroundColor: k.warna }}
                    />
                    <span>
                      <span className="block font-semibold">{k.label}</span>
                      {k.kunci === "pelengkap" && <span className="block text-xs text-white/55">{k.isi}</span>}
                    </span>
                    <span className="ml-auto text-sm tabular-nums text-white/75">{fmt.format(jumlah[k.kunci])} titik</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs leading-relaxed text-white/50">
              Bangunan yang belum berkoordinat belum tampil di peta.
            </p>

            <Link
              href={TAUTAN_PETA}
              className="group mt-8 inline-flex items-center gap-2 rounded-full bg-jt-padi px-6 py-3.5 font-bold text-jt-malam shadow-[0_14px_30px_-12px_rgba(255,181,36,0.7)] transition-all hover:-translate-y-0.5 hover:bg-[#ffc24d]"
            >
              <MapPinned className="size-5" aria-hidden />
              Buka peta interaktif
              <ChevronRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>

            <div className="mt-8">
              <p className="text-sm font-semibold text-white/80">Atau langsung ke satu jenis bangunan</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {BANGUNAN.map((b) => (
                  <li key={b.kunci}>
                    <Link
                      href={b.peta}
                      className="inline-flex items-center rounded-full bg-white/10 px-3.5 py-2 text-sm font-semibold ring-1 ring-white/15 transition-colors hover:bg-white/20"
                    >
                      {b.nama}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <figure className="jt-muncul lg:col-span-7">
            <div className="rounded-3xl bg-white/3 p-2 ring-1 ring-white/10 sm:p-4">
              {ada ? (
                <Image
                  src="/sebaran.svg"
                  alt={`Peta sebaran ${fmt.format(titik.length)} bangunan irigasi di Kabupaten Temanggung, diwarnai per kelompok bangunan.`}
                  width={ukuran.lebar}
                  height={ukuran.tinggi}
                  unoptimized
                  className="h-auto w-full"
                />
              ) : (
                <div className="grid aspect-square place-items-center text-center text-sm text-white/60">
                  Peta sebaran belum dapat dimuat.
                </div>
              )}
            </div>
            <figcaption className="mt-3 text-center text-xs text-white/50">
              Sumber: register aset jagaTeman, koordinat dari berkas GIS Dinas.
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
