import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";

import { ChevronRight } from "lucide-react";

import { TAUTAN_IKSI } from "@/lib/publik/tautan";
import { cn } from "@/lib/utils";

import { ILUSTRASI_IKSI as ILUSTRASI, JUMLAH_INDIKATOR_IKSI, KATEGORI_IKSI, KOMPONEN_IKSI } from "../iksi/rincian-iksi";
import { JudulBagian } from "./judul-bagian";

/*
 * Ilustrasi penilaian (ILUSTRASI_IKSI, dipakai juga di halaman /iksi): sejak
 * 2 Desember 2026 dua tokoh berompi IKSI yang berdiri penuh di kiri-tengah
 * (yang laki-laki berpapan nama Sudiyono, S.T.) dan papan IKSI di kanan atas.
 * Satu-satunya ruang lowong ada di kanan bawah, di bawah papan, jadi
 * DasborMini menumpang di sana (dulu di kiri bawah, yang kini berisi kaki
 * tokoh).
 */

/**
 * Sorotan Penilaian IKSI di beranda (29 November 2026). User: IKSI bukan
 * bagian utama jagaTeman, jadi beranda cukup memuat sekilasnya dengan tombol
 * ke halaman /iksi yang berisi alur, bobot, dan kategori lengkap. Letaknya
 * di bawah Statistik, tetapi dibuat mencolok lewat desainnya sendiri (user:
 * "walaupun dibawah tapi ttp tau user"): kartu hijau tua (warna IKSI di situs
 * ini), ilustrasi penilaian (ILUSTRASI), dan kartu dasbor mini yang
 * menumpanginya (DasborMini).
 *
 * Teks putih hanya duduk di bagian kiri gradien yang gelap (#0a4f33 sampai
 * #12804f, kontras putih minimal 4,9 : 1); bagian kanan yang lebih terang
 * hanya ditempati ilustrasi.
 *
 * `id="iksi"`: tautan lama ke /#iksi tetap mendarat di sini.
 */
