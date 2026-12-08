"use client";

import { AlertTriangle, Check, Loader2, PanelRightOpen, Send } from "lucide-react";

import { formatAngka } from "@/lib/utils";

export type KeadaanSimpan = "menyimpan" | "belum" | "galat" | "tersimpan" | null;

/**
 * Rel ramping pengganti panel Nilai IKSI selagi panel itu disembunyikan.
 *
 * Panelnya tersembunyi sejak halaman dibuka supaya kolom isian lebih lega,
 * jadi rel ini harus memberi tahu tiga hal yang ikut tersembunyi: nilai
 * sementara, apakah isian sudah tersimpan, dan apakah penilaiannya sudah siap
 * diajukan (tombol Ajukan ada di dalam panel). Hanya tampil dari xl ke atas;
 * di layar yang lebih sempit panelnya menumpuk di bawah isi.
 *
 * Garis cahaya mengitari tepinya sekali saat rel muncul dan sekali tiap kali
 * isian tersimpan. Sengaja tidak berputar menurut jam: cahaya yang terus
 * datang selagi penilai membaca deskriptor cepat diabaikan dan mengganggu,
 * sedangkan cahaya sesudah menyimpan menunjuk tempat nilainya baru berubah.
 */
export function RelNilai({
  total,
  keadaanSimpan,
  siapAjukan,
  ketukan,
  onBuka,
}: {
  total: number;
  keadaanSimpan: KeadaanSimpan;
  /** Seluruh indikator terisi dan penilaian masih bisa diubah. */
  siapAjukan: boolean;
  /** Bertambah tiap kali isian berhasil tersimpan; tiap perubahan memutar garis sekali. */
  ketukan: number;
  onBuka: () => void;
}) {
  const judul = siapAjukan
    ? "Tampilkan panel Nilai IKSI. Semua indikator sudah terisi, penilaian siap diajukan."
    : "Tampilkan panel Nilai IKSI";

  return (
    <button
      type="button"
      onClick={onBuka}
      title={judul}
      className={
        "group relative hidden w-12 flex-col items-center gap-2.5 rounded-xl border border-slate-200 " +
        "bg-white py-3 shadow-sm transition-colors hover:border-brand-300 hover:bg-brand-50 xl:flex"
      }
    >
      {/* `key` berganti tiap tersimpan, jadi SVG-nya dipasang ulang dan
          animasinya diputar lagi dari awal. */}
      <GarisSapa key={ketukan} tunda={ketukan === 0} />

      <PanelRightOpen
        className="h-4 w-4 text-slate-400 transition-colors group-hover:text-brand-600"
        aria-hidden
      />
      <span className="text-[11px] font-semibold tabular-nums text-slate-800">
        {formatAngka(total, 2)}
      </span>
      <span className="rotate-180 text-[11px] tracking-wide text-slate-500 [writing-mode:vertical-rl] group-hover:text-brand-700">
        Nilai IKSI
      </span>

      <TandaKeadaan keadaanSimpan={keadaanSimpan} siapAjukan={siapAjukan} />
    </button>
  );
}

/**
 * Satu tanda kecil di kaki rel. Yang paling perlu diketahui yang tampil:
 * proses simpan dan galatnya lebih dulu, lalu siap diajukan, terakhir
 * "tersimpan" yang hanya muncul sebentar.
 */
function TandaKeadaan({
  keadaanSimpan,
  siapAjukan,
}: {
  keadaanSimpan: KeadaanSimpan;
  siapAjukan: boolean;
}) {
  if (keadaanSimpan === "menyimpan") {
    return (
      <span title="Menyimpan…" className="flex h-4 w-4 items-center justify-center">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" aria-hidden />
      </span>
    );
  }
  if (keadaanSimpan === "galat") {
    return (
      <span title="Gagal menyimpan" className="flex h-4 w-4 items-center justify-center">
        <AlertTriangle className="h-3.5 w-3.5 text-rose-500" aria-hidden />
      </span>
    );
  }
  if (keadaanSimpan === "belum") {
    return (
      <span title="Ada perubahan yang belum tersimpan" className="flex h-4 w-4 items-center justify-center">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden />
      </span>
    );
  }
  if (siapAjukan) {
    return (
      <span
        title="Semua indikator terisi, siap diajukan"
        className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-50 ring-1 ring-emerald-200"
      >
        <Send className="h-3 w-3 text-emerald-600" aria-hidden />
      </span>
    );
  }
  if (keadaanSimpan === "tersimpan") {
    return (
      <span title="Tersimpan" className="flex h-4 w-4 items-center justify-center">
        <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden />
      </span>
    );
  }
  return null;
}

/**
 * Garis cahaya yang mengitari tepi rel sekali putar (`.garis-sapa` di
 * globals.css). Tekniknya sama dengan `.garis-jalan` di dasbor: <rect> SVG
 * dengan pathLength 100, jadi lajunya rata di sepanjang tepi. SVG-nya digeser
 * 1 px keluar supaya garisnya menimpa bingkai rel, bukan berjalan di dalamnya.
 */
function GarisSapa({ tunda }: { tunda: boolean }) {
  return (
    <svg
      aria-hidden
      className="garis-sapa-wadah pointer-events-none absolute -top-px -left-px h-[calc(100%+2px)] w-[calc(100%+2px)] overflow-visible"
    >
      {/* rx 12 = radius luar rel (rounded-xl). Saat halaman baru dibuka
          putarannya ditunda sebentar, supaya tidak lewat selagi mata
          penilai masih mencari isi halaman. */}
      <rect
        width="100%"
        height="100%"
        rx="12"
        ry="12"
        pathLength={100}
        className="garis-sapa"
        style={tunda ? { animationDelay: "1.2s" } : undefined}
      />
    </svg>
  );
}
