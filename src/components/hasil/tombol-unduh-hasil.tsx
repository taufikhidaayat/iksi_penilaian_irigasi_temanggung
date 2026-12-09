"use client";

import { IkonExcel, Tombol } from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

/**
 * Tombol unduh berkas Form Penilaian satu D.I.
 *
 * Labelnya menyebut berkasnya ("Form Penilaian"), sama polanya dengan "Unduh
 * Excel Rekapitulasi", supaya dua unduhan Excel di aplikasi tidak tertukar.
 *
 * Tautan biasa ke route handler, bukan fetch: unduhan berjalan di tangan
 * peramban, termasuk nama berkasnya. Toast hanya penanda bahwa kliknya
 * terbaca, karena berkas baru datang satu-dua detik kemudian.
 */
export function TombolUnduhHasil({
  penilaianId,
  namaDi,
  className,
}: {
  penilaianId: string;
  namaDi: string;
  className?: string;
}) {
  const toast = useToast();

  return (
    <a
      href={`/api/hasil/ekspor?id=${encodeURIComponent(penilaianId)}`}
      download
      className={cn("block", className)}
      onClick={() =>
        toast.info("Menyiapkan berkas Excel", `Form Penilaian ${namaDi}, unduhan segera dimulai.`)
      }
    >
      <Tombol varian="excel" className="w-full">
        <IkonExcel />
        Unduh Excel Form Penilaian
      </Tombol>
    </a>
  );
}
