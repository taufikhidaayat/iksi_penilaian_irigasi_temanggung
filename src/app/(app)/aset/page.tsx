import Link from "next/link";

import { AlertTriangle, Boxes, Link2Off } from "lucide-react";

import { KartuStatistik } from "@/components/dasbor/kartu-statistik";
import { KepalaHalaman } from "@/components/layout/kepala-halaman";
import { TabelAset } from "@/components/aset/tabel-aset";
import { Kartu, KartuIsi, KartuJudul, KartuKepala } from "@/components/ui";
import { JENIS_ASET } from "@/lib/aset";
import { ambilSesi } from "@/lib/auth";
import { ambilDaftarAset, ambilRingkasanAset } from "@/lib/data/aset";
import { bacaPerHalaman } from "@/lib/paginasi";
import { createClient } from "@/lib/supabase/server";
import type { JenisAset } from "@/lib/supabase/types";
import { cn, formatAngka } from "@/lib/utils";

function satu(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

/**
 * Alamat untuk kartu "Rincian per Jenis": penyaring lain dipertahankan,
 * jenisnya diganti, dan halamannya kembali ke awal. Kartu jenis yang sedang
 * aktif mengarah ke "semua jenis", jadi klik kedua melepas saringannya.
 */
function tautanJenis(
  sp: Record<string, string | string[] | undefined>,
  jenis: JenisAset,
  aktif: boolean,
): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    const nilai = satu(v);
    if (nilai && k !== "jenis" && k !== "hal") p.set(k, nilai);
  }
  if (!aktif) p.set("jenis", jenis);
  const qs = p.toString();
  return qs ? `/aset?${qs}` : "/aset";
}

