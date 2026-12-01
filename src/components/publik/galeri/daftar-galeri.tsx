"use client";

import {
  type RefObject,
  Suspense,
  useCallback,
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { ChevronLeft, ChevronRight, Search, SearchX, X } from "lucide-react";

import {
  ALBUM_GALERI,
  type AlbumGaleri,
  KATEGORI_GALERI,
  type KunciKategoriGaleri,
  labelKategori,
} from "@/lib/publik/galeri";
import { cn } from "@/lib/utils";

import { useKurangiGerak } from "../gerak";

import { KartuAlbum } from "./kartu-album";
import { PenampilAlbum } from "./penampil-album";

/** Ponsel juga dua kolom (kartu ringkas), jadi kira-kira separuh lebar layar. */
const UKURAN_KARTU = "(min-width: 1280px) 392px, (min-width: 1024px) 31vw, 47vw";

/**
 * Tepi memudar baris tombol saring di ponsel, sesuai arah yang masih bisa
 * digeser. Dulu tombol terakhir terpotong tajam di tepi layar dan terlihat
 * seperti salah tata letak (user, 1 Desember 2026: "filternya agak kepotong").
 */
const MASKER_SARING = {
  kanan: "[mask-image:linear-gradient(to_right,#000_calc(100%-4.5rem),transparent_calc(100%-0.5rem))]",
  kiri: "[mask-image:linear-gradient(to_left,#000_calc(100%-4.5rem),transparent_calc(100%-0.5rem))]",
  keduanya:
    "[mask-image:linear-gradient(to_right,transparent_0.5rem,#000_4.5rem,#000_calc(100%-4.5rem),transparent_calc(100%-0.5rem))]",
} as const;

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

  const barisSaring = useRef<HTMLDivElement>(null);
  const saring = useBarisGeser(barisSaring);

  return (
    <>
      {/* Baris 1: tombol saring (di ponsel bergulir mendatar, bukan menumpuk
          beberapa baris; tepinya memudar dan ada tombol panah selama masih
          ada tombol di luar layar). Baris 2: jumlah hasil dan kotak cari; di
          ponsel kotak cari di atas. */}
      <div className="flex flex-col gap-5">
        <div className="relative">
          <div
            ref={barisSaring}
            onScroll={saring.ukur}
            role="group"
            aria-label="Saring menurut kategori"
            className={cn(
              // relative: tombol saring diukur (offsetLeft) terhadap baris ini sendiri.
              "relative -mx-4 flex gap-2 overflow-x-auto px-4 py-1 scrollbar-none sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:py-0 sm:mask-none [&::-webkit-scrollbar]:hidden",
              saring.kiri && saring.kanan
                ? MASKER_SARING.keduanya
                : saring.kanan
                  ? MASKER_SARING.kanan
                  : saring.kiri && MASKER_SARING.kiri,
            )}
          >
            {pilihan.map((p) => {
              const aktif = kategori === p.kunci;
              return (
                <button
                  key={p.label}
                  type="button"
                  aria-pressed={aktif}
                  onClick={(e) => {
                    setKategori(p.kunci);
                    saring.tampilkan(e.currentTarget);
                  }}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold ring-1 transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-jt-kobalt/30 sm:px-4 sm:py-2.5",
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

          {/* Panah geser, khusus ponsel. Disembunyikan dari pembaca layar dan
              tombol Tab: semua tombol saring tetap bisa dicapai langsung. */}
          {saring.kiri && (
            <TombolGeserSaring arah="kiri" onClick={() => saring.geser(-1)} className="-left-2" />
          )}
          {saring.kanan && (
            <TombolGeserSaring arah="kanan" onClick={() => saring.geser(1)} className="-right-2" />
          )}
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
        // Ponsel: dua kolom kartu ringkas (dulu satu kolom kartu besar).
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {tersaring.map((a) => (
            <li key={a.slug} className="jt-muncul">
              <KartuAlbum album={a} sizes={UKURAN_KARTU} ringkasPonsel />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-3xl bg-jt-salju px-6 py-14 text-center ring-1 ring-jt-garis">
          <SearchX className="mx-auto size-10 text-jt-kabut" aria-hidden />
          <p className="mt-4 text-lg font-bold text-jt-tinta">Kegiatan Tidak Ditemukan</p>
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

/**
 * Baris tombol saring yang bisa digeser mendatar (ponsel): mencatat apakah
 * masih ada tombol di luar layar di kiri/kanan, menggeser kira-kira satu
 * layar, dan menengahkan tombol yang baru dipilih. Mulai sm tombolnya
 * membungkus ke baris baru, jadi kiri/kanan selalu salah dan tidak ada yang
 * ditampilkan.
 */
function useBarisGeser(ref: RefObject<HTMLDivElement | null>) {
  const kurangiGerak = useKurangiGerak();
  const [ujung, setUjung] = useState({ kiri: false, kanan: false });

  const ukur = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const sisa = el.scrollWidth - el.clientWidth;
    // Toleransi 2 px: posisi gulir bisa berpecahan di layar berkerapatan tinggi.
    const kiri = sisa > 2 && el.scrollLeft > 2;
    const kanan = sisa > 2 && el.scrollLeft < sisa - 2;
    setUjung((u) => (u.kiri === kiri && u.kanan === kanan ? u : { kiri, kanan }));
  }, [ref]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Ukur saat dipasang (pengamat memanggil sekali di awal), saat lebar
    // layar berubah, dan saat lebar tombol berubah (huruf web selesai
    // dimuat, ukuran teks Aksesibilitas diganti).
    const amati = new ResizeObserver(ukur);
    amati.observe(el);
    for (const anak of el.children) amati.observe(anak);
    return () => amati.disconnect();
  }, [ref, ukur]);

  const perilaku: ScrollBehavior = kurangiGerak ? "auto" : "smooth";

  return {
    ...ujung,
    ukur,
    geser: (arah: 1 | -1) => {
      const el = ref.current;
      el?.scrollBy({ left: arah * el.clientWidth * 0.7, behavior: perilaku });
    },
    tampilkan: (tombol: HTMLElement) => {
      const el = ref.current;
      if (!el || el.scrollWidth <= el.clientWidth) return;
      el.scrollTo({ left: tombol.offsetLeft - (el.clientWidth - tombol.offsetWidth) / 2, behavior: perilaku });
    },
  };
}

/** Panah bulat di atas tepi baris saring yang memudar (ponsel). */
function TombolGeserSaring({
  arah,
  onClick,
  className,
}: {
  arah: "kiri" | "kanan";
  onClick: () => void;
  className?: string;
}) {
  const Ikon = arah === "kiri" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden
      onClick={onClick}
      className={cn(
        "jt-pudar-masuk absolute top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white text-jt-malam shadow-[0_8px_20px_-8px_rgba(10,31,92,0.5)] ring-1 ring-jt-garis sm:hidden",
        className,
      )}
    >
      <Ikon className="size-4.5" />
    </button>
  );
}
