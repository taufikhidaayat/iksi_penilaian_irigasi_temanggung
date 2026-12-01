import Link from "next/link";

import { BadgeCheck, ChevronRight, ClipboardCheck, FileSpreadsheet, Send } from "lucide-react";

import { KATALOG_INDIKATOR } from "@/lib/iksi/catalog";
import { INFO_KATEGORI_IKSI } from "@/lib/iksi/scoring";
import type { KategoriIksi } from "@/lib/iksi/types";
import { judulKata } from "@/lib/publik/huruf";
import { TAUTAN_MASUK_IKSI } from "@/lib/publik/tautan";
import { cn } from "@/lib/utils";

import { WARNA_ATAS_IKSI } from "../ombak-air";

/*
 * Rincian Penilaian IKSI untuk situs publik: alur, bobot komponen, dan
 * kategori kinerja. Dulu satu section besar tepat di bawah hero beranda;
 * sejak 29 November 2026 pindah ke halaman /iksi, dan beranda hanya memuat
 * sorotannya (SorotanIksi). Semua angka dibaca dari katalog penilaian, jadi
 * selalu sama dengan aplikasi IKSI.
 */

/** Indikator yang benar-benar diisi saat menilai (daun katalog), bukan node induknya. */
export const JUMLAH_INDIKATOR_IKSI = KATALOG_INDIKATOR.filter((n) => n.agregasi === "leaf").length;

/**
 * Label komponen di katalog ditulis kapital semua ("SARANA PENUNJANG OP");
 * tampilkan berhuruf kapital di awal kata seperti judul lain situs publik
 * ("Sarana Penunjang OP"), singkatan tetap kapital.
 */
function hurufJudul(label: string): string {
  const kecil = label
    .toLowerCase()
    .replace(/\bop\b/g, "OP")
    .replace(/\bp3a\b/g, "P3A");
  return judulKata(kecil);
}

/** Komponen IKSI tingkat pertama (I sampai VI) beserta bobotnya, langsung dari katalog. */
export const KOMPONEN_IKSI = KATALOG_INDIKATOR.filter((n) => n.level === 1).map((n) => ({
  kode: n.kode,
  label: hurufJudul(n.label),
  bobot: n.bobotAda,
}));

/**
 * Kategori kinerja dari yang terbaik. Rentang ditulis ulang tanpa tanda
 * pisah; ambangnya sama dengan `kategoriIksi()`. Warnanya warna kategori
 * aplikasi IKSI (token kat-*), dan selalu tampil bersama labelnya.
 */
export const KATEGORI_IKSI: { kunci: KategoriIksi; rentang: string; warna: string }[] = [
  { kunci: "SANGAT_BAIK", rentang: "80 sampai 100", warna: "bg-kat-sb" },
  { kunci: "BAIK", rentang: "70 sampai 79", warna: "bg-kat-b" },
  { kunci: "KURANG", rentang: "55 sampai 69", warna: "bg-kat-k" },
  { kunci: "JELEK", rentang: "di bawah 55", warna: "bg-kat-j" },
];

export const labelKategoriIksi = (kunci: KategoriIksi) => INFO_KATEGORI_IKSI[kunci].singkat;

/**
 * Ilustrasi penilaian IKSI buatan sendiri (29 November 2026, user minta
 * vektor khusus pengganti gambar bangunan ukur): papan penilaian raksasa
 * berisi pengukur empat warna kategori IKSI dan daftar periksa, penilai
 * mencatat, saluran dengan pintu air, di atas latar gumpalan kuning dan biru
 * muda. Dibuat `scripts/ilustrasi-bangunan.mjs penilaian-iksi` dengan gaya
 * isometrik yang sama dengan ilustrasi bangunan. Dipakai sorotan IKSI di
 * beranda dan pengantar halaman /iksi.
 */
export const ILUSTRASI_IKSI = { src: "/img/jagateman/ilustrasi/penilaian-iksi.svg", width: 480, height: 360 };

