import { cookies } from "next/headers";
import Link from "next/link";

import { ArrowRight, CheckCircle2, ChevronRight, Gauge, Inbox, MapPin } from "lucide-react";

import { BilahStatus } from "@/components/dasbor/bilah-status";
import { GrafikKategori, GrafikUpt } from "@/components/dasbor/grafik";
import { KartuStatistik } from "@/components/dasbor/kartu-statistik";
import { PanelTindakan } from "@/components/dasbor/panel-tindakan";
import { FilterPeriode } from "@/components/layout/filter-periode";
import { KepalaHalaman } from "@/components/layout/kepala-halaman";
import { BilahProgres, Kartu, KartuIsi, KartuJudul, KartuKepala, Lencana } from "@/components/ui";
import { BarisTabel } from "@/components/ui/baris-tabel";
import { ambilSesi } from "@/lib/auth";
import { ambilRingkasan } from "@/lib/data/ringkasan";
import { INFO_KATEGORI_IKSI, kategoriIksi } from "@/lib/iksi/scoring";
import { bacaPeriode } from "@/lib/periode";
import { formatAngka, formatPersen } from "@/lib/utils";
import { KUKI_ANTREAN, URUTAN_KATEGORI, nadaKategori } from "@/lib/tampilan";

export default async function HalamanDasbor({ searchParams }: PageProps<"/dasbor">) {
  const sp = await searchParams;
  const { tahun, triwulan } = bacaPeriode(sp);

  // Sesi dan data ringkasan diambil bersamaan. Ringkasan cukup diberi JANJI
  // UPT-nya, karena query-nya sendiri tidak menunggu siapa yang masuk.
  const janjiSesi = ambilSesi();
  const [sesi, r, kuki] = await Promise.all([
    janjiSesi,
    ambilRingkasan(
      tahun,
      triwulan,
      janjiSesi.then((s) => (s.isAdmin ? null : s.profil.upt_id)),
    ),
    cookies(),
  ]);
  const persenSelesai = r.jumlahDi > 0 ? (r.selesai / r.jumlahDi) * 100 : 0;

  const periode = { tahun: String(tahun), triwulan };
  /** Rekapitulasi pada periode yang sama, disaring ke satu UPT. */
  const tautanRekap = (uptId: number) =>
    `/rekap?${new URLSearchParams({ ...periode, upt: String(uptId) })}`;

  return (
    <>
      <KepalaHalaman
        judul={`Selamat datang, ${sesi.profil.nama.split(" ")[0]}`}
        deskripsi={
          sesi.isAdmin
            ? "Ringkasan penilaian kinerja sistem irigasi seluruh UPT Regional."
            : `Ringkasan penilaian ${sesi.upt?.nama ?? ""}.`
        }
        aksi={<FilterPeriode tahun={tahun} triwulan={triwulan} />}
      />

      {/* Yang menunggu tindakan, dari semua periode. Sumbernya sama dengan
          lonceng pemberitahuan, jadi angkanya selalu cocok. Bawaannya
          terlipat satu baris; pilihan buka/tutupnya diingat lewat cookie. */}
      <PanelTindakan terbukaAwal={kuki.get(KUKI_ANTREAN)?.value === "1"} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KartuStatistik
          label="Daerah Irigasi"
          nilai={formatAngka(r.jumlahDi, 0)}
          satuan="D.I."
          keterangan={sesi.isAdmin ? "Seluruh kabupaten" : (sesi.upt?.nama ?? undefined)}
          ikon={MapPin}
        />
        <KartuStatistik
          label="Sudah Dinilai"
          nilai={formatAngka(r.selesai, 0)}
          satuan={`/ ${formatAngka(r.jumlahDi, 0)}`}
          keterangan={`${formatPersen(persenSelesai, 1)} dari target periode ini`}
          ikon={CheckCircle2}
          nada={persenSelesai >= 100 ? "hijau" : persenSelesai > 0 ? "kuning" : "biru"}
        />
        <KartuStatistik
          label="Rata-rata IKSI"
          nilai={r.rataIksi === null ? "–" : formatAngka(r.rataIksi, 2)}
          satuan={r.rataIksi === null ? undefined : "%"}
          keterangan={
            r.rataIksi === null
              ? "Belum ada penilaian final"
              : INFO_KATEGORI_IKSI[kategoriIksi(r.rataIksi)].label
          }
          ikon={Gauge}
          nada={
            r.rataIksi === null
              ? "biru"
              : r.rataIksi >= 80
                ? "hijau"
                : r.rataIksi >= 55
                  ? "kuning"
                  : "merah"
          }
        />
        {/* Dulu "Dalam Proses" (draft + revisi dijumlah jadi satu). Rincian
            itu kini ada di kartu Status Penilaian di bawah. */}
        <KartuStatistik
          label="Menunggu Verifikasi"
          nilai={formatAngka(r.perStatus.diajukan, 0)}
          satuan="penilaian"
          keterangan={
            sesi.isAdmin ? "Diajukan UPT, belum diperiksa" : "Sedang diperiksa Administrator"
          }
          ikon={Inbox}
          nada={r.perStatus.diajukan > 0 ? "kuning" : "biru"}
        />
      </div>

      <div className="mt-4">
        <BilahStatus
          perStatus={r.perStatus}
          jumlahDi={r.jumlahDi}
          tahun={tahun}
          triwulan={triwulan}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Kartu>
          <KartuKepala className="flex items-center justify-between">
            <KartuJudul>Distribusi Kategori Kinerja</KartuJudul>
            <span className="text-xs text-slate-400">
              {tahun} · {triwulan}
            </span>
          </KartuKepala>
          <KartuIsi>
            <GrafikKategori distribusi={r.distribusi} />
            <dl className="mt-2 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4">
              {URUTAN_KATEGORI.map((k) => (
                <div key={k}>
                  <dt className="text-[11px] text-slate-500">{INFO_KATEGORI_IKSI[k].rentang}</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-slate-800">
                    {r.distribusi[k]}{" "}
                    <span className="text-xs font-normal text-slate-400">
                      {INFO_KATEGORI_IKSI[k].singkat}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </KartuIsi>
        </Kartu>

        <Kartu>
          <KartuKepala>
            <KartuJudul>
              {sesi.isAdmin ? "Rata-rata IKSI per UPT" : "Rata-rata IKSI UPT Anda"}
            </KartuJudul>
          </KartuKepala>
          <KartuIsi>
            <GrafikUpt baris={r.perUpt} />
          </KartuIsi>
        </Kartu>
      </div>

      <Kartu className="mt-4">
        <KartuKepala className="flex items-center justify-between">
          <KartuJudul>Progres Pengisian per UPT</KartuJudul>
          <Link
            href={`/rekap?${new URLSearchParams(periode)}`}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700 transition-colors hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-200 dark:hover:bg-brand-500/25"
          >
            Lihat rekapitulasi
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </KartuKepala>
        <div className="scroll-halus overflow-x-auto">
          <table className="w-full min-w-190 text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                <th className="px-5 py-3 font-medium">UPT Regional</th>
                <th className="px-5 py-3 text-right font-medium">D.I.</th>
                {/* "Dinilai" = diajukan + disetujui, sama dengan kartu Sudah
                    Dinilai. Dulu berjudul "Selesai", yang di papan Penilaian
                    justru berarti disetujui saja. */}
                <th className="px-5 py-3 text-right font-medium">Dinilai</th>
                <th className="px-5 py-3 text-right font-medium">Menunggu</th>
                <th className="px-5 py-3 font-medium">Progres</th>
                <th className="px-5 py-3 text-right font-medium">Rata-rata IKSI</th>
                <th className="px-5 py-3 font-medium">Kategori</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {r.perUpt.map((u) => {
                const persen = u.jumlahDi > 0 ? (u.selesai / u.jumlahDi) * 100 : 0;
                const kat = u.rataIksi === null ? null : kategoriIksi(u.rataIksi);
                return (
                  <BarisTabel
                    key={u.uptId}
                    href={tautanRekap(u.uptId)}
                    className="hover:bg-slate-50/60"
                  >
                    <td className="px-5 py-3 font-medium text-slate-800">
                      <Link
                        href={tautanRekap(u.uptId)}
                        className="block group-hover:text-brand-700"
                      >
                        {u.nama}
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums text-slate-600">
                      {u.jumlahDi}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums text-slate-600">
                      {u.selesai}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums">
                      {u.diajukan > 0 ? (
                        <span
                          className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200"
                          title={`${u.diajukan} menunggu verifikasi`}
                        >
                          {u.diajukan}
                        </span>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <BilahProgres nilai={persen} className="w-28" />
                        <span className="w-10 text-right text-xs tabular-nums text-slate-500">
                          {persen.toFixed(0)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right font-medium tabular-nums text-slate-800">
                      {u.rataIksi === null ? "–" : formatAngka(u.rataIksi, 2)}
                    </td>
                    <td className="px-5 py-3">
                      {kat ? (
                        <Lencana nada={nadaKategori(kat)}>{INFO_KATEGORI_IKSI[kat].label}</Lencana>
                      ) : (
                        <span className="text-xs text-slate-400">–</span>
                      )}
                    </td>

                    <td className="pr-4">
                      <Link
                        href={tautanRekap(u.uptId)}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-brand-50 hover:text-brand-600"
                        aria-label={`Lihat rekapitulasi ${u.nama}`}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </td>
                  </BarisTabel>
                );
              })}
            </tbody>
          </table>
        </div>
      </Kartu>
    </>
  );
}
