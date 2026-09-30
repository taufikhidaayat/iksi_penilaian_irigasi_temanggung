import { Kartu } from "@/components/ui";
import { Balok, KerangkaHalaman, KerangkaKepala, KerangkaTabel } from "@/components/ui/kerangka";

/** Kerangka Rekapitulasi: empat kartu ringkas lalu tabel lebar. */
export default function MemuatRekap() {
  return (
    <KerangkaHalaman>
      <KerangkaKepala aksi={3} />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Kartu key={i} className="space-y-2 px-4 py-3">
            <Balok className="h-3 w-24" />
            <Balok className="h-6 w-16" />
          </Kartu>
        ))}
      </div>
      <KerangkaTabel baris={12} kolom={8} />
    </KerangkaHalaman>
  );
}
