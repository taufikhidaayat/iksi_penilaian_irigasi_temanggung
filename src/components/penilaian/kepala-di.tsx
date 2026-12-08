import { Eye, LandPlot, MapPin, Maximize, Sprout, type LucideIcon } from "lucide-react";

import { BilahProgres, Lencana, type NadaLencana } from "@/components/ui";
import { letakAset } from "@/lib/aset";
import type { DaerahIrigasi } from "@/lib/supabase/types";
import { cn, formatAngka } from "@/lib/utils";

/**
 * Kepala halaman penilaian: D.I. mana yang sedang dinilai, untuk periode apa,
 * dan sudah sejauh apa pengisiannya.
 *
 * Dulu kartu putih polos berisi tujuh pasangan label dan nilai. Kini latarnya
 * biru pucat berombak halus supaya langsung terbaca sebagai "D.I. yang sedang
 * dinilai", tetapi tetap tenang karena halaman di bawahnya panjang dan padat.
 * Kotak Kelengkapan di kanan menggantikan ringkasan yang dulu selalu terlihat
 * di panel Nilai IKSI, yang kini tersembunyi sejak halaman dibuka.
 */
export function KepalaDi({
  di,
  namaUpt,
  periode,
  status,
  terisi,
  total,
  bisaEdit,
}: {
  di: DaerahIrigasi;
  namaUpt: string;
  /** Mis. "Triwulan IV 2026". */
  periode: string;
  status: { label: string; nada: NadaLencana };
  /** Indikator yang sudah terisi dari seluruh indikator yang berlaku. */
  terisi: number;
  total: number;
  bisaEdit: boolean;
}) {
  const letak = letakAset(di);
  const lengkap = total > 0 && terisi >= total;
  const upt = namaUpt && namaUpt !== "–" ? `UPT ${namaUpt}` : null;

  return (
    <div className="relative overflow-hidden rounded-card border border-brand-100 bg-linear-to-br from-brand-50 via-white to-sky-50 shadow-sm dark:border-slate-800 dark:from-brand-500/10 dark:via-slate-900 dark:to-slate-900">
      {/* Hiasan: cahaya lembut di atas dan ombak halus di sudut kanan bawah. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 right-40 h-72 w-72 rounded-full bg-sky-200/40 blur-3xl dark:bg-brand-500/10"
      />
      <Ombak className="pointer-events-none absolute right-0 bottom-0 hidden h-24 w-[560px] text-brand-200 sm:block dark:text-brand-500/25" />

      <div className="relative flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs">
            {bisaEdit ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 font-medium text-brand-700 shadow-xs ring-1 ring-brand-200 ring-inset dark:bg-slate-900 dark:text-brand-300 dark:ring-brand-500/30">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-500" aria-hidden />
                Sedang dinilai
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 font-medium text-slate-600 shadow-xs ring-1 ring-slate-200 ring-inset dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700">
                <Eye className="h-3.5 w-3.5" aria-hidden />
                Hanya dilihat
              </span>
            )}
            <span className="text-slate-500 dark:text-slate-400">
              {periode}
              {upt ? ` · ${upt}` : null}
            </span>
          </div>

          <h2 className="mt-2.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            <span className="min-w-0 break-words">{di.nama}</span>
            <span className="font-mono text-sm font-normal tracking-normal text-slate-400">
              {di.kode}
            </span>
          </h2>

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-slate-600 dark:text-slate-300">
            <p className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 shrink-0 text-brand-500" aria-hidden />
              <span className={cn(!letak && "text-amber-700 italic")}>
                {letak ?? "desa belum ada"}
              </span>
            </p>
            <span aria-hidden className="hidden h-4 w-px bg-slate-300 sm:block dark:bg-slate-700" />
            <dl className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Luas ikon={LandPlot} label="Baku" nilai={di.luas_baku} />
              <Luas ikon={Maximize} label="Potensial" nilai={di.luas_potensial} />
              <Luas
                ikon={Sprout}
                label="Fungsional"
                nilai={di.luas_fungsional}
                warnaIkon="text-emerald-500"
              />
            </dl>
          </div>
        </div>

        <div className="w-full shrink-0 rounded-xl bg-white/85 p-4 shadow-sm ring-1 ring-brand-100 backdrop-blur sm:w-60 dark:bg-slate-900/80 dark:ring-slate-800">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Kelengkapan</span>
            <Lencana nada={status.nada}>{status.label}</Lencana>
          </div>
          <p className="mt-1.5 text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {terisi}
            <span className="text-sm font-normal text-slate-400"> / {total} indikator</span>
          </p>
          <BilahProgres
            nilai={terisi}
            maks={Math.max(1, total)}
            className="mt-2 h-1.5"
            warnaBilah={lengkap ? "bg-emerald-500" : "bg-linear-to-r from-brand-500 to-sky-400"}
          />
        </div>
      </div>
    </div>
  );
}

function Luas({
  ikon: Ikon,
  label,
  nilai,
  warnaIkon = "text-brand-500",
}: {
  ikon: LucideIcon;
  label: string;
  nilai: number | null;
  warnaIkon?: string;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <Ikon className={cn("h-4 w-4 shrink-0", warnaIkon)} aria-hidden />
      <dt>
        <span className="sr-only">Luas </span>
        {label}
      </dt>
      <dd className="font-semibold text-slate-800 tabular-nums dark:text-slate-100">
        {nilai === null ? "–" : `${formatAngka(nilai, 2)} Ha`}
      </dd>
    </div>
  );
}

/** Tiga garis ombak, penanda daerah irigasi. Hiasan saja. */
function Ombak({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      className={className}
      viewBox="0 0 520 120"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
    >
      <path d="M0 52 C 40 36, 80 36, 120 52 S 200 68, 240 52 S 320 36, 360 52 S 440 68, 480 52 S 520 40, 540 46" />
      <path
        d="M0 76 C 40 60, 80 60, 120 76 S 200 92, 240 76 S 320 60, 360 76 S 440 92, 480 76 S 520 64, 540 70"
        opacity={0.7}
      />
      <path
        d="M0 100 C 40 84, 80 84, 120 100 S 200 116, 240 100 S 320 84, 360 100 S 440 116, 480 100 S 520 88, 540 94"
        opacity={0.45}
      />
    </svg>
  );
}
