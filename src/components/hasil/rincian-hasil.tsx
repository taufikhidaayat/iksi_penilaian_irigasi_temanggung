import Link from "next/link";

import { AlertTriangle, ChevronRight, Info } from "lucide-react";

import {
  BilahProgres,
  IkonExcel,
  Kartu,
  KartuIsi,
  KartuJudul,
  KartuKepala,
  Lencana,
  Tombol,
} from "@/components/ui";
import { INDIKATOR_PER_UNIT } from "@/lib/iksi/per-bangunan";
import {
  ANAK_BY_PARENT,
  INFO_KATEGORI_IKSI,
  INFO_KATEGORI_KONDISI,
  KOMPONEN_UTAMA,
  NODE_BY_KODE,
  bobotEfektif,
  isRelevan,
  kategoriIksi,
  kategoriKondisi,
  type HasilSkor,
} from "@/lib/iksi/scoring";
import type {
  DeskriptorKondisi,
  IndikatorNode,
  KantongLumpur,
  KategoriKondisi,
  NilaiInput,
} from "@/lib/iksi/types";
import type { DaerahIrigasi, Penilaian } from "@/lib/supabase/types";
import { INFO_STATUS, nadaKategori } from "@/lib/tampilan";
import { cn, formatAngka } from "@/lib/utils";

import { TombolUnduhHasil } from "./tombol-unduh-hasil";

/*
 * Tampilan hasil penilaian satu D.I.
 *
 * Seluruhnya komponen server: isinya laporan baca-saja, tidak ada yang perlu
 * dihidupkan di browser selain tombol unduh. Tabelnya mengikuti kolom sheet
 * "Form Penilaian" (No, Uraian, Bobot Standar, Bobot Realisasi, empat kolom
 * Kondisi, Keterangan), supaya yang dilihat di layar sama dengan yang
 * terunduh. Bedanya satu: isian yang di Excel berupa baris kuning di bawah
 * deskriptor, di sini jadi kolom Nilai, dan kolom kondisi yang sesuai dengan
 * nilainya disorot.
 */

const URUTAN_KONDISI: KategoriKondisi[] = ["JELEK", "SEDANG", "BAIK", "BAIK_SEKALI"];

const KUNCI_DESKRIPTOR: Record<KategoriKondisi, keyof DeskriptorKondisi> = {
  JELEK: "jelek",
  SEDANG: "sedang",
  BAIK: "baik",
  BAIK_SEKALI: "baikSekali",
};

/** Sorotan kolom kondisi yang terpilih, senada dengan kartu indikator di form. */
const SOROT_KONDISI: Record<KategoriKondisi, string> = {
  JELEK: "bg-rose-50 font-medium text-rose-800 ring-1 ring-rose-300 ring-inset",
  SEDANG: "bg-amber-50 font-medium text-amber-800 ring-1 ring-amber-300 ring-inset",
  BAIK: "bg-sky-50 font-medium text-sky-800 ring-1 ring-sky-300 ring-inset",
  BAIK_SEKALI: "bg-emerald-50 font-medium text-emerald-800 ring-1 ring-emerald-300 ring-inset",
};

const TEKS_KONDISI: Record<KategoriKondisi, string> = {
  JELEK: "text-rose-600",
  SEDANG: "text-amber-600",
  BAIK: "text-sky-600",
  BAIK_SEKALI: "text-emerald-600",
};

/** Indentasi Uraian per kedalaman node; komponen (level 1) jadi judul kartu. */
const INDEN = ["pl-3", "pl-3", "pl-3", "pl-6", "pl-9", "pl-12", "pl-14"];

/** Angka gaya Indonesia tanpa nol berlebih: 13, 0,8, 0,188. */
function angkaRingkas(v: number, maksDesimal = 3): string {
  return v.toLocaleString("id-ID", { maximumFractionDigits: maksDesimal });
}

/** Bobot apa adanya seperti di Excel; bobot angka biasa ditulis dengan koma. */
function teksBobot(label: string): string {
  return /^\d+(\.\d+)?$/.test(label) ? angkaRingkas(Number(label)) : label;
}

function adaNilai(v: number | null | undefined): v is number {
  return v !== null && v !== undefined;
}

