import Link from "next/link";

import { ArrowRight } from "lucide-react";

import { Kartu, KartuIsi, KartuJudul, KartuKepala } from "@/components/ui";
import type { JumlahPerStatus } from "@/lib/data/ringkasan";
import type { PeriodeTriwulan } from "@/lib/supabase/types";
import { cn, formatAngka } from "@/lib/utils";

/**
 * Urutan bilah mengikuti alur penilaian dari ujung yang paling tuntas.
 * Nama dan warnanya sama dengan grup di papan Penilaian dan lencana status
 * (`INFO_STATUS`), supaya angka di sini bisa langsung dicocokkan di sana.
 */
const SEGMEN: { kunci: keyof JumlahPerStatus; label: string; warna: string }[] = [
  { kunci: "disetujui", label: "Disetujui", warna: "bg-emerald-500" },
  { kunci: "diajukan", label: "Menunggu verifikasi", warna: "bg-brand-500" },
  { kunci: "revisi", label: "Perlu revisi", warna: "bg-amber-400" },
  { kunci: "draft", label: "Sedang dikerjakan", warna: "bg-slate-400" },
  { kunci: "belum", label: "Belum dinilai", warna: "bg-slate-200 dark:bg-slate-700" },
];

export function BilahStatus({
  perStatus,
  jumlahDi,
  tahun,
  triwulan,
}: {
  perStatus: JumlahPerStatus;
  jumlahDi: number;
  tahun: number;
  triwulan: PeriodeTriwulan;
}) {
  const total = Math.max(1, jumlahDi);
  const tautan = `/penilaian?${new URLSearchParams({ tahun: String(tahun), triwulan })}`;

  return (
    <Kartu>
      <KartuKepala className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <KartuJudul>Status Penilaian</KartuJudul>
          <p className="mt-0.5 text-xs text-slate-500">
            {formatAngka(jumlahDi, 0)} D.I. pada {triwulan} {tahun}
          </p>
        </div>
        <Link
          href={tautan}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700 transition-colors hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-200 dark:hover:bg-brand-500/25"
        >
          Buka papan penilaian
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </KartuKepala>
      <KartuIsi>
        <div
          className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
          role="img"
          aria-label={SEGMEN.map((s) => `${s.label} ${perStatus[s.kunci]}`).join(", ")}
        >
          {SEGMEN.map((s) =>
            perStatus[s.kunci] > 0 ? (
              <div
                key={s.kunci}
                className={cn("h-full", s.warna)}
                style={{ width: `${(perStatus[s.kunci] / total) * 100}%` }}
                title={`${s.label}: ${perStatus[s.kunci]}`}
              />
            ) : null,
          )}
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-5">
          {SEGMEN.map((s) => (
            <div key={s.kunci} className="min-w-0">
              <dt className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <span className={cn("h-2 w-2 shrink-0 rounded-full", s.warna)} aria-hidden />
                <span className="truncate">{s.label}</span>
              </dt>
              <dd className="mt-0.5 text-sm font-semibold tabular-nums text-slate-800 dark:text-slate-100">
                {formatAngka(perStatus[s.kunci], 0)}
                <span className="ml-1 text-xs font-normal text-slate-400">
                  {((perStatus[s.kunci] / total) * 100).toLocaleString("id-ID", {
                    maximumFractionDigits: 1,
                  })}
                  %
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </KartuIsi>
    </Kartu>
  );
}
