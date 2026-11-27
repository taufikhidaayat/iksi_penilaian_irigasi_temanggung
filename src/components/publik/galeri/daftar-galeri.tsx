"use client";

import { Suspense, useDeferredValue, useId, useMemo, useState } from "react";

import { Search, SearchX, X } from "lucide-react";

import {
  ALBUM_GALERI,
  type AlbumGaleri,
  KATEGORI_GALERI,
  type KunciKategoriGaleri,
  labelKategori,
} from "@/lib/publik/galeri";
import { cn } from "@/lib/utils";

import { KartuAlbum } from "./kartu-album";
import { PenampilAlbum } from "./penampil-album";

const UKURAN_KARTU = "(min-width: 1280px) 392px, (min-width: 1024px) 31vw, (min-width: 640px) 47vw, 92vw";

/** Huruf kecil tanpa aksen dan tanda baca, per kata: "D.I. Aji-Jaya" -> ["di", "ajijaya"]. */
const kataKunci = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .split(/\s+/)
    .map((k) => k.replace(/[^a-z0-9]/g, ""))
    .filter(Boolean);

const teksCari = new Map<string, string>(
  ALBUM_GALERI.map((a) => [a.slug, kataKunci(`${a.judul} ${a.lokasi ?? ""} ${labelKategori(a.kategori)}`).join(" ")]),
);

const jumlahPerKategori = ALBUM_GALERI.reduce<Partial<Record<KunciKategoriGaleri, number>>>((n, a) => {
  n[a.kategori] = (n[a.kategori] ?? 0) + 1;
  return n;
}, {});

/**
 * Daftar semua album di /galeri: saring per kategori, cari judul atau lokasi
 * (urutan kata bebas, "irigasi komisi" tetap menemukan Sidang Komisi
 * Irigasi), lalu kisi kartu. Tanpa geser otomatis (permintaan user: hanya di
 * beranda).
 */
export function DaftarGaleri() {
  const idCari = useId();
  const [kategori, setKategori] = useState<KunciKategoriGaleri | null>(null);
  const [kueri, setKueri] = useState("");
  const kueriTertunda = useDeferredValue(kueri);

  const tersaring = useMemo<readonly AlbumGaleri[]>(() => {
    const kata = kataKunci(kueriTertunda);
    return ALBUM_GALERI.filter(
      (a) =>
        (!kategori || a.kategori === kategori) &&
        kata.every((k) => teksCari.get(a.slug)?.includes(k)),
    );
  }, [kategori, kueriTertunda]);

  const tampilkanSemua = () => {
    setKategori(null);
    setKueri("");
  };

  const pilihan: { kunci: KunciKategoriGaleri | null; label: string; jumlah: number }[] = [
    { kunci: null, label: "Semua", jumlah: ALBUM_GALERI.length },
    ...KATEGORI_GALERI.map((k) => ({ kunci: k.kunci, label: k.label, jumlah: jumlahPerKategori[k.kunci] ?? 0 })),
  ];

  return (
    <>
      {/* Baris 1: tombol saring (di ponsel bergulir mendatar, bukan menumpuk
          beberapa baris). Baris 2: jumlah hasil dan kotak cari; di ponsel
          kotak cari di atas. */}
      <div className="flex flex-col gap-5">
        <div
          role="group"
          aria-label="Saring menurut kategori"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden"
        >
          {pilihan.map((p) => {
            const aktif = kategori === p.kunci;
            return (
              <button
                key={p.label}
                type="button"
                aria-pressed={aktif}
                onClick={() => setKategori(p.kunci)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold ring-1 transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-jt-kobalt/30",
                  aktif
                    ? "bg-jt-malam text-white ring-jt-malam"
                    : "bg-white text-jt-tinta ring-jt-garis hover:text-jt-kobalt hover:ring-jt-kobalt/40",
                )}
              >
                {p.label}
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-bold tabular-nums",
                    aktif ? "bg-white/15 text-white" : "bg-jt-salju text-jt-kabut",
                  )}
                >
                  {p.jumlah}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p aria-live="polite" className="text-sm text-jt-kabut">
            Menampilkan <span className="font-bold text-jt-tinta">{tersaring.length}</span> dari {ALBUM_GALERI.length}{" "}
            kegiatan
            {kategori && (
              <>
                {" "}
                dalam <span className="font-semibold text-jt-tinta">{labelKategori(kategori)}</span>
              </>
            )}
          </p>

          <div className="relative sm:w-80">
            <label htmlFor={idCari} className="sr-only">
              Cari kegiatan
            </label>
            <Search
              className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-jt-kabut"
              aria-hidden
            />
            <input
              id={idCari}
              type="search"
              value={kueri}
              onChange={(e) => setKueri(e.target.value)}
              placeholder="Cari kegiatan atau lokasi"
              autoComplete="off"
              className="w-full rounded-full bg-white py-3 pl-12 pr-11 text-[0.95rem] text-jt-tinta ring-1 ring-jt-garis transition-shadow placeholder:text-jt-kabut/80 focus:outline-none focus:ring-2 focus:ring-jt-kobalt [&::-webkit-search-cancel-button]:hidden"
            />
            {kueri && (
              <button
                type="button"
                onClick={() => setKueri("")}
                aria-label="Kosongkan pencarian"
                className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-jt-kabut hover:bg-jt-salju hover:text-jt-kobalt"
              >
                <X className="size-4" aria-hidden />
              </button>
            )}
          </div>
        </div>
      </div>

      {tersaring.length > 0 ? (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tersaring.map((a) => (
            <li key={a.slug} className="jt-muncul">
              <KartuAlbum album={a} sizes={UKURAN_KARTU} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-3xl bg-jt-salju px-6 py-14 text-center ring-1 ring-jt-garis">
          <SearchX className="mx-auto size-10 text-jt-kabut" aria-hidden />
          <p className="mt-4 text-lg font-bold text-jt-tinta">Kegiatan tidak ditemukan</p>
          <p className="mt-1 text-jt-kabut">Coba kata lain, atau tampilkan semua kategori.</p>
          <button
            type="button"
            onClick={tampilkanSemua}
            className="mt-6 rounded-full bg-jt-kobalt px-6 py-3 font-semibold text-white transition-colors hover:bg-jt-kobalt-tua"
          >
            Tampilkan semua kegiatan
          </button>
        </div>
      )}

      <Suspense fallback={null}>
        <PenampilAlbum daftar={tersaring} />
      </Suspense>
    </>
  );
}
