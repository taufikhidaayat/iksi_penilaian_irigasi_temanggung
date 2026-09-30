import { Kartu } from "@/components/ui";
import { Balok, KerangkaHalaman, KerangkaKepala } from "@/components/ui/kerangka";

/** Kerangka Data Aset Draf: kisi kartu per jenis. */
export default function MemuatAsetDraf() {
  return (
    <KerangkaHalaman>
      <KerangkaKepala />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Kartu key={i} className="space-y-4 p-5">
            <div className="flex items-center gap-3">
              <Balok className="h-10 w-10 rounded-lg" />
              <Balok className="h-4 w-28" />
            </div>
            <Balok className="h-8 w-24" />
            <Balok className="h-3 w-full" />
          </Kartu>
        ))}
      </div>
    </KerangkaHalaman>
  );
}
