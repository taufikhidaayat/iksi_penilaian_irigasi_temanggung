import {
  KerangkaHalaman,
  KerangkaKartu,
  KerangkaKepala,
  KerangkaStatistik,
  KerangkaTabel,
} from "@/components/ui/kerangka";

/**
 * Kerangka bawaan grup (app), sekaligus kerangka Dasbor.
 *
 * Berkas ini yang membuat klik menu terasa seketika: sidebar tetap di
 * tempatnya, area isi langsung berganti kerangka, lalu data menyusul dari
 * server. Halaman yang bentuknya jauh berbeda punya `loading.tsx` sendiri.
 */
export default function Memuat() {
  return (
    <KerangkaHalaman>
      <KerangkaKepala aksi={2} />
      <KerangkaStatistik />
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <KerangkaKartu />
        <KerangkaKartu />
      </div>
      <KerangkaTabel baris={6} kolom={6} className="mt-4" />
    </KerangkaHalaman>
  );
}
