"use client";

import { type ComponentType, type ReactNode, useEffect, useRef } from "react";

import {
  AArrowDown,
  AArrowUp,
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  AudioLines,
  Ban,
  Bold,
  BookOpenText,
  Brain,
  Check,
  CirclePause,
  Contrast,
  Crosshair,
  Droplets,
  EyeOff,
  Focus,
  Glasses,
  Hand,
  ImageOff,
  Link2,
  Minus,
  MousePointer2,
  Palette,
  Plus,
  RotateCcw,
  ScanLine,
  Type,
  UnfoldHorizontal,
  UnfoldVertical,
  X,
  ZapOff,
} from "lucide-react";

import { cn } from "@/lib/utils";

import {
  aturUlangPref,
  type LevelBaris,
  type LevelKontras,
  type LevelSaturasi,
  type LevelSpasi,
  type LevelTeks,
  NAMA_BARIS,
  NAMA_KONTRAS,
  NAMA_SATURASI,
  NAMA_SPASI,
  POSISI_PRESET,
  type PosisiPreset,
  PREF_AWAL,
  type PrefAksesibilitas,
  type Rata,
  SKALA_TEKS,
  ubahPosisi,
  ubahPref,
} from "./aksesibilitas-store";
import { ucapkan } from "./aksesibilitas-terapkan";
import { IkonAksesibilitas } from "./ikon-aksesibilitas";

type Ikon = ComponentType<{ className?: string; strokeWidth?: number }>;

/* ------------------------------------------------------------------ */
/* Isi panel                                                           */
/* ------------------------------------------------------------------ */

interface Profil {
  nama: string;
  ikon: Ikon;
  atur: Partial<PrefAksesibilitas>;
}

/**
 * Profil disabilitas, urutannya mengikuti menu aksesibilitas situs DSDA.
 * Satu profil menyalakan beberapa pengaturan sekaligus; ditekan lagi untuk
 * mematikan pengaturan miliknya saja.
 */
const PROFIL: Profil[] = [
  { nama: "Gangguan motorik", ikon: Hand, atur: { kursor: true, fokus: true, teks: 1 } },
  { nama: "Netra total", ikon: EyeOff, atur: { suara: true, fokus: true, diam: true } },
  { nama: "Buta warna", ikon: Palette, atur: { kontras: 1, saturasi: 3, tautan: true } },
  { nama: "Disleksia", ikon: BookOpenText, atur: { disleksia: true, baris: 2, spasi: 2, rata: "kiri" } },
  {
    nama: "Gangguan penglihatan",
    ikon: Glasses,
    atur: { teks: 2, kontras: 1, kursor: true, tautan: true, tebal: true },
  },
  { nama: "Kognitif & pembelajaran", ikon: Brain, atur: { baris: 1, spasi: 1, tautan: true, panduan: true } },
  { nama: "Kejang & epilepsi", ikon: ZapOff, atur: { diam: true, saturasi: 1 } },
  { nama: "ADHD", ikon: Crosshair, atur: { panduan: true, diam: true, saturasi: 1 } },
];

type KunciSaklar = "tebal" | "tautan" | "disleksia" | "tanpaGambar" | "kursor" | "panduan" | "fokus" | "suara" | "diam";

const SAKLAR: Record<KunciSaklar, { label: string; ket: string; ikon: Ikon }> = {
  suara: { label: "Mode suara", ket: "Bacakan teks yang disorot kursor atau difokus keyboard", ikon: AudioLines },
  diam: { label: "Hentikan animasi", ket: "Slider, ombak, dan gerakan lain berhenti", ikon: CirclePause },
  tebal: { label: "Pertebal huruf", ket: "", ikon: Bold },
  disleksia: { label: "Huruf ramah disleksia", ket: "", ikon: Type },
  panduan: { label: "Panduan baca", ket: "", ikon: ScanLine },
  tautan: { label: "Sorot tautan", ket: "", ikon: Link2 },
  fokus: { label: "Sorot fokus", ket: "", ikon: Focus },
  kursor: { label: "Kursor besar", ket: "", ikon: MousePointer2 },
  tanpaGambar: { label: "Sembunyikan gambar", ket: "", ikon: ImageOff },
};

const LEVEL_TEKS: LevelTeks[] = [-1, 0, 1, 2, 3];
const LEVEL_BARIS: LevelBaris[] = [0, 1, 2, 3];
const LEVEL_SPASI: LevelSpasi[] = [0, 1, 2, 3];