/**
 * Latar pita rincian: hijau daun (#22b573, palet jagaTeman) yang menebal ke
 * tengah lalu menipis lagi. Tepi atasnya hijau sangat muda (WARNA_ATAS_IKSI),
 * tipis di sekitar judul, hijau sedang di deretan kartu langkah, paling pekat
 * di belakang kartu bobot, lalu kembali muda di kaki pita. Kedua tepinya
 * dipudarkan TOPENG_PITA_IKSI; karena kakinya sudah muda, pudaran bawah
 * sehalus pudaran atas (versi kaki hijau tua yang dipudarkan ke putih, dan
 * versi yang menyambung ke footer, sama-sama terasa aneh bagi user).
 *
 * Titik henti bagian atas memakai rem, bukan persen: tinggi judul hampir sama
 * di semua ukuran layar, dan rem ikut membesar bersama judul saat ukuran teks
 * dinaikkan lewat menu Aksesibilitas.
 */
export const GRADASI_IKSI = `linear-gradient(180deg, ${WARNA_ATAS_IKSI} 0, #d9f2e6 9rem, #b8e8d1 17rem, #7cd2aa 25rem, #3fbf84 46%, #22b573 60%, #3fbf84 74%, #92d9b8 87%, #dff3e9 100%)`;

/** Lengkung smoothstep: landai di awal dan akhir, jadi ujung pudaran tidak tampak sebagai garis. */
const halus = (t: number) => t * t * (3 - 2 * t);
const LANGKAH_PUDAR = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1];
const PUDAR_ATAS_REM = 12;
const PUDAR_BAWAH_REM = 12;

/**
 * Topeng latar pita rincian: dari tembus pandang menjadi penuh sepanjang
 * 12rem di tepi atas, lalu kembali tembus pandang sepanjang 12rem di tepi
 * bawah. Pita hijau jadi muncul dan hilang perlahan dari latar putih halaman,
 * tanpa garis batas (permintaan user, 29 November 2026: dulu tepi atasnya
 * terpotong lurus dan kakinya langsung bertemu putih).
 */
export const TOPENG_PITA_IKSI = `linear-gradient(to bottom, ${[
  ...LANGKAH_PUDAR.map((t) => `rgb(0 0 0 / ${halus(t).toFixed(3)}) ${+(t * PUDAR_ATAS_REM).toFixed(2)}rem`),
  ...LANGKAH_PUDAR.map(
    (t) => `rgb(0 0 0 / ${halus(1 - t).toFixed(3)}) calc(100% - ${+((1 - t) * PUDAR_BAWAH_REM).toFixed(2)}rem)`,
  ),
].join(", ")})`;

const ALUR = [
  {
    ikon: ClipboardCheck,
    judul: "UPT Regional Menilai",
    isi: `UPT Regional mengisi ${JUMLAH_INDIKATOR_IKSI} indikator untuk setiap daerah irigasi di wilayahnya.`,
  },
  { ikon: Send, judul: "Penilaian Diajukan", isi: "Penilaian yang sudah lengkap dikirim untuk diperiksa." },
  {
    ikon: BadgeCheck,
    judul: "Administrator Memverifikasi",
    isi: "Penilaian disetujui, atau dikembalikan ke UPT Regional untuk direvisi.",
  },
  {
    ikon: FileSpreadsheet,
    judul: "Direkap dan Diekspor",
    isi: "Rekap kabupaten tersusun otomatis dan siap diunduh sebagai berkas Excel.",
  },
];

/**
 * Empat langkah penilaian, kartu putih bernomor besar samar di pojoknya.
 * Ponsel: kisi 2 x 2 berukuran ringkas (dulu empat kartu besar bertumpuk);
 * mulai sm ukurannya kembali seperti semula.
 */
export function AlurIksi({ className }: { className?: string }) {
  return (
    <ol className={cn("grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5", className)}>
      {ALUR.map((a, i) => (
        <li
          key={a.judul}
          className="jt-muncul relative overflow-hidden rounded-2xl bg-white p-4 text-jt-tinta shadow-[0_24px_50px_-30px_rgba(10,70,45,0.5)] ring-1 ring-jt-garis/70 sm:rounded-3xl sm:p-6"
        >
          <span
            aria-hidden
            className="absolute -right-1 -top-2 text-5xl font-extrabold leading-none text-jt-embun/70 sm:-top-3 sm:text-7xl"
          >
            {String(i + 1).padStart(2, "0")}
          </span>
          <span className="relative grid size-10 place-items-center rounded-xl bg-jt-embun text-jt-kobalt sm:size-12 sm:rounded-2xl">
            <a.ikon className="size-5 sm:size-6" aria-hidden />
          </span>
          <h3 className="relative mt-3.5 text-[0.95rem]/snug font-bold sm:mt-5 sm:text-lg">
            <span className="sr-only">Langkah {i + 1}: </span>
            {a.judul}
          </h3>
          <p className="relative mt-1.5 text-[0.8rem] leading-relaxed text-jt-kabut sm:mt-2 sm:text-sm">{a.isi}</p>
        </li>
      ))}
    </ol>
  );
}

