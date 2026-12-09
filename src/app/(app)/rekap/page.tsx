import { FilterPeriode } from "@/components/layout/filter-periode";
import { KepalaHalaman } from "@/components/layout/kepala-halaman";
import { TabelRekap } from "@/components/rekap/tabel-rekap";
import { TombolUnduhRekap } from "@/components/rekap/tombol-unduh-rekap";
import { Kartu, KartuIsi, Lencana } from "@/components/ui";
import { ambilSesi } from "@/lib/auth";
import { ambilRekap } from "@/lib/data/rekap";
import { INFO_KATEGORI_IKSI, kategoriIksi } from "@/lib/iksi/scoring";
import type { KategoriIksi } from "@/lib/iksi/types";
import { bacaPeriode } from "@/lib/periode";
import { createClient } from "@/lib/supabase/server";
import { STATUS_SUDAH_DINILAI, URUTAN_KATEGORI, nadaKategori } from "@/lib/tampilan";
import { formatAngka } from "@/lib/utils";

import { PilihUpt } from "./pilih-upt";

export default async function HalamanRekap({ searchParams }: PageProps<"/rekap">) {
  const sesi = await ambilSesi();
  const sp = await searchParams;
  const { tahun, triwulan } = bacaPeriode(sp);

  const uptParam = (Array.isArray(sp.upt) ? sp.upt[0] : sp.upt) ?? "";
  const uptId = sesi.isAdmin ? (uptParam ? Number(uptParam) : null) : sesi.profil.upt_id;

  const supabase = await createClient();
  const [rekap, { data: daftarUpt }] = await Promise.all([
    ambilRekap({ tahun, triwulan, uptId }),
    sesi.isAdmin
      ? supabase.from("upt").select("id, nama").order("urutan")
      : Promise.resolve({ data: null }),
  ]);

  const lingkup = sesi.isAdmin
    ? (daftarUpt?.find((u) => u.id === uptId)?.nama ?? "Seluruh UPT")
    : (sesi.upt?.nama ?? "UPT Anda");

  // Kartu ringkas memakai aturan yang sama dengan Dashboard: yang dihitung
  // "Sudah Dinilai" hanya yang sudah diajukan atau disetujui, jadi angka
  // berlabel sama di kedua halaman selalu sama. Tabel di bawahnya tetap
  // memuat nilai sementara Draft dan Perlu Revisi, ditandai kolom Status.
  const sudahDinilai = rekap.baris.filter(
    (b) => b.total !== null && b.status !== null && STATUS_SUDAH_DINILAI.includes(b.status),
  );
  const jumlahDisetujui = rekap.baris.filter((b) => b.status === "disetujui").length;
  const rataIksi = sudahDinilai.length
    ? sudahDinilai.reduce((a, b) => a + (b.total ?? 0), 0) / sudahDinilai.length
    : null;
  const kategoriRata = rataIksi === null ? null : kategoriIksi(rataIksi);
  const distribusi: Record<KategoriIksi, number> = { SANGAT_BAIK: 0, BAIK: 0, KURANG: 0, JELEK: 0 };
  for (const b of sudahDinilai) if (b.kategori) distribusi[b.kategori] += 1;

  return (
    <>
      <KepalaHalaman
        judul="Rekapitulasi"
        deskripsi={`Nilai IKSI tiap D.I. · ${lingkup} · ${triwulan} ${tahun}`}
        aksi={
          <>
            {sesi.isAdmin && daftarUpt ? <PilihUpt daftar={daftarUpt} terpilih={uptParam} /> : null}
            <FilterPeriode tahun={tahun} triwulan={triwulan} />
            {/* Unduhan Excel rekap tinggal di sini, di samping tabel yang
                diunduh. Dulu menu terpisah "Ekspor Excel" (lihat nav.ts). */}
            <TombolUnduhRekap
              tahun={tahun}
              triwulan={triwulan}
              uptId={uptId}
              lingkup={lingkup}
              jumlahDi={rekap.baris.length}
              jumlahBernilai={rekap.jumlahDinilai}
              jumlahDisetujui={jumlahDisetujui}
            />
          </>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kartu className="px-4 py-3">
          <p className="text-xs text-slate-500">Daerah Irigasi</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-slate-900">
            {rekap.baris.length}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">{lingkup}</p>
        </Kartu>
        <Kartu className="px-4 py-3">
          <p className="text-xs text-slate-500">Sudah Dinilai</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-slate-900">
            {sudahDinilai.length}
            <span className="ml-1 text-sm font-normal text-slate-400">
              / {rekap.baris.length}
            </span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Diajukan atau disetujui, {jumlahDisetujui} sudah disetujui
          </p>
        </Kartu>
        <Kartu className="px-4 py-3">
          <p className="text-xs text-slate-500">Rata-rata IKSI</p>
          <p className="mt-1 flex items-center gap-2">
            <span className="text-xl font-semibold tabular-nums text-slate-900">
              {rataIksi === null ? "–" : formatAngka(rataIksi, 2)}
            </span>
            {kategoriRata ? (
              <Lencana nada={nadaKategori(kategoriRata)}>
                {INFO_KATEGORI_IKSI[kategoriRata].singkat}
              </Lencana>
            ) : null}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Dari D.I. yang sudah dinilai</p>
        </Kartu>
        <Kartu className="px-4 py-3">
          <p className="text-xs text-slate-500">Distribusi Kategori</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {URUTAN_KATEGORI.map((k) => (
              <Lencana key={k} nada={nadaKategori(k)}>
                {INFO_KATEGORI_IKSI[k].singkat} {distribusi[k]}
              </Lencana>
            ))}
          </div>
        </Kartu>
      </div>

      <Kartu>
        <KartuIsi>
          <TabelRekap baris={rekap.baris} />
        </KartuIsi>
      </Kartu>
    </>
  );
}
