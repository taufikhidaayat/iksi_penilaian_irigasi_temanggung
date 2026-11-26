"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ComponentType, useCallback, useEffect, useRef, useState } from "react";

import {
  ArrowUpRight,
  ChevronDown,
  ClipboardCheck,
  FileText,
  LandPlot,
  LogIn,
  MapPinned,
  Menu,
  Scale,
  Waves,
  X,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";

import {
  type GrupMenu,
  type ItemMenu,
  type KunciIkonPublik,
  MENU_PUBLIK,
  TAUTAN_BERANDA,
  TAUTAN_MASUK,
  TAUTAN_MATUR,
} from "@/lib/publik/tautan";
import { cn } from "@/lib/utils";

import { useGulirMelewati } from "./gerak";

const IKON: Record<KunciIkonPublik, ComponentType<{ className?: string }>> = {
  peta: MapPinned,
  saluran: Waves,
  wilayah: LandPlot,
  iksi: ClipboardCheck,
  wa: FaWhatsapp,
  dokumen: FileText,
  peraturan: Scale,
  google: MapPinned,
};

/** Halaman yang diawali hero biru gelap: navbar transparan selama belum digulir. */
const HALAMAN_HERO_GELAP = [TAUTAN_BERANDA];

export function NavbarPublik() {
  const pathname = usePathname();
  const tergulir = useGulirMelewati(24);
  const [buka, setBuka] = useState<string | null>(null);
  const [laci, setLaci] = useState(false);
  const [jalurTerakhir, setJalurTerakhir] = useState(pathname);
  const navRef = useRef<HTMLElement>(null);
  const tombolLaci = useRef<HTMLButtonElement>(null);
  const tutupTimer = useRef<number | undefined>(undefined);

  // Pindah halaman: tutup dropdown dan laci (pola "sesuaikan state saat
  // props berubah", tanpa efek).
  if (pathname !== jalurTerakhir) {
    setJalurTerakhir(pathname);
    setBuka(null);
    setLaci(false);
  }

  // Dropdown terbuka: klik di luar navbar atau tombol Escape menutupnya.
  useEffect(() => {
    if (!buka) return;
    const diLuar = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setBuka(null);
    };
    const tombol = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBuka(null);
    };
    document.addEventListener("pointerdown", diLuar);
    document.addEventListener("keydown", tombol);
    return () => {
      document.removeEventListener("pointerdown", diLuar);
      document.removeEventListener("keydown", tombol);
    };
  }, [buka]);

  const transparan = HALAMAN_HERO_GELAP.includes(pathname) && !tergulir;

  const bukaSegera = (label: string) => {
    window.clearTimeout(tutupTimer.current);
    setBuka(label);
  };
  // Jeda singkat supaya dropdown tidak langsung tertutup saat kursor melintas
  // dari tombol ke panelnya.
  const tutupNanti = () => {
    tutupTimer.current = window.setTimeout(() => setBuka(null), 160);
  };

  // Stabil antar-render: dipakai sebagai dependensi efek di LaciMenu.
  const tutupLaci = useCallback(() => {
    setLaci(false);
    tombolLaci.current?.focus();
  }, []);

  return (
    <>
      <header
        ref={navRef}
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow] duration-300",
          transparan
            ? "bg-transparent"
            : "bg-white/90 shadow-[0_12px_32px_-20px_rgba(10,31,92,0.45)] backdrop-blur-md",
        )}
      >
        {/* Layar 1400 px ke atas: lambang kabupaten menempel di pojok kiri atas
            layar, sedangkan logo, menu, dan tombol Masuk sejajar dengan isi
            halaman di bawahnya (wadah max-w-7xl yang sama dengan hero). Di
            layar lebih sempit tidak ada ruang di pojok, jadi lambang tampil di
            depan logo (lihat MerekNavbar). Lambang pojok ini duplikat tautan
            beranda, jadi disembunyikan dari keyboard dan pembaca layar. */}
        <Link
          href={TAUTAN_BERANDA}
          tabIndex={-1}
          aria-hidden
          className="absolute left-10 top-1/2 hidden -translate-y-1/2 min-[1400px]:block"
        >
          <Image
            src="/img/lambang-temanggung.png"
            alt=""
            width={320}
            height={487}
            data-a11y-tetap
            className="h-10 w-auto"
          />
        </Link>
        <nav
          aria-label="Menu utama"
          className={cn(
            "mx-auto flex max-w-7xl items-center gap-4 px-4 transition-[height] duration-300 sm:px-6 lg:px-8",
            tergulir ? "h-16" : "h-20",
          )}
        >
          <MerekNavbar terang={transparan} />

          <ul className="ml-auto hidden items-center gap-0.5 lg:flex">
            {MENU_PUBLIK.map((grup) =>
              grup.href ? (
                <li key={grup.label}>
                  <Link
                    href={grup.href}
                    onClick={() => setBuka(null)}
                    aria-current={pathname === grup.href ? "page" : undefined}
                    className={kelasTautan(transparan, pathname === grup.href)}
                  >
                    {grup.label}
                  </Link>
                </li>
              ) : (
                <DropdownNavbar
                  key={grup.label}
                  grup={grup}
                  terang={transparan}
                  terbuka={buka === grup.label}
                  onAlih={() => setBuka(buka === grup.label ? null : grup.label)}
                  onMasuk={() => bukaSegera(grup.label)}
                  onKeluar={tutupNanti}
                  onPilih={() => setBuka(null)}
                />
              ),
            )}
          </ul>

          <div className="ml-auto flex items-center gap-2 lg:ml-3">
            <Link
              href={TAUTAN_MASUK}
              className={cn(
                "hidden items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors sm:inline-flex",
                transparan
                  ? "bg-white text-jt-malam hover:bg-jt-embun"
                  : "bg-jt-kobalt text-white shadow-sm shadow-jt-kobalt/30 hover:bg-jt-kobalt-tua",
              )}
            >
              <LogIn className="size-4" aria-hidden />
              Masuk
            </Link>
            <button
              ref={tombolLaci}
              type="button"
              onClick={() => setLaci(true)}
              aria-label="Buka menu"
              aria-expanded={laci}
              aria-controls="laci-menu"
              className={cn(
                "grid size-11 place-items-center rounded-full transition-colors lg:hidden",
                transparan ? "text-white hover:bg-white/10" : "text-jt-tinta hover:bg-jt-embun",
              )}
            >
              <Menu className="size-6" aria-hidden />
            </button>
          </div>
        </nav>
      </header>

      {/* Di luar <header>: backdrop-blur pada header menjadikannya wadah bagi
          elemen `fixed`, sehingga laci di dalamnya akan terpotong setinggi header. */}
      {laci && <LaciMenu pathname={pathname} onTutup={tutupLaci} />}
    </>
  );
}