const PILIHAN_RATA: { nilai: Rata; teks: string; ikon: Ikon }[] = [
  { nilai: "normal", teks: "Normal", ikon: Ban },
  { nilai: "kiri", teks: "Kiri", ikon: AlignLeft },
  { nilai: "tengah", teks: "Tengah", ikon: AlignCenter },
  { nilai: "kanan", teks: "Kanan", ikon: AlignRight },
  { nilai: "rata", teks: "Rata", ikon: AlignJustify },
];

const PILIHAN_POSISI: { kunci: PosisiPreset; nama: string }[] = [
  { kunci: "kiri-atas", nama: "Kiri atas" },
  { kunci: "kanan-atas", nama: "Kanan atas" },
  { kunci: "kiri-bawah", nama: "Kiri bawah" },
  { kunci: "kanan-bawah", nama: "Kanan bawah" },
];

/**
 * Sidebar Aksesibilitas, terbuka dari sisi tempat tombolnya berada.
 * Dialog modal: fokus dikurung di dalamnya, Escape atau klik di luar menutup.
 * Halaman di belakangnya tetap terlihat (tirai tipis), supaya efek setiap
 * pengaturan langsung kelihatan.
 */
export function SidebarAksesibilitas({
  sisi,
  pref,
  posisiAktif,
  suaraTersedia,
  onTutup,
}: {
  sisi: "kiri" | "kanan";
  pref: PrefAksesibilitas;
  posisiAktif: PosisiPreset;
  suaraTersedia: boolean;
  onTutup: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    panel.querySelector<HTMLElement>("[data-fokus-awal]")?.focus();
    const tombol = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onTutup();
        return;
      }
      if (e.key !== "Tab") return;
      const bisaFokus = [...panel.querySelectorAll<HTMLElement>("button:not([disabled])")];
      const pertama = bisaFokus[0];
      const terakhir = bisaFokus[bisaFokus.length - 1];
      if (!pertama || !terakhir) return;
      if (e.shiftKey && document.activeElement === pertama) {
        e.preventDefault();
        terakhir.focus();
      } else if (!e.shiftKey && document.activeElement === terakhir) {
        e.preventDefault();
        pertama.focus();
      }
    };
    document.addEventListener("keydown", tombol);
    return () => document.removeEventListener("keydown", tombol);
  }, [onTutup]);

  const umumkanSuara = (nyala: boolean) => {
    if (nyala) ucapkan("Mode suara aktif. Arahkan kursor ke teks untuk mendengarkannya.");
    else if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  };

  const alih = (kunci: KunciSaklar) => {
    const nyala = !pref[kunci];
    ubahPref({ [kunci]: nyala });
    if (kunci === "suara") umumkanSuara(nyala);
  };

  const profilAktif = (p: Profil) =>
    Object.entries(p.atur).every(([k, v]) => pref[k as keyof PrefAksesibilitas] === v);

  const alihProfil = (p: Profil) => {
    if (profilAktif(p)) {
      // Matikan hanya pengaturan milik profil ini.
      const awal = Object.fromEntries(
        Object.keys(p.atur).map((k) => [k, PREF_AWAL[k as keyof PrefAksesibilitas]]),
      ) as Partial<PrefAksesibilitas>;
      ubahPref(awal);
      if (p.atur.suara) umumkanSuara(false);
    } else {
      ubahPref(p.atur);
      if (p.atur.suara && !pref.suara) umumkanSuara(true);
    }
  };

  const idxTeks = LEVEL_TEKS.indexOf(pref.teks);
  const kontrasBerikut = ((pref.kontras + 1) % 3) as LevelKontras;
  const saturasiBerikut = ((pref.saturasi + 1) % 4) as LevelSaturasi;

  return (
    <div className="fixed inset-0 z-70">
      {/* Tirai tipis tanpa blur: halaman di belakang harus tetap terbaca
          supaya efek tiap pengaturan langsung kelihatan. */}
      <div aria-hidden onClick={onTutup} className="jt-pudar-masuk absolute inset-0 bg-jt-malam/20" />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="judul-aksesibilitas"
        className={cn(
          "absolute inset-y-0 flex w-full max-w-108 flex-col overflow-hidden bg-jt-salju text-jt-tinta shadow-[0_0_70px_-12px_rgba(6,19,59,0.55)]",
          sisi === "kiri" ? "jt-geser-masuk-kiri left-0 sm:rounded-r-4xl" : "jt-geser-masuk right-0 sm:rounded-l-4xl",
        )}
      >
        <header className="relative isolate overflow-hidden bg-[linear-gradient(135deg,#1e50e6_0%,#1840c4_45%,#0a1f5c_100%)] px-6 pb-11 pt-6 text-white">
          <div aria-hidden className="jt-kontur absolute inset-0 -z-10 opacity-15" />
          <div aria-hidden className="absolute -right-16 -top-20 -z-10 size-56 rounded-full bg-jt-azure/40 blur-3xl" />
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25">
                <IkonAksesibilitas className="size-7" />
              </span>
              <div>
                <h2 id="judul-aksesibilitas" className="text-xl font-extrabold">
                  Menu aksesibilitas
                </h2>
                <p className="mt-0.5 text-xs text-white/80">
                  Pintasan <Tombol>Alt</Tombol> + <Tombol>A</Tombol>
                </p>
              </div>
            </div>
            <button
              type="button"
              data-fokus-awal
              onClick={onTutup}
              aria-label="Tutup menu aksesibilitas"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15 ring-1 ring-white/25 transition-colors hover:bg-white/25"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-white/85">
            Sesuaikan tampilan situs dengan kebutuhanmu. Pengaturan tersimpan di peramban ini.
          </p>
        </header>

        {/* relative z-10: header (relative) akan tergambar di atas bagian isi
            yang ditumpuk -mt-6 kalau isi ini tidak diposisikan juga. */}
        <div className="jt-gulir jt-gulir-sudut relative z-10 -mt-6 flex-1 overflow-y-auto rounded-t-[1.75rem] bg-jt-salju px-5 pb-6 pt-5">
          <div className="space-y-2.5">
            <BarisSaklar
              kunci="suara"
              pref={pref}
              onAlih={alih}
              nonaktif={!suaraTersedia}
              ketGanti={suaraTersedia ? undefined : "Peramban ini tidak mendukung pembacaan suara"}
            />
            <BarisSaklar kunci="diam" pref={pref} onAlih={alih} />
          </div>

          <JudulBagian>Profil disabilitas</JudulBagian>
          <div className="grid grid-cols-2 gap-2">
            {PROFIL.map((p) => {
              const aktif = profilAktif(p);
              return (
                <button
                  key={p.nama}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => alihProfil(p)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-2xl p-2.5 text-left ring-1 transition-all duration-200",
                    aktif
                      ? "bg-jt-malam text-white ring-jt-malam"
                      : "bg-white ring-jt-garis hover:-translate-y-0.5 hover:ring-jt-kobalt/40",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-xl",
                      aktif ? "bg-white/15 text-[#ffd27a]" : "bg-jt-embun text-jt-kobalt",
                    )}
                  >
                    <p.ikon className="size-4.5" aria-hidden />
                  </span>
                  <span className="text-[0.8rem] font-semibold leading-tight">{p.nama}</span>
                </button>
              );
            })}
          </div>

          <JudulBagian>Teks</JudulBagian>
          <div className="space-y-2.5">
            <KartuPengatur ikon={Type} judul="Ukuran teks" nilai={`${SKALA_TEKS[pref.teks]}%`}>
              <Stepper
                indeks={idxTeks}
                jumlah={LEVEL_TEKS.length}
                labelKurang="Perkecil teks"
                labelTambah="Perbesar teks"
                ikonKurang={AArrowDown}
                ikonTambah={AArrowUp}
                onUbah={(i) => ubahPref({ teks: LEVEL_TEKS[i] })}
              />
            </KartuPengatur>
            <KartuPengatur ikon={UnfoldVertical} judul="Tinggi baris" nilai={NAMA_BARIS[pref.baris]}>
              <Stepper
                indeks={LEVEL_BARIS.indexOf(pref.baris)}
                jumlah={LEVEL_BARIS.length}
                labelKurang="Rapatkan baris"
                labelTambah="Renggangkan baris"
                ikonKurang={Minus}
                ikonTambah={Plus}
                onUbah={(i) => ubahPref({ baris: LEVEL_BARIS[i] })}
              />
            </KartuPengatur>
            <KartuPengatur ikon={UnfoldHorizontal} judul="Spasi teks" nilai={NAMA_SPASI[pref.spasi]}>
              <Segmen
                label="Spasi teks"
                pilihan={LEVEL_SPASI.map((l) => ({ nilai: l, teks: NAMA_SPASI[l] }))}
                nilai={pref.spasi}
                onPilih={(spasi) => ubahPref({ spasi })}
              />
            </KartuPengatur>
            <KartuPengatur
              ikon={AlignLeft}
              judul="Rata tulisan"
              nilai={PILIHAN_RATA.find((p) => p.nilai === pref.rata)?.teks ?? ""}
            >
              <Segmen
                label="Rata tulisan"
                pilihan={PILIHAN_RATA}
                nilai={pref.rata}
                onPilih={(rata) => ubahPref({ rata })}
              />
            </KartuPengatur>
          </div>

          <JudulBagian>Tampilan</JudulBagian>
          <div className="grid grid-cols-3 gap-2.5">
            <Ubin
              ikon={Contrast}
              label="Kontras"
              keterangan={NAMA_KONTRAS[pref.kontras]}
              aktif={pref.kontras !== 0}
              ariaLabel={`Kontras: ${NAMA_KONTRAS[pref.kontras]}. Tekan untuk mengganti ke ${NAMA_KONTRAS[kontrasBerikut].toLowerCase()}.`}
              onClick={() => ubahPref({ kontras: kontrasBerikut })}
              titik={{ jumlah: 3, aktif: pref.kontras }}
            />
            <Ubin
              ikon={Droplets}
              label="Saturasi"
              keterangan={NAMA_SATURASI[pref.saturasi]}
              aktif={pref.saturasi !== 0}
              ariaLabel={`Saturasi warna: ${NAMA_SATURASI[pref.saturasi]}. Tekan untuk mengganti ke ${NAMA_SATURASI[saturasiBerikut].toLowerCase()}.`}
              onClick={() => ubahPref({ saturasi: saturasiBerikut })}
              titik={{ jumlah: 4, aktif: pref.saturasi }}
            />
            <UbinSaklar kunci="tanpaGambar" pref={pref} onAlih={alih} />
          </div>

          <JudulBagian>Membaca</JudulBagian>
          <div className="grid grid-cols-3 gap-2.5">
            <UbinSaklar kunci="tebal" pref={pref} onAlih={alih} />
            <UbinSaklar kunci="disleksia" pref={pref} onAlih={alih} />
            <UbinSaklar kunci="panduan" pref={pref} onAlih={alih} />
          </div>

          <JudulBagian>Navigasi</JudulBagian>
          <div className="grid grid-cols-3 gap-2.5">
            <UbinSaklar kunci="tautan" pref={pref} onAlih={alih} />
            <UbinSaklar kunci="fokus" pref={pref} onAlih={alih} />
            <UbinSaklar kunci="kursor" pref={pref} onAlih={alih} />
          </div>

          <JudulBagian>Posisi tombol aksesibilitas</JudulBagian>
          <div role="group" aria-label="Posisi tombol aksesibilitas" className="grid grid-cols-2 gap-2">
            {PILIHAN_POSISI.map((p) => {
              const aktif = posisiAktif === p.kunci;
              return (
                <button
                  key={p.kunci}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => ubahPosisi(POSISI_PRESET[p.kunci])}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl p-2.5 text-left ring-1 transition-colors",
                    aktif ? "bg-jt-embun ring-jt-kobalt" : "bg-white ring-jt-garis hover:ring-jt-kobalt/40",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "relative h-8 w-11 shrink-0 rounded-md border-2 bg-white",
                      aktif ? "border-jt-kobalt" : "border-jt-garis",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute size-2.5 rounded-full",
                        aktif ? "bg-jt-kobalt" : "bg-jt-kabut",
                        p.kunci.startsWith("kiri") ? "left-1" : "right-1",
                        p.kunci.endsWith("atas") ? "top-1" : "bottom-1",
                      )}
                    />
                  </span>
                  <span className="text-[0.8rem] font-semibold">{p.nama}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-jt-kabut">Tombolnya juga bisa digeser ke mana saja.</p>
        </div>

        <footer className="border-t border-jt-garis bg-white px-5 py-4">
          <button
            type="button"
            onClick={() => {
              aturUlangPref();
              if ("speechSynthesis" in window) window.speechSynthesis.cancel();
            }}
            className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-jt-kobalt px-5 py-3 text-sm font-bold text-white shadow-[0_12px_24px_-12px_rgba(30,80,230,0.8)] transition-colors hover:bg-jt-kobalt-tua"
          >
            <RotateCcw className="size-4" aria-hidden />
            Atur ulang semua pengaturan
          </button>
        </footer>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Bagian-bagian kecil                                                 */
/* ------------------------------------------------------------------ */

function Tombol({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded-md bg-white/15 px-1.5 py-0.5 font-sans text-[0.7rem] font-semibold ring-1 ring-white/25">
      {children}
    </kbd>
  );
}

function JudulBagian({ children }: { children: ReactNode }) {
  return (
    <h3 className="mb-2.5 mt-6 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-jt-kabut">{children}</h3>
  );
}

/** Saklar visual (bukan tombol sendiri; tombolnya elemen induk ber-role switch). */
function Saklar({ nyala }: { nyala: boolean }) {
  return (
    <span
      aria-hidden
      className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", nyala ? "bg-jt-kobalt" : "bg-jt-garis")}
    >
      <span
        className={cn(
          "absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform",
          nyala ? "translate-x-5.5" : "translate-x-0.5",
        )}
      />
    </span>
  );
}

/** Baris saklar lebar dengan keterangan, untuk pengaturan yang paling penting. */
function BarisSaklar({
  kunci,
  pref,
  onAlih,
  nonaktif = false,
  ketGanti,
}: {
  kunci: KunciSaklar;
  pref: PrefAksesibilitas;
  onAlih: (k: KunciSaklar) => void;
  nonaktif?: boolean;
  ketGanti?: string;
}) {
  const s = SAKLAR[kunci];
  const nyala = pref[kunci];
  return (
    <button
      type="button"
      role="switch"
      aria-checked={nyala}
      disabled={nonaktif}
      onClick={() => onAlih(kunci)}
      className={cn(
        "flex w-full items-center gap-3 rounded-2xl p-3.5 text-left ring-1 transition-all",
        nyala ? "bg-jt-embun/60 ring-jt-kobalt" : "bg-white ring-jt-garis hover:ring-jt-kobalt/40",
        nonaktif && "cursor-not-allowed opacity-50",
      )}
    >
      <span
        className={cn(
          "grid size-11 shrink-0 place-items-center rounded-xl",
          nyala ? "bg-jt-kobalt text-white" : "bg-jt-embun text-jt-kobalt",
        )}
      >
        <s.ikon className="size-5.5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold">{s.label}</span>
        <span className="block text-xs leading-snug text-jt-kabut">{ketGanti ?? s.ket}</span>
      </span>
      <Saklar nyala={nyala} />
    </button>
  );
}

function KartuPengatur({
  ikon: Ikon,
  judul,
  nilai,
  children,
}: {
  ikon: Ikon;
  judul: string;
  nilai: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-white p-3.5 ring-1 ring-jt-garis">
      <div className="mb-3 flex items-center gap-2">
        <Ikon className="size-4 text-jt-kobalt" aria-hidden />
        <span className="text-sm font-bold">{judul}</span>
        <span className="ml-auto text-sm font-semibold text-jt-kabut" aria-live="polite">
          {nilai}
        </span>
      </div>
      {children}
    </div>
  );
}

/** Tombol kurang dan tambah dengan bilah tingkat di tengahnya. */
function Stepper({
  indeks,
  jumlah,
  labelKurang,
  labelTambah,
  ikonKurang: IkonKurang,
  ikonTambah: IkonTambah,
  onUbah,
}: {
  indeks: number;
  jumlah: number;
  labelKurang: string;
  labelTambah: string;
  ikonKurang: Ikon;
  ikonTambah: Ikon;
  onUbah: (indeks: number) => void;
}) {
  const kelasTombol =
    "grid size-10 shrink-0 place-items-center rounded-xl bg-jt-salju text-jt-kobalt ring-1 ring-jt-garis transition-colors hover:bg-jt-embun disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => onUbah(indeks - 1)}
        disabled={indeks <= 0}
        aria-label={labelKurang}
        className={kelasTombol}
      >
        <IkonKurang className="size-4.5" aria-hidden />
      </button>
      <div aria-hidden className="flex flex-1 justify-center gap-1">
        {Array.from({ length: jumlah }, (_, i) => (
          <span key={i} className={cn("h-1.5 flex-1 rounded-full", i <= indeks ? "bg-jt-kobalt" : "bg-jt-garis")} />
        ))}
      </div>
      <button
        type="button"
        onClick={() => onUbah(indeks + 1)}
        disabled={indeks >= jumlah - 1}
        aria-label={labelTambah}
        className={kelasTombol}
      >
        <IkonTambah className="size-4.5" aria-hidden />
      </button>
    </div>
  );
}

