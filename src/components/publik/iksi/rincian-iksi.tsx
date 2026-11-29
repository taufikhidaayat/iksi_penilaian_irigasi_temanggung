import Link from "next/link";

import { BadgeCheck, ChevronRight, ClipboardCheck, FileSpreadsheet, Send } from "lucide-react";

import { KATALOG_INDIKATOR } from "@/lib/iksi/catalog";
import { INFO_KATEGORI_IKSI } from "@/lib/iksi/scoring";
import type { KategoriIksi } from "@/lib/iksi/types";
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

/** Label komponen di katalog ditulis kapital semua; tampilkan dengan huruf kalimat. */
function hurufKalimat(label: string): string {
  const kecil = label
    .toLowerCase()
    .replace(/\bop\b/g, "OP")
    .replace(/\bp3a\b/g, "P3A");
  return kecil.charAt(0).toUpperCase() + kecil.slice(1);
}

/** Komponen IKSI tingkat pertama (I sampai VI) beserta bobotnya, langsung dari katalog. */
export const KOMPONEN_IKSI = KATALOG_INDIKATOR.filter((n) => n.level === 1).map((n) => ({
  kode: n.kode,
  label: hurufKalimat(n.label),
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
 * Latar pita rincian: hijau daun (#22b573, palet jagaTeman) yang menebal dari
 * atas ke bawah. Tepi atasnya hijau sangat muda (WARNA_ATAS_IKSI), tipis di
 * sekitar judul, hijau sedang di deretan kartu langkah, pekat mulai kartu
 * bobot, dan sedikit lebih tua di kaki pita yang berakhir tegas.
 *
 * Titik henti bagian atas memakai rem, bukan persen: tinggi judul hampir sama
 * di semua ukuran layar, dan rem ikut membesar bersama judul saat ukuran teks
 * dinaikkan lewat menu Aksesibilitas.
 */
export const GRADASI_IKSI = `linear-gradient(180deg, ${WARNA_ATAS_IKSI} 0, #d9f2e6 9rem, #b8e8d1 17rem, #7cd2aa 25rem, #3fbf84 50%, #22b573 70%, #1aa065 100%)`;

const ALUR = [
  {
    ikon: ClipboardCheck,
    judul: "UPT Regional menilai",
    isi: `UPT Regional mengisi ${JUMLAH_INDIKATOR_IKSI} indikator untuk setiap daerah irigasi di wilayahnya.`,
  },
  { ikon: Send, judul: "Penilaian diajukan", isi: "Penilaian yang sudah lengkap dikirim untuk diperiksa." },
  {
    ikon: BadgeCheck,
    judul: "Administrator memverifikasi",
    isi: "Penilaian disetujui, atau dikembalikan ke UPT Regional untuk direvisi.",
  },
  {
    ikon: FileSpreadsheet,
    judul: "Direkap dan diekspor",
    isi: "Rekap kabupaten tersusun otomatis dan siap diunduh sebagai berkas Excel.",
  },
];

/** Empat langkah penilaian, kartu putih bernomor besar samar di pojoknya. */
export function AlurIksi({ className }: { className?: string }) {
  return (
    <ol className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5", className)}>
      {ALUR.map((a, i) => (
        <li
          key={a.judul}
          className="jt-muncul relative overflow-hidden rounded-3xl bg-white p-6 text-jt-tinta shadow-[0_24px_50px_-30px_rgba(10,70,45,0.5)] ring-1 ring-jt-garis/70"
        >
          <span aria-hidden className="absolute -right-1 -top-3 text-7xl font-extrabold leading-none text-jt-embun/70">
            {String(i + 1).padStart(2, "0")}
          </span>
          <span className="relative grid size-12 place-items-center rounded-2xl bg-jt-embun text-jt-kobalt">
            <a.ikon className="size-6" aria-hidden />
          </span>
          <h3 className="relative mt-5 text-lg font-bold">
            <span className="sr-only">Langkah {i + 1}: </span>
            {a.judul}
          </h3>
          <p className="relative mt-2 text-sm leading-relaxed text-jt-kabut">{a.isi}</p>
        </li>
      ))}
    </ol>
  );
}

/**
 * Kartu bobot komponen (daftar batang terhadap 100%) dan kategori kinerja,
 * ditutup tombol "Mulai menilai" ke aplikasi.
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
          <h3 className="text-lg font-bold">Bobot komponen IKSI</h3>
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
        <h3 className="text-lg font-bold">Kategori kinerja</h3>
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

        <div className="mt-8 lg:mt-auto lg:pt-8">
          <TombolMasukIksi />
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
      Mulai menilai
      <ChevronRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
    </Link>
  );
}
