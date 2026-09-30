import { Kartu } from "@/components/ui";
import {
  Balok,
  KerangkaHalaman,
  KerangkaKepala,
  KerangkaStatistik,
  KerangkaTabel,
} from "@/components/ui/kerangka";

/** Kerangka Aset Irigasi: tiga kartu angka, rincian per jenis, lalu tabel. */
export default function MemuatAset() {
  return (
    <KerangkaHalaman>
      <KerangkaKepala />
      <KerangkaStatistik jumlah={3} className="mb-4 xl:grid-cols-3" />
      <Kartu className="mb-4 p-5">
        <Balok className="mb-4 h-4 w-36" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {Array.from({ length: 8 }, (_, i) => (
            <Balok key={i} className="h-20 rounded-lg" />
          ))}
        </div>
      </Kartu>
      <KerangkaTabel baris={10} kolom={6} />
    </KerangkaHalaman>
  );
}
