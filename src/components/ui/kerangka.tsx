import { Kartu } from "@/components/ui";
import { cn } from "@/lib/utils";

/**
 * Kerangka halaman untuk `loading.tsx`.
 *
 * Tampil seketika saat menu diklik, selagi data halaman tujuan masih diambil
 * dari Supabase. Tanpa ini, klik menu terasa diam saja sampai seluruh data
 * tiba, dan petugas cenderung mengklik berulang kali karena mengira kliknya
 * tidak terbaca. Bentuknya dibuat menyerupai halaman aslinya supaya isinya
 * tidak melompat saat datang.
 */

/** Satu balok abu-abu yang berdenyut. */
export function Balok({ className }: { className?: string }) {
  return <div className={cn("kerangka", className)} aria-hidden />;
}

/** Pembungkus seluruh kerangka: diumumkan ke pembaca layar, muncul setelah jeda singkat. */
export function KerangkaHalaman({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" aria-live="polite" className="kerangka-muncul">
      <span className="sr-only">Memuat halaman…</span>
      {children}
    </div>
  );
}

/** Pengganti `KepalaHalaman`: judul, deskripsi, dan tombol aksi di kanan. */
export function KerangkaKepala({ aksi = 0 }: { aksi?: number }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 space-y-2.5">
        <Balok className="h-6 w-48" />
        <Balok className="h-4 w-72 max-w-full" />
      </div>
      {aksi > 0 ? (
        <div className="flex shrink-0 items-center gap-2">
          {Array.from({ length: aksi }, (_, i) => (
            <Balok key={i} className="h-9 w-28 rounded-lg" />
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Deretan kartu angka, seperti `KartuStatistik` di dasbor dan halaman Aset. */
export function KerangkaStatistik({
  jumlah = 4,
  className,
}: {
  jumlah?: number;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-4", className)}>
      {Array.from({ length: jumlah }, (_, i) => (
        <Kartu key={i} className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2.5">
              <Balok className="h-3 w-20" />
              <Balok className="h-7 w-24" />
              <Balok className="h-3 w-32" />
            </div>
            <Balok className="h-9 w-9 rounded-lg" />
          </div>
        </Kartu>
      ))}
    </div>
  );
}

/** Kartu berisi tabel: baris kepala lalu beberapa baris isi. */
export function KerangkaTabel({
  baris = 8,
  kolom = 5,
  className,
}: {
  baris?: number;
  kolom?: number;
  className?: string;
}) {
  return (
    <Kartu className={cn("overflow-hidden", className)}>
      <div className="flex gap-4 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
        {Array.from({ length: kolom }, (_, i) => (
          <Balok key={i} className={cn("h-3", i === 1 ? "flex-2" : "flex-1")} />
        ))}
      </div>
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {Array.from({ length: baris }, (_, r) => (
          <div key={r} className="flex gap-4 px-5 py-3.5">
            {Array.from({ length: kolom }, (_, i) => (
              <Balok key={i} className={cn("h-4", i === 1 ? "flex-2" : "flex-1")} />
            ))}
          </div>
        ))}
      </div>
    </Kartu>
  );
}

/** Kartu dengan judul dan satu bidang isi setinggi `tinggi`. */
export function KerangkaKartu({
  tinggi = "h-64",
  className,
}: {
  tinggi?: string;
  className?: string;
}) {
  return (
    <Kartu className={className}>
      <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <Balok className="h-4 w-40" />
      </div>
      <div className="p-5">
        <Balok className={cn("w-full rounded-lg", tinggi)} />
      </div>
    </Kartu>
  );
}
