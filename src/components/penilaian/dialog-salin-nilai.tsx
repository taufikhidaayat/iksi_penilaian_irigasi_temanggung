"use client";

import { useMemo, useRef, useState } from "react";

import { AlertTriangle, Copy, MapPin } from "lucide-react";

import { Centang, KotakCari, Lencana, Paginasi, Tombol } from "@/components/ui";
import { Dialog } from "@/components/ui/dialog";
import {
  JENIS_ASET,
  cocokCariAset,
  keteranganDesa,
  pengenalAset,
  ruasAset,
  sebutanAset,
  ukuranRingkas,
  type PenandaKembar,
} from "@/lib/aset";
import type { JenisAset } from "@/lib/supabase/types";
import { cn, formatPanjang } from "@/lib/utils";

import { kunciSel, type PetaNilaiAset } from "./nilai-aset";
import type { AsetRingkas } from "./panel-aset-di";

/** Baris per halaman, sama dengan daftar bangunan di panel. */
const PER_HALAMAN = 40;

/**
 * Keadaan bangunan tujuan sebelum disalin:
 *
 * - `belum`: belum punya nilai sama sekali;
 * - `salinan`: seluruh nilainya hasil salinan sebelumnya;
 * - `diisi`: punya nilai yang diisi tangan, sebagian atau seluruhnya.
 */
type StatusTujuan = "belum" | "salinan" | "diisi";

const SARINGAN = [
  { kunci: "semua", label: "Semua", centang: "Centang semua" },
  { kunci: "belum", label: "Belum diisi", centang: "Centang semua yang belum diisi" },
  { kunci: "salinan", label: "Hasil salinan", centang: "Centang semua hasil salinan" },
  { kunci: "diisi", label: "Sudah diisi", centang: "Centang semua yang sudah diisi" },
] as const;

type KunciSaringan = (typeof SARINGAN)[number]["kunci"];

interface Tujuan {
  aset: AsetRingkas;
  status: StatusTujuan;
  /** Indikator yang sudah bernilai, isian tangan maupun salinan. */
  terisi: number;
  /** Isian tangan yang nilainya berbeda dari sumber, jadi akan tertimpa. */
  timpa: number;
}

export interface DialogSalinNilaiProps {
  jenis: JenisAset;
  /** Bangunan yang nilainya disalin. */
  sumber: AsetRingkas;
  /** Seluruh bangunan sejenis di D.I. ini, sumber termasuk. */
  daftar: readonly AsetRingkas[];
  /** Seluruh kode indikator yang berlaku bagi jenis ini. */
  kodeIndikator: readonly string[];
  nilaiAset: PetaNilaiAset;
  kembar: ReadonlyMap<number, PenandaKembar>;
  onSalin: (keAsetId: number[]) => void;
  onTutup: () => void;
}

/**
 * Memilih bangunan tujuan sebelum nilai satu bangunan disalin.
 *
 * Dulu tombolnya langsung menyalin ke seluruh bangunan sejenis yang belum
 * diperiksa satu per satu. Penilai tidak bisa memilih, misalnya hanya tiga
 * ruas yang memang kondisinya sama, dan tidak bisa sengaja menimpa bangunan
 * yang sudah diisi. Sekarang tujuannya dicentang sendiri. Tidak ada yang
 * tercentang saat dialog dibuka, jadi tidak ada yang tersalin tanpa dipilih.
 *
 * Dipasang hanya selama terbuka, jadi pilihan dan saringannya selalu mulai
 * dari kosong tiap kali dibuka.
 */
