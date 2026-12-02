import Image from "next/image";
import Link from "next/link";

import { ChevronRight } from "lucide-react";

import { BANGUNAN } from "@/lib/publik/bangunan";
import { cn } from "@/lib/utils";

import { JudulBagian } from "./judul-bagian";

/**
 * Jumlah dan "Lihat di Peta" baru tampak saat kartu disorot kursor atau
 * tautannya difokus keyboard (user, 2 Desember 2026: supaya kartu tidak
 * ramai). Polanya sama dengan pil kartu Data Aset Draf (kartu-jenis.tsx):
 * - opacity, bukan hidden: ruangnya tetap dipesan, jadi tinggi kartu tidak
 *   melonjak saat kursor lewat;
 * - hanya di perangkat yang bisa menyorot (`[@media(hover:hover)]`); di ponsel
 *   dan tablet sentuh keduanya tetap tampil, sebab hover tidak pernah terjadi
 *   di sana;
 * - `group-focus-within`: pengguna keyboard ikut melihatnya saat tautan
 *   difokus.
 * Tautannya sengaja tanpa geser (translate): tautan itu membentangkan
 * `::after` ke seluruh kartu, dan translate menjadikan tautan containing
 * block, jadi area kliknya menyusut ke teksnya saja.
 */
const MUNCUL_SAAT_SOROT = "[@media(hover:hover)]:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100";

/**
 * Kartu sepuluh jenis bangunan: ilustrasi, fungsi, jumlah di berkas GIS
 * terbaru, dan tautan ke peta dengan hanya lapisan itu yang tampil.
 *
 * Sejak 29 November 2026 inilah bagian pertama di bawah hero (permintaan
 * user). `diBawahHero`: margin negatif menarik judulnya naik ke bagian putih
 * ombak hero, supaya jarak dari ombak ke judul tidak terlalu renggang; kelas
 * `relative` membuat section ini digambar di atas hero (yang juga relative),
 * jadi judulnya tidak tertutup ombak.
 *
 * Angkanya (30 November 2026, user: jarak antarbagian "terlalu lebar"):
 * lapis putih ombak hero padat mulai 109/200 tinggi wadahnya, yaitu 58, 73,
 * dan 87 px di atas dasar hero (wadah 128/160/192 px). Kapsul lencana mulai
 * 32, 44, dan 48 px di atas dasar hero, jadi puncak medali (12 px di atas
 * kapsul) tetap 14 sampai 27 px di bawah lembah ombak terdalam.
 */
export function KenaliBangunan({ diBawahHero = false }: { diBawahHero?: boolean }) {
  const fmt = new Intl.NumberFormat("id-ID");

  return (
    <section
      id="bangunan"
      aria-labelledby="judul-bangunan"
      className={cn(
        "relative scroll-mt-20 px-4 sm:px-6 lg:px-8",
        diBawahHero ? "-mt-10 pt-2 sm:-mt-14 sm:pt-3 lg:pt-2" : "pt-16 sm:pt-20 lg:pt-24",
      )}
    >
      <div className="mx-auto max-w-7xl">
        <JudulBagian
          tengah
          label="Kenali Bangunan Irigasi"
          judul="Bangunan yang Mengantar Air sampai ke Sawah"
          deskripsi="Dari bendung di sungai sampai pintu sadap di petak sawah, tiap bangunan punya tugasnya sendiri."
          idJudul="judul-bangunan"
        />

        {/* Ponsel (1 Desember 2026, user: kartu satu kolom "gede trus panjang"):
            dua kolom kartu ringkas, ilustrasi 4 : 3 selebar kartu, nama lalu
            jumlah bertumpuk, fungsi tetap utuh dengan huruf lebih kecil. Mulai
            sm semua ukuran kembali seperti semula, jadi tablet dan desktop
            tidak berubah. */}
        <ul className="mt-12 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {BANGUNAN.map((b, i) => (
            <li
              key={b.kunci}
              // Sepuluh kartu di tiga kolom menyisakan satu kartu di baris terakhir: letakkan di tengah.
              className={cn("jt-muncul", i === BANGUNAN.length - 1 && BANGUNAN.length % 3 === 1 && "lg:col-start-2")}
            >
              <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-jt-garis transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(10,31,92,0.4)] hover:ring-jt-kobalt/25 sm:rounded-3xl">
                {/* Ilustrasi 4 : 3 yang sudah memenuhi kanvasnya sendiri, jadi cukup sedikit ruang tepi. */}
                <div className="relative aspect-4/3 bg-[radial-gradient(75%_85%_at_50%_100%,#f3f7ff_0%,#fafbfe_60%,#ffffff_100%)] sm:aspect-auto sm:h-64">
                  <Image
                    src={b.gambar.src}
                    alt={`Ilustrasi ${b.nama.toLowerCase()}`}
                    fill
                    sizes="(min-width: 1024px) 30vw, 45vw"
                    className="object-contain p-1 transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-3.5 pt-2 sm:p-6 sm:pt-3">
                  <div className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                    <h3 className="text-[0.95rem]/snug font-bold text-jt-tinta sm:text-xl">{b.nama}</h3>
                    <span
                      className={cn(
                        "shrink-0 rounded-full bg-jt-embun px-2 py-0.5 text-[0.7rem] font-bold text-jt-kobalt transition-opacity duration-300 sm:px-3 sm:py-1 sm:text-xs",
                        MUNCUL_SAAT_SOROT,
                      )}
                    >
                      {fmt.format(b.jumlah)} {b.satuan}
                    </span>
                  </div>
                  <p className="mt-2 flex-1 text-[0.8rem] leading-relaxed text-jt-kabut sm:mt-3 sm:text-sm">{b.fungsi}</p>
                  {/* Seluruh kartu bisa diklik lewat tautan yang dibentangkan (after:inset-0). */}
                  <Link
                    href={b.peta}
                    className={cn(
                      "mt-3 inline-flex items-center gap-1 self-start text-[0.8rem] font-semibold text-jt-kobalt transition-[color,opacity] duration-300 after:absolute after:inset-0 after:rounded-2xl hover:text-jt-kobalt-tua sm:mt-5 sm:gap-1.5 sm:text-sm sm:after:rounded-3xl",
                      MUNCUL_SAAT_SOROT,
                    )}
                  >
                    Lihat di Peta
                    <span className="sr-only"> {b.nama.toLowerCase()}</span>
                    <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-1 sm:size-4" aria-hidden />
                  </Link>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