/** Daun relevan di bawah sebuah node, untuk menghitung kelengkapan per komponen. */
function daunRelevan(kode: string, kl: KantongLumpur): string[] {
  const node = NODE_BY_KODE.get(kode);
  if (!node || !isRelevan(node, kl)) return [];
  if (node.agregasi === "leaf") return [kode];
  return (ANAK_BY_PARENT.get(kode) ?? []).flatMap((k) => daunRelevan(k, kl));
}

/** Node di bawah sebuah komponen, urut seperti baris Excel. */
function turunan(kode: string): IndikatorNode[] {
  return (ANAK_BY_PARENT.get(kode) ?? []).flatMap((k) => {
    const node = NODE_BY_KODE.get(k)!;
    return [node, ...turunan(k)];
  });
}

/* ------------------------------------------------------------------ */
/* Identitas                                                           */
/* ------------------------------------------------------------------ */

function Butir({ label, isi }: { label: string; isi: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm font-medium wrap-break-word text-slate-900 dark:text-slate-100">
        {isi}
      </dd>
    </div>
  );
}

function teksLuas(v: number | null): React.ReactNode {
  return v === null || v === undefined ? (
    <span className="font-normal text-slate-400">Belum tercatat</span>
  ) : (
    formatAngka(Number(v), 2)
  );
}

