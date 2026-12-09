import { redirect } from "next/navigation";

/**
 * Alamat lama menu "Ekspor Excel".
 *
 * Sejak 9 Desember 2026 unduhan Excel rekap ada di halaman Rekapitulasi
 * (tombol "Unduh Excel Rekapitulasi"): menu terpisah membingungkan karena
 * namanya tidak menyebut berkas apa yang diunduh, padahal Hasil per D.I. juga
 * punya unduhan Excel. Halaman ini tinggal meneruskan tautan dan markah lama
 * ke Rekapitulasi, lengkap dengan periode dan UPT-nya.
 */
export default async function HalamanEkspor({ searchParams }: PageProps<"/ekspor">) {
  const sp = await searchParams;
  const tujuan = new URLSearchParams();
  for (const kunci of ["tahun", "triwulan", "upt"]) {
    const v = sp[kunci];
    const nilai = Array.isArray(v) ? v[0] : v;
    if (nilai) tujuan.set(kunci, nilai);
  }
  const q = tujuan.toString();
  redirect(q ? `/rekap?${q}` : "/rekap");
}
