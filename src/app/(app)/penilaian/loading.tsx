import { Kartu } from "@/components/ui";
import { Balok, KerangkaHalaman, KerangkaKepala } from "@/components/ui/kerangka";

/** Kerangka papan penilaian: kotak cari lalu kisi kartu D.I. */
export default function MemuatPenilaian() {
  return (
    <KerangkaHalaman>
      <KerangkaKepala aksi={3} />
      <div className="mb-4 flex flex-wrap items-center gap-2 py-3">
        <Balok className="h-9 min-w-52 flex-1 rounded-lg" />
        <Balok className="h-9 w-40 rounded-lg" />
        <Balok className="h-9 w-20 rounded-lg" />
      </div>
      <Balok className="mb-3 h-4 w-44" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {Array.from({ length: 12 }, (_, i) => (
          <Kartu key={i} className="space-y-3 p-4">
            <div className="space-y-2">
              <Balok className="h-4 w-3/4" />
              <Balok className="h-3 w-1/2" />
            </div>
            <Balok className="h-1.5 w-full rounded-full" />
            <div className="flex justify-between">
              <Balok className="h-3 w-16" />
              <Balok className="h-5 w-14 rounded-full" />
            </div>
          </Kartu>
        ))}
      </div>
    </KerangkaHalaman>
  );
}