export default async function HalamanAset({ searchParams }: PageProps<"/aset">) {
  const sesi = await ambilSesi();
  const sp = await searchParams;

  const jenis = satu(sp.jenis);
  const uptParam = satu(sp.upt);
  const cari = satu(sp.cari);
  const tinjau = satu(sp.tinjau) === "1";
  const halaman = Math.max(1, Math.trunc(Number(satu(sp.hal))) || 1);
  const perHalaman = bacaPerHalaman(satu(sp.per));

  // Petugas UPT selalu terkunci pada wilayahnya.
  const uptId = sesi.isAdmin ? (uptParam ? Number(uptParam) : null) : sesi.profil.upt_id;

  const supabase = await createClient();

  let qDi = supabase.from("daerah_irigasi").select("id, kode, nama").eq("aktif", true).order("nama");
  if (uptId !== null) qDi = qDi.eq("upt_id", uptId);

  const [hasil, ringkasan, { data: daftarUpt }, { data: daftarDi }] = await Promise.all([
    ambilDaftarAset({
      jenis: (jenis || null) as JenisAset | null,
      uptId,
      cari,
      tinjau,
      halaman,
      perHalaman,
    }),
    ambilRingkasanAset(uptId),
    sesi.isAdmin
      ? supabase.from("upt").select("id, nama").order("urutan")
      : Promise.resolve({ data: null }),
    // Daftar D.I. hanya mengisi dropdown dialog Ubah/Tambah Aset, yang khusus admin.
    sesi.isAdmin ? qDi.limit(700) : Promise.resolve({ data: [] }),
  ]);

  return (
    <>
      <KepalaHalaman
        judul="Aset Irigasi"
        deskripsi={
          sesi.isAdmin
            ? "Register aset jaringan irigasi sesuai Permen PUPR No. 23/PRT/M/2015."
            : `Aset jaringan irigasi wilayah ${sesi.upt?.nama ?? ""}. Data aset dikelola Administrator.`
        }
      />

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KartuStatistik
          label="Total Aset"
          nilai={formatAngka(ringkasan.total, 0)}
          keterangan={
            ringkasan.totalBaris === ringkasan.total
              ? `${ringkasan.perJenis.length} jenis aset`
              : `${ringkasan.perJenis.length} jenis aset · ${formatAngka(ringkasan.totalBaris, 0)} baris`
          }
          ikon={Boxes}
        />
        <KartuStatistik
          label="Perlu Ditinjau"
          nilai={formatAngka(ringkasan.perluTinjau, 0)}
          keterangan="Nomor, nomenklatur, atau D.I. belum lengkap"
          ikon={AlertTriangle}
          nada={ringkasan.perluTinjau > 0 ? "kuning" : "hijau"}
        />
        <KartuStatistik
          label="Belum Tertaut D.I."
          nilai={formatAngka(ringkasan.tanpaDi, 0)}
          keterangan="Tidak bisa muncul sebagai konteks penilaian"
          ikon={Link2Off}
          nada={ringkasan.tanpaDi > 0 ? "kuning" : "hijau"}
        />
      </div>

      <Kartu className="mb-4">
        <KartuKepala className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <KartuJudul>Rincian per Jenis</KartuJudul>
          <p className="text-xs text-slate-500">Klik salah satu jenis untuk menyaring tabel di bawah.</p>
        </KartuKepala>
        <KartuIsi>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {/*
              Angka besar adalah jumlah ASET, yaitu identitas yang berbeda.
              Jumlah baris tabel turun jadi keterangan dan hanya muncul ketika
              berbeda: menampilkannya selalu hanya menambah angka yang sama dua
              kali di tiap kotak, sedangkan selisihnya justru berarti ada baris
              kembar yang perlu dirapikan.

              Jumlah D.I. ikut ditampilkan supaya petugas yang terbiasa dengan
              kerangka 577 D.I. langsung melihat hubungan kedua angka itu, dan
              tidak menyangka 592 bendung sebagai salah hitung.
            */}
            {ringkasan.perJenis.map((r) => {
              const aktif = jenis === r.jenis;
              return (
                <Link
                  key={r.jenis}
                  href={tautanJenis(sp, r.jenis, aktif)}
                  // Tetap di tempat: tabelnya ada tepat di bawah kartu ini.
                  scroll={false}
                  prefetch={false}
                  aria-current={aktif ? "true" : undefined}
                  title={aktif ? "Tampilkan semua jenis lagi" : `Tampilkan ${JENIS_ASET[r.jenis].label} saja`}
                  className={cn(
                    "rounded-lg px-3 py-2.5 ring-1 transition-colors ring-inset",
                    aktif
                      ? "bg-brand-50 ring-brand-300 dark:bg-brand-500/15 dark:ring-brand-500/40"
                      : "bg-slate-50 ring-transparent hover:bg-slate-100 hover:ring-slate-200 dark:bg-slate-800/60 dark:hover:bg-slate-800",
                  )}
                >
                  <p
                    className={cn(
                      "text-lg font-semibold tabular-nums",
                      aktif ? "text-brand-700 dark:text-brand-300" : "text-slate-900 dark:text-slate-100",
                    )}
                  >
                    {formatAngka(r.jumlahAset, 0)}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-tight text-slate-500">
                    {JENIS_ASET[r.jenis].label}
                  </p>
                  <p className="mt-1 text-[11px] leading-tight text-slate-400 tabular-nums">
                    {formatAngka(r.jumlahDi, 0)} D.I.
                    {r.jumlahBaris !== r.jumlahAset ? (
                      <span className="text-amber-600" title="Ada baris kembar yang perlu dirapikan">
                        {" "}
                        · {formatAngka(r.jumlahBaris, 0)} baris
                      </span>
                    ) : null}
                  </p>
                </Link>
              );
            })}
          </div>
        </KartuIsi>
      </Kartu>

      <Kartu>
        <KartuIsi>
          <TabelAset
            baris={hasil.baris}
            total={hasil.total}
            halaman={hasil.halaman}
            perHalaman={hasil.perHalaman}
            filter={{ jenis, upt: uptParam, cari, tinjau }}
            daftarUpt={daftarUpt ?? undefined}
            daftarDi={daftarDi ?? []}
            // Register aset hanya diubah Administrator (migrasi 0026).
            bisaUbah={sesi.isAdmin}
          />
        </KartuIsi>
      </Kartu>
    </>
  );
}
