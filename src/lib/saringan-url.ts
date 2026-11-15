import { usePathname, useRouter } from "next/navigation";
import { type TransitionStartFunction, useCallback, useEffect, useState } from "react";

/** Jeda setelah ketikan terakhir sebelum pencarian dikirim ke server. */
const JEDA_CARI = 350;

/**
 * Penyaring tabel yang disimpan di URL (`?cari=`, `?hal=`, `?jenis=` ...),
 * dipakai bersama halaman Aset, Aset Draf, dan Daerah Irigasi.
 *
 * Tiga hal yang diurus di sini supaya tidak berulang di tiap tabel:
 *
 * - **Letak gulir.** URL diganti dengan `scroll: false`. Tanpa itu Next
 *   menggulir ke puncak halaman tiap kali URL berubah, sehingga pindah
 *   halaman tabel melempar petugas ke judul dan kartu angka di atas, lalu ia
 *   harus menggulir turun lagi. Gulirnya kini diatur `Paginasi`: ke awal
 *   tabel, bukan ke puncak halaman.
 * - **Pencarian ditunda** sampai ketikan berhenti, dan memakai `replace`,
 *   bukan `push`, supaya tombol Kembali peramban tidak menyusuri kata kunci
 *   huruf demi huruf.
 * - **URL terbaru dibaca dari peramban**, bukan dari `useSearchParams()` yang
 *   tertangkap saat render. Pencarian dikirim lewat `setTimeout`, dan nilai
 *   tangkapan itu bisa sudah basi: penyaring yang diganti selama jeda itu
 *   akan terbatalkan diam-diam oleh pencarian yang menyusul.
 *
 * `cari` adalah kata kunci yang sedang berlaku di server (dari URL).
 * `mulai` dari `useTransition` pemanggil, supaya pemanggil bisa meredupkan
 * tabelnya selama data baru diambil.
 */
export function useSaringanUrl(cari: string, mulai: TransitionStartFunction) {
  const router = useRouter();
  const pathname = usePathname();

  const [teks, setTeks] = useState(cari);
  /** Kata kunci terakhir yang DIMINTA ke server, sudah dirapikan. */
  const [diminta, setDiminta] = useState(cari.trim());

  // URL berubah dari luar kotak cari, mis. tombol Kembali peramban: isi
  // kotaknya diselaraskan. Perubahan yang memang berasal dari ketikan sendiri
  // dikenali lewat `diminta`, supaya ketikan yang masih berjalan tidak
  // tertimpa hasil pencarian sebelumnya yang baru tiba.
  const [cariSebelumnya, setCariSebelumnya] = useState(cari);
  if (cari !== cariSebelumnya) {
    setCariSebelumnya(cari);
    if (cari.trim() !== diminta) {
      setTeks(cari);
      setDiminta(cari.trim());
    }
  }

  const terapkan = useCallback(
    (patch: Record<string, string>, { ganti = false }: { ganti?: boolean } = {}) => {
      const p = new URLSearchParams(window.location.search);
      for (const [k, v] of Object.entries(patch)) {
        if (v) p.set(k, v);
        else p.delete(k);
      }
      // Setiap perubahan penyaring mengembalikan ke halaman pertama.
      if (!("hal" in patch)) p.delete("hal");
      if ("cari" in patch) setDiminta(patch.cari.trim());

      const qs = p.toString();
      const url = qs ? `${pathname}?${qs}` : pathname;
      mulai(() => {
        if (ganti) router.replace(url, { scroll: false });
        else router.push(url, { scroll: false });
      });
    },
    [pathname, router, mulai],
  );

  useEffect(() => {
    const rapi = teks.trim();
    if (rapi === diminta) return;
    const t = setTimeout(() => terapkan({ cari: rapi }, { ganti: true }), JEDA_CARI);
    return () => clearTimeout(t);
  }, [teks, diminta, terapkan]);

  return {
    teks,
    setTeks,
    terapkan,
    /** Ketikan belum tercermin di hasil: masih menunggu jeda atau jawaban server. */
    mencari: teks.trim() !== cari.trim(),
  };
}
