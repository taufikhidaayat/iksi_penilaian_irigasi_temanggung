"use client";

import { type ComponentType, useEffect, useState } from "react";

import { usePathname } from "next/navigation";

import { CalendarDays, ChartColumnBig, Clock, Eye, FileText, UsersRound } from "lucide-react";

import { type RingkasanKunjungan, teksTanggal } from "@/lib/publik/kunjungan";
import { catatKunjungan } from "@/lib/publik/kunjungan-klien";

import { AngkaBergerak } from "./angka-bergerak";

const BUTIR: readonly {
  kunci: Exclude<keyof RingkasanKunjungan, "sejak">;
  label: string;
  ikon: ComponentType<{ className?: string }>;
}[] = [
  { kunci: "pengunjungHariIni", label: "Pengunjung Hari Ini", ikon: UsersRound },
  { kunci: "tayanganHariIni", label: "Tayangan Hari Ini", ikon: FileText },
  { kunci: "pengunjung7Hari", label: "Pengunjung 7 Hari", ikon: CalendarDays },
  { kunci: "totalPengunjung", label: "Total Pengunjung", ikon: ChartColumnBig },
  { kunci: "totalTayangan", label: "Total Tayangan", ikon: Eye },
];

/**
 * Strip Statistik Pengunjung, penutup beranda tepat di atas footer.
 *
 * Gaya pilihan user (8 Desember 2026, varian C "kayak gini" dari contoh
 * portal Pemda DIY): deret ringkas ikon kuning, angka, dan label di atas biru
 * malam, tetapi berdiri sendiri di akhir beranda, bukan di dalam footer.
 * Latarnya dihias garis kontur peta dan dua cahaya biru di sudut (varian C
 * dari empat pilihan hiasan, dipilih user pada hari yang sama).
 *
 * Angkanya dibaca di peramban, dari jawaban /api/kunjungan atas kunjungan
 * halaman ini sendiri (permintaannya dipakai bersama `PencatatKunjungan`),
 * jadi selalu terbaru walau berandanya statis dan dibangun ulang tiap jam.
 * Selama menunggu, angkanya berupa kerangka setinggi aslinya; bila gagal,
 * strip disembunyikan.
 */
export function StatistikPengunjung() {
  const halaman = usePathname();
  // undefined: sedang dimuat; null: gagal.
  const [ringkasan, setRingkasan] = useState<RingkasanKunjungan | null | undefined>(undefined);

  useEffect(() => {
    let aktif = true;
    void catatKunjungan(halaman).then((r) => {
      if (aktif) setRingkasan(r);
    });
    return () => {
      aktif = false;
    };
  }, [halaman]);

  if (ringkasan === null) return null;

  return (
    <section aria-labelledby="judul-pengunjung" className="px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8">
      <div className="jt-muncul relative isolate mx-auto max-w-7xl overflow-hidden rounded-4xl bg-jt-malam px-6 py-7 text-white sm:px-8 lg:px-10">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-[radial-gradient(42%_170%_at_0%_0%,rgba(30,80,230,0.6),transparent_70%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(42%_170%_at_100%_100%,rgba(59,140,255,0.3),transparent_70%)]" />
          {/* Ukuran tetap, bukan `cover`: kartunya pendek, jadi `cover` di ponsel
              mengecilkan polanya sampai garisnya nyaris hilang. */}
          <div className="jt-kontur absolute inset-0 bg-size-[1200px_auto] opacity-15" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2
            id="judul-pengunjung"
            className="text-sm font-bold uppercase tracking-[0.14em] text-white/55"
          >
            Statistik Pengunjung
          </h2>
          {ringkasan?.sejak ? (
            <p className="flex items-center gap-1.5 text-sm text-white/60">
              <Clock className="size-4" aria-hidden />
              Dihitung sejak
              <strong className="font-semibold text-white/85">{teksTanggal(ringkasan.sejak)}</strong>
            </p>
          ) : null}
        </div>

        <ul
          aria-busy={ringkasan === undefined}
          className="mt-6 grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3 lg:grid-cols-5"
        >
          {BUTIR.map((b) => (
            <li key={b.kunci} className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden
                className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10 text-jt-padi ring-1 ring-white/10"
              >
                <b.ikon className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-xl/tight font-extrabold tracking-tight">
                  {ringkasan ? (
                    <AngkaBergerak nilai={ringkasan[b.kunci]} />
                  ) : (
                    // Kerangka setinggi angka aslinya, jadi tidak ada yang bergeser saat angkanya tiba.
                    <span
                      aria-hidden
                      className="inline-block w-16 rounded-md bg-white/15 text-transparent motion-safe:animate-pulse"
                    >
                      0
                    </span>
                  )}
                </span>
                <span className="block text-sm text-white/65">{b.label}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
