import Link from "next/link";

import { ChevronRight } from "lucide-react";

import { TAUTAN_BERANDA } from "@/lib/publik/tautan";

import { LatarOrnamen } from "./latar-ornamen";

export interface JejakHalaman {
  label: string;
  /** Kosong untuk grup menu yang tidak punya halaman sendiri (mis. "Layanan"). */
  href?: string;
}

/**
 * Kepala halaman publik selain beranda (/galeri, /iksi): pita biru malam yang
 * ringkas, sekitar 320 px termasuk navbar, berisi judul dan jejak halaman,
 * dengan ornamen kuda lumping dan keris yang samar di latarnya.
 *
 * Rujukan user (28 November 2026): kepala halaman Agenda Kegiatan situs DSDA
 * Jakarta; versi pertama yang setinggi hero dinilai "terlalu lebar". Navbar
 * transparan di atas pita ini, jadi alamat halamannya wajib masuk
 * HALAMAN_HERO_GELAP di navbar.tsx.
 *
 * `jejak` = jejak sesudah "Beranda"; butir terakhir adalah halaman ini.
 * `deskripsi` (opsional, mis. /peta): satu kalimat di bawah judul.
 */
export function KepalaHalaman({
  judul,
  deskripsi,
  jejak,
  idJudul = "judul-halaman",
}: {
  judul: string;
  deskripsi?: string;
  jejak: JejakHalaman[];
  idJudul?: string;
}) {
  return (
    <section
      aria-labelledby={idJudul}
      className="relative isolate overflow-hidden px-4 pb-14 pt-32 text-center text-white sm:px-6 lg:pb-16 lg:pt-36"
    >
      <LatarOrnamen kepalaHalaman />

      <h1 id={idJudul} className="jt-naik text-4xl font-extrabold leading-tight tracking-[-0.02em] sm:text-5xl lg:text-6xl">
        {judul}
      </h1>
      {deskripsi && (
        <p className="jt-naik mx-auto mt-4 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg" style={{ animationDelay: "60ms" }}>
          {deskripsi}
        </p>
      )}
      <nav aria-label="Jejak halaman" className={deskripsi ? "jt-naik mt-5" : "jt-naik mt-4"} style={{ animationDelay: "80ms" }}>
        <ol className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm font-semibold text-white/80 sm:text-base">
          <li>
            <Link href={TAUTAN_BERANDA} className={KELAS_TAUTAN}>
              Beranda
            </Link>
          </li>
          {jejak.map((j, i) => {
            const terakhir = i === jejak.length - 1;
            return (
              <li key={j.label} className="flex items-center gap-2">
                <ChevronRight className="size-4 text-[#ffd27a]" aria-hidden />
                {terakhir ? (
                  <span aria-current="page" className="text-white">
                    {j.label}
                  </span>
                ) : j.href ? (
                  <Link href={j.href} className={KELAS_TAUTAN}>
                    {j.label}
                  </Link>
                ) : (
                  j.label
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </section>
  );
}

const KELAS_TAUTAN =
  "rounded transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd27a]";
