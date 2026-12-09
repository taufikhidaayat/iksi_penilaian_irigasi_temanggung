"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";

import { AlertCircle, Trash2 } from "lucide-react";

import { Input, Label, Lencana, Pemuat, Tombol } from "@/components/ui";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import type { PeriodeTriwulan, StatusPenilaian } from "@/lib/supabase/types";
import { INFO_STATUS } from "@/lib/tampilan";

import { resetPeriode } from "@/app/(app)/penilaian/actions";

/** Urutan rincian di dialog, dari yang paling ringan kehilangannya. */
const URUTAN_STATUS: StatusPenilaian[] = ["draft", "revisi", "diajukan", "disetujui"];

/** Kata yang harus diketik sebelum tombol hapus aktif. Huruf besar/kecil bebas. */
const KATA_KONFIRMASI = "hapus";

/**
 * Bagian "Hapus Penilaian Periode Ini" di dasar papan Penilaian: menghapus
 * penilaian satu periode dalam lingkup yang sedang tampil, setelah pengguna
 * mengetik kata "hapus".
 *
 * Dulu tombol merah "Reset periode" di kepala halaman, bersebelahan dengan
 * "Salin dari Periode Lain" yang dipakai tiap triwulan. Sejak 9 Desember 2026
 * pindah ke paling bawah dengan nama yang menyebut akibatnya, karena "reset"
 * tidak menjelaskan apa yang hilang dan satu salah klik di kepala halaman bisa
 * menghapus pekerjaan ratusan D.I. Konfirmasinya tetap lebih berat dari dialog
 * Ya/Tidak biasa. Bagian ini tidak tampil sama sekali bila tidak ada yang
 * boleh dihapus.
 */
