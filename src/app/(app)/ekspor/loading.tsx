import {
  Balok,
  KerangkaHalaman,
  KerangkaKartu,
  KerangkaKepala,
  KerangkaTabel,
} from "@/components/ui/kerangka";

/** Kerangka Ekspor: pratinjau tabel di kiri, panel unduh di kanan. */
export default function MemuatEkspor() {
  return (
    <KerangkaHalaman>
      <KerangkaKepala aksi={2} />
      <div className="grid gap-4 xl:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-3">
          <Balok className="h-4 w-32" />
          <KerangkaTabel baris={12} kolom={7} />
        </div>
        <KerangkaKartu tinggi="h-72" className="h-fit" />
      </div>
    </KerangkaHalaman>
  );
}
