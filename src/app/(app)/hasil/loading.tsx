import { Kartu } from "@/components/ui";
import {
  Balok,
  KerangkaHalaman,
  KerangkaKartu,
  KerangkaKepala,
  KerangkaTabel,
} from "@/components/ui/kerangka";

/** Kerangka Hasil Penilaian per D.I.: pemilih D.I. + saringan status, identitas + nilai, lalu tabel rincian. */
export default function MemuatHasil() {
  return (
    <KerangkaHalaman>
      <KerangkaKepala aksi={2} />
      <Kartu className="mb-4 flex flex-wrap items-end gap-3 p-5">
        <div className="min-w-0 flex-1 basis-80 space-y-2">
          <Balok className="h-3 w-24" />
          <div className="flex gap-2">
            <Balok className="h-10 min-w-0 flex-1 rounded-lg" />
            <Balok className="h-10 w-10 rounded-lg" />
            <Balok className="h-10 w-10 rounded-lg" />
          </div>
        </div>
        <div className="w-full space-y-2 sm:w-60">
          <Balok className="h-3 w-28" />
          <Balok className="h-10 w-full rounded-lg" />
        </div>
      </Kartu>
      <div className="mb-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <KerangkaKartu tinggi="h-44" />
        <KerangkaKartu tinggi="h-72" />
      </div>
      <KerangkaTabel baris={10} kolom={8} />
    </KerangkaHalaman>
  );
}