function kelasTautan(terang: boolean, aktif: boolean) {
  return cn(
    "inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-[0.94rem] font-semibold transition-colors",
    terang ? "text-white/90 hover:bg-white/10 hover:text-white" : "text-jt-tinta hover:bg-jt-embun/70 hover:text-jt-kobalt",
    aktif && (terang ? "bg-white/15 text-white" : "bg-jt-embun text-jt-kobalt"),
  );
}

/* ------------------------------------------------------------------ */
/* Merek: lambang kabupaten + logo jagaTeman                           */
/* ------------------------------------------------------------------ */

function MerekNavbar({ terang }: { terang: boolean }) {
  return (
    <Link href={TAUTAN_BERANDA} aria-label="jagaTeman, kembali ke beranda" className="flex shrink-0 items-center gap-3">
      {/* Di layar 1400 px ke atas lambang pindah ke pojok kiri atas (lihat
          NavbarPublik), jadi yang di sini disembunyikan. */}
      <Image
        src="/img/lambang-temanggung.png"
        alt=""
        width={320}
        height={487}
        data-a11y-tetap
        className="h-10 w-auto min-[1400px]:hidden"
      />
      {/* Dua versi logo bertumpuk lalu bersilang pudar: putih di atas hero,
          berwarna setelah navbar menjadi putih. */}
      <span className="relative block h-8 w-46.75 sm:h-9 sm:w-52.75">
        <Image
          src="/img/jagateman/logo-putih.png"
          data-a11y-tetap
          data-a11y-logo
          alt=""
          fill
          sizes="211px"
          loading="eager"
          className={cn("object-contain object-left transition-opacity duration-300", terang ? "opacity-100" : "opacity-0")}
        />
        <Image
          src="/img/jagateman/logo.png"
          data-a11y-tetap
          data-a11y-logo
          alt=""
          fill
          sizes="211px"
          loading="eager"
          className={cn("object-contain object-left transition-opacity duration-300", terang ? "opacity-0" : "opacity-100")}
        />
      </span>
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Dropdown desktop                                                    */
/* ------------------------------------------------------------------ */

interface PropsDropdown {
  grup: GrupMenu;
  terang: boolean;
  terbuka: boolean;
  onAlih: () => void;
  onMasuk: () => void;
  onKeluar: () => void;
  onPilih: () => void;
}

function DropdownNavbar({ grup, terang, terbuka, onAlih, onMasuk, onKeluar, onPilih }: PropsDropdown) {
  const id = `menu-${grup.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  const bagian = grup.bagian ?? [];
  const lebar = bagian.length > 1;

  return (
    // Buka dengan sorotan hanya untuk mouse. Pada layar sentuh, ketukan
    // memicu pointerenter lalu klik; kalau keduanya membuka-menutup, menu
    // akan langsung tertutup lagi.
    <li
      className="relative"
      onPointerEnter={(e) => e.pointerType === "mouse" && onMasuk()}
      onPointerLeave={(e) => e.pointerType === "mouse" && onKeluar()}
    >
      <button type="button" aria-expanded={terbuka} aria-controls={id} onClick={onAlih} className={kelasTautan(terang, terbuka)}>
        {grup.label}
        <ChevronDown className={cn("size-4 transition-transform duration-200", terbuka && "rotate-180")} aria-hidden />
      </button>

      {terbuka && (
        <div id={id} className="absolute left-1/2 top-full z-10 -translate-x-1/2 pt-3">
          <div
            className={cn(
              "jt-turun rounded-2xl bg-white p-2 shadow-[0_24px_60px_-20px_rgba(10,31,92,0.45)] ring-1 ring-jt-garis",
              lebar ? "grid w-182 grid-cols-[1.45fr_1fr] gap-2" : "w-85",
            )}
          >
            {bagian.map((b, i) => (
              <div key={b.judul ?? i} className={cn(lebar && i > 0 && "rounded-xl bg-jt-salju p-1")}>
                {b.judul && (
                  <p className="px-2.5 pb-1 pt-2 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-jt-kabut">
                    {b.judul}
                  </p>
                )}
                <div className={cn(lebar && i === 0 && "grid grid-cols-2 gap-0.5")}>
                  {b.item.map((item) => (
                    <TautanMenu key={item.label} item={item} onPilih={onPilih} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </li>
  );
}

function TautanMenu({ item, onPilih }: { item: ItemMenu; onPilih: () => void }) {
  const Ikon = item.ikon ? IKON[item.ikon] : null;
  const isi = (
    <>
      {item.gambar ? (
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white ring-1 ring-jt-garis transition-transform duration-200 group-hover:scale-105">
          <Image src={item.gambar} alt="" width={40} height={30} className="h-7 w-9 object-contain" />
        </span>
      ) : Ikon ? (
        <span
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-xl",
            item.ikon === "wa" ? "bg-jt-wa/10 text-jt-wa" : "bg-jt-embun text-jt-kobalt",
          )}
        >
          <Ikon className="size-5" />
        </span>
      ) : null}
      <span className="min-w-0">
        <span className="flex items-center gap-1 text-sm font-semibold text-jt-tinta group-hover:text-jt-kobalt">
          {item.label}
          {item.eksternal && <ArrowUpRight className="size-3.5 shrink-0 text-jt-kabut" aria-hidden />}
        </span>
        {item.deskripsi && <span className="mt-0.5 block text-xs leading-relaxed text-jt-kabut">{item.deskripsi}</span>}
      </span>
    </>
  );
  const kelas = "group flex items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-jt-embun/50 focus-visible:bg-jt-embun/50";

  if (item.eksternal) {
    return (
      <a href={item.href} target="_blank" rel="noopener noreferrer" className={kelas} onClick={onPilih}>
        {isi}
        <span className="sr-only"> (membuka tab baru)</span>
      </a>
    );
  }
  return (
    <Link href={item.href} className={kelas} onClick={onPilih}>
      {isi}
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Laci menu ponsel                                                    */
/* ------------------------------------------------------------------ */

function LaciMenu({ pathname, onTutup }: { pathname: string; onTutup: () => void }) {
  const [grupBuka, setGrupBuka] = useState<string | null>(null);
  const tombolTutup = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    tombolTutup.current?.focus();
    // Kunci gulir halaman di belakang laci.
    const semula = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const tombol = (e: KeyboardEvent) => {
      if (e.key === "Escape") onTutup();
    };
    document.addEventListener("keydown", tombol);
    return () => {
      document.body.style.overflow = semula;
      document.removeEventListener("keydown", tombol);
    };
  }, [onTutup]);

  return (
    <div id="laci-menu" role="dialog" aria-modal="true" aria-label="Menu navigasi" className="fixed inset-0 z-60 lg:hidden">
      <div className="absolute inset-0 bg-jt-malam/50 backdrop-blur-sm" onClick={onTutup} aria-hidden />
      <div className="jt-geser-masuk absolute inset-y-0 right-0 flex w-full max-w-sm flex-col bg-white shadow-2xl">
        <div className="flex h-16 items-center justify-between border-b border-jt-garis px-4">
          <Image src="/img/jagateman/logo.png" alt="jagaTeman" width={778} height={133} data-a11y-tetap data-a11y-logo className="h-8 w-auto" />
          <button
            ref={tombolTutup}
            type="button"
            onClick={onTutup}
            aria-label="Tutup menu"
            className="grid size-11 place-items-center rounded-full text-jt-tinta hover:bg-jt-embun"
          >
            <X className="size-6" aria-hidden />
          </button>
        </div>

        <nav aria-label="Menu utama" className="jt-gulir flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1">
            {MENU_PUBLIK.map((grup) =>
              grup.href ? (
                <li key={grup.label}>
                  <Link
                    href={grup.href}
                    onClick={onTutup}
                    aria-current={pathname === grup.href ? "page" : undefined}
                    className={cn(
                      "block rounded-xl px-3 py-3 font-semibold text-jt-tinta hover:bg-jt-salju",
                      pathname === grup.href && "bg-jt-embun text-jt-kobalt",
                    )}
                  >
                    {grup.label}
                  </Link>
                </li>
              ) : (
                <li key={grup.label}>
                  <button
                    type="button"
                    aria-expanded={grupBuka === grup.label}
                    onClick={() => setGrupBuka(grupBuka === grup.label ? null : grup.label)}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-left font-semibold text-jt-tinta hover:bg-jt-salju"
                  >
                    {grup.label}
                    <ChevronDown
                      className={cn("size-5 text-jt-kabut transition-transform", grupBuka === grup.label && "rotate-180")}
                      aria-hidden
                    />
                  </button>
                  {grupBuka === grup.label && (
                    <div className="jt-turun space-y-1 pb-2 pl-1">
                      {grup.bagian?.map((b, i) => (
                        <div key={b.judul ?? i}>
                          {b.judul && (
                            <p className="px-3 pb-1 pt-2 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-jt-kabut">
                              {b.judul}
                            </p>
                          )}
                          {b.item.map((item) => (
                            <TautanMenu key={item.label} item={item} onPilih={onTutup} />
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </li>
              ),
            )}
          </ul>
        </nav>

        <div className="space-y-2 border-t border-jt-garis p-4">
          <Link
            href={TAUTAN_MASUK}
            onClick={onTutup}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-jt-kobalt px-5 py-3 font-semibold text-white hover:bg-jt-kobalt-tua"
          >
            <LogIn className="size-4" aria-hidden />
            Masuk petugas
          </Link>
          <a
            href={TAUTAN_MATUR}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-jt-wa px-5 py-3 font-semibold text-white hover:bg-jt-wa-tua"
          >
            <FaWhatsapp className="size-5" aria-hidden />
            Chat MATUR
            <span className="sr-only"> (membuka WhatsApp di tab baru)</span>
          </a>
        </div>
      </div>
    </div>
  );
}
