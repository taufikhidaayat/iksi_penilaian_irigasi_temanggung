"use client";

import * as React from "react";

import { ArrowRight, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

import { type KepingHalaman, PILIHAN_PER_HALAMAN, deretHalaman } from "@/lib/paginasi";
import { cn, formatAngka } from "@/lib/utils";

import { Pilihan } from "./pilihan";

export interface PaginasiProps {
  /** Halaman yang sedang tampil, mulai 1. */
  halaman: number;
  jumlahHalaman: number;
  onGanti: (halaman: number) => void;
  /** Jumlah seluruh baris, untuk keterangan "Menampilkan 51–100 dari 1.234 aset". */
  total?: number;
  perHalaman?: number;
  /** Kata benda isi tabel, mis. "aset", "baris", "D.I.". */
  satuan?: string;
  /** Diisi untuk memunculkan pilihan jumlah baris per halaman. */
  onGantiPerHalaman?: (perHalaman: number) => void;
  /** Data halaman tujuan sedang diambil dari server. */
  menunggu?: boolean;
  /**
   * Awal tabel. Begitu halaman diganti, layar digulir ke sini bila awal
   * tabelnya sudah tidak terlihat, supaya baris pertama halaman baru langsung
   * terbaca tanpa menggulir naik sendiri.
   */
  jangkar?: React.RefObject<HTMLElement | null>;
  /** Tombol sebelum/berikutnya tanpa tulisan, untuk tempat yang sempit. */
  ringkas?: boolean;
  className?: string;
}

/** Kolom pencarian "Ke halaman" baru muncul bila ada nomor yang tersembunyi di balik "…". */
const AMBANG_LOMPAT = 7;

const TOMBOL = cn(
  "inline-flex h-8 shrink-0 items-center justify-center rounded-full font-medium transition-colors",
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-600",
  "disabled:pointer-events-none disabled:opacity-40",
);

const TOMBOL_BIASA =
  "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100";

/**
 * Menggulir layar ke awal tabel, hanya bila awal tabelnya tidak terlihat di
 * separuh atas layar. Di layar sempit ada header aplikasi setinggi 56px yang
 * menempel di puncak, jadi jarak berhentinya dibedakan.
 */
function gulirKe(el: HTMLElement) {
  const lebar = window.matchMedia("(min-width: 1024px)").matches;
  const jarakAtas = lebar ? 16 : 72;
  const r = el.getBoundingClientRect();
  if (r.top >= jarakAtas - 4 && r.top < window.innerHeight / 2) return;

  const halus = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: window.scrollY + r.top - jarakAtas, behavior: halus ? "smooth" : "auto" });
}

/**
 * Paginasi bernomor: `‹ Sebelumnya  1 … 4 [5] 6 … 24  Berikutnya ›`.
 *
 * Menggantikan pasangan tombol Sebelumnya/Berikutnya yang dulu dipakai di
 * semua tabel. Dengan dua tombol itu saja, halaman 120 dari 233 hanya bisa
 * dicapai lewat 119 kali klik. Sekarang ada tiga jalan: nomor di sekitar
 * halaman aktif, halaman pertama dan terakhir yang selalu tampil, dan kolom
 * "Ke halaman" untuk nomor mana pun.
 */