export function SorotanIksi() {
  const fmt = new Intl.NumberFormat("id-ID");
  const angka = [
    { nilai: KOMPONEN_IKSI.length, label: "Komponen" },
    { nilai: JUMLAH_INDIKATOR_IKSI, label: "Indikator" },
    { nilai: KATEGORI_IKSI.length, label: "Kategori Kinerja" },
  ];

  return (
    <section id="iksi" aria-labelledby="judul-sorotan-iksi" className="scroll-mt-20 px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8 lg:pt-24">
      <div className="jt-muncul relative isolate mx-auto max-w-7xl overflow-hidden rounded-4xl bg-[linear-gradient(115deg,#0a4f33_0%,#0d6a43_42%,#12804f_72%,#169a5d_100%)] text-white shadow-[0_40px_80px_-40px_rgba(10,79,51,0.7)]">
        <div aria-hidden className="jt-kontur absolute inset-0 -z-10 opacity-10" />
        <div aria-hidden className="absolute -right-24 -top-28 -z-10 size-96 rounded-full bg-[#3fd38f]/25 blur-3xl" />
        <div aria-hidden className="absolute -bottom-32 left-1/3 -z-10 size-80 rounded-full bg-jt-azure/15 blur-3xl" />

        <div className="grid items-center gap-10 px-6 py-12 sm:px-10 lg:grid-cols-12 lg:gap-6 lg:px-14 lg:py-14">
          <div className="lg:col-span-7">
            <JudulBagian
              gelap
              label="Penilaian Kinerja (IKSI)"
              judul="Seberapa Baik Jaringan Irigasi Bekerja?"
              deskripsi="Setiap daerah irigasi dinilai UPT Regional tiap triwulan dengan Indeks Kinerja Sistem Irigasi (IKSI), mengikuti Permen PUPR Nomor 12/PRT/M/2015."
              idJudul="judul-sorotan-iksi"
              kelasDeskripsi="text-base sm:text-lg"
              className="max-w-xl"
            />

            <dl className="mt-8 grid max-w-lg grid-cols-3 gap-3">
              {angka.map((a) => (
                <div key={a.label} className="flex flex-col rounded-2xl bg-white/8 p-4 ring-1 ring-white/15">
                  <dt className="text-xs font-medium text-white/75 sm:text-sm">{a.label}</dt>
                  <dd className="order-first mb-0.5 text-3xl font-extrabold tracking-[-0.02em]">{fmt.format(a.nilai)}</dd>
                </div>
              ))}
            </dl>

            {/* Satu tombol saja (user, 29 November 2026): pengunjung dibawa ke
                halaman /iksi dulu; tombol masuk aplikasi ada di sana. Saat
                disorot tetap putih, cuma terangkat dan panahnya bergeser (user,
                30 November 2026: putih yang berubah hijau muda "kayak aneh").
                Label "Lihat", bukan "Pelajari" (user, 2 Desember 2026) dan
                bukan "Masuk": tombol ini cuma ke halaman /iksi, dan kata masuk
                sudah dibuang dari tombol aplikasi (29 November 2026). */}
            <Link
              href={TAUTAN_IKSI}
              className="group mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-bold text-[#0d6a43] shadow-[0_14px_30px_-12px_rgba(0,0,0,0.45)] transition-all hover:-translate-y-0.5 hover:shadow-[0_20px_36px_-12px_rgba(0,0,0,0.5)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ffd27a]"
            >
              Lihat Penilaian IKSI
              <ChevronRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none">
            <Image
              src={ILUSTRASI.src}
              width={ILUSTRASI.width}
              height={ILUSTRASI.height}
              alt=""
              className="w-full drop-shadow-[0_30px_40px_rgba(0,0,0,0.25)]"
            />
            {/* Menumpang di pojok kanan bawah ilustrasi, di bawah papan IKSI,
                dan melayang pelan (mati bila gerakan dikurangi). Diperkecil
                lewat scale (tidak mengubah tata letak) dari lebar tetap 18rem:
                0,42 di ponsel, 0,5 mulai sm, 0,62 mulai xl. Di layar lebar,
                lebih besar dari itu kartu menutupi kaki tokoh perempuan; di
                kiri bawah (letak lama) ia menutupi tokoh laki-laki.
                Ponsel dan tablet juga ikut menumpang (user, 8 Desember 2026:
                "kecil aja di mobile ... di kaki kanan itu tumpuk aja gapapa,
                ga harus keliatan semua orangnya"). Dulu kartunya selebar
                kolom di bawah ilustrasi dan memanjangkan sorotan. */}
            <DasborMini className="absolute -right-3 -bottom-3 z-10 w-72 origin-bottom-right scale-[0.42] motion-safe:animate-jt-melayang sm:scale-50 lg:-right-7 xl:-bottom-4 xl:scale-[0.62]" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Dasbor mini (hiasan)                                                */
/* ------------------------------------------------------------------ */

/**
 * Potongan donat hiasan, dalam persen keliling. Palet lolos pemeriksa buta
 * warna panduan visualisasi data (beda warna protan 20,9 untuk pasangan
 * terdekat).
 */
const DONAT = [
  { nilai: 44, warna: "#2563eb" },
  { nilai: 22, warna: "#f59e0b" },
  { nilai: 18, warna: "#06b6d4" },
  { nilai: 16, warna: "#dde3ee" },
];
/** Titik mulai tiap potongan (searah jarum jam dari pukul 12) = jumlah potongan sebelumnya. */
const MULAI_DONAT = DONAT.map((_, i) => DONAT.slice(0, i).reduce((n, d) => n + d.nilai, 0));
/** Celah putih antarpotongan, dalam satuan keliling (keliling = 100). */
const CELAH = 1.4;

/** Baris legenda: titik berwarna dan garis kerangka sepanjang `lebar`. */
const LEGENDA = [
  { warna: "#2563eb", lebar: "w-11/12" },
  { warna: "#f59e0b", lebar: "w-3/4" },
  { warna: "#06b6d4", lebar: "w-5/6" },
];

/**
 * Batang hijau yang naik turun. `dari`/`ke` = bagian batang yang
 * tersembunyi di bawah garis dasar (0% = penuh); `lama` dan `jeda` dibuat
 * berbeda-beda supaya gerakannya tidak serempak.
 */
const BATANG = [
  { dari: "45%", ke: "12%", lama: "2.4s", jeda: "0s" },
  { dari: "18%", ke: "52%", lama: "2.9s", jeda: "-0.6s" },
  { dari: "60%", ke: "28%", lama: "2.2s", jeda: "-1.1s" },
  { dari: "8%", ke: "40%", lama: "3.1s", jeda: "-0.3s" },
  { dari: "50%", ke: "22%", lama: "2.6s", jeda: "-1.5s" },
  { dari: "30%", ke: "4%", lama: "2.8s", jeda: "-0.9s" },
  { dari: "55%", ke: "32%", lama: "2.3s", jeda: "-1.8s" },
];

/**
 * Kartu dasbor mini, hiasan murni (rujukan user, 29 November 2026: kartu
 * berisi angka besar, donat berlegenda, dan grafik batang kecil). User minta
 * TANPA kata dan angka sungguhan ("gausah kata kata beneran"), cukup
 * kerangka (skeleton) abu-abu, dan batang hijaunya bergerak naik turun.
 * Versi sebelumnya berisi bobot komponen IKSI dari katalog.
 *
 * Karena tidak membawa informasi, seluruh kartu aria-hidden. Batang bergerak
 * lewat animasi CSS jt-batang; tanpa animasi (gerakan dikurangi atau
 * "Hentikan animasi") batangnya diam di posisi `dari` (kelas jt-batang).
 */
function DasborMini({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "w-full max-w-72 rounded-2xl bg-white p-4 shadow-[0_24px_50px_-20px_rgba(0,0,0,0.55)] ring-1 ring-black/5 sm:p-5",
        className,
      )}
    >
      {/* Kerangka label kecil dan angka utama. */}
      <span className="block h-2 w-16 rounded-full bg-jt-garis" />
      <span className="mt-2.5 block h-6 w-24 rounded-lg bg-[#cdd6e5]" />

      <div className="mt-4 flex items-center gap-4">
        <svg viewBox="0 0 42 42" className="size-16 shrink-0 -rotate-90">
          {DONAT.map((d, i) => (
            <circle
              key={d.warna}
              cx="21"
              cy="21"
              r="15.9155"
              fill="none"
              stroke={d.warna}
              strokeWidth="6.5"
              strokeDasharray={`${d.nilai - CELAH} ${100 - d.nilai + CELAH}`}
              strokeDashoffset={-MULAI_DONAT[i]}
            />
          ))}
        </svg>
        <ul className="flex-1 space-y-2.5">
          {LEGENDA.map((l) => (
            <li key={l.warna} className="flex items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: l.warna }} />
              <span className={cn("h-2 rounded-full bg-jt-garis", l.lebar)} />
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 flex h-14 items-end gap-1.5 border-b border-jt-garis">
        {BATANG.map((b, i) => (
          <div key={i} className="relative h-full flex-1 overflow-hidden">
            <div
              className="jt-batang absolute inset-0 rounded-t-sm bg-linear-to-t from-[#10b981] to-[#34d399] motion-safe:animate-jt-batang"
              style={
                {
                  "--dari": b.dari,
                  "--ke": b.ke,
                  animationDuration: b.lama,
                  animationDelay: b.jeda,
                } as CSSProperties
              }
            />
          </div>
        ))}
      </div>
    </div>
  );
}
