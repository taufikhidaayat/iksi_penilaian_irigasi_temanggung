"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { Pilihan } from "@/components/ui";

export function PilihUpt({
  daftar,
  terpilih,
  hapusParam = [],
}: {
  daftar: { id: number; nama: string }[];
  terpilih: string;
  /**
   * Parameter URL yang dibuang saat UPT berganti, mis. `di` di halaman Hasil
   * per D.I.: D.I. yang sedang dibuka belum tentu ada di UPT tujuan.
   */
  hapusParam?: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, mulai] = useTransition();

  return (
    <Pilihan
      value={terpilih}
      onChange={(e) => {
        const params = new URLSearchParams(searchParams);
        if (e.target.value) params.set("upt", e.target.value);
        else params.delete("upt");
        for (const p of hapusParam) params.delete(p);
        mulai(() => router.push(`${pathname}?${params}`));
      }}
      className="h-9 w-52 text-xs"
      aria-label="Saring UPT"
    >
      <option value="">Semua UPT</option>
      {daftar.map((u) => (
        <option key={u.id} value={u.id}>
          {u.nama}
        </option>
      ))}
    </Pilihan>
  );
}
