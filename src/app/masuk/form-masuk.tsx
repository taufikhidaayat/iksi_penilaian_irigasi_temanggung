"use client";

import { useActionState, useState } from "react";

import Link from "next/link";

import { AlertCircle, ChevronLeft, ChevronRight, Eye, EyeOff, Info, Lock, User } from "lucide-react";

import { Input, Label, Pemuat, Tombol } from "@/components/ui";

import { type StatusMasuk, masuk } from "./actions";

/** Label dan kolom isian versi halaman Masuk: lebih tinggi dan lebih bulat dari bawaan. */
const KELAS_LABEL = "mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300";
const KELAS_INPUT =
  "h-12 rounded-xl border-slate-200 pl-11 text-[0.95rem] shadow-[0_1px_2px_rgb(15_23_42/0.04)] focus:ring-4 focus:ring-brand-500/15";
const KELAS_IKON = "pointer-events-none absolute top-1/2 left-4 size-[1.1rem] -translate-y-1/2 text-slate-400";

export function FormMasuk({ lanjut }: { lanjut?: string }) {
  const [status, aksi, sedangKirim] = useActionState<StatusMasuk, FormData>(masuk, {});
  const [lihatSandi, setLihatSandi] = useState(false);

  /**
   * Username dikendalikan state supaya tidak ikut terhapus saat login gagal.
   *
   * React mengosongkan field tak terkendali setiap kali sebuah form action
   * selesai. Akibatnya salah ketik satu huruf pada kata sandi memaksa petugas
   * mengetik ulang usernamenya juga. Kata sandi sengaja dibiarkan terhapus.
   */
  const [username, setUsername] = useState("");

  return (
    <form action={aksi} className="space-y-5" noValidate>
      {lanjut ? <input type="hidden" name="lanjut" value={lanjut} /> : null}

      {/* Galat ditulis DI DALAM form, bukan sebagai toast.
          Sebelumnya satu-satunya tanda kata sandi salah adalah toast yang
          hilang sendiri dalam beberapa detik. Petugas yang sedang mengetik,
          atau yang menengok layar sesaat setelahnya, melihat form yang
          seolah-olah tidak bereaksi sama sekali saat tombol ditekan — dan
          tidak punya cara lain untuk tahu apa yang salah. */}
      {status.error ? (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm leading-relaxed text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {status.error}
        </p>
      ) : null}

      <div>
        <Label htmlFor="username" className={KELAS_LABEL}>
          Username
        </Label>
        <div className="relative">
          <User className={KELAS_IKON} aria-hidden />
          <Input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="mis. upt.ngadirejo"
            className={KELAS_INPUT}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            aria-invalid={Boolean(status.bidang?.username)}
            aria-describedby={status.bidang?.username ? "galat-username" : undefined}
            required
          />
        </div>
        {status.bidang?.username ? (
          <p id="galat-username" className="mt-1.5 text-xs text-rose-600">
            {status.bidang.username}
          </p>
        ) : null}
      </div>

      <div>
        <Label htmlFor="sandi" className={KELAS_LABEL}>
          Kata Sandi
        </Label>
        <div className="relative">
          <Lock className={KELAS_IKON} aria-hidden />
          <Input
            id="sandi"
            name="sandi"
            type={lihatSandi ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Masukkan kata sandi"
            className={`${KELAS_INPUT} pr-12`}
            aria-invalid={Boolean(status.bidang?.sandi)}
            aria-describedby={status.bidang?.sandi ? "galat-sandi" : undefined}
            required
          />
          <button
            type="button"
            onClick={() => setLihatSandi((v) => !v)}
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
            aria-label={lihatSandi ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
          >
            {lihatSandi ? <EyeOff className="size-[1.1rem]" /> : <Eye className="size-[1.1rem]" />}
          </button>
        </div>
        {status.bidang?.sandi ? (
          <p id="galat-sandi" className="mt-1.5 text-xs text-rose-600">
            {status.bidang.sandi}
          </p>
        ) : null}
      </div>

      {/* Dua tombol bertumpuk seperti rujukan. Tombol kedua rujukan ("Masuk
          dengan akun Kepegawaian") tidak punya padanan di sini, jadi tempatnya
          diisi jalan kembali ke beranda jagaTeman. Sengaja tautan, bukan
          tombol: uji e2e mencari satu-satunya tombol bernama persis "Masuk". */}
      <div className="space-y-3 pt-2">
        <Tombol
          type="submit"
          ukuran="lg"
          className={
            "h-12 w-full rounded-xl bg-brand-900 text-[0.95rem] font-semibold shadow-[0_14px_28px_-14px_rgb(30_58_138/0.85)] " +
            "hover:bg-[#172f73] active:bg-[#13275f] disabled:bg-brand-900 focus-visible:ring-4 focus-visible:ring-brand-500/30 focus-visible:outline-none " +
            "dark:bg-brand-600 dark:hover:bg-brand-500 dark:active:bg-brand-700 dark:disabled:bg-brand-600"
          }
          disabled={sedangKirim}
          aria-busy={sedangKirim}
        >
          {sedangKirim ? (
            <>
              <Pemuat /> Memproses…
            </>
          ) : (
            <>
              Masuk <ChevronRight className="size-4" aria-hidden />
            </>
          )}
        </Tombol>

        {/* Putih yang tidak berubah warna saat disorot, cukup bingkai dan
            bayangan (keputusan yang sama dengan tombol putih situs publik). */}
        <Link
          href="/"
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-[0.95rem] font-semibold text-brand-900 transition-[border-color,box-shadow] hover:border-brand-900/35 hover:shadow-[0_12px_24px_-16px_rgb(30_58_138/0.6)] focus-visible:ring-4 focus-visible:ring-brand-500/25 focus-visible:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-500"
        >
          <ChevronLeft className="size-4" aria-hidden />
          Kembali ke Beranda
        </Link>
      </div>

      <p className="flex items-start gap-2 pt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        <Info className="mt-px size-4 shrink-0 text-slate-400" aria-hidden />
        Hubungi Bidang Sumber Daya Air bila mengalami kendala.
      </p>
    </form>
  );
}
