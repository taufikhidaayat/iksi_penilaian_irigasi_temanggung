import { Balok, KerangkaHalaman, KerangkaKepala, KerangkaTabel } from "@/components/ui/kerangka";

/** Kerangka Daerah Irigasi: kotak cari lalu tabel master. */
export default function MemuatDaerahIrigasi() {
  return (
    <KerangkaHalaman>
      <KerangkaKepala />
      <div className="mb-4 flex flex-wrap gap-2">
        <Balok className="h-10 min-w-52 flex-1 rounded-lg" />
        <Balok className="h-10 w-40 rounded-lg" />
      </div>
      <KerangkaTabel baris={12} kolom={7} />
    </KerangkaHalaman>
  );
}