/**
 * Kartu bobot komponen (daftar batang terhadap 100%) dan kategori kinerja,
 * ditutup ajakan (CTA) "Mulai menilai" ke aplikasi.
 */
export function BobotKategoriIksi({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "jt-muncul grid overflow-hidden rounded-3xl bg-white text-jt-tinta shadow-[0_30px_70px_-35px_rgba(10,70,45,0.6)] ring-1 ring-jt-garis/70 lg:grid-cols-12",
        className,
      )}
    >
      <div className="p-6 sm:p-8 lg:col-span-7">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-lg font-bold">Bobot Komponen IKSI</h3>
          <span className="text-sm text-jt-kabut">Total 100%</span>
        </div>
        {/* Satu warna, urut sesuai nomor komponen (I sampai VI), dengan jalur
            latar warna lebih muda: lebar batang = bagian dari 100%. */}
        <ul className="mt-6 space-y-4">
          {KOMPONEN_IKSI.map((k) => (
            <li key={k.kode}>
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <span className="font-semibold">
                  <span className="mr-2 inline-block w-6 text-jt-kabut">{k.kode}</span>
                  {k.label}
                </span>
                <span className="font-bold tabular-nums">{k.bobot}%</span>
              </div>
              <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-jt-embun">
                <div className="h-full rounded-full bg-jt-kobalt" style={{ width: `${k.bobot}%` }} />
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-xs text-jt-kabut">Sumber bobot dan kategori: Permen PUPR Nomor 12/PRT/M/2015.</p>
      </div>

      <div className="flex flex-col border-t border-jt-garis bg-jt-salju p-6 sm:p-8 lg:col-span-5 lg:border-l lg:border-t-0">
        <h3 className="text-lg font-bold">Kategori Kinerja</h3>
        <ul className="mt-5 grid grid-cols-2 gap-3">
          {KATEGORI_IKSI.map((k) => (
            <li key={k.kunci} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-jt-garis">
              <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", k.warna)} />
              <span>
                <span className="block text-sm font-semibold">{labelKategoriIksi(k.kunci)}</span>
                <span className="block text-xs text-jt-kabut">Nilai {k.rentang}</span>
              </span>
            </li>
          ))}
        </ul>

        {/* Ajakan Mulai menilai: satu-satunya jalan ke aplikasi di /iksi sejak
            kartu "Aplikasi Penilaian IKSI" di samping pengantar dihapus (user,
            29 November 2026: "button bawahnya kasih cta"). Judul dan
            keterangannya pindahan dari kartu itu. */}
        <div className="mt-8 border-t border-jt-garis pt-6 lg:mt-auto">
          <div className="flex items-start gap-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-jt-embun text-jt-kobalt">
              <ClipboardCheck className="size-5.5" aria-hidden />
            </span>
            <div>
              <h3 className="text-lg font-bold">Aplikasi Penilaian IKSI</h3>
              <p className="mt-1 text-sm leading-relaxed text-jt-kabut">
                UPT Regional mengisi penilaian dan Administrator memeriksanya langsung di jagaTeman.
              </p>
            </div>
          </div>
          <TombolMasukIksi className="mt-5" />
          <p className="mt-3 text-center text-sm text-jt-kabut">Perlu akun UPT Regional atau Administrator.</p>
        </div>
      </div>
    </div>
  );
}

/**
 * Tombol "Mulai menilai": membuka aplikasi Penilaian IKSI. Yang belum masuk
 * diarahkan ke halaman Masuk lebih dulu. Dulu berlabel "Masuk ke Penilaian
 * IKSI"; user minta tanpa kata masuk/petugas (29 November 2026).
 */
export function TombolMasukIksi({ className }: { className?: string }) {
  return (
    <Link
      href={TAUTAN_MASUK_IKSI}
      className={cn(
        "group flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-jt-kobalt px-7 py-3.5 font-bold text-white shadow-[0_14px_30px_-12px_rgba(30,80,230,0.7)] transition-all hover:-translate-y-0.5 hover:bg-jt-kobalt-tua",
        className,
      )}
    >
      Mulai Menilai
      <ChevronRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
    </Link>
  );
}