export function DialogSalinNilai({
  jenis,
  sumber,
  daftar,
  kodeIndikator,
  nilaiAset,
  kembar,
  onSalin,
  onTutup,
}: DialogSalinNilaiProps) {
  const satuan = JENIS_ASET[jenis].singkat.toLowerCase();

  /** Nilai sumber per indikator. Indikator sumber yang kosong tidak ikut disalin. */
  const nilaiSumber = useMemo(() => {
    const m = new Map<string, number>();
    for (const k of kodeIndikator) {
      const sel = nilaiAset[kunciSel(sumber.id, k)];
      if (sel) m.set(k, sel.nilai);
    }
    return m;
  }, [kodeIndikator, nilaiAset, sumber.id]);

  const tujuan = useMemo(() => {
    const hasil: Tujuan[] = [];
    for (const a of daftar) {
      if (a.id === sumber.id) continue;
      let tangan = 0;
      let salinan = 0;
      let timpa = 0;
      for (const k of kodeIndikator) {
        const sel = nilaiAset[kunciSel(a.id, k)];
        if (!sel) continue;
        if (sel.massal) {
          salinan += 1;
          continue;
        }
        tangan += 1;
        // Isian tangan yang angkanya kebetulan sama tidak disentuh saat
        // disalin, jadi tidak dihitung tertimpa.
        const baru = nilaiSumber.get(k);
        if (baru !== undefined && baru !== sel.nilai) timpa += 1;
      }
      hasil.push({
        aset: a,
        status: tangan > 0 ? "diisi" : salinan > 0 ? "salinan" : "belum",
        terisi: tangan + salinan,
        timpa,
      });
    }
    return hasil;
  }, [daftar, sumber.id, kodeIndikator, nilaiAset, nilaiSumber]);

  const jumlahPerStatus = useMemo(() => {
    const n: Record<KunciSaringan, number> = {
      semua: tujuan.length,
      belum: 0,
      salinan: 0,
      diisi: 0,
    };
    for (const t of tujuan) n[t.status] += 1;
    return n;
  }, [tujuan]);

  const [dicentang, setDicentang] = useState<ReadonlySet<number>>(() => new Set());
  const [saring, setSaring] = useState<KunciSaringan>("semua");
  const [cari, setCari] = useState("");
  const [halaman, setHalaman] = useState(0);
  const daftarRef = useRef<HTMLUListElement>(null);

  const tersaring = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return tujuan.filter(
      (t) => (saring === "semua" || t.status === saring) && (!q || cocokCariAset(t.aset, q)),
    );
  }, [tujuan, saring, cari]);

  const jmlHalaman = Math.max(1, Math.ceil(tersaring.length / PER_HALAMAN));
  const halamanAman = Math.min(halaman, jmlHalaman - 1);
  const terlihat = tersaring.slice(
    halamanAman * PER_HALAMAN,
    halamanAman * PER_HALAMAN + PER_HALAMAN,
  );

  const tercentangTampil = tersaring.reduce((n, t) => n + (dicentang.has(t.aset.id) ? 1 : 0), 0);
  const semuaTampilTercentang = tersaring.length > 0 && tercentangTampil === tersaring.length;

  /** Bangunan tercentang yang isian tangannya akan berubah. */
  const akanDitimpa = useMemo(
    () => tujuan.filter((t) => t.timpa > 0 && dicentang.has(t.aset.id)).length,
    [tujuan, dicentang],
  );

  const labelCentangSemua = cari.trim()
    ? "Centang semua hasil pencarian"
    : (SARINGAN.find((s) => s.kunci === saring)?.centang ?? "Centang semua");

  function keAwalDaftar() {
    daftarRef.current?.scrollTo({ top: 0 });
  }

  function centang(id: number, ya: boolean) {
    setDicentang((s) => {
      const baru = new Set(s);
      if (ya) baru.add(id);
      else baru.delete(id);
      return baru;
    });
  }

  /** Mencentang atau melepas SELURUH hasil saringan, bukan hanya halaman yang tampil. */
  function centangTersaring(ya: boolean) {
    setDicentang((s) => {
      const baru = new Set(s);
      for (const t of tersaring) {
        if (ya) baru.add(t.aset.id);
        else baru.delete(t.aset.id);
      }
      return baru;
    });
  }

  function salin() {
    // Diurutkan seperti daftar, bukan menurut urutan mencentang.
    const id = tujuan.filter((t) => dicentang.has(t.aset.id)).map((t) => t.aset.id);
    if (id.length === 0) return;
    onSalin(id);
    onTutup();
  }

  const pengenalSumber = pengenalAset(sumber) ?? sumber.nama;
  const sumberSebagian = nilaiSumber.size < kodeIndikator.length;

  return (
    <Dialog
      buka
      onTutup={onTutup}
      judul={`Salin nilai ke ${satuan} lain`}
      deskripsi={`Sumber: ${sebutanAset(sumber)}, ${nilaiSumber.size} dari ${kodeIndikator.length} indikator terisi`}
      lebar="max-w-2xl"
    >
      <div className="space-y-3">
        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          Centang {satuan} yang kondisinya sama dengan <strong>{pengenalSumber}</strong>. Nilainya
          akan disamakan dan ditandai sebagai hasil salinan.
          {sumberSebagian
            ? ` Hanya ${nilaiSumber.size} indikator yang sudah terisi di bangunan sumber yang ikut disalin.`
            : null}
        </p>

        {/* ------------------------------------------- saring & cari */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1">
            {SARINGAN.map((s) => (
              <button
                key={s.kunci}
                type="button"
                onClick={() => {
                  setSaring(s.kunci);
                  setHalaman(0);
                  keAwalDaftar();
                }}
                className={cn(
                  "rounded-md border px-2 py-1 text-[11px] transition-colors",
                  saring === s.kunci
                    ? "border-slate-800 bg-slate-800 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
                )}
              >
                {s.label}
                <span
                  className={cn(
                    "ml-1.5 font-mono tabular-nums",
                    saring === s.kunci ? "text-white/70" : "text-slate-400",
                  )}
                >
                  {jumlahPerStatus[s.kunci]}
                </span>
              </button>
            ))}
          </div>

          {tujuan.length > 8 ? (
            <KotakCari
              value={cari}
              onUbah={(v) => {
                setCari(v);
                setHalaman(0);
                keAwalDaftar();
              }}
              placeholder="Cari kode bangunan, nomenklatur, atau nomor aset…"
              aria-label={`Cari ${satuan}`}
              className="flex-1 sm:min-w-56"
            />
          ) : null}
        </div>

        {/* ------------------------------------------- daftar tujuan */}
        <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
          <label
            className={cn(
              "flex items-center gap-3 border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800/60",
              tersaring.length > 0 ? "cursor-pointer" : "cursor-not-allowed opacity-60",
            )}
          >
            <Centang
              checked={semuaTampilTercentang}
              sebagian={tercentangTampil > 0}
              disabled={tersaring.length === 0}
              onChange={(e) => centangTersaring(e.target.checked)}
            />
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {labelCentangSemua}
              <span className="ml-1.5 font-mono font-normal text-slate-400 tabular-nums">
                {tersaring.length}
              </span>
            </span>
          </label>

          <ul
            ref={daftarRef}
            className="scroll-halus max-h-[min(20rem,42dvh)] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800"
          >
            {terlihat.map((t) => {
              const a = t.aset;
              const ya = dicentang.has(a.id);
              const pengenal = pengenalAset(a);
              const desa = keteranganDesa(a);
              const ruas = ruasAset(a);
              const ukuran = ukuranRingkas(a, jenis);
              const tandaKembar = kembar.get(a.id);

              return (
                <li key={a.id}>
                  <label
                    className={cn(
                      "flex cursor-pointer items-start gap-3 px-3 py-2.5 text-xs transition-colors",
                      ya
                        ? "bg-brand-50/70 dark:bg-brand-500/10"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/60",
                    )}
                  >
                    <Centang
                      checked={ya}
                      onChange={(e) => centang(a.id, e.target.checked)}
                      className="mt-px"
                    />

                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      {/* Baris 1: sebutan bangunan + keadaan isiannya. */}
                      <span className="flex w-full items-center gap-2">
                        {pengenal ? (
                          <code className="shrink-0 rounded bg-brand-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-brand-700">
                            {pengenal}
                          </code>
                        ) : null}
                        <span className="min-w-0 flex-1 truncate font-medium text-slate-700 dark:text-slate-200">
                          {a.nama}
                        </span>
                        <span className="shrink-0">
                          <LencanaTujuan
                            tujuan={t}
                            dicentang={ya}
                            jumlahIndikator={kodeIndikator.length}
                            pengenalSumber={pengenalSumber}
                          />
                        </span>
                      </span>

                      {/* Baris 2: pembeda antar-bangunan, sama seperti daftar di panel. */}
                      <span className="flex w-full flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="flex min-w-0 items-center gap-1">
                          <MapPin className="h-3 w-3 shrink-0 text-slate-400" aria-hidden />
                          <span
                            className={cn(
                              "truncate",
                              !desa.ada && (desa.peringatan ? "text-amber-700 italic" : "text-slate-400"),
                            )}
                            title={desa.penjelasan}
                          >
                            {desa.teks}
                          </span>
                        </span>
                        {ruas ? <span className="min-w-0 truncate">{ruas}</span> : null}
                        {jenis === "saluran" && a.panjang !== null ? (
                          <span className="shrink-0 font-medium text-slate-600 tabular-nums dark:text-slate-300">
                            {formatPanjang(a.panjang)}
                          </span>
                        ) : null}
                        {ukuran ? (
                          <span className="shrink-0 font-medium text-slate-600 tabular-nums dark:text-slate-300">
                            {ukuran}
                          </span>
                        ) : null}
                        {a.kode ? (
                          <span className="font-mono tracking-tight">{a.kode}</span>
                        ) : null}
                        {tandaKembar ? (
                          <span className="rounded bg-amber-50 px-1 py-px text-[10px] font-medium text-amber-700">
                            {tandaKembar.takTerbedakan ? "tak terbedakan" : "kode kembar"} ·{" "}
                            {tandaKembar.urutan}/{tandaKembar.total}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}

            {terlihat.length === 0 ? (
              <li className="px-3 py-6 text-center text-xs text-slate-500">
                {cari.trim()
                  ? `Tidak ada ${satuan} yang cocok dengan pencarian.`
                  : saring === "belum"
                    ? `Semua ${satuan} lain sudah punya nilai.`
                    : saring === "salinan"
                      ? `Belum ada ${satuan} yang berisi hasil salinan.`
                      : saring === "diisi"
                        ? `Belum ada ${satuan} lain yang diisi sendiri.`
                        : `Tidak ada ${satuan} lain di D.I. ini.`}
              </li>
            ) : null}
          </ul>
        </div>

        {jmlHalaman > 1 ? (
          <Paginasi
            ringkas
            halaman={halamanAman + 1}
            jumlahHalaman={jmlHalaman}
            total={tersaring.length}
            perHalaman={PER_HALAMAN}
            satuan={satuan}
            onGanti={(h) => {
              setHalaman(h - 1);
              keAwalDaftar();
            }}
          />
        ) : null}

        {akanDitimpa > 0 ? (
          <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
            <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>
              {akanDitimpa} {satuan} yang dicentang sudah diisi sendiri dengan nilai yang berbeda.
              Nilai itu akan diganti dengan nilai dari {pengenalSumber}.
            </span>
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {dicentang.size > 0 ? (
              <>
                <strong className="font-semibold text-slate-700 tabular-nums dark:text-slate-200">
                  {dicentang.size}
                </strong>{" "}
                {satuan} dicentang
                <button
                  type="button"
                  onClick={() => setDicentang(new Set())}
                  className="ml-2 font-medium text-brand-700 underline-offset-2 hover:underline dark:text-brand-300"
                >
                  Kosongkan
                </button>
              </>
            ) : (
              `Belum ada ${satuan} yang dicentang`
            )}
          </span>
          <div className="flex gap-2">
            <Tombol varian="garis" onClick={onTutup}>
              Batal
            </Tombol>
            {/* Berwarna peringatan bila ada isian yang akan tertimpa, supaya
                tombolnya tidak terasa sama ringannya dengan menyalin ke
                bangunan yang masih kosong. */}
            <Tombol
              varian={akanDitimpa > 0 ? "peringatan" : "utama"}
              disabled={dicentang.size === 0}
              onClick={salin}
            >
              <Copy className="h-4 w-4" aria-hidden />
              {dicentang.size > 0 ? `Salin ke ${dicentang.size} ${satuan}` : "Salin"}
            </Tombol>
          </div>
        </div>
      </div>
    </Dialog>
  );
}

/** Keadaan isian sebuah bangunan tujuan, berganti jadi peringatan begitu ia dicentang dan akan tertimpa. */
function LencanaTujuan({
  tujuan: t,
  dicentang,
  jumlahIndikator,
  pengenalSumber,
}: {
  tujuan: Tujuan;
  dicentang: boolean;
  jumlahIndikator: number;
  pengenalSumber: string;
}) {
  if (dicentang && t.timpa > 0) {
    return (
      <Lencana
        nada="kuning"
        title={`${t.timpa} nilai yang sudah diisi akan diganti dengan nilai dari ${pengenalSumber}`}
      >
        <AlertTriangle className="h-3 w-3" aria-hidden />
        Akan ditimpa
      </Lencana>
    );
  }
  if (t.status === "diisi") {
    return (
      <Lencana nada="hijau">
        {t.terisi >= jumlahIndikator ? "Sudah diisi" : `Diisi ${t.terisi}/${jumlahIndikator}`}
      </Lencana>
    );
  }
  if (t.status === "salinan") return <Lencana nada="biru">Hasil salinan</Lencana>;
  return <Lencana nada="netral">Belum diisi</Lencana>;
}
