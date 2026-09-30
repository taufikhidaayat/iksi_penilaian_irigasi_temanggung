import { Kartu } from "@/components/ui";
import { Balok, KerangkaHalaman } from "@/components/ui/kerangka";

/**
 * Kerangka form penilaian.
 *
 * Form inilah yang paling lama dimuat: satu D.I. bisa membawa ribuan baris
 * aset dan nilai per bangunan. Kerangkanya meniru susunan form (kartu
 * identitas, pilihan kantong lumpur, bilah tab, kartu indikator, dan panel
 * Nilai IKSI di kanan) supaya petugas langsung tahu halamannya sudah terbuka.
 */
export default function MemuatFormPenilaian() {
  return (
    <KerangkaHalaman>
      <Balok className="mb-4 h-4 w-48" />
      <div className="grid gap-4 xl:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-4">
          <Kartu>
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div className="space-y-2">
                <Balok className="h-5 w-56" />
                <Balok className="h-3 w-24" />
              </div>
              <Balok className="h-6 w-20 rounded-full" />
            </div>
            <div className="grid grid-cols-2 gap-x-5 gap-y-3 p-5 sm:grid-cols-3 lg:grid-cols-5">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="space-y-1.5">
                  <Balok className="h-3 w-16" />
                  <Balok className="h-4 w-24" />
                </div>
              ))}
            </div>
          </Kartu>

          <Kartu className="flex items-center justify-between gap-3 p-5">
            <div className="flex-1 space-y-2">
              <Balok className="h-4 w-64 max-w-full" />
              <Balok className="h-3 w-full max-w-md" />
            </div>
            <Balok className="h-9 w-32 rounded-lg" />
          </Kartu>

          <div className="flex flex-wrap gap-1.5 py-2">
            {Array.from({ length: 8 }, (_, i) => (
              <Balok key={i} className="h-9 w-32 rounded-lg" />
            ))}
          </div>

          <Kartu>
            <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <Balok className="h-4 w-52" />
            </div>
            <div className="space-y-4 p-5">
              {Array.from({ length: 3 }, (_, i) => (
                <div
                  key={i}
                  className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                >
                  <Balok className="h-4 w-2/3" />
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {Array.from({ length: 4 }, (_, j) => (
                      <Balok key={j} className="h-16 rounded-lg" />
                    ))}
                  </div>
                  <Balok className="h-5 w-full rounded-full" />
                </div>
              ))}
            </div>
          </Kartu>
        </div>

        <Kartu className="h-fit">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <Balok className="h-4 w-24" />
          </div>
          <div className="space-y-4 p-5">
            <Balok className="h-9 w-32" />
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="space-y-1.5">
                <Balok className="h-3 w-full" />
                <Balok className="h-1.5 w-full rounded-full" />
              </div>
            ))}
            <Balok className="h-10 w-full rounded-lg" />
            <Balok className="h-10 w-full rounded-lg" />
          </div>
        </Kartu>
      </div>
    </KerangkaHalaman>
  );
}
