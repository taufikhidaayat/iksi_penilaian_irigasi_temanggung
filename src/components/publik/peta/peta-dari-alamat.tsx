"use client";

import { useSearchParams } from "next/navigation";

import { PetaInteraktif } from "./peta-interaktif";

/**
 * Peta halaman /peta yang membaca ?lapisan=, ?pilih=, dan ?cari= di browser.
 *
 * Sejak 1 Desember 2026 halaman /peta statis (dilayani langsung dari CDN,
 * ±0,13 detik sampai bita pertama) dan tidak lagi dirender server tiap kali
 * dibuka (0,4 sampai 1,4 detik). Akibatnya parameter alamat hanya bisa dibaca
 * di browser; komponen ini dibungkus Suspense di page.tsx, dan HTML awalnya
 * berisi kerangka peta (KerangkaPeta).
 *
 * Nilainya ikut berubah saat alamat berganti, termasuk saat peta sendiri
 * menulis pilihannya ke alamat lewat history.replaceState; PetaInteraktif
 * hanya bereaksi bila nilainya berbeda dari keadaannya sendiri.
 */
export function PetaDariAlamat() {
  const sp = useSearchParams();
  return (
    <PetaInteraktif varian="halaman" lapisanAwal={sp.get("lapisan")} pilihAwal={sp.get("pilih")} cariAwal={sp.get("cari")} />
  );
}

/**
 * Kerangka seukuran peta dan kolom Lapisan/Legenda, untuk HTML statis /peta
 * sebelum JavaScript berjalan. Ukurannya sama dengan PetaInteraktif varian
 * halaman supaya tidak ada yang bergeser saat peta menggantikannya.
 */
export function KerangkaPeta() {
  return (
    <div aria-hidden className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_23rem]">
      <div className="h-[68svh] min-h-[26rem] animate-pulse rounded-[1.75rem] bg-[#e8edf5] ring-1 ring-jt-malam/10 lg:sticky lg:top-24 lg:h-[calc(100dvh-8.5rem)] lg:min-h-[34rem]" />
      <div className="flex flex-col gap-5">
        <div className="h-80 rounded-3xl bg-white ring-1 ring-jt-garis" />
        <div className="h-96 rounded-3xl bg-white ring-1 ring-jt-garis" />
      </div>
    </div>
  );
}