/** Pilihan bersebelahan; tombol yang aktif bertanda aria-pressed. */
function Segmen<T extends string | number>({
  label,
  pilihan,
  nilai,
  onPilih,
}: {
  label: string;
  pilihan: { nilai: T; teks: string; ikon?: Ikon }[];
  nilai: T;
  onPilih: (nilai: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="grid gap-1 rounded-2xl bg-jt-salju p-1 ring-1 ring-jt-garis"
      style={{ gridTemplateColumns: `repeat(${pilihan.length}, minmax(0, 1fr))` }}
    >
      {pilihan.map((p) => {
        const aktif = p.nilai === nilai;
        return (
          <button
            key={String(p.nilai)}
            type="button"
            aria-pressed={aktif}
            onClick={() => onPilih(p.nilai)}
            className={cn(
              "flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[0.7rem] font-semibold transition-colors",
              aktif ? "bg-jt-kobalt text-white shadow-sm" : "text-jt-kabut hover:bg-white hover:text-jt-tinta",
            )}
          >
            {p.ikon && <p.ikon className="size-4" aria-hidden />}
            {p.teks}
          </button>
        );
      })}
    </div>
  );
}

function UbinSaklar({
  kunci,
  pref,
  onAlih,
}: {
  kunci: KunciSaklar;
  pref: PrefAksesibilitas;
  onAlih: (k: KunciSaklar) => void;
}) {
  const s = SAKLAR[kunci];
  return <Ubin ikon={s.ikon} label={s.label} aktif={pref[kunci]} saklar onClick={() => onAlih(kunci)} />;
}

/** Satu ubin fitur. `saklar` = tombol nyala/mati (role switch). */
function Ubin({
  ikon: Ikon,
  label,
  aktif,
  onClick,
  saklar = false,
  keterangan,
  ariaLabel,
  titik,
}: {
  ikon: Ikon;
  label: string;
  aktif: boolean;
  onClick: () => void;
  saklar?: boolean;
  keterangan?: string;
  ariaLabel?: string;
  titik?: { jumlah: number; aktif: number };
}) {
  return (
    <button
      type="button"
      role={saklar ? "switch" : undefined}
      aria-checked={saklar ? aktif : undefined}
      aria-label={ariaLabel}
      onClick={onClick}
      className={cn(
        "relative flex min-h-28 flex-col items-center justify-center gap-2 rounded-2xl px-2 py-3.5 text-center ring-1 transition-all duration-200",
        aktif
          ? "bg-jt-kobalt text-white ring-jt-kobalt shadow-[0_14px_28px_-14px_rgba(30,80,230,0.9)]"
          : "bg-white text-jt-tinta ring-jt-garis hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-16px_rgba(10,31,92,0.5)] hover:ring-jt-kobalt/40",
      )}
    >
      <Ikon className="size-7" strokeWidth={1.75} aria-hidden />
      <span className="text-[0.78rem] font-semibold leading-tight">{label}</span>
      {keterangan && (
        <span className={cn("text-[0.68rem] font-medium leading-tight", aktif ? "text-white/85" : "text-jt-kabut")}>
          {keterangan}
        </span>
      )}
      {titik && (
        <span aria-hidden className="flex gap-1">
          {Array.from({ length: titik.jumlah }, (_, i) => (
            <span
              key={i}
              className={cn(
                "size-1.5 rounded-full",
                i === titik.aktif ? (aktif ? "bg-white" : "bg-jt-kobalt") : aktif ? "bg-white/35" : "bg-jt-garis",
              )}
            />
          ))}
        </span>
      )}
      {aktif && saklar && (
        <span aria-hidden className="absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-white text-jt-kobalt">
          <Check className="size-3.5" strokeWidth={3} />
        </span>
      )}
    </button>
  );
}
