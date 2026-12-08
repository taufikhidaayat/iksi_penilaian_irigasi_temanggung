"use client";

import { useEffect } from "react";

import { usePathname } from "next/navigation";

import { catatKunjungan } from "@/lib/publik/kunjungan-klien";

/**
 * Melaporkan setiap halaman publik yang dibuka ke /api/kunjungan, termasuk
 * perpindahan halaman tanpa memuat ulang. Tidak menampilkan apa-apa; angkanya
 * tampil di strip Statistik Pengunjung di beranda.
 */
export function PencatatKunjungan() {
  const halaman = usePathname();

  useEffect(() => {
    void catatKunjungan(halaman);
  }, [halaman]);

  return null;
}
