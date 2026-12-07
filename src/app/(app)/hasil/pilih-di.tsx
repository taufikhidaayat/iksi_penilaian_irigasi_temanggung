"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

import { Kartu, KartuIsi, Label, Pilihan, Tombol } from "@/components/ui";

export interface OpsiDi {
  kode: string;
  label: string;
}

export interface OpsiSaringan {
  nilai: string;
  /** Sudah memuat jumlahnya, mis. "Diajukan (3)". */
  label: string;
  /** Status yang tidak punya D.I. sama sekali tidak bisa dipilih. */
  nonaktif: boolean;
}

/**
 * Pemilih D.I. dan saringan status di halaman Hasil Penilaian per D.I.
 *
 * Keduanya disimpan di URL (`?di=<kode D.I.>&status=<status>`), bukan state,
 * supaya hasil yang sedang dibuka bisa dibagikan atau dibuka lagi lewat
 * tautan. Mengganti status membuang `di`, supaya halaman membuka D.I. bawaan
 * di status itu, bukan D.I. lama yang belum tentu ada di sana.
 *
 * Panah kiri/kanan berpindah ke D.I. sebelum/sesudahnya di daftar yang sedang
 * tersaring, untuk memeriksa hasil satu per satu tanpa membuka dropdown.
 */
export function PilihDi({
  daftar,
  terpilih,
  sebelum,
  sesudah,
  saringan,
  opsiSaringan,
  keterangan,
}: {
  daftar: OpsiDi[];
  terpilih: string;
  sebelum: OpsiDi | null;
  sesudah: OpsiDi | null;
  saringan: string;
  opsiSaringan: OpsiSaringan[];
  keterangan: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [menunggu, mulai] = useTransition();

  function buka(ubah: (p: URLSearchParams) => void) {
    const params = new URLSearchParams(searchParams);
    ubah(params);
    mulai(() => router.push(`${pathname}?${params}`));
  }

  const keDi = (kode: string) =>
    buka((p) => {
      // Status ikut ditulis, supaya D.I. yang dipilih tetap dibuka di
      // saringan yang sama, juga bila saringan tadi hasil bawaan halaman.
      p.set("status", saringan);
      if (kode) p.set("di", kode);
      else p.delete("di");
    });

  const keSaringan = (nilai: string) =>
    buka((p) => {
      p.set("status", nilai);
      p.delete("di");
    });

  return (
    <Kartu className="mb-4">
      <KartuIsi className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-80">
          <Label htmlFor="pilih-di" className="flex items-center gap-1.5">
            Daerah Irigasi
            {menunggu ? <Loader2 className="h-3 w-3 animate-spin text-brand-600" aria-hidden /> : null}
          </Label>
          <div className="flex gap-2">
            <Pilihan
              id="pilih-di"
              value={terpilih}
              onChange={(e) => keDi(e.target.value)}
              disabled={daftar.length === 0}
              cari
              placeholderCari="Cari nama atau kode D.I."
              className="h-10 min-w-0 flex-1 text-sm"
            >
              {terpilih ? null : (
                <option value="">
                  {daftar.length === 0 ? "Tidak ada D.I. pada status ini" : "Pilih Daerah Irigasi…"}
                </option>
              )}
              {daftar.map((d) => (
                <option key={d.kode} value={d.kode}>
                  {d.label}
                </option>
              ))}
            </Pilihan>
            <Tombol
              varian="garis"
              ukuran="ikon"
              className="h-10 w-10 shrink-0"
              disabled={!sebelum || menunggu}
              onClick={() => sebelum && keDi(sebelum.kode)}
              aria-label="D.I. sebelumnya"
              title={sebelum ? `Sebelumnya: ${sebelum.label}` : "Sudah di D.I. pertama"}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </Tombol>
            <Tombol
              varian="garis"
              ukuran="ikon"
              className="h-10 w-10 shrink-0"
              disabled={!sesudah || menunggu}
              onClick={() => sesudah && keDi(sesudah.kode)}
              aria-label="D.I. berikutnya"
              title={sesudah ? `Berikutnya: ${sesudah.label}` : "Sudah di D.I. terakhir"}
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
            </Tombol>
          </div>
        </div>

        <div className="w-full sm:w-60">
          <Label htmlFor="saring-status">Status Penilaian</Label>
          <Pilihan
            id="saring-status"
            value={saringan}
            onChange={(e) => keSaringan(e.target.value)}
            className="h-10 w-full text-sm"
          >
            {opsiSaringan.map((o) => (
              <option key={o.nilai} value={o.nilai} disabled={o.nonaktif}>
                {o.label}
              </option>
            ))}
          </Pilihan>
        </div>

        <p className="w-full text-xs text-slate-500 dark:text-slate-400">{keterangan}</p>
      </KartuIsi>
    </Kartu>
  );
}
