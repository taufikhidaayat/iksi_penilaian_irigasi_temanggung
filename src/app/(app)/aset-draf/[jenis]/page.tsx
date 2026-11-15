import Link from "next/link";
import { notFound } from "next/navigation";

import { ChevronLeft, Info } from "lucide-react";

import { TabelDraf } from "@/components/aset-draf/tabel-draf";
import { TombolUnduh } from "@/components/aset-draf/tombol-unduh";
import { KepalaHalaman } from "@/components/layout/kepala-halaman";
import { Kartu } from "@/components/ui";
import { JENIS_ASET } from "@/lib/aset";
import { CATATAN_DRAF, adalahJenisDraf } from "@/lib/aset-draf";
import { ambilSesiAdmin } from "@/lib/auth";
import { ambilDaftarDraf, ambilSatuBerkasDraf } from "@/lib/data/aset-draf";
import { bacaPerHalaman } from "@/lib/paginasi";

function satu(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

export default async function HalamanDrafJenis({
  params,
  searchParams,
}: PageProps<"/aset-draf/[jenis]">) {
  const [{ jenis }, sp] = await Promise.all([params, searchParams]);
  if (!adalahJenisDraf(jenis)) notFound();

  const cari = satu(sp.cari);
  const halaman = Math.max(1, Math.trunc(Number(satu(sp.hal))) || 1);
  const perHalaman = bacaPerHalaman(satu(sp.per));

  // Ketiganya diambil bersamaan. Mengambil data sebelum pemeriksaan admin
  // selesai tetap aman: tabel draf dijaga RLS khusus admin, dan halaman tidak
  // dirender sebelum ambilSesiAdmin() lolos.
  const [, berkas, hasil] = await Promise.all([
    ambilSesiAdmin(),
    ambilSatuBerkasDraf(jenis),
    ambilDaftarDraf({ jenis, cari, halaman, perHalaman }),
  ]);
  if (!berkas) notFound();
  const info = JENIS_ASET[jenis];

  return (
    <>
      <Link
        href="/aset-draf"
        className="mb-4 inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition-colors hover:text-brand-600 dark:text-slate-400"
      >
        <ChevronLeft className="h-3.5 w-3.5" />
        Data Aset Draf IKSI
      </Link>

      <KepalaHalaman
        judul={info.label}
        deskripsi={`${berkas.jumlah_baris.toLocaleString("id-ID")} baris draf. ${info.keterangan}.`}
        aksi={
          <TombolUnduh jenis={jenis} label={info.label} jumlahBaris={berkas.jumlah_baris} />
        }
      />

      {CATATAN_DRAF[jenis] ? (
        <Kartu className="mb-4 border-brand-100 bg-brand-50/50 p-4 dark:border-brand-900/40 dark:bg-brand-950/20">
          <p className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden />
            <span>{CATATAN_DRAF[jenis]}</span>
          </p>
        </Kartu>
      ) : null}

      <TabelDraf
        jenis={jenis}
        baris={hasil.baris}
        kolom={berkas.kolom}
        kolomKode={berkas.kolom_kode}
        total={hasil.total}
        jumlahBaris={berkas.jumlah_baris}
        halaman={hasil.halaman}
        perHalaman={hasil.perHalaman}
        cari={cari}
      />
    </>
  );
}