export function Paginasi({
  halaman,
  jumlahHalaman,
  onGanti,
  total,
  perHalaman,
  satuan = "baris",
  onGantiPerHalaman,
  menunggu = false,
  jangkar,
  ringkas = false,
  className,
}: PaginasiProps) {
  const jumlah = Math.max(1, jumlahHalaman);
  const kini = Math.min(Math.max(1, halaman), jumlah);

  // Nomor yang baru diklik langsung tampil aktif selagi datanya diambil dari
  // server. Tanpa ini klik terasa tidak terbaca sampai data tiba. Begitu
  // halaman dari server berganti, tujuan itu sudah tercapai dan dilupakan,
  // supaya penantian berikutnya (mis. mengganti penyaring) tidak ikut
  // menyorot nomor lama.
  const [dituju, setDituju] = React.useState<number | null>(null);
  const [halamanSebelumnya, setHalamanSebelumnya] = React.useState(halaman);
  if (halaman !== halamanSebelumnya) {
    setHalamanSebelumnya(halaman);
    setDituju(null);
  }
  const aktif = menunggu && dituju !== null ? dituju : kini;

  const [ketik, setKetik] = React.useState("");
  const idLompat = React.useId();

  function ke(h: number) {
    const tujuan = Math.min(Math.max(1, Math.trunc(h)), jumlah);
    if (tujuan === aktif) return;
    setDituju(tujuan);
    if (jangkar?.current) gulirKe(jangkar.current);
    onGanti(tujuan);
  }

  function lompat(e: React.FormEvent) {
    e.preventDefault();
    const n = Number.parseInt(ketik, 10);
    setKetik("");
    if (Number.isFinite(n)) ke(n);
  }

  const adaKeterangan = total !== undefined && perHalaman !== undefined;
  const awal = total && perHalaman ? (kini - 1) * perHalaman + 1 : 0;
  const akhir = total && perHalaman ? Math.min(kini * perHalaman, total) : 0;
  // Tabel yang muat dalam satu halaman terkecil tidak butuh pilihan ini.
  const bisaGantiUkuran =
    onGantiPerHalaman !== undefined && (total ?? 0) > PILIHAN_PER_HALAMAN[0];

  if (jumlah <= 1 && !adaKeterangan) return null;

  const nomor = (deret: KepingHalaman[]) =>
    deret.map((k) =>
      typeof k === "number" ? (
        <li key={k}>
          <button
            type="button"
            onClick={() => ke(k)}
            aria-current={k === aktif ? "page" : undefined}
            aria-label={`Halaman ${k}`}
            className={cn(
              TOMBOL,
              "min-w-8 px-1.5 tabular-nums",
              k === aktif
                ? "bg-brand-600 font-semibold text-white shadow-sm hover:bg-brand-700"
                : TOMBOL_BIASA,
            )}
          >
            {k}
          </button>
        </li>
      ) : (
        <li
          key={k}
          aria-hidden
          className="flex h-8 w-5 shrink-0 select-none items-center justify-center text-slate-400"
        >
          …
        </li>
      ),
    );

  return (
    <nav
      aria-label="Paginasi"
      aria-busy={menunggu || undefined}
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 text-xs text-slate-500 dark:text-slate-400",
        className,
      )}
    >
      {adaKeterangan ? (
        <div className="flex min-h-8 flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="flex items-center gap-1.5" aria-live="polite">
            {total === 0 ? (
              `Tidak ada ${satuan}`
            ) : (
              <span>
                Menampilkan{" "}
                <strong className="font-medium text-slate-700 tabular-nums dark:text-slate-200">
                  {formatAngka(awal, 0)}–{formatAngka(akhir, 0)}
                </strong>{" "}
                dari{" "}
                <strong className="font-medium text-slate-700 tabular-nums dark:text-slate-200">
                  {formatAngka(total, 0)}
                </strong>{" "}
                {satuan}
              </span>
            )}
            {menunggu ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-500" aria-label="Memuat" />
            ) : null}
          </span>

          {bisaGantiUkuran ? (
            <span className="flex items-center gap-1.5">
              <Pilihan
                value={String(perHalaman)}
                onChange={(e) => onGantiPerHalaman?.(Number(e.target.value))}
                className="h-8 w-18 text-xs"
                aria-label="Jumlah baris per halaman"
              >
                {PILIHAN_PER_HALAMAN.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Pilihan>
              <span>per halaman</span>
            </span>
          ) : null}
        </div>
      ) : (
        <span />
      )}

      {jumlah > 1 ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-0.5 rounded-full border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-700 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => ke(aktif - 1)}
              disabled={aktif <= 1}
              aria-label="Halaman sebelumnya"
              className={cn(TOMBOL, TOMBOL_BIASA, ringkas ? "w-8" : "w-8 gap-1 sm:w-auto sm:pr-3 sm:pl-2")}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
              {ringkas ? null : <span className="hidden sm:inline">Sebelumnya</span>}
            </button>

            {/* Dua versi deret: lengkap untuk layar lebar, tanpa tetangga
                untuk ponsel supaya tetap muat satu baris. */}
            <ol className="hidden items-center gap-0.5 sm:flex">
              {nomor(deretHalaman(aktif, jumlah, 1))}
            </ol>
            <ol className="flex items-center gap-0.5 sm:hidden">
              {nomor(deretHalaman(aktif, jumlah, 0))}
            </ol>

            <button
              type="button"
              onClick={() => ke(aktif + 1)}
              disabled={aktif >= jumlah}
              aria-label="Halaman berikutnya"
              className={cn(TOMBOL, TOMBOL_BIASA, ringkas ? "w-8" : "w-8 gap-1 sm:w-auto sm:pr-2 sm:pl-3")}
            >
              {ringkas ? null : <span className="hidden sm:inline">Berikutnya</span>}
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </div>

          {jumlah > AMBANG_LOMPAT ? (
            <form onSubmit={lompat} className="flex items-center gap-1.5">
              <label htmlFor={idLompat} className="whitespace-nowrap">
                Ke halaman
              </label>
              <span className="relative">
                <input
                  id={idLompat}
                  type="text"
                  inputMode="numeric"
                  enterKeyHint="go"
                  autoComplete="off"
                  value={ketik}
                  onChange={(e) => setKetik(e.target.value.replace(/\D/g, "").slice(0, 5))}
                  title={`Ketik nomor halaman 1 sampai ${jumlah}, lalu tekan Enter`}
                  className={cn(
                    "h-8 w-18 rounded-lg border border-slate-300 bg-white pr-7 pl-2.5 text-xs text-slate-900 tabular-nums transition-colors",
                    "focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none",
                    "dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100",
                  )}
                />
                {ketik ? (
                  <button
                    type="submit"
                    aria-label={`Buka halaman ${ketik}`}
                    className="absolute top-1/2 right-1 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md bg-brand-600 text-white transition-colors hover:bg-brand-700"
                  >
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </button>
                ) : null}
              </span>
            </form>
          ) : null}
        </div>
      ) : null}
    </nav>
  );
}
