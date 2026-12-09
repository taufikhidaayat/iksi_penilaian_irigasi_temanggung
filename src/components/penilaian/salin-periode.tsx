"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { AlertCircle, Check, Copy } from "lucide-react";

import { Pemuat, Tombol } from "@/components/ui";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import type { PeriodeTerisi } from "@/lib/data/penilaian";
import { urutanPeriode, type Periode } from "@/lib/periode";
import type { PeriodeTriwulan } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

import { salinPeriode } from "@/app/(app)/penilaian/actions";

export function SalinPeriode({
  tahun,
  triwulan,
  uptId,
  lingkup,
  belumDinilai,
  periodeTerisi,
}: {
  tahun: number;
  triwulan: PeriodeTriwulan;
  /** Saringan UPT yang sedang aktif di papan; kosong berarti seluruh UPT. */
  uptId: string;
  /** Sebutan lingkup yang akan terpengaruh, supaya admin tidak salah sasaran. */
  lingkup: string;
  belumDinilai: number;
  /**
   * Periode yang sudah punya isian dalam lingkup ini, terbaru dulu, baik
   * sebelum maupun sesudah periode yang dibuka. null bila gagal dimuat.
   */
  periodeTerisi: PeriodeTerisi[] | null;
}) {
  const router = useRouter();
  const toast = useToast();

  const nomorTujuan = urutanPeriode({ tahun, triwulan });

  // Periode tujuan dibuang dari daftar: fungsi SQL-nya menolak sumber yang
  // sama dengan tujuan, dan isinya toh sudah ada di sana.
  const kandidat = useMemo(
    () => (periodeTerisi ?? []).filter((p) => urutanPeriode(p) !== nomorTujuan),
    [periodeTerisi, nomorTujuan],
  );

  const [buka, setBuka] = useState(false);
  const [dipilih, setDipilih] = useState<Periode | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [menunggu, mulai] = useTransition();

  const alasanMati =
    belumDinilai === 0
      ? "Semua D.I. pada periode ini sudah dinilai"
      : periodeTerisi === null
        ? "Daftar periode gagal dimuat, coba muat ulang halaman"
        : kandidat.length === 0
          ? "Belum ada periode lain yang sudah diisi"
          : undefined;

  // Pilihan awal diisi ulang setiap kali dialog dibuka. Mengganti penyaring
  // periode cuma mengubah query string, jadi komponen ini tidak dipasang ulang
  // dan pilihan lama bisa tertinggal, diam-diam menunjuk periode yang sudah
  // tidak ada di daftar.
  //
  // Yang dipilih adalah periode terdekat, karena kondisi jaringannya paling
  // mirip. Kalau jaraknya sama, yang sebelumnya menang: mengisi maju dari
  // triwulan ke triwulan adalah urutan kerja yang biasa.
  function bukaDialog() {
    const terdekat = [...kandidat].sort(
      (a, b) =>
        Math.abs(urutanPeriode(a) - nomorTujuan) - Math.abs(urutanPeriode(b) - nomorTujuan) ||
        urutanPeriode(a) - urutanPeriode(b),
    )[0];
    setDipilih(terdekat ?? null);
    setGalat(null);
    setBuka(true);
  }

  function kirim() {
    if (!dipilih) return;
    setGalat(null);

    mulai(async () => {
      const r = await salinPeriode({
        tahunSumber: dipilih.tahun,
        triwulanSumber: dipilih.triwulan,
        tahun,
        triwulan,
        uptId: uptId ? Number(uptId) : null,
      });

      if (!r.ok) {
        setGalat(r.pesan ?? "Gagal menyalin penilaian.");
        return;
      }

      setBuka(false);
      router.refresh();

      const sisa = [
        r.sudahAda ? `${r.sudahAda} dilewati karena sudah dinilai` : null,
        r.tanpaSumber ? `${r.tanpaSumber} belum ada sumbernya` : null,
      ]
        .filter(Boolean)
        .join(", ");

      if (r.disalin) {
        toast.sukses(
          `${r.disalin} penilaian disalin`,
          sisa ? `${sisa}. Semuanya masuk sebagai draf dan masih perlu diperiksa.` : undefined,
        );
      } else {
        toast.info(
          "Tidak ada yang disalin",
          sisa || `${dipilih.triwulan} ${dipilih.tahun} belum punya isian yang bisa disalin.`,
        );
      }
    });
  }

  return (
    <>
      <Tombol
        varian="garis"
        onClick={bukaDialog}
        disabled={alasanMati !== undefined}
        title={alasanMati}
        className="h-9 text-xs"
      >
        <Copy className="h-4 w-4" />
        Salin dari Periode Lain
      </Tombol>

      <Dialog
        buka={buka}
        onTutup={() => setBuka(false)}
        judul={`Salin penilaian ke ${triwulan} ${tahun}`}
        deskripsi={`${lingkup} · ${belumDinilai} D.I. belum dinilai di periode ini`}
        lebar="max-w-xl"
      >
        <div className="space-y-4">
          <div>
            <p
              id="salin-sumber-label"
              className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Salin dari periode
            </p>
            <ul
              aria-labelledby="salin-sumber-label"
              className="scroll-halus max-h-56 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700"
            >
              {kandidat.map((p) => {
                const aktif = p.tahun === dipilih?.tahun && p.triwulan === dipilih?.triwulan;
                const jarak = urutanPeriode(p) - nomorTujuan;
                const letak =
                  jarak === -1
                    ? "triwulan sebelumnya"
                    : jarak === 1
                      ? "triwulan berikutnya"
                      : null;
                return (
                  <li
                    key={`${p.tahun}-${p.triwulan}`}
                    className="border-b border-slate-100 last:border-b-0 dark:border-slate-800"
                  >
                    <button
                      type="button"
                      onClick={() => setDipilih(p)}
                      aria-pressed={aktif}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm transition-colors",
                        aktif
                          ? "bg-brand-50 font-medium text-brand-700 dark:bg-brand-500/15 dark:text-brand-300"
                          : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800",
                      )}
                    >
                      <span className="min-w-0">
                        {p.triwulan} {p.tahun}
                        {letak ? (
                          <span className="ml-2 text-xs font-normal text-slate-500 dark:text-slate-400">
                            {letak}
                          </span>
                        ) : null}
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="text-xs font-normal tabular-nums text-slate-500 dark:text-slate-400">
                          {p.jumlah} D.I. terisi
                        </span>
                        <Check className={cn("h-4 w-4", !aktif && "invisible")} aria-hidden />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="rounded-lg bg-slate-50 px-3.5 py-3 dark:bg-slate-800/50">
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Yang disalin: nilai indikator, nilai per bangunan, kantong lumpur, jumlah P3A/GP3A,
              dan areal terdampak.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              D.I. yang di {triwulan} {tahun} sudah punya penilaian{" "}
              <strong className="font-semibold">tidak akan tersentuh</strong>, apa pun statusnya.
              Hasil salinan masuk sebagai draf, jadi tetap harus diperiksa dan diajukan seperti
              biasa.
            </p>
          </div>

          {galat ? (
            <p className="flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
              <AlertCircle className="mt-px h-4 w-4 shrink-0" aria-hidden />
              {galat}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <Tombol varian="garis" onClick={() => setBuka(false)}>
              Batal
            </Tombol>
            <Tombol onClick={kirim} disabled={menunggu}>
              {menunggu ? <Pemuat /> : <Copy className="h-4 w-4" />}
              Salin sekarang
            </Tombol>
          </div>
        </div>
      </Dialog>
    </>
  );
}
