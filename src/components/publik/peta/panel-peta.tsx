"use client";

import Image from "next/image";
import Link from "next/link";
import { type ReactNode, useState } from "react";

import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Expand,
  Layers,
  Link2,
  Map as IkonPeta,
  Navigation,
  Satellite,
  Search,
  X,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";

import { bangunan, type KunciBangunan, TAUTAN_PETA } from "@/lib/publik/bangunan";
import { judulKata } from "@/lib/publik/huruf";
import {
  INFO_DATA,
  infoLapisan,
  type InfoLapisan,
  KELOMPOK_LEGENDA,
  KUNCI_TITIK,
  type KunciLapisan,
  type KunciTitik,
  LAPISAN_BANGUNAN,
  LAPISAN_JARINGAN,
  WARNA_KELOMPOK,
} from "@/lib/publik/lapisan-peta";
import { NOMOR_MATUR } from "@/lib/publik/tautan";
import { cn } from "@/lib/utils";

import { ContohLapisan, PenandaTitik } from "./ikon-peta";
import type { Dasar, FiturPeta, PropertiFitur, Tema } from "./jenis-peta";
import { WARNA_GARIS } from "./mesin-peta";

const fmt = new Intl.NumberFormat("id-ID");
const fmtDesimal = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

/* ------------------------------------------------------------------ */
/* Pembantu                                                            */
/* ------------------------------------------------------------------ */

const nilaiRincian = (p: PropertiFitur, label: string) => p.d?.find(([l]) => l === label)?.[1];

/** Judul fitur: Nama Bang dari Dinas; kalau kosong, nomenklaturnya. Tidak pernah dikarang. */
export function judulFitur(p: PropertiFitur) {
  return p.n ?? nilaiRincian(p, "Nomenklatur") ?? "Tanpa Nama";
}

export function subjudulFitur(p: PropertiFitur) {
  const nama = infoLapisan(p.l).nama;
  if (p.l === "saluran") return p.f && p.f !== "lainnya" ? `Saluran ${judulKata(p.f)}` : nama;
  return p.s && p.s.toLowerCase() !== nama.toLowerCase() ? `${nama} · ${judulKata(p.s)}` : nama;
}

/* Titik wakil (t), kotak batas (k), dan panjang garis (pj) dihitung saat
   impor (scripts/peta-impor.mjs), karena browser tidak lagi menerima
   geometri utuh; peta digambar dari ubin vektor. */

/* ------------------------------------------------------------------ */
/* Kotak cari dan hasilnya                                             */
/* ------------------------------------------------------------------ */

