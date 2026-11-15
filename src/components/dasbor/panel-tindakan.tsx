"use client";

import Link from "next/link";
import { useId, useState } from "react";

import {
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Hourglass,
  Inbox,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";

import { itemBaru, teksKejadian, usePemberitahuan } from "@/components/layout/pemberitahuan";
import { Kartu } from "@/components/ui";
import { INFO_KATEGORI_IKSI, kategoriIksi } from "@/lib/iksi/scoring";
import { type ItemPemberitahuan, waktuKejadian, waktuRelatif } from "@/lib/pemberitahuan";
import type { PeriodeTriwulan } from "@/lib/supabase/types";
import { KUKI_ANTREAN } from "@/lib/tampilan";
import { cn, formatAngka } from "@/lib/utils";

/**
 * Panel teratas Dashboard: apa yang menunggu tindakan pengguna ini.
 *
 * Sumbernya SAMA dengan lonceng dan angka di menu Penilaian (konteks
 * pemberitahuan), bukan query tersendiri, jadi ketiganya tidak pernah
 * menyebut angka yang berbeda. Hitungannya mencakup SEMUA periode, karena
 * pengajuan triwulan lalu tetap harus diperiksa walau Dashboard sedang
 * menampilkan triwulan ini.
 *
 * Bawaannya terlipat jadi satu baris ringkasan. Panel ini pengingat, bukan
 * tempat bekerja: daftar lengkapnya ada di papan Penilaian, dan Dashboard
 * tetap harus memperlihatkan kartu angka dan grafiknya tanpa digulir jauh.
 *
 * Bila ada yang masuk sesudah pengguna terakhir melihat, bingkainya diberi
 * garis cahaya berjalan dan label "N baru" berdenyut. Keduanya hilang begitu
 * ada aksi: panel dibuka atau ditutup, sebuah pengajuan atau chip periode
 * diklik, atau lonceng dibuka. Patokan "sudah dilihat"-nya sama dengan
 * penanda "Baru" di lonceng, jadi keduanya selalu sepakat.
 */
export function PanelTindakan({ terbukaAwal }: { terbukaAwal: boolean }) {
  const { isAdmin, data } = usePemberitahuan();
  if (!data) return null;
  return isAdmin ? <PanelAdmin terbukaAwal={terbukaAwal} /> : <PanelUpt terbukaAwal={terbukaAwal} />;
}

/** Baris yang tampil begitu panel dibuka. Sisanya lewat "Tampilkan semua". */
const BARIS_AWAL = 5;
/** Chip periode di kepala panel; selebihnya diringkas jadi "+N". */
const CHIP_MAKS = 3;

const tautanPapan = (tahun: number, triwulan: PeriodeTriwulan) =>
  `/penilaian?${new URLSearchParams({ tahun: String(tahun), triwulan })}`;

/* ------------------------------------------------------------------ */
/* Penanda "baru"                                                      */
/* ------------------------------------------------------------------ */

/**
 * Item tindakan yang terjadi sesudah pengguna terakhir melihat.
 *
 * `idBaru` juga memuat item yang baru saat panel dibuka, dan dipertahankan
 * selama panel terbuka: begitu panel dibuka, semuanya langsung tercatat sudah
 * dilihat, tetapi label "Baru" di barisnya tetap tampil supaya pengguna tahu
 * mana yang baru masuk. Label itu hilang saat panel ditutup.
 */
function useSorotBaru(tindakan: ItemPemberitahuan[]) {
  const { dilihatPada, tandaiDilihat } = usePemberitahuan();
  const [disorot, setDisorot] = useState<ReadonlySet<string>>(() => new Set());

  const belumDilihat = tindakan.filter((i) => itemBaru(i, dilihatPada));
  const idBaru = new Set(disorot);
  for (const i of belumDilihat) idBaru.add(i.id);

  /** Aksi pada panel. `buka` diisi bila aksinya membuka/menutup panel. */
  function tindak(buka?: boolean) {
    if (buka === true) setDisorot(idBaru);
    else if (buka === false) setDisorot(new Set());
    if (belumDilihat.length > 0) tandaiDilihat();
  }

  return { belumDilihat, idBaru, tindak };
}

/** Yang baru diletakkan paling atas (terbaru dulu), sisanya urutan antrean. */
function baruDulu(
  idBaru: ReadonlySet<string>,
  tindakan: ItemPemberitahuan[],
  antrean: ItemPemberitahuan[],
): ItemPemberitahuan[] {
  const atas = tindakan.filter((i) => idBaru.has(i.id));
  const ada = new Set(atas.map((i) => i.id));
  return [...atas, ...antrean.filter((i) => !ada.has(i.id))];
}

/* ------------------------------------------------------------------ */
/* Administrator                                                       */
/* ------------------------------------------------------------------ */

function PanelAdmin({ terbukaAwal }: { terbukaAwal: boolean }) {
  const { data, ringkas, sekarang } = usePemberitahuan();
  const tindakan = ringkas?.tindakan ?? [];
  const sorot = useSorotBaru(tindakan);
  if (!data) return null;

  const { diajukan, revisi } = data.jumlah;

  if (diajukan === 0) {
    return (
      <Pita nada="hijau" ikon={CheckCircle2}>
        <span className="font-medium">Tidak ada pengajuan yang menunggu verifikasi.</span>{" "}
        {revisi > 0
          ? `${revisi} penilaian dikembalikan dan masih menunggu perbaikan UPT.`
          : "Semua pengajuan sudah diperiksa."}
      </Pita>
    );
  }

  const terlama = data.antrean[0];
  const terbaruBelumDilihat = sorot.belumDilihat[0];
  const periode = data.perPeriode.filter((p) => p.diajukan > 0);
  const chip = periode.slice(0, CHIP_MAKS);
  const lebih = periode.slice(CHIP_MAKS);

  // Selagi ada yang belum dilihat, kalimat kedua menyebut yang paling baru,
  // bukan yang paling lama: itu yang membuat panelnya berdenyut.
  const subjudul = terbaruBelumDilihat
    ? `Terbaru: ${terbaruBelumDilihat.namaDi} dari ${terbaruBelumDilihat.namaUpt}, diajukan ${waktuRelatif(
        terbaruBelumDilihat.diajukanPada,
        sekarang,
      )}.`
    : (terlama
        ? `Terlama: ${terlama.namaDi}, diajukan ${waktuRelatif(terlama.diajukanPada, sekarang)}.`
        : "") + (revisi > 0 ? ` ${revisi} lainnya menunggu perbaikan UPT.` : "");

  return (
    <PanelLipat
      terbukaAwal={terbukaAwal}
      ikon={Inbox}
      judul={`${diajukan} penilaian menunggu verifikasi`}
      subjudul={subjudul}
      jumlahBaru={sorot.belumDilihat.length}
      onAlih={sorot.tindak}
      kanan={
        <>
          {/* Angka tiap chip cocok dengan grup "Menunggu verifikasi" di papan
              Penilaian periode itu. */}
          {chip.map((p) => (
            <Link
              key={`${p.tahun}-${p.triwulan}`}
              href={tautanPapan(p.tahun, p.triwulan)}
              onClick={() => sorot.tindak()}
              title={`Buka papan Penilaian ${p.triwulan} ${p.tahun}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600 transition-colors hover:border-brand-300 hover:text-brand-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              {p.triwulan} {p.tahun}
              <span className="rounded-full bg-amber-100 px-1.5 font-semibold tabular-nums text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                {p.diajukan}
              </span>
            </Link>
          ))}
          {lebih.length > 0 ? (
            <span
              className="text-xs text-slate-500"
              title={lebih.map((p) => `${p.triwulan} ${p.tahun}: ${p.diajukan}`).join("\n")}
            >
              +{lebih.length} periode
            </span>
          ) : null}
        </>
      }
    >
      <DaftarLipat
        items={baruDulu(sorot.idBaru, tindakan, data.antrean)}
        total={diajukan}
        baris={(item) => (
          <BarisAntrean
            key={item.id}
            item={item}
            sekarang={sekarang}
            tombol="Periksa"
            baru={sorot.idBaru.has(item.id)}
            onPilih={() => sorot.tindak()}
          />
        )}
        keteranganSisa={(tampil) => `Menampilkan ${tampil} dari ${diajukan} pengajuan.`}
        tautanSisa={
          terlama ? { href: tautanPapan(terlama.tahun, terlama.triwulan), label: "Buka papan Penilaian" } : null
        }
      />
    </PanelLipat>
  );
}

/* ------------------------------------------------------------------ */
/* Petugas UPT                                                         */
/* ------------------------------------------------------------------ */

function PanelUpt({ terbukaAwal }: { terbukaAwal: boolean }) {
  const { data, ringkas, sekarang } = usePemberitahuan();
  const revisi = ringkas?.tindakan ?? [];
  const sorot = useSorotBaru(revisi);
  if (!data || !ringkas) return null;

  const disetujui = ringkas.kabar;
  const diperiksa = data.jumlah.diajukan;

  const kabar =
    diperiksa > 0 || disetujui.length > 0 ? (
      <KabarUpt diperiksa={diperiksa} disetujui={disetujui} sekarang={sekarang} />
    ) : null;

  if (revisi.length === 0) {
    return kabar ? (
      <Pita nada="biru" ikon={Hourglass}>
        {kabar}
      </Pita>
    ) : null;
  }

  const terbaru = revisi[0];
  return (
    <PanelLipat
      terbukaAwal={terbukaAwal}
      ikon={RotateCcw}
      judul={`${data.jumlah.revisi} penilaian perlu direvisi`}
      subjudul={`Terbaru: ${terbaru.namaDi}, dikembalikan ${
        waktuRelatif(waktuKejadian(terbaru), sekarang) || "Administrator"
      }. Perbaiki lalu ajukan lagi.`}
      jumlahBaru={sorot.belumDilihat.length}
      onAlih={sorot.tindak}
    >
      <DaftarLipat
        items={baruDulu(sorot.idBaru, revisi, revisi)}
        total={data.jumlah.revisi}
        baris={(item) => (
          <BarisAntrean
            key={item.id}
            item={item}
            sekarang={sekarang}
            tombol="Perbaiki"
            baru={sorot.idBaru.has(item.id)}
            onPilih={() => sorot.tindak()}
          />
        )}
        keteranganSisa={(tampil) => `Menampilkan ${tampil} dari ${data.jumlah.revisi} penilaian.`}
        tautanSisa={{ href: "/penilaian", label: "Buka papan Penilaian" }}
      />
      {kabar ? (
        <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/30 dark:text-slate-300">
          {kabar}
        </div>
      ) : null}
    </PanelLipat>
  );
}

/** Keterangan tanpa tindakan: yang sedang diperiksa dan yang baru disetujui. */
function KabarUpt({
  diperiksa,
  disetujui,
  sekarang,
}: {
  diperiksa: number;
  disetujui: ItemPemberitahuan[];
  sekarang: number;
}) {
  const [a, b] = disetujui;
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {diperiksa > 0 ? <span>{diperiksa} pengajuan Anda sedang diperiksa Administrator.</span> : null}
      {a ? (
        <span className="inline-flex min-w-0 items-center gap-1.5" suppressHydrationWarning>
          <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden />
          <span>
            Baru disetujui:{" "}
            <Link href={`/penilaian/${a.id}`} className="font-medium underline-offset-2 hover:underline">
              {a.namaDi}
            </Link>
            {b ? (
              <>
                {disetujui.length === 2 ? " dan " : ", "}
                <Link href={`/penilaian/${b.id}`} className="font-medium underline-offset-2 hover:underline">
                  {b.namaDi}
                </Link>
              </>
            ) : null}
            {disetujui.length > 2 ? `, dan ${disetujui.length - 2} lainnya` : ""} (
            {waktuRelatif(a.diverifikasiPada, sekarang)}).
          </span>
        </span>
      ) : null}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Bahan bersama                                                       */
/* ------------------------------------------------------------------ */

/** Pita satu baris untuk keadaan tanpa tindakan. Tidak perlu dilipat. */
function Pita({
  nada,
  ikon: Ikon,
  children,
}: {
  nada: "hijau" | "biru";
  ikon: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "mb-4 flex items-start gap-3 rounded-xl border px-5 py-3 text-sm",
        nada === "hijau"
          ? "border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200"
          : "border-brand-200 bg-brand-50/60 text-slate-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-slate-200",
      )}
    >
      <Ikon
        className={cn(
          "mt-0.5 h-4.5 w-4.5 shrink-0",
          nada === "hijau" ? "text-emerald-600 dark:text-emerald-400" : "text-brand-500",
        )}
        aria-hidden
      />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Garis cahaya yang berjalan mengelilingi bingkai kartu (`.garis-jalan` di globals.css). */
function GarisJalan() {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 z-20 h-full w-full">
      {/* rx 13 = radius kartu (14 px) dikurangi tebal bingkainya. */}
      <rect width="100%" height="100%" rx="13" ry="13" pathLength={100} className="garis-jalan" />
    </svg>
  );
}

/** Label "N baru" dengan titik berdenyut. */
function LabelBaru({ jumlah }: { jumlah: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
      <span className="relative flex h-2 w-2" aria-hidden>
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75 motion-reduce:animate-none" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
      </span>
      {jumlah} baru
    </span>
  );
}

/**
 * Kartu yang terlipat jadi satu baris dan bisa dibuka ke bawah.
 *
 * Seluruh baris kepala bisa diklik, tetapi hanya ada SATU tombol: lapisan
 * `after:` tombol panah membentang menutupi barisnya, sedangkan chip periode
 * diangkat ke atas lapisan itu (`z-10`) supaya tetap bisa diklik sebagai
 * tautan. Tautan di dalam tombol tidak sah di HTML.
 *
 * Isinya dibuka dengan transisi `grid-template-rows` 0fr ke 1fr, yang bisa
 * menganimasikan tinggi tanpa mengukur. Saat terlipat isinya `inert`, jadi
 * tautan yang tersembunyi tidak ikut tersinggahi tombol Tab.
 */
function PanelLipat({
  terbukaAwal,
  ikon: Ikon,
  judul,
  subjudul,
  jumlahBaru,
  onAlih,
  kanan,
  children,
}: {
  terbukaAwal: boolean;
  ikon: LucideIcon;
  judul: string;
  subjudul: string;
  /** Item yang belum dilihat. Lebih dari 0: bingkai berjalan dan label "N baru". */
  jumlahBaru: number;
  onAlih: (buka: boolean) => void;
  kanan?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [buka, setBuka] = useState(terbukaAwal);
  const idIsi = useId();
  const idJudul = useId();
  const adaBaru = jumlahBaru > 0;

  function alihkan() {
    const berikut = !buka;
    setBuka(berikut);
    onAlih(berikut);
    document.cookie = `${KUKI_ANTREAN}=${berikut ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <Kartu
      className={cn(
        "relative mb-4 overflow-hidden transition-[border-color,box-shadow] duration-500",
        adaBaru &&
          "border-amber-300 shadow-[0_0_0_3px_rgb(251_191_36/0.18)] dark:border-amber-500/50 dark:shadow-[0_0_0_3px_rgb(251_191_36/0.12)]",
      )}
    >
      {adaBaru ? <GarisJalan /> : null}

      <div className="relative flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
          <Ikon className="h-4.5 w-4.5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2
            id={idJudul}
            className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-slate-900 dark:text-slate-100"
          >
            {judul}
            {adaBaru ? <LabelBaru jumlah={jumlahBaru} /> : null}
          </h2>
          <p className="mt-0.5 truncate text-xs text-slate-500" title={subjudul} suppressHydrationWarning>
            {subjudul}
          </p>
        </div>
        {/* Di layar sempit chip periode turun ke baris kedua (sejajar teks,
            bukan ikon), supaya judul tidak terhimpit jadi tiga baris. */}
        {kanan ? (
          <div className="relative z-10 order-last flex w-full flex-wrap items-center gap-1.5 pl-13 sm:order-0 sm:w-auto sm:pl-0">
            {kanan}
          </div>
        ) : null}
        <button
          type="button"
          onClick={alihkan}
          aria-expanded={buka}
          aria-controls={idIsi}
          aria-label={buka ? "Sembunyikan daftar" : "Lihat daftar"}
          className={cn(
            "flex shrink-0 items-center gap-1 rounded-lg p-1.5 text-xs font-medium text-slate-600 sm:px-2.5",
            "transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500",
            "after:absolute after:inset-0 after:content-['']",
          )}
        >
          <span className="hidden sm:inline">{buka ? "Sembunyikan" : "Lihat daftar"}</span>
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform duration-300 motion-reduce:transition-none",
              buka && "rotate-180",
            )}
            aria-hidden
          />
        </button>
      </div>

      <div
        id={idIsi}
        role="region"
        aria-labelledby={idJudul}
        inert={!buka}
        className={cn(
          "grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none",
          buka ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="border-t border-slate-200 dark:border-slate-800">{children}</div>
        </div>
      </div>
    </Kartu>
  );
}

/**
 * Daftar yang menampilkan `BARIS_AWAL` baris dulu. "Tampilkan semua" membuka
 * seluruh yang dibawa di area bergulir supaya kartunya tidak memanjang ke
 * bawah; yang lebih dari itu diarahkan ke papan Penilaian.
 */
function DaftarLipat({
  items,
  total,
  baris,
  keteranganSisa,
  tautanSisa,
}: {
  items: ItemPemberitahuan[];
  total: number;
  baris: (item: ItemPemberitahuan) => React.ReactNode;
  keteranganSisa: (tampil: number) => string;
  tautanSisa: { href: string; label: string } | null;
}) {
  const [semua, setSemua] = useState(false);
  const tampil = semua ? items : items.slice(0, BARIS_AWAL);
  const bisaDiperluas = items.length > BARIS_AWAL;

  return (
    <>
      <ul
        className={cn(
          "divide-y divide-slate-100 dark:divide-slate-800",
          semua && bisaDiperluas && "scroll-halus max-h-96 overflow-y-auto",
        )}
      >
        {tampil.map(baris)}
      </ul>

      {total > BARIS_AWAL ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-slate-100 px-5 py-2.5 dark:border-slate-800">
          <p className="text-xs text-slate-500">{keteranganSisa(tampil.length)}</p>
          <div className="flex items-center gap-3">
            {bisaDiperluas ? (
              <button
                type="button"
                onClick={() => setSemua((v) => !v)}
                className="text-xs font-medium text-brand-700 hover:underline dark:text-brand-300"
              >
                {semua ? "Tampilkan lebih sedikit" : `Tampilkan semua (${items.length})`}
              </button>
            ) : null}
            {total > items.length && tautanSisa ? (
              <Link
                href={tautanSisa.href}
                className="inline-flex items-center gap-0.5 text-xs font-medium text-brand-700 hover:underline dark:text-brand-300"
              >
                {tautanSisa.label}
                <ChevronRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}

function BarisAntrean({
  item,
  sekarang,
  tombol,
  baru,
  onPilih,
}: {
  item: ItemPemberitahuan;
  sekarang: number;
  tombol: string;
  baru: boolean;
  onPilih: () => void;
}) {
  const kategori = item.total === null ? null : INFO_KATEGORI_IKSI[kategoriIksi(item.total)];

  return (
    <li>
      <Link
        href={`/penilaian/${item.id}`}
        onClick={onPilih}
        className={cn(
          "group flex items-center gap-4 px-5 py-2.5 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40",
          baru && "bg-amber-50/50 dark:bg-amber-500/5",
        )}
      >
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5">
            <span className="truncate text-sm font-medium text-slate-800 group-hover:text-brand-700 dark:text-slate-100">
              {item.namaDi}
            </span>
            {baru ? (
              <span className="shrink-0 rounded-full bg-rose-50 px-1.5 text-[10px] font-semibold text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
                Baru
              </span>
            ) : null}
          </p>
          <p className="truncate text-xs text-slate-500">
            {item.namaUpt} · {item.triwulan} {item.tahun}
          </p>
        </div>
        <div className="hidden w-20 shrink-0 text-right sm:block">
          <p className="text-sm font-semibold tabular-nums text-slate-800 dark:text-slate-100">
            {formatAngka(item.total, 2)}
          </p>
          <p className="truncate text-[11px] text-slate-400">{kategori?.singkat ?? ""}</p>
        </div>
        <p className="hidden w-44 shrink-0 text-right text-xs text-slate-500 md:block" suppressHydrationWarning>
          {teksKejadian(item, sekarang)}
        </p>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white transition-colors group-hover:bg-brand-700">
          {tombol}
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        </span>
      </Link>
    </li>
  );
}