export function ResetPeriode({
  tahun,
  triwulan,
  uptId,
  lingkup,
  isAdmin,
  penilaian,
}: {
  tahun: number;
  triwulan: PeriodeTriwulan;
  /** Saringan UPT yang sedang aktif di papan; kosong berarti seluruh UPT. */
  uptId: string;
  /** Sebutan lingkup yang akan terpengaruh, supaya admin tidak salah sasaran. */
  lingkup: string;
  isAdmin: boolean;
  /** Penilaian yang tampil di papan untuk periode dan lingkup ini. */
  penilaian: { id: string; status: StatusPenilaian }[];
}) {
  const router = useRouter();
  const toast = useToast();
  const idKetikan = useId();
  const refKetikan = useRef<HTMLInputElement>(null);

  // Sama dengan hapus satu per satu (RLS "hapus penilaian"): admin bebas,
  // UPT hanya draf. Yang tidak boleh dihapus tidak ikut dikirim ke server.
  const bisaDihapus = penilaian.filter((p) => isAdmin || p.status === "draft");
  const tertahan = penilaian.length - bisaDihapus.length;
  const rincian = URUTAN_STATUS.map((status) => ({
    status,
    jumlah: bisaDihapus.filter((p) => p.status === status).length,
  })).filter((r) => r.jumlah > 0);

  const periode = `${triwulan} ${tahun}`;

  const [buka, setBuka] = useState(false);
  const [ketikan, setKetikan] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [menunggu, mulai] = useTransition();

  const cocok = ketikan.trim().toLowerCase() === KATA_KONFIRMASI;

  // Fokus langsung ke kolom ketikan. Efek ini berjalan sesudah efek Dialog
  // memanggil showModal(), yang memindahkan fokus ke tombol tutup.
  useEffect(() => {
    if (buka) refKetikan.current?.focus();
  }, [buka]);

  function bukaDialog() {
    setKetikan("");
    setGalat(null);
    setBuka(true);
  }

  function kirim() {
    if (!cocok) return;
    setGalat(null);

    mulai(async () => {
      const r = await resetPeriode({
        tahun,
        triwulan,
        uptId: uptId ? Number(uptId) : null,
        ids: bisaDihapus.map((p) => p.id),
      });

      if (!r.ok) {
        setGalat(r.pesan ?? "Gagal menghapus penilaian.");
        if (r.dihapus) router.refresh();
        return;
      }

      setBuka(false);
      router.refresh();

      const dihapus = r.dihapus ?? 0;
      const luput = bisaDihapus.length - dihapus;
      toast.sukses(
        `${dihapus} penilaian ${periode} dihapus`,
        luput > 0
          ? `${luput} tidak ikut terhapus karena statusnya berubah atau sudah dihapus lebih dulu.`
          : undefined,
      );
    });
  }

  // Belum ada penilaian, atau akun UPT tanpa draf: tidak ada yang boleh
  // dihapus, jadi bagiannya disembunyikan, bukan dipajang dalam keadaan mati.
  if (bisaDihapus.length === 0) return null;

  return (
    <section className="mt-10 rounded-xl border border-rose-200 bg-white px-5 py-4 dark:border-rose-500/30 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 max-w-2xl">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Hapus Penilaian Periode Ini
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {isAdmin
              ? `Menghapus permanen ${bisaDihapus.length} penilaian ${periode} di ${lingkup}, apa pun statusnya.`
              : `Menghapus permanen ${bisaDihapus.length} draft ${periode} di ${lingkup}. Yang sudah diajukan atau disetujui tidak ikut terhapus.`}{" "}
            Dipakai bila ingin mengulang dari awal, misalnya setelah salah menyalin dari periode lain.
          </p>
        </div>
        <Tombol
          varian="garis"
          onClick={bukaDialog}
          className="h-9 shrink-0 text-xs text-rose-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
        >
          <Trash2 className="h-4 w-4" />
          Hapus Penilaian Periode Ini
        </Tombol>
      </div>

      <Dialog
        buka={buka}
        onTutup={() => setBuka(false)}
        judul={`Hapus penilaian ${periode}?`}
        deskripsi={lingkup}
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 dark:border-rose-500/30 dark:bg-rose-500/10">
            <p className="text-sm font-medium text-rose-800 dark:text-rose-200">
              {bisaDihapus.length} penilaian akan dihapus permanen
            </p>
            <p className="mt-1 text-xs leading-relaxed text-rose-700 dark:text-rose-300">
              Termasuk nilai indikator, nilai per bangunan, kantong lumpur, jumlah P3A/GP3A, dan
              areal terdampak. Data yang sudah dihapus tidak bisa dikembalikan.
            </p>
            <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Rincian per status">
              {rincian.map((r) => (
                <li key={r.status}>
                  <Lencana nada={INFO_STATUS[r.status].nada}>
                    {r.jumlah} {INFO_STATUS[r.status].label}
                  </Lencana>
                </li>
              ))}
            </ul>
          </div>

          {tertahan > 0 ? (
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {tertahan} penilaian lain tidak ikut terhapus karena sudah diajukan, disetujui, atau
              sedang direvisi. Akun UPT hanya bisa menghapus draf.
            </p>
          ) : null}

          <div>
            <Label htmlFor={idKetikan}>
              Ketik{" "}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {KATA_KONFIRMASI}
              </span>{" "}
              untuk melanjutkan
            </Label>
            <Input
              ref={refKetikan}
              id={idKetikan}
              value={ketikan}
              onChange={(e) => setKetikan(e.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
          </div>

          {galat ? (
            <p className="flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
              <AlertCircle className="mt-px h-4 w-4 shrink-0" aria-hidden />
              {galat}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <Tombol varian="garis" onClick={() => setBuka(false)} disabled={menunggu}>
              Batal
            </Tombol>
            <Tombol varian="bahaya" onClick={kirim} disabled={!cocok || menunggu}>
              {menunggu ? <Pemuat /> : <Trash2 className="h-4 w-4" />}
              Hapus {bisaDihapus.length} penilaian
            </Tombol>
          </div>
        </div>
      </Dialog>
    </section>
  );
}