export function KotakCari({
  kueri,
  onUbah,
  onKirim,
  className,
  idHasil,
  latar = "abu",
}: {
  kueri: string;
  onUbah: (q: string) => void;
  onKirim: () => void;
  className?: string;
  idHasil: string;
  /** "putih" untuk kotak yang melayang di atas peta (ponsel). */
  latar?: "abu" | "putih";
}) {
  return (
    <form
      role="search"
      className={cn("relative", className)}
      onSubmit={(e) => {
        e.preventDefault();
        onKirim();
      }}
    >
      <label htmlFor="cari-peta" className="sr-only">
        Cari bangunan, kode, atau daerah irigasi
      </label>
      <Search className="pointer-events-none absolute left-4 top-1/2 size-4.5 -translate-y-1/2 text-jt-kabut" aria-hidden />
      <input
        id="cari-peta"
        type="search"
        value={kueri}
        onChange={(e) => onUbah(e.target.value)}
        placeholder="Cari nama, kode, atau D.I."
        autoComplete="off"
        aria-controls={idHasil}
        className={cn(
          "h-12 w-full rounded-full pl-11 pr-11 text-[0.95rem] text-jt-tinta outline-none ring-1 ring-jt-garis transition placeholder:text-jt-kabut focus:bg-white focus:ring-2 focus:ring-jt-kobalt/60 [&::-webkit-search-cancel-button]:hidden",
          latar === "putih" ? "bg-white shadow-[0_12px_30px_-12px_rgba(10,31,92,0.5)]" : "bg-jt-salju",
        )}
      />
      {kueri && (
        <button
          type="button"
          onClick={() => onUbah("")}
          aria-label="Kosongkan pencarian"
          className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-jt-kabut hover:bg-jt-embun hover:text-jt-tinta"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </form>
  );
}

export function HasilCari({
  id,
  hasil,
  total,
  onPilih,
}: {
  id: string;
  hasil: readonly { properti: PropertiFitur }[];
  total: number;
  onPilih: (i: number) => void;
}) {
  return (
    <div id={id}>
      <p className="px-2 pb-2 pt-1 text-xs font-semibold text-jt-kabut" aria-live="polite">
        {total === 0
          ? "Tidak ada yang cocok. Coba kata lain, mis. nama D.I. atau kode seperti Sd.Blk."
          : total > hasil.length
            ? `${fmt.format(total)} hasil, ${hasil.length} teratas ditampilkan`
            : `${fmt.format(total)} hasil`}
      </p>
      <ul className="space-y-0.5">
        {hasil.map(({ properti: p }) => (
          <li key={p.i}>
            <button
              type="button"
              onClick={() => onPilih(p.i)}
              className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-jt-salju focus-visible:bg-jt-salju"
            >
              <SimbolLapisan kunci={p.l} className="size-8 shrink-0" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-jt-tinta">{judulFitur(p)}</span>
                <span className="block truncate text-xs text-jt-kabut">
                  {subjudulFitur(p)}
                  {p.di && p.l !== "daerah-irigasi" ? ` · ${p.di}` : ""}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SimbolLapisan({ kunci, className }: { kunci: KunciLapisan; className?: string }) {
  const info = infoLapisan(kunci);
  return info.geometri === "titik" ? (
    <PenandaTitik kunci={kunci as KunciTitik} className={className} />
  ) : (
    <ContohLapisan kunci={kunci as "saluran" | "jembatan" | "pengaman" | "daerah-irigasi"} className={className} />
  );
}

/* ------------------------------------------------------------------ */
/* Kartu panel, peta dasar, legenda                                    */
/* ------------------------------------------------------------------ */

/**
 * Kartu di samping peta, seperti kartu "LAPISAN" dan "LEGENDA" halaman Peta
 * Wilayah Sungai yang dirujuk user (30 November 2026): judul huruf kapital
 * berbilah aksen kuning emas logo PUPR (#ffcd00, pilihan user untuk aksen di
 * samping biru). Datar bergaris tepi, tanpa bayangan (selera user untuk kartu
 * putih di latar putih).
 */
export function KartuPanel({
  judul,
  idJudul,
  tingkat = "h2",
  aksi,
  children,
  className,
}: {
  judul: string;
  idJudul: string;
  /** "h3" di beranda, tempat judul bagiannya sudah h2. */
  tingkat?: "h2" | "h3";
  /** Tombol kecil di kanan judul (mis. "Tampilkan semua"). */
  aksi?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const Judul = tingkat;
  return (
    <section aria-labelledby={idJudul} className={cn("rounded-3xl bg-white p-5 ring-1 ring-jt-malam/10", className)}>
      <div className="flex items-center justify-between gap-3">
        <Judul id={idJudul} className="flex items-center gap-2.5 text-[0.8rem] font-extrabold uppercase tracking-[0.16em] text-jt-tinta/85">
          <span aria-hidden className="h-4.5 w-1 rounded-full bg-[#ffcd00]" />
          {judul}
        </Judul>
        {aksi}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/**
 * Pilihan peta dasar "Peta | Satelit" di pojok kanan atas peta (rujukan user:
 * kapsul putih dengan pilihan aktif berwarna gelap).
 */
export function TombolDasar({ dasar, onUbah, className }: { dasar: Dasar; onUbah: (d: Dasar) => void; className?: string }) {
  const pilihan = [
    { nilai: "peta" as const, label: "Peta", Ikon: IkonPeta },
    { nilai: "satelit" as const, label: "Satelit", Ikon: Satellite },
  ];
  return (
    <div
      role="radiogroup"
      aria-label="Peta dasar"
      className={cn("flex gap-1 rounded-full bg-white p-1 shadow-[0_12px_30px_-12px_rgba(10,31,92,0.5)] ring-1 ring-jt-garis", className)}
    >
      {pilihan.map(({ nilai, label, Ikon }) => {
        const aktif = dasar === nilai;
        return (
          <button
            key={nilai}
            type="button"
            role="radio"
            aria-checked={aktif}
            onClick={() => onUbah(nilai)}
            className={cn(
              "inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-kobalt sm:px-4",
              aktif ? "bg-jt-malam text-white shadow-sm" : "text-jt-tinta hover:bg-jt-salju",
            )}
          >
            <Ikon className="size-4" aria-hidden />
            {/* Layar di bawah 380 px: cukup ikon (nama tetap terbaca pembaca layar),
                supaya muat sebaris dengan tombol Layar Penuh. */}
            <span className="max-[379px]:sr-only">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Layar penuh: tombol, panel melayang yang bisa diringkas             */
/* ------------------------------------------------------------------ */

/**
 * Gaya kapsul putih tombol di atas peta (setinggi kotak cari dan pilihan
 * peta dasar): ikon di lingkaran kuning emas lalu teks. Tetap putih saat
 * disorot, cuma terangkat (tombol putih tidak berubah warna, user 30
 * November 2026).
 */
const KAPSUL_PETA =
  "inline-flex h-12 shrink-0 items-center gap-2.5 rounded-full bg-white py-1.5 pl-1.5 pr-4 text-sm font-bold text-jt-malam shadow-[0_12px_30px_-12px_rgba(10,31,92,0.5)] ring-1 ring-jt-garis transition-[translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_34px_-12px_rgba(10,31,92,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-kobalt";
const IKON_KAPSUL = "grid size-9 shrink-0 place-items-center rounded-full bg-jt-emas text-jt-malam";

/**
 * Tombol masuk layar penuh, bertulisan supaya pengunjung tahu peta bisa
 * diperbesar (user, 30 November 2026: ikon bawaan MapLibre di pojok kanan
 * bawah tidak disadari, "apalagi orang awam yang sudah tua").
 */
export function TombolLayarPenuh({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} className={cn(KAPSUL_PETA, className)}>
      <span aria-hidden className={IKON_KAPSUL}>
        <Expand className="size-4.5" />
      </span>
      Layar Penuh
    </button>
  );
}

/** Kapsul ringkas panel Lapisan dan Legenda saat layar penuh (bawaan: diringkas). */
export function TombolBukaPanel({ onClick, idPanel, className }: { onClick: () => void; idPanel: string; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-expanded={false} aria-controls={idPanel} className={cn(KAPSUL_PETA, className)}>
      <span aria-hidden className={IKON_KAPSUL}>
        <Layers className="size-4.5" />
      </span>
      Pilih Layer
      <ChevronDown className="size-4 text-jt-kabut" aria-hidden />
    </button>
  );
}

/**
 * Tab tegak panel Lapisan & Keterangan (layar penuh, layar lebar): menempel di
 * tepi kiri peta, tulisannya tegak; diklik, panel meluncur ke kanan (user, 30
 * November 2026: "floatingnya ga horizontal tapi vertikal ... animasinya ke
 * samping kanan"). Diperbesar 2 Desember 2026 (user: "kurang lebar ke atas dan
 * ke bawah, kayak terlalu kecil"): setinggi 16rem, dulu sekitar 180 px.
 *
 * Saat disorot tidak bergerak (dulu melebar ke kanan dan chevronnya bergeser;
 * user menilai gerakan serupa di pegangan Sembunyikan "kayak gerak gerak"):
 * cukup bayangan menebal dan chevron menggelap. Sama dengan
 * TombolSembunyikanPanel, cerminannya.
 */
export function TombolBukaPanelTegak({ onClick, idPanel, className }: { onClick: () => void; idPanel: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={false}
      aria-controls={idPanel}
      className={cn(
        "group flex min-h-64 flex-col items-center justify-center gap-4 rounded-r-3xl bg-white py-5 pr-3 pl-2.5 text-[0.95rem] font-bold text-jt-malam shadow-[0_12px_30px_-12px_rgba(10,31,92,0.5)] ring-1 ring-jt-garis transition-shadow duration-200 hover:shadow-[0_16px_36px_-12px_rgba(10,31,92,0.62)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-kobalt",
        className,
      )}
    >
      <span aria-hidden className={cn(IKON_KAPSUL, "size-10")}>
        <Layers className="size-5" />
      </span>
      <span className="rotate-180 tracking-[0.06em] [writing-mode:vertical-rl]">Pilih Layer</span>
      <ChevronRight className="size-5 text-jt-kabut transition-colors duration-200 group-hover:text-jt-malam" aria-hidden />
    </button>
  );
}

/**
 * Pegangan di tengah tepi kanan panel melayang untuk menyembunyikannya
 * kembali jadi tab tegak. Riwayat (user, 2 Desember 2026): tombol menutup
 * "taruh kanan sini" (dulu tombol "Ringkas" di kepala panel), lalu pegangan
 * pertama "kurang panjang ... terlalu sempit", hovernya "kayak gerak gerak",
 * dan labelnya "Sembunyikan", bukan "Ringkas".
 *
 * Cerminan tab tegak: sama tinggi (16rem) dan lebar (±62 px), lingkaran
 * chevron di atas lalu tulisan tegak. Ikut meluncur bersama panel, seperti
 * pegangan panel samping Google Maps. Saat disorot tidak bergerak: lingkaran
 * chevronnya berubah kuning emas (warna ikon tab tegak) dan bayangannya
 * menebal.
 */
export function TombolSembunyikanPanel({ onClick, idPanel, className }: { onClick: () => void; idPanel: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded
      aria-controls={idPanel}
      aria-label="Sembunyikan panel lapisan dan keterangan"
      className={cn(
        "group flex min-h-64 flex-col items-center justify-center gap-4 rounded-r-3xl bg-white py-5 pr-3 pl-2.5 text-[0.95rem] font-bold text-jt-malam shadow-[10px_12px_28px_-14px_rgba(10,31,92,0.55)] ring-1 ring-jt-garis transition-shadow duration-200 hover:shadow-[12px_16px_34px_-14px_rgba(10,31,92,0.68)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-kobalt",
        className,
      )}
    >
      <span
        aria-hidden
        className="grid size-10 shrink-0 place-items-center rounded-full bg-jt-embun text-jt-kobalt transition-colors duration-200 group-hover:bg-jt-emas group-hover:text-jt-malam"
      >
        <ChevronLeft className="size-5" />
      </span>
      <span aria-hidden className="rotate-180 tracking-[0.06em] [writing-mode:vertical-rl]">
        Sembunyikan
      </span>
    </button>
  );
}

/** Kepala panel melayang: ikon dan judul seperti tabnya. Tombol menyembunyikannya ada di tepi kanan panel (TombolSembunyikanPanel). */
export function KepalaPanelMelayang() {
  return (
    <div className="flex items-center gap-2.5 border-b border-jt-garis py-2 pr-3 pl-2">
      <span aria-hidden className={IKON_KAPSUL}>
        <Layers className="size-4.5" />
      </span>
      <p className="flex-1 text-sm font-bold text-jt-malam">Pilih Layer</p>
    </div>
  );
}

/**
 * Isi panel melayang layar penuh: dua tab (Lapisan | Keterangan) bergaya
 * pilihan peta dasar, supaya panelnya pendek dan tidak menutupi banyak peta.
 * "Keterangan", bukan "Legenda" (user, 2 Desember 2026: pakai istilah yang
 * umum di web); sengaja satu kata karena tiap tab cuma sekitar 154 px.
 */
export function IsiPanelMelayang({
  tab,
  onTab,
  aktif,
  onUbah,
  onSemuaBangunan,
  tema,
}: {
  tab: "lapisan" | "legenda";
  onTab: (t: "lapisan" | "legenda") => void;
  aktif: Set<KunciLapisan>;
  onUbah: (kunci: KunciLapisan, nyala: boolean) => void;
  onSemuaBangunan: (nyala: boolean) => void;
  tema: Tema;
}) {
  const pilihan = [
    { nilai: "lapisan" as const, label: "Lapisan" },
    { nilai: "legenda" as const, label: "Keterangan" },
  ];
  return (
    <div>
      <div role="tablist" aria-label="Isi panel peta" className="grid grid-cols-2 gap-1 rounded-full bg-jt-salju p-1 ring-1 ring-jt-garis">
        {pilihan.map(({ nilai, label }) => (
          <button
            key={nilai}
            type="button"
            role="tab"
            aria-selected={tab === nilai}
            onClick={() => onTab(nilai)}
            className={cn(
              "h-9 rounded-full text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-kobalt",
              tab === nilai ? "bg-jt-malam text-white shadow-sm" : "text-jt-kabut hover:text-jt-malam",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="mt-4">
        {tab === "lapisan" ? (
          <>
            <div className="-mt-1 mb-1 flex justify-end">
              <TombolSemuaBangunan aktif={aktif} onSemuaBangunan={onSemuaBangunan} />
            </div>
            <DaftarLapisan aktif={aktif} onUbah={onUbah} />
          </>
        ) : (
          <>
            <Legenda tema={tema} />
            <CatatanSumber className="mt-5" />
          </>
        )}
      </div>
    </div>
  );
}

/** Contoh garis kecil di legenda, warnanya mengikuti peta dasar yang aktif. */
function ContohGaris({ jenis, tema }: { jenis: "saluran" | "jembatan" | "pengaman" | "di"; tema: Tema }) {
  const warna = WARNA_GARIS[jenis][tema];
  const tepi = tema === "gelap" ? "#0a1f5c" : "#ffffff";
  return (
    <svg viewBox="0 0 36 18" className="h-4.5 w-9 shrink-0" aria-hidden>
      {jenis === "di" ? (
        <rect x="3" y="2.5" width="30" height="13" rx="3" fill="#22b573" fillOpacity="0.22" stroke={warna} strokeWidth="1.8" />
      ) : jenis === "pengaman" ? (
        <path d="M3 12c8-8 14 4 30-5" fill="none" stroke={warna} strokeWidth="3.2" strokeLinecap="round" strokeDasharray="4.5 3.5" />
      ) : (
        <>
          <path d={jenis === "jembatan" ? "M4 13 32 5" : "M3 12c8-8 14 4 30-5"} fill="none" stroke={tepi} strokeWidth={jenis === "jembatan" ? 8 : 6} strokeLinecap="round" />
          <path d={jenis === "jembatan" ? "M4 13 32 5" : "M3 12c8-8 14 4 30-5"} fill="none" stroke={warna} strokeWidth={jenis === "jembatan" ? 4.5 : 3.2} strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/**
 * Legenda peta: tiga kelompok warna titik bangunan (lihat WARNA_KELOMPOK),
 * lalu garis dan area. Warnanya ikut tema peta dasar (citra satelit memakai
 * langkah palet yang lebih gelap). Latar contoh titik ikut gelap di mode
 * satelit, supaya contohnya tampak seperti di petanya.
 */
export function Legenda({ tema }: { tema: Tema }) {
  const latarContoh = tema === "gelap" ? "bg-[#33402c]" : "bg-[#f3efe9]";
  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold text-jt-kabut">Titik Bangunan</p>
        <ul className="mt-2.5 space-y-3">
          {KELOMPOK_LEGENDA.map((k) => (
            <li key={k.kunci} className="flex items-start gap-3">
              <span className={cn("grid h-7 w-9 shrink-0 place-items-center rounded-lg ring-1 ring-jt-garis", latarContoh)}>
                <span
                  className="size-3.5 rounded-full ring-2 ring-white shadow-[0_0_0_3px_rgba(12,26,61,0.35)]"
                  style={{ backgroundColor: WARNA_KELOMPOK[k.kunci][tema] }}
                />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-snug text-jt-tinta">{k.label}</span>
                {k.isi && <span className="block text-xs leading-snug text-jt-kabut">{k.isi}</span>}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p className="text-xs font-bold text-jt-kabut">Garis dan Area</p>
        <ul className="mt-2.5 space-y-2.5">
          {(
            [
              ["saluran", "Saluran Irigasi"],
              ["jembatan", "Jembatan"],
              ["pengaman", "Pengaman Saluran"],
              ["di", "Batas Daerah Irigasi"],
            ] as const
          ).map(([jenis, label]) => (
            <li key={jenis} className="flex items-center gap-3">
              <span className={cn("grid h-7 w-9 shrink-0 place-items-center rounded-lg ring-1 ring-jt-garis", latarContoh)}>
                <ContohGaris jenis={jenis} tema={tema} />
              </span>
              <span className="text-sm font-semibold text-jt-tinta">{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Daftar lapisan                                                      */
/* ------------------------------------------------------------------ */

/** Tombol kecil "Tampilkan/Sembunyikan semua" bangunan, di kanan judul kartu Lapisan halaman /peta. */
export function TombolSemuaBangunan({ aktif, onSemuaBangunan }: { aktif: Set<KunciLapisan>; onSemuaBangunan: (nyala: boolean) => void }) {
  const semuaNyala = LAPISAN_BANGUNAN.every((l) => aktif.has(l.kunci));
  return (
    <button
      type="button"
      onClick={() => onSemuaBangunan(!semuaNyala)}
      className="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold text-jt-kobalt hover:bg-jt-embun/70"
    >
      {semuaNyala ? "Sembunyikan Bangunan" : "Tampilkan Bangunan"}
    </button>
  );
}

/** Daftar lengkap sebelas lapisan (halaman /peta). */
export function DaftarLapisan({ aktif, onUbah }: { aktif: Set<KunciLapisan>; onUbah: (kunci: KunciLapisan, nyala: boolean) => void }) {
  return (
    <div className="-mx-2 space-y-5">
      <section aria-labelledby="judul-lapisan-bangunan">
        <h3 id="judul-lapisan-bangunan" className="px-2 text-xs font-bold text-jt-kabut">
          Bangunan Irigasi
        </h3>
        <ul className="mt-1.5 space-y-0.5">
          {LAPISAN_BANGUNAN.map((l) => (
            <BarisLapisan key={l.kunci} lapisan={l} nyala={aktif.has(l.kunci)} onUbah={onUbah} />
          ))}
        </ul>
      </section>

      <section aria-labelledby="judul-lapisan-jaringan">
        <h3 id="judul-lapisan-jaringan" className="px-2 text-xs font-bold text-jt-kabut">
          Jaringan dan Wilayah
        </h3>
        <ul className="mt-1.5 space-y-0.5">
          {LAPISAN_JARINGAN.map((l) => (
            <BarisLapisan key={l.kunci} lapisan={l} nyala={aktif.has(l.kunci)} onUbah={onUbah} />
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Kotak centang bergaya jagaTeman; input aslinya sr-only di dalam label `relative` pemakainya. */
function KotakCentang() {
  return (
    <span
      aria-hidden
      className="grid size-5 shrink-0 place-items-center rounded-md bg-white text-white ring-1 ring-jt-garis transition-colors peer-checked:bg-jt-kobalt peer-checked:ring-jt-kobalt peer-focus-visible:ring-2 peer-focus-visible:ring-jt-kobalt peer-focus-visible:ring-offset-2"
    >
      <Check className="size-3.5" strokeWidth={3} />
    </span>
  );
}

function BarisLapisan({ lapisan: l, nyala, onUbah }: { lapisan: InfoLapisan; nyala: boolean; onUbah: (k: KunciLapisan, n: boolean) => void }) {
  const keterangan =
    l.kunci === "daerah-irigasi"
      ? `${fmt.format(l.jumlah)} D.I. · ${fmt.format(INFO_DATA.luasDiHa)} ha`
      : `${fmt.format(l.jumlah)} ${l.satuan}`;
  return (
    <li>
      {/* `relative` wajib: kotak centang sr-only (position: absolute) harus
          menempel di barisnya sendiri. Tanpa itu kotaknya diletakkan relatif
          terhadap wadah bergulir terdekat di posisi yang BELUM digulir, dan
          saat diklik (fokus pindah ke kotak itu) browser menggulir wadahnya
          supaya kotak itu terlihat. */}
      <label className="group relative flex cursor-pointer items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-jt-salju">
        <input type="checkbox" checked={nyala} onChange={(e) => onUbah(l.kunci, e.target.checked)} className="peer sr-only" />
        <KotakCentang />
        {l.gambar ? (
          <span className="relative size-11 shrink-0 overflow-hidden rounded-xl bg-[radial-gradient(80%_80%_at_50%_100%,#ddebff,#f7f9fd)] ring-1 ring-jt-garis">
            <Image src={l.gambar} alt="" fill sizes="44px" loading="eager" className="object-contain p-0.5" />
          </span>
        ) : (
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-jt-salju ring-1 ring-jt-garis">
            <SimbolLapisan kunci={l.kunci} className="size-8" />
          </span>
        )}
        <span className={cn("min-w-0 flex-1 transition-opacity", !nyala && "opacity-55")}>
          <span className="block text-sm font-semibold text-jt-tinta">{l.nama}</span>
          <span className="block text-xs text-jt-kabut">{keterangan}</span>
        </span>
        {/* Simbol di peta: penanda berwarna kelompok dengan glif jenisnya. */}
        <SimbolLapisan kunci={l.kunci} className={cn("size-7 shrink-0 transition-opacity", !nyala && "opacity-40")} />
      </label>
    </li>
  );
}

const JUMLAH_BANGUNAN = LAPISAN_BANGUNAN.reduce((n, l) => n + l.jumlah, 0);
const info = (k: KunciLapisan) => [...LAPISAN_BANGUNAN, ...LAPISAN_JARINGAN].find((l) => l.kunci === k)!;

/**
 * Tiga kelompok lapisan untuk peta beranda (user, 30 November 2026: tombol di
 * bagian peta beranda "terlalu banyak"). Sebelas lapisan lengkapnya tetap di
 * halaman /peta.
 */
const GRUP_RINGKAS: { kunci: string; nama: string; keterangan: string; lapisan: KunciLapisan[]; gambar: string }[] = [
  {
    kunci: "bangunan",
    nama: "Bangunan Irigasi",
    keterangan: `${fmt.format(JUMLAH_BANGUNAN)} bangunan, ${LAPISAN_BANGUNAN.length} jenis`,
    lapisan: KUNCI_TITIK,
    gambar: info("bendung").gambar!,
  },
  {
    kunci: "jaringan",
    nama: "Saluran dan Jembatan",
    keterangan: `${fmt.format(info("saluran").jumlah)} ruas saluran`,
    lapisan: ["saluran", "jembatan", "pengaman"],
    gambar: info("saluran").gambar!,
  },
  {
    kunci: "wilayah",
    nama: "Batas Daerah Irigasi",
    keterangan: `${fmt.format(info("daerah-irigasi").jumlah)} D.I. · ${fmt.format(INFO_DATA.luasDiHa)} ha`,
    lapisan: ["daerah-irigasi"],
    gambar: "",
  },
];

export function DaftarLapisanRingkas({
  aktif,
  onUbahBanyak,
}: {
  aktif: Set<KunciLapisan>;
  onUbahBanyak: (kunci: KunciLapisan[], nyala: boolean) => void;
}) {
  return (
    <ul className="-mx-2 space-y-0.5">
      {GRUP_RINGKAS.map((g) => {
        const nyala = g.lapisan.every((k) => aktif.has(k));
        return (
          <li key={g.kunci}>
            <label className="group relative flex cursor-pointer items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-jt-salju">
              <input type="checkbox" checked={nyala} onChange={(e) => onUbahBanyak(g.lapisan, e.target.checked)} className="peer sr-only" />
              <KotakCentang />
              {g.gambar ? (
                <span className="relative size-11 shrink-0 overflow-hidden rounded-xl bg-[radial-gradient(80%_80%_at_50%_100%,#ddebff,#f7f9fd)] ring-1 ring-jt-garis">
                  <Image src={g.gambar} alt="" fill sizes="44px" className="object-contain p-0.5" />
                </span>
              ) : (
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-jt-salju ring-1 ring-jt-garis">
                  <ContohLapisan kunci="daerah-irigasi" className="size-8" />
                </span>
              )}
              <span className={cn("min-w-0 flex-1 transition-opacity", !nyala && "opacity-55")}>
                <span className="block text-sm font-semibold text-jt-tinta">{g.nama}</span>
                <span className="block text-xs text-jt-kabut">{g.keterangan}</span>
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Kartu fitur terpilih di peta beranda                                */
/* ------------------------------------------------------------------ */

/** Kartu ringkas fitur yang diklik di peta beranda, dengan tautan ke rinciannya di /peta. */
export function KartuSingkat({ fitur, onTutup, className }: { fitur: FiturPeta; onTutup: () => void; className?: string }) {
  const p = fitur.properti;
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-2xl bg-white p-3.5 shadow-[0_20px_44px_-18px_rgba(10,31,92,0.55)] ring-1 ring-jt-garis",
        className,
      )}
    >
      <SimbolLapisan kunci={p.l} className="mt-0.5 size-9 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-jt-kabut">
          {subjudulFitur(p)}
          {p.di && p.l !== "daerah-irigasi" ? ` · ${p.di}` : ""}
        </p>
        <p className="mt-0.5 font-bold leading-snug text-jt-tinta">{judulFitur(p)}</p>
        <Link
          href={`${TAUTAN_PETA}?pilih=${p.i}`}
          className="group mt-2 inline-flex items-center gap-1 text-sm font-bold text-jt-kobalt transition-colors hover:text-jt-kobalt-tua"
        >
          Lihat Rincian di Peta Interaktif
          <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </div>
      <button
        type="button"
        onClick={onTutup}
        aria-label="Tutup"
        className="-mr-1 -mt-1 grid size-8 shrink-0 place-items-center rounded-full text-jt-kabut transition-colors hover:bg-jt-salju hover:text-jt-tinta"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}

export function CatatanSumber({ className }: { className?: string }) {
  const tanggal = new Date(`${INFO_DATA.diimpor}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  return (
    <p className={cn("rounded-2xl bg-jt-salju px-4 py-3 text-xs leading-relaxed text-jt-kabut ring-1 ring-jt-garis", className)}>
      Sumber data: berkas GIS Bidang Sumber Daya Air DPUPR Kabupaten Temanggung, diperbarui {tanggal}. Ada data yang
      keliru? Kabari kami lewat{" "}
      <a href={`https://wa.me/${NOMOR_MATUR}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-jt-kobalt underline-offset-2 hover:underline">
        MATUR
        <span className="sr-only"> (WhatsApp, membuka tab baru)</span>
      </a>
      .
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Kartu rincian                                                       */
/* ------------------------------------------------------------------ */

/**
 * Rincian fitur terpilih (halaman /peta): panel di atas peta di layar lebar,
 * lembar bawah di ponsel. Tombol tutupnya milik wadah masing-masing.
 */
export function KartuRincian({ fitur, idJudul }: { fitur: FiturPeta; idJudul: string }) {
  const p = fitur.properti;
  const info = infoLapisan(p.l);
  const judul = judulFitur(p);
  const [lng, lat] = p.t;
  const koordinat = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  const gambar = info.gambar ? bangunan(p.l as KunciBangunan).gambar.src : null;

  const baris: [string, string][] = [];
  if (p.di && p.l !== "daerah-irigasi") baris.push(["Daerah Irigasi", p.di]);
  if (p.l === "daerah-irigasi") {
    if (p.luas) baris.push(["Luas Baku", `${fmtDesimal.format(p.luas)} ha`]);
    if (p.kode) baris.push(["Kode D.I.", p.kode]);
    if (p.kepmen) baris.push(["Nomor Kepmen", p.kepmen]);
  }
  // Panjang dari berkas Dinas (ruas saluran) lebih tepat daripada hitungan garis yang sudah disederhanakan.
  if (info.geometri === "garis" && !nilaiRincian(p, "Panjang") && p.pj !== undefined) {
    const m = p.pj;
    baris.push(["Panjang (dari Peta)", m >= 1000 ? `± ${fmtDesimal.format(m / 1000)} km` : `± ${fmt.format(Math.round(m))} m`]);
  }
  // Label dari berkas GIS ("Lebar mercu") ditampilkan berhuruf kapital di awal kata; nilainya apa adanya.
  baris.push(...(p.d ?? []).map(([label, nilai]): [string, string] => [judulKata(label), nilai]));

  const pesanMatur = `Halo MATUR Bidang SDA Temanggung, saya ingin melaporkan kondisi ${info.nama.toLowerCase()} ${judul}${p.di && p.l !== "daerah-irigasi" ? ` (${p.di})` : ""} di titik ${koordinat}. Keterangan: `;

  return (
    <article aria-labelledby={idJudul}>
      {gambar && (
        <div className="relative mb-4 h-36 overflow-hidden rounded-2xl bg-[radial-gradient(75%_85%_at_50%_100%,#ddebff_0%,#f7f9fd_60%,#ffffff_100%)] ring-1 ring-jt-garis">
          <Image
            src={gambar}
            alt={`Ilustrasi ${info.nama.toLowerCase()}`}
            fill
            sizes="340px"
            loading="eager"
            className="object-contain p-2"
          />
        </div>
      )}

      <p className="flex items-center gap-2 text-sm font-semibold text-jt-kabut">
        <SimbolLapisan kunci={p.l} className="size-6 shrink-0" />
        {subjudulFitur(p)}
      </p>
      <h2 id={idJudul} className="mt-2 text-2xl font-extrabold leading-tight tracking-[-0.01em] text-jt-tinta">
        {judul}
      </h2>

      <dl className="mt-4 divide-y divide-jt-garis rounded-2xl bg-jt-salju px-4 ring-1 ring-jt-garis">
        {baris.map(([label, nilai]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
            <dt className="shrink-0 text-jt-kabut">{label}</dt>
            <dd className="wrap-anywhere text-right font-semibold text-jt-tinta">{nilai}</dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-3 py-2.5 text-sm">
          <dt className="shrink-0 text-jt-kabut">{info.geometri === "titik" ? "Koordinat" : "Titik Tengah"}</dt>
          <dd className="flex items-center gap-1.5 font-semibold tabular-nums text-jt-tinta">
            {koordinat}
            <TombolSalin teks={koordinat} label="Salin koordinat" />
          </dd>
        </div>
      </dl>

      <div className="mt-4 grid gap-2">
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-jt-kobalt px-5 py-3 text-sm font-bold text-white shadow-[0_12px_26px_-12px_rgba(30,80,230,0.7)] transition-colors hover:bg-jt-kobalt-tua"
        >
          <Navigation className="size-4" aria-hidden />
          Petunjuk Arah ke Sini
          <span className="sr-only"> (Google Maps, membuka tab baru)</span>
        </a>
        {/* flex, bukan dua kolom sama lebar: tiap tombol selebar isinya lalu
            sisa ruang dibagi rata, jadi "Lapor Kondisi" tidak patah baris
            (user, 2 Desember 2026). Bila tetap tidak muat (ponsel sangat
            sempit), tombol kedua turun ke baris baru, bukan teksnya. */}
        <div className="flex flex-wrap gap-2">
          <a
            href={`https://wa.me/${NOMOR_MATUR}?text=${encodeURIComponent(pesanMatur)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-jt-wa px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-jt-wa-tua"
          >
            <FaWhatsapp className="size-4" aria-hidden />
            Lapor Kondisi
            <span className="sr-only"> lewat WhatsApp MATUR (membuka tab baru)</span>
          </a>
          <TombolSalinTautan i={p.i} />
        </div>
      </div>
    </article>
  );
}

function TombolSalin({ teks, label }: { teks: string; label: string }) {
  const [tersalin, setTersalin] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(teks);
          setTersalin(true);
          window.setTimeout(() => setTersalin(false), 1800);
        } catch {
          /* Izin papan klip ditolak: tidak apa-apa, teksnya tetap terlihat. */
        }
      }}
      aria-label={tersalin ? "Tersalin" : label}
      className="grid size-7 place-items-center rounded-full text-jt-kabut transition-colors hover:bg-jt-embun hover:text-jt-kobalt"
    >
      {tersalin ? <Check className="size-3.5 text-jt-daun" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
    </button>
  );
}

function TombolSalinTautan({ i }: { i: number }) {
  const [tersalin, setTersalin] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        const url = new URL(window.location.href);
        url.searchParams.set("pilih", String(i));
        try {
          await navigator.clipboard.writeText(url.toString());
          setTersalin(true);
          window.setTimeout(() => setTersalin(false), 1800);
        } catch {
          /* Abaikan: tautan tetap ada di bilah alamat. */
        }
      }}
      // Tetap putih saat disorot, cuma garis tepinya menebal (tombol putih tidak berubah warna, user 30 November 2026).
      className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-jt-tinta ring-1 ring-jt-garis transition-shadow hover:ring-2 hover:ring-jt-malam/20"
    >
      {tersalin ? <Check className="size-4 text-jt-daun" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
      {tersalin ? "Tersalin" : "Salin Tautan"}
    </button>
  );
}
