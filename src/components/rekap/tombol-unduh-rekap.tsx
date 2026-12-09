"use client";

import { useId, useRef, useState } from "react";

import { Info } from "lucide-react";

import { IkonExcel, Input, Label, Tombol } from "@/components/ui";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import type { PeriodeTriwulan } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

/** Jabatan bawaan blok tanda tangan, satu baris teks untuk satu baris di Excel. */
const JABATAN_BAKU = [
  "KEPALA DINAS PEKERJAAN UMUM",
  "DAN PENATAAN RUANG",
  "KABUPATEN TEMANGGUNG",
].join("\n");

/**
 * Isian blok tanda tangan terakhir, disimpan di peramban supaya nama dan NIP
 * penanda tangan tidak diketik ulang tiap triwulan. Tempat & tanggal tidak
 * ikut disimpan: bulannya selalu bulan berjalan.
 */
const KUNCI_TTD = "siksi-ttd-rekap";

interface IsianTtd {
  jabatan: string;
  nama: string;
  nip: string;
}

function bacaTtd(): Partial<IsianTtd> {
  try {
    const isi: unknown = JSON.parse(localStorage.getItem(KUNCI_TTD) ?? "null");
    if (!isi || typeof isi !== "object") return {};
    const { jabatan, nama, nip } = isi as Record<string, unknown>;
    return {
      jabatan: typeof jabatan === "string" ? jabatan : undefined,
      nama: typeof nama === "string" ? nama : undefined,
      nip: typeof nip === "string" ? nip : undefined,
    };
  } catch {
    return {};
  }
}

const KELAS_TEKS_PANJANG = cn(
  "w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs leading-relaxed text-slate-900",
  "transition-colors focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none",
  "dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100",
);

/**
 * Tombol "Unduh Excel Rekapitulasi" beserta dialog pengaturannya.
 *
 * Menggantikan menu "Ekspor Excel" (dihapus 9 Desember 2026). Menu itu tidak
 * menyebut berkas apa yang diunduh, padahal Hasil per D.I. juga punya unduhan
 * Excel, dan halamannya cuma mengulang tabel Rekapitulasi sebagai pratinjau.
 * Kini unduhannya tinggal di samping tabel yang diunduh, dan pengaturannya
 * (cakupan nilai, blok tanda tangan) baru muncul saat tombolnya ditekan.
 */
