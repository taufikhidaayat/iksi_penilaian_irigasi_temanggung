import type { Metadata } from "next";
import Image from "next/image";

import { SaklarTema } from "@/components/ui/tema";

import { FormMasuk } from "./form-masuk";
import { PanelMerek } from "./panel-merek";

export const metadata: Metadata = { title: "Masuk" };

const TAHUN = new Date().getFullYear();

/**
 * Halaman Masuk Penilaian IKSI (desain ulang 2 Desember 2026, rujukan user: halaman
 * masuk SITABA Kementerian PU). Panel biru melengkung berilustrasi di kiri
 * (PanelMerek), form di kanan dengan Tugu Jam Temanggung bergaris samar di
 * belakangnya, pengganti garis kontur pada rujukan (permintaan user). Ponsel
 * dan tablet: panel menjadi pita di atas form.
 *
 * Yang dijaga uji e2e (e2e/login.spec.ts dan spesifikasi lain yang masuk
 * lewat form ini): input `#username` dan `#sandi`, label persis "Username",
 * satu-satunya tombol bernama persis "Masuk", dan galat di `form [role="alert"]`.
 */
export default async function HalamanMasuk({ searchParams }: PageProps<"/masuk">) {
  const { lanjut } = await searchParams;

  return (
    <main className="relative isolate flex min-h-dvh flex-col bg-white lg:flex-row dark:bg-slate-950">
      <PanelMerek />

      <div className="relative flex flex-1 flex-col overflow-hidden">
        <TuguLatar />

        {/* Jarak vertikal dijaga supaya seluruh isi muat tanpa menggulir di
            laptop 1280 x 720 dan 1366 x 768. */}
        <div className="relative flex flex-1 items-center justify-center px-6 pt-8 pb-10 sm:px-10 lg:px-14 lg:py-10 xl:pr-[7vw]">
          <div className="w-full max-w-[26.5rem]">
            <BlokLogo />

            {/* Tanpa nama "SIKSI" (user, 2 Desember 2026): huruf S-nya berarti
                "Sistem", padahal IKSI sendiri sudah memuat kata itu. Namanya
                cukup Penilaian IKSI, kepanjangannya di baris bawah. Ponsel
                36 px supaya tetap satu baris di layar 360 px. */}
            <h1 className="mt-8 text-[2.25rem]/none font-extrabold tracking-[-0.02em] text-[#14234f] sm:mt-10 sm:text-[2.75rem]/none lg:mt-7 dark:text-white">
              Penilaian IKSI
            </h1>
            <p className="mt-2.5 text-[0.95rem] font-semibold text-jt-kobalt dark:text-brand-300">
              Indeks Kinerja Sistem Irigasi
            </p>
            <p className="mt-3 text-base leading-relaxed text-slate-500 dark:text-slate-400">
              Selamat datang kembali! Silakan masuk ke akun Anda.
            </p>

            <div className="mt-7">
              <FormMasuk lanjut={typeof lanjut === "string" ? lanjut : undefined} />
            </div>
          </div>
        </div>

        {/* slate-500, bukan slate-400: abu-abu yang lebih muda cuma 2,6 : 1 di
            latar putih, di bawah batas WCAG 4,5 : 1 untuk huruf kecil. */}
        <footer className="relative space-y-1.5 px-6 pb-6 text-center text-xs text-slate-500 dark:text-slate-400">
          {/* Di layar lebar kredit ini ada di pojok kiri bawah panel biru. */}
          <p className="flex items-center justify-center gap-2 font-medium text-slate-600 lg:hidden dark:text-slate-300">
            <span aria-hidden className="h-0.5 w-5 rounded-full bg-jt-emas" />
            Sudiyono, S.T.
          </p>
          <p>© {TAHUN} Dinas Pekerjaan Umum dan Penataan Ruang Kabupaten Temanggung</p>
        </footer>
      </div>

      <SaklarTema className="absolute top-4 right-4 z-10 sm:top-5 sm:right-6" />
    </main>
  );
}

/**
 * Lambang Kabupaten Temanggung dan logo PU berdampingan dengan nama dinas,
 * di posisi logo PU bertagline pada rujukan.
 */
function BlokLogo() {
  return (
    <div className="flex items-center gap-3.5">
      <Image
        src="/img/lambang-temanggung.png"
        alt="Lambang Kabupaten Temanggung"
        // Sesuai ukuran tampil (tinggi 48 px), supaya yang diunduh berkas kecil.
        width={32}
        height={48}
        loading="eager"
        className="h-12 w-auto"
      />
      <Image
        src="/img/logo-pupr.png"
        alt=""
        width={40}
        height={40}
        loading="eager"
        className="size-10 rounded-[3px]"
      />
      <span aria-hidden className="h-10 w-px bg-slate-200 dark:bg-white/15" />
      <p className="leading-tight">
        <span className="block text-sm font-extrabold tracking-[0.06em] text-brand-900 uppercase dark:text-white">
          Dinas PUPR
        </span>
        <span className="mt-0.5 block text-[0.7rem] font-semibold tracking-[0.12em] text-slate-500 uppercase dark:text-slate-400">
          Kabupaten Temanggung
        </span>
      </p>
    </div>
  );
}

/**
 * Tugu Jam Temanggung bergaris samar di pojok kanan bawah, pengganti garis
 * kontur pada rujukan. Gambarnya (public/img/masuk/tugu-garis.webp, dari
 * `npm run gambar:masuk`) dipakai sebagai mask, jadi warnanya diatur di sini
 * dan ikut tema.
 *
 * Sengaja terpotong tepi kanan layar (user, 2 Desember 2026: "agak kekanan
 * lagi ... biar ga mengganggu form", separuh tugu pun boleh). Digeser dengan
 * translate selebar persentase dirinya, jadi letaknya ikut ukuran tugu: 34%
 * (batang dan jam utuh, alasnya terpotong) bila kolom kanan cukup lebar, 50%
 * (tinggal separuh kiri) di layar 1024 sampai 1279 px, dan 56% di ponsel,
 * tempat form hampir selebar layar. Diukur 390 sampai 1920 px: tepi kiri jam
 * tugu selalu di kanan form.
 */
function TuguLatar() {
  return (
    <div
      aria-hidden
      className={
        "pointer-events-none absolute right-0 bottom-0 aspect-[664/796] h-88 translate-x-[56%] bg-brand-900 opacity-[0.08] " +
        "sm:h-128 sm:translate-x-[34%] lg:h-[80%] lg:max-h-232 lg:translate-x-1/2 xl:h-[86%] xl:translate-x-[34%] " +
        "dark:bg-white dark:opacity-[0.05]"
      }
      style={{
        maskImage: "url(/img/masuk/tugu-garis.webp)",
        WebkitMaskImage: "url(/img/masuk/tugu-garis.webp)",
        maskSize: "contain",
        WebkitMaskSize: "contain",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskPosition: "bottom center",
        WebkitMaskPosition: "bottom center",
      }}
    />
  );
}