export function KartuIdentitas({
  di,
  uptNama,
  penilaian,
  tahun,
  triwulan,
}: {
  di: DaerahIrigasi;
  uptNama: string | null;
  /** Null bila D.I. ini belum dinilai pada periode terpilih. */
  penilaian: Penilaian | null;
  tahun: number;
  triwulan: string;
}) {
  const status = penilaian ? INFO_STATUS[penilaian.status] : null;

  return (
    <Kartu className="min-w-0">
      <KartuKepala className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <KartuJudul className="text-base">{di.nama}</KartuJudul>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Kode {di.kode}
            {uptNama ? ` · ${uptNama}` : null}
          </p>
        </div>
        {status ? (
          <Lencana nada={status.nada} title={status.keterangan}>
            {status.label}
          </Lencana>
        ) : (
          <Lencana>Belum Dinilai</Lencana>
        )}
      </KartuKepala>
      <KartuIsi>
        {/* Tiga kelompok sejajar dengan kepala sheet Form Penilaian. */}
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-3">
          <div className="space-y-3">
            <Butir label="Nama D.I. / Kode" isi={`${di.nama} / ${di.kode}`} />
            <Butir label="Kecamatan" isi={di.kecamatan ?? "–"} />
            <Butir label="Desa/Kelurahan" isi={di.desa ?? "–"} />
          </div>
          <div className="space-y-3">
            <Butir label="Luas Baku (Ha)" isi={teksLuas(di.luas_baku)} />
            <Butir label="Luas Potensial (Ha)" isi={teksLuas(di.luas_potensial)} />
            <Butir label="Luas Fungsional (Ha)" isi={teksLuas(di.luas_fungsional)} />
          </div>
          <div className="space-y-3">
            <Butir label="UPT" isi={uptNama ?? "–"} />
            <Butir label="Triwulan" isi={triwulan} />
            <Butir label="Tahun" isi={tahun} />
          </div>
        </dl>

        {penilaian ? (
          <dl className="mt-5 grid gap-x-8 gap-y-3 border-t border-slate-100 pt-4 sm:grid-cols-3 dark:border-slate-800">
            <Butir
              label="Kantong Lumpur"
              isi={penilaian.kantong_lumpur === "ada" ? "Ada" : "Tidak ada"}
            />
            <Butir
              label="Jumlah P3A / GP3A"
              isi={`${penilaian.jumlah_p3a ?? "–"} / ${penilaian.jumlah_gp3a ?? "–"}`}
            />
            <Butir
              label="Terakhir Diperbarui"
              isi={new Date(penilaian.updated_at).toLocaleString("id-ID", {
                timeZone: "Asia/Jakarta",
                day: "numeric",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            />
          </dl>
        ) : null}
      </KartuIsi>
    </Kartu>
  );
}

/* ------------------------------------------------------------------ */
/* Ringkasan nilai                                                     */
/* ------------------------------------------------------------------ */

/**
 * Label tautan ke form isian di aplikasi, menurut apa yang bisa dikerjakan
 * pembukanya di sana. Sengaja tidak memakai kata "Form Penilaian": itu nama
 * berkas Excel yang diunduh tombol hijau di atasnya.
 */
function labelBukaIsian(status: Penilaian["status"], isAdmin: boolean): string {
  if (isAdmin && status === "diajukan") return "Periksa dan Verifikasi";
  if (!isAdmin && (status === "draft" || status === "revisi")) return "Lanjutkan Mengisi";
  return "Lihat Isian Penilaian";
}

export function KartuNilai({
  skor,
  penilaian,
  namaDi,
  isAdmin,
}: {
  skor: HasilSkor;
  penilaian: Penilaian;
  namaDi: string;
  isAdmin: boolean;
}) {
  const belumAda = skor.terisi === 0;
  const lengkap = skor.totalIndikator > 0 && skor.terisi >= skor.totalIndikator;
  const kategori = kategoriIksi(skor.total);
  const sisa = skor.totalIndikator - skor.terisi;

  return (
    <Kartu className="min-w-0">
      <KartuKepala className="flex items-center justify-between gap-2">
        <KartuJudul>Nilai IKSI</KartuJudul>
        {belumAda ? null : (
          <Lencana nada={nadaKategori(kategori)}>{INFO_KATEGORI_IKSI[kategori].singkat}</Lencana>
        )}
      </KartuKepala>
      <KartuIsi>
        <p className="flex items-baseline gap-1">
          <span className="text-3xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-50">
            {belumAda ? "–" : formatAngka(skor.total, 2)}
          </span>
          <span className="text-sm text-slate-400">/ 100</span>
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {belumAda
            ? "Belum ada indikator yang dinilai."
            : `${INFO_KATEGORI_IKSI[kategori].label}. ${INFO_KATEGORI_IKSI[kategori].tindakan}`}
        </p>

        {!lengkap && !belumAda ? (
          <p className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-[11px] leading-relaxed text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
            <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>
              <strong className="font-semibold">Nilai sementara.</strong> Masih ada {sisa} indikator
              yang belum diisi, jadi nilai akhirnya masih bisa berubah.
            </span>
          </p>
        ) : null}

        <div className="mt-4 space-y-2.5">
          {skor.komponen.map((k) => (
            <a
              key={k.kode}
              href={`#komponen-${k.kode}`}
              className="group block rounded-md transition-colors"
              title={`Lihat rincian ${k.label}`}
            >
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="truncate text-slate-600 group-hover:text-brand-700 dark:text-slate-300">
                  <span className="font-mono text-slate-400">{k.nomor}</span> {k.label}
                </span>
                <span className="shrink-0 font-mono text-slate-700 tabular-nums dark:text-slate-200">
                  {skor.nilai.get(k.kode) == null ? "–" : formatAngka(k.nilai, 2)}
                  <span className="text-slate-400">/{k.bobot}</span>
                </span>
              </div>
              <BilahProgres nilai={k.nilai} maks={k.bobot} className="mt-1 h-1.5" />
            </a>
          ))}
        </div>

        <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-baseline justify-between text-xs">
            <span className="text-slate-600 dark:text-slate-300">Kelengkapan</span>
            <span className="font-mono text-slate-700 tabular-nums dark:text-slate-200">
              {skor.terisi}/{skor.totalIndikator}
            </span>
          </div>
          <BilahProgres
            nilai={skor.terisi}
            maks={skor.totalIndikator}
            className="mt-1.5"
            warnaBilah={lengkap ? "bg-emerald-500" : "bg-brand-600"}
          />
        </div>

        <div className="mt-5 space-y-2">
          <TombolUnduhHasil penilaianId={penilaian.id} namaDi={namaDi} />
          <Link href={`/penilaian/${penilaian.id}`} className="block">
            <Tombol varian="garis" className="w-full">
              {labelBukaIsian(penilaian.status, isAdmin)}
              <ChevronRight className="h-4 w-4" aria-hidden />
            </Tombol>
          </Link>
        </div>

        <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          <Info className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>
            Berkas <IkonExcel className="inline h-3 w-3 text-excel-600" /> mengikuti sheet{" "}
            <em>&ldquo;Form Penilaian&rdquo;</em> file master IKSI, lengkap dengan rumusnya. Status
            dan kelengkapan penilaian ikut tercetak di bawah judul.
          </span>
        </p>
      </KartuIsi>
    </Kartu>
  );
}

/* ------------------------------------------------------------------ */
/* Rincian per komponen                                                */
/* ------------------------------------------------------------------ */

function SelNilai({
  node,
  nilai,
  relevan,
}: {
  node: IndikatorNode;
  nilai: number | null | undefined;
  relevan: boolean;
}) {
  if (!relevan) return <span className="text-[11px] text-slate-400">Tidak berlaku</span>;
  if (!adaNilai(nilai)) {
    return <span className="text-[11px] font-medium text-amber-600">Belum diisi</span>;
  }
  const kat = kategoriKondisi(nilai);
  return (
    <>
      <span className="induk block text-sm">{angkaRingkas(nilai, 2)}</span>
      <span className={cn("block font-sans text-[10px] font-medium", TEKS_KONDISI[kat])}>
        {INFO_KATEGORI_KONDISI[kat].label}
      </span>
      {INDIKATOR_PER_UNIT.has(node.kode) ? (
        <span className="block font-sans text-[10px] text-slate-400">rata-rata</span>
      ) : null}
    </>
  );
}

function BarisIndikator({
  node,
  nilai,
  nilaiNode,
  keterangan,
  kantongLumpur,
  kolomKeterangan,
}: {
  node: IndikatorNode;
  nilai: NilaiInput;
  nilaiNode: ReadonlyMap<string, number | null>;
  keterangan: Record<string, string>;
  kantongLumpur: KantongLumpur;
  kolomKeterangan: boolean;
}) {
  const relevan = isRelevan(node, kantongLumpur);
  const realisasi = nilaiNode.get(node.kode);
  const daun = node.agregasi === "leaf";
  const v = daun && relevan ? nilai[node.kode] : null;
  const kat = adaNilai(v) ? kategoriKondisi(v) : null;

  // Gaya dasar sel ada di `.tabel-hasil` (globals.css); di sini hanya yang
  // berbeda per baris. Lihat catatan di sana soal ukuran HTML.
  return (
    <tr
      data-redup={relevan ? undefined : ""}
      className={!daun && node.level === 2 ? "bg-slate-50/70 dark:bg-slate-800/40" : undefined}
    >
      <td data-angka="" className={daun ? undefined : "induk"}>
        {node.nomor}
      </td>
      <td className={INDEN[Math.min(node.level, INDEN.length - 1)]}>
        <span className={daun ? "text-(--teks)" : "induk"}>{node.label}</span>
        {daun && INDIKATOR_PER_UNIT.has(node.kode) ? (
          <span className="mt-1 block w-fit rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-medium text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
            Rata-rata per bangunan
          </span>
        ) : null}
        {node.catatan ? (
          <span className="mt-0.5 block text-[10px] text-slate-400">{node.catatan}</span>
        ) : null}
        {!relevan ? (
          <span className="mt-0.5 block text-[10px]">
            Tidak berlaku: {kantongLumpur === "ada" ? "D.I. punya" : "D.I. tanpa"} kantong lumpur
          </span>
        ) : null}
      </td>
      <td data-angka="">{teksBobot(node.bobotLabel)}</td>
      <td data-angka="" className={daun ? "text-(--teks)" : "induk"}>
        {relevan && adaNilai(realisasi) ? angkaRingkas(realisasi) : "–"}
      </td>

      {daun ? (
        URUTAN_KONDISI.map((k) => (
          <td
            key={k}
            data-kondisi=""
            className={kat === k ? SOROT_KONDISI[k] : kat ? "text-slate-400" : undefined}
          >
            {node.kondisi?.[KUNCI_DESKRIPTOR[k]] ?? ""}
          </td>
        ))
      ) : (
        <td colSpan={4} />
      )}

      <td data-angka="">{daun ? <SelNilai node={node} nilai={v} relevan={relevan} /> : null}</td>
      {kolomKeterangan ? (
        <td className="text-[11px] leading-snug whitespace-pre-line">
          {daun ? (keterangan[node.kode] ?? "") : ""}
        </td>
      ) : null}
    </tr>
  );
}

/** Dua isian di bawah judul Komponen VI pada Form Penilaian (H413 dan H414). */
function BarisJumlah({
  label,
  nilai,
  kolomKeterangan,
}: {
  label: string;
  nilai: number | null;
  kolomKeterangan: boolean;
}) {
  return (
    <tr>
      <td />
      <td className="pl-3 text-(--teks)">{label}</td>
      <td />
      <td />
      <td colSpan={4} />
      <td data-angka="">
        {nilai === null ? (
          <span className="font-sans text-[11px] font-medium text-amber-600">Belum diisi</span>
        ) : (
          <span className="induk text-sm">{nilai}</span>
        )}
      </td>
      {kolomKeterangan ? <td /> : null}
    </tr>
  );
}

export function RincianKomponen({
  kodeKomponen,
  skor,
  nilai,
  keterangan,
  kantongLumpur,
  jumlahP3a,
  jumlahGp3a,
}: {
  kodeKomponen: string;
  skor: HasilSkor;
  nilai: NilaiInput;
  keterangan: Record<string, string>;
  kantongLumpur: KantongLumpur;
  jumlahP3a: number | null;
  jumlahGp3a: number | null;
}) {
  const komponen = NODE_BY_KODE.get(kodeKomponen)!;
  const bobot = bobotEfektif(komponen, kantongLumpur);
  const nilaiKomponen = skor.nilai.get(kodeKomponen) ?? null;
  const baris = turunan(kodeKomponen);
  const daun = daunRelevan(kodeKomponen, kantongLumpur);
  const terisi = daun.filter((k) => adaNilai(nilai[k])).length;
  const kolomKeterangan = baris.some((n) => keterangan[n.kode]);
  const th =
    "border-b border-slate-200 px-2 py-2 text-center text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300";

  return (
    <Kartu id={`komponen-${kodeKomponen}`} className="min-w-0 scroll-mt-6 overflow-hidden">
      <KartuKepala className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <KartuJudul>
            <span className="mr-1.5 font-mono text-brand-600">{komponen.nomor}</span>
            {komponen.label}
          </KartuJudul>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {terisi} dari {daun.length} indikator terisi
          </p>
        </div>
        <div className="w-44 shrink-0">
          <p className="text-right font-mono text-sm text-slate-700 tabular-nums dark:text-slate-200">
            <span className="font-semibold text-slate-900 dark:text-slate-50">
              {nilaiKomponen === null ? "–" : formatAngka(nilaiKomponen, 2)}
            </span>
            <span className="text-slate-400"> / {bobot}</span>
          </p>
          <BilahProgres nilai={nilaiKomponen ?? 0} maks={bobot} className="mt-1 h-1.5" />
        </div>
      </KartuKepala>

      <div className="scroll-tabel overflow-x-auto">
        <table
          className={cn(
            "tabel-hasil w-full border-collapse text-xs",
            kolomKeterangan ? "min-w-290" : "min-w-245",
          )}
        >
          <thead className="bg-slate-50 dark:bg-slate-800/60">
            <tr>
              <th className={cn(th, "w-12")}>No</th>
              <th className={cn(th, "min-w-60 text-left")}>Uraian</th>
              <th className={cn(th, "w-20")}>
                Bobot Standar
                <span className="block font-normal text-slate-400">(%)</span>
              </th>
              <th className={cn(th, "w-20")}>
                Bobot Realisasi
                <span className="block font-normal text-slate-400">(%)</span>
              </th>
              {URUTAN_KONDISI.map((k) => (
                <th key={k} className={cn(th, "w-28")}>
                  Kondisi {INFO_KATEGORI_KONDISI[k].label}
                  <span className="block font-normal text-slate-400">
                    ({INFO_KATEGORI_KONDISI[k].rentang})
                  </span>
                </th>
              ))}
              <th className={cn(th, "w-20")}>Nilai</th>
              {kolomKeterangan ? <th className={cn(th, "w-44")}>Keterangan</th> : null}
            </tr>
          </thead>
          <tbody>
            {kodeKomponen === "VI" ? (
              <>
                <BarisJumlah label="Jumlah P3A (buah)" nilai={jumlahP3a} kolomKeterangan={kolomKeterangan} />
                <BarisJumlah label="Jumlah GP3A (buah)" nilai={jumlahGp3a} kolomKeterangan={kolomKeterangan} />
              </>
            ) : null}
            {baris.map((node) => (
              <BarisIndikator
                key={node.kode}
                node={node}
                nilai={nilai}
                nilaiNode={skor.nilai}
                keterangan={keterangan}
                kantongLumpur={kantongLumpur}
                kolomKeterangan={kolomKeterangan}
              />
            ))}
          </tbody>
        </table>
      </div>
    </Kartu>
  );
}

/** Seluruh rincian, satu kartu per komponen I..VI. */
export function RincianHasil(props: Omit<Parameters<typeof RincianKomponen>[0], "kodeKomponen">) {
  return (
    <div className="space-y-4">
      {KOMPONEN_UTAMA.map((k) => (
        <RincianKomponen key={k.kode} kodeKomponen={k.kode} {...props} />
      ))}
    </div>
  );
}