export function TombolUnduhRekap({
  tahun,
  triwulan,
  uptId,
  lingkup,
  jumlahDi,
  jumlahBernilai,
  jumlahDisetujui,
}: {
  tahun: number;
  triwulan: PeriodeTriwulan;
  /** UPT yang sedang disaring; null berarti seluruh UPT. Akun UPT selalu UPT-nya sendiri. */
  uptId: number | null;
  /** Sebutan cakupan, mis. "Regional III - Ngadirejo" atau "Seluruh UPT". */
  lingkup: string;
  jumlahDi: number;
  /** D.I. yang sudah punya nilai, apa pun status penilaiannya. */
  jumlahBernilai: number;
  /** D.I. yang penilaiannya sudah disetujui. */
  jumlahDisetujui: number;
}) {
  const toast = useToast();
  const idGrup = useId();
  const [buka, setBuka] = useState(false);
  const [hanyaDisetujui, setHanyaDisetujui] = useState(false);
  const [tempat, setTempat] = useState("");
  const [jabatan, setJabatan] = useState(JABATAN_BAKU);
  const [nama, setNama] = useState("");
  const [nip, setNip] = useState("NIP.");
  const dimuat = useRef(false);

  function bukaDialog() {
    // Dibaca saat dialog dibuka, bukan saat render, supaya HTML dari server dan
    // dari peramban tetap sama: tanggal dan localStorage hanya ada di peramban.
    // Hanya sekali per kunjungan, jadi isian yang sudah diubah tidak tertimpa.
    if (!dimuat.current) {
      dimuat.current = true;
      const sekarang = new Date();
      setTempat(`Temanggung, ${BULAN[sekarang.getMonth()]} ${sekarang.getFullYear()}`);
      const t = bacaTtd();
      if (t.jabatan) setJabatan(t.jabatan);
      if (t.nama) setNama(t.nama);
      if (t.nip) setNip(t.nip);
    }
    setBuka(true);
  }

  const params = new URLSearchParams({
    tahun: String(tahun),
    triwulan,
    ttdTempat: tempat,
    // Berkas memisahkan baris jabatan dengan "|"; di sini cukup tekan Enter.
    ttdJabatan: jabatan
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .join("|"),
    ttdNama: nama,
    ttdNip: nip,
  });
  if (uptId !== null) params.set("upt", String(uptId));
  if (hanyaDisetujui) params.set("final", "1");

  function unduh() {
    try {
      localStorage.setItem(KUNCI_TTD, JSON.stringify({ jabatan, nama, nip }));
    } catch {
      // Penyimpanan peramban penuh atau diblokir: unduhannya tetap jalan.
    }
    toast.info(
      "Menyiapkan berkas Excel",
      `Rekapitulasi ${jumlahDi} D.I., unduhan dimulai sebentar lagi.`,
    );
    setBuka(false);
  }

  const dikosongkan = jumlahBernilai - jumlahDisetujui;

  return (
    <>
      <Tombol
        varian="excel"
        onClick={bukaDialog}
        disabled={jumlahDi === 0}
        title={jumlahDi === 0 ? "Belum ada daerah irigasi pada lingkup ini" : undefined}
      >
        <IkonExcel />
        Unduh Excel Rekapitulasi
      </Tombol>

      <Dialog
        buka={buka}
        onTutup={() => setBuka(false)}
        judul="Unduh Excel Rekapitulasi"
        deskripsi={`${triwulan} ${tahun} · ${lingkup} · ${jumlahDi} D.I.`}
        lebar="max-w-xl"
      >
        <div className="space-y-5">
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Berkas berisi tabel rekapitulasi seluruh {jumlahDi} D.I. di lingkup ini, urut kode D.I.,
            dengan format sheet <em>&ldquo;9 - Areal Terdampak dan IKSI&rdquo;</em> file master
            IKSI. Pencarian, saringan, dan urutan tabel di layar tidak memengaruhi isi berkas.
          </p>

          <fieldset>
            <legend className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Nilai yang Dimuat
            </legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <OpsiNilai
                nama={idGrup}
                terpilih={!hanyaDisetujui}
                onPilih={() => setHanyaDisetujui(false)}
                judul="Semua Penilaian"
                keterangan={`Untuk memantau. Memuat ${jumlahBernilai} D.I. yang sudah ada nilainya, termasuk yang masih Draft atau belum disetujui.`}
              />
              <OpsiNilai
                nama={idGrup}
                terpilih={hanyaDisetujui}
                onPilih={() => setHanyaDisetujui(true)}
                judul="Hanya yang Disetujui"
                keterangan={`Untuk laporan resmi. Memuat ${jumlahDisetujui} D.I. yang sudah disetujui${
                  dikosongkan > 0 ? `; ${dikosongkan} D.I. lain dikosongkan karena belum disetujui` : ""
                }.`}
              />
            </div>
          </fieldset>

          <div className="space-y-3">
            <div>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Blok Tanda Tangan
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Tercetak di bawah tabel. Jabatan, nama, dan NIP diingat untuk unduhan berikutnya.
              </p>
            </div>

            <div>
              <Label htmlFor={`${idGrup}-tempat`}>Tempat &amp; Tanggal</Label>
              <Input
                id={`${idGrup}-tempat`}
                value={tempat}
                onChange={(e) => setTempat(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            <div>
              <Label htmlFor={`${idGrup}-jabatan`}>
                Jabatan{" "}
                <span className="font-normal text-slate-400">(tekan Enter untuk pindah baris)</span>
              </Label>
              <textarea
                id={`${idGrup}-jabatan`}
                rows={3}
                value={jabatan}
                onChange={(e) => setJabatan(e.target.value)}
                className={KELAS_TEKS_PANJANG}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor={`${idGrup}-nama`}>Nama Penanda Tangan</Label>
                <Input
                  id={`${idGrup}-nama`}
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Nama lengkap dan gelar"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <Label htmlFor={`${idGrup}-nip`}>NIP</Label>
                <Input
                  id={`${idGrup}-nip`}
                  value={nip}
                  onChange={(e) => setNip(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>
          </div>

          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-500">
            <Info className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>
              Kolom Bangunan Utama sampai Kantor Perumahan dan Gudang berisi nilai tiap komponen
              Prasarana Fisik, sama dengan tabel di layar.
            </span>
          </p>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <Tombol varian="garis" onClick={() => setBuka(false)}>
              Batal
            </Tombol>
            <a href={`/api/ekspor?${params}`} download onClick={unduh}>
              <Tombol varian="excel">
                <IkonExcel />
                Unduh Excel
              </Tombol>
            </a>
          </div>
        </div>
      </Dialog>
    </>
  );
}

/** Satu pilihan cakupan nilai, berbentuk kartu supaya keterangannya ikut terbaca. */
function OpsiNilai({
  nama,
  terpilih,
  onPilih,
  judul,
  keterangan,
}: {
  nama: string;
  terpilih: boolean;
  onPilih: () => void;
  judul: string;
  keterangan: string;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors",
        terpilih
          ? "border-brand-500 bg-brand-50/60 dark:bg-brand-500/10"
          : "border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600",
      )}
    >
      <input
        type="radio"
        name={nama}
        checked={terpilih}
        onChange={onPilih}
        className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
      />
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-slate-800 dark:text-slate-100">
          {judul}
        </span>
        <span className="mt-0.5 block text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          {keterangan}
        </span>
      </span>
    </label>
  );
}
