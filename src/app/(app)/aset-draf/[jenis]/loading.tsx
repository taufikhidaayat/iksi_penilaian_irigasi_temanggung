import { Balok, KerangkaHalaman, KerangkaKepala, KerangkaTabel } from "@/components/ui/kerangka";

/** Kerangka isi satu jenis draf: tabel lebar berhalaman. */
export default function MemuatDrafJenis() {
  return (
    <KerangkaHalaman>
      <Balok className="mb-4 h-3.5 w-40" />
      <KerangkaKepala aksi={1} />
      <Balok className="mb-4 h-10 w-full max-w-md rounded-lg" />
      <KerangkaTabel baris={12} kolom={7} />
    </KerangkaHalaman>
  );
}
