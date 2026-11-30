"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type MouseEvent as ReactMouseEvent, useCallback, useEffect, useRef, useState } from "react";

import { ChevronDown, ChevronRight, Menu, Search, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";

import { LOGO } from "@/lib/publik/logo";
import {
  type GrupMenu,
  type ItemMenu,
  MENU_PUBLIK,
  TAUTAN_BERANDA,
  TAUTAN_GALERI,
  TAUTAN_IKSI,
  TAUTAN_MATUR,
  TAUTAN_PETA,
} from "@/lib/publik/tautan";
import { cn } from "@/lib/utils";

import { useGulirMelewati } from "./gerak";
import { klikTautanHalamanSama } from "./gulir-jangkar";
import { IKON_MENU } from "./ikon-menu";

/** Kotak cari dimuat saat pertama dibuka saja, supaya tidak memberati tiap halaman. */
const CariSitus = dynamic(() => import("./cari-situs"), { ssr: false });

/**
 * Halaman yang diawali hero atau kepala halaman biru gelap: navbar transparan
 * selama belum digulir.
 */
const HALAMAN_HERO_GELAP = [TAUTAN_BERANDA, TAUTAN_GALERI, TAUTAN_IKSI, TAUTAN_PETA];

/**
 * Dropdown terbuka saat disorot, seperti portal rujukan user (27 November
 * 2026). Jeda buka singkat menyaring kursor yang sekadar lewat (termasuk saat
 * bergerak serong dari satu menu ke panelnya melintasi menu lain); jeda tutup
 * memberi waktu kursor pindah dari tombol ke panel.
 */
const JEDA_BUKA = 90;
const JEDA_TUTUP = 200;

/** Jalur tautan tanpa ?query dan #pagar, untuk menandai menu halaman aktif. */
const jalur = (href: string) => href.split(/[?#]/)[0];

/**
 * usePathname() dengan "/index" dibaca sebagai beranda.
 *
 * HTML beranda yang disajikan Vercel dirender server dengan alamat "/index"
 * (payload RSC-nya berisi "c":["","index"], dicek 28 November 2026), padahal
 * browser membaca "/". Akibatnya server menggambar navbar versi putih,
 * browser menginginkan versi transparan, dan React tidak membetulkan class
 * yang berbeda saat hidrasi: navbar putih tertinggal di puncak beranda sampai
 * pengunjung menggulir lalu kembali ke atas. Tanda "Beranda" sebagai halaman
 * aktif ikut hilang karena sebab yang sama.
 */
function useJalurHalaman() {
  const pathname = usePathname();
  return pathname === "/index" ? TAUTAN_BERANDA : pathname;
}

export function NavbarPublik() {
  const pathname = useJalurHalaman();
  const tergulir = useGulirMelewati(24);
  const [buka, setBuka] = useState<string | null>(null);
  const [laci, setLaci] = useState(false);
  const [cariBuka, setCariBuka] = useState(false);
  const [jalurTerakhir, setJalurTerakhir] = useState(pathname);
  const navRef = useRef<HTMLElement>(null);
  const tombolLaci = useRef<HTMLButtonElement>(null);
  const jedaRef = useRef<number | undefined>(undefined);

  const jadwalkan = (aksi: () => void, ms: number) => {
    window.clearTimeout(jedaRef.current);
    jedaRef.current = window.setTimeout(aksi, ms);
  };
  const sorotMenu = (label: string) => jadwalkan(() => setBuka(label), buka === label ? 0 : JEDA_BUKA);
  const tinggalkanMenu = () => jadwalkan(() => setBuka(null), JEDA_TUTUP);
  const klikMenu = (label: string, e: ReactMouseEvent) => {
    window.clearTimeout(jedaRef.current);
    // Kebiasaan "sorot lalu klik": klik mouse pada menu yang sudah terbuka
    // karena disorot tidak menutupnya. Papan ketik dan sentuhan tetap membuka-tutup.
    if ((e.nativeEvent as PointerEvent).pointerType === "mouse" && buka === label) return;
    setBuka(buka === label ? null : label);
  };
  useEffect(() => () => window.clearTimeout(jedaRef.current), []);

  // Pindah halaman: tutup dropdown dan laci (pola "sesuaikan state saat
  // props berubah", tanpa efek).
  if (pathname !== jalurTerakhir) {
    setJalurTerakhir(pathname);
    setBuka(null);
    setLaci(false);
  }

  // Pintasan kotak cari: Ctrl/⌘ + K di mana saja, atau "/" saat tidak sedang mengetik.
  useEffect(() => {
    const tombol = (e: KeyboardEvent) => {
      const sedangMengetik = (e.target as HTMLElement | null)?.closest("input, textarea, select, [contenteditable='true']");
      const pintasanK = e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey) && !e.altKey;
      const pintasanGaris = e.key === "/" && !sedangMengetik && !e.ctrlKey && !e.metaKey && !e.altKey;
      if (pintasanK || pintasanGaris) {
        e.preventDefault();
        setBuka(null);
        setCariBuka(true);
      }
    };
    document.addEventListener("keydown", tombol);
    return () => document.removeEventListener("keydown", tombol);
  }, []);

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
            layar, sedangkan logo, menu, dan tombol cari sejajar dengan isi
            halaman di bawahnya (wadah max-w-7xl yang sama dengan hero). Di
            layar lebih sempit tidak ada ruang di pojok, jadi lambang tampil di
            depan logo (lihat MerekNavbar). Lambang pojok ini duplikat tautan
            beranda, jadi disembunyikan dari keyboard dan pembaca layar. */}
        <Link
          href={TAUTAN_BERANDA}
          onClick={klikTautanHalamanSama}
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
        {/* `relative`: panel dropdown selebar wadah ini (absolute inset-x). */}
        <nav
          aria-label="Menu utama"
          className={cn(
            "relative mx-auto flex max-w-7xl items-center gap-4 px-4 transition-[height] duration-300 sm:px-6 lg:px-8",
            tergulir ? "h-16" : "h-20",
          )}
        >
          <MerekNavbar terang={transparan} />

          {/* Daftar setinggi navbar (self-stretch): kursor yang turun dari tombol
              menu ke panelnya tidak sempat keluar dari menu itu. */}
          <ul className="ml-auto hidden gap-0.5 self-stretch lg:flex">
            {MENU_PUBLIK.map((grup) =>
              grup.href ? (
                <li key={grup.label} className="flex items-center">
                  <Link
                    href={grup.href}
                    onClick={(e) => {
                      setBuka(null);
                      klikTautanHalamanSama(e);
                    }}
                    aria-current={pathname === grup.href ? "page" : undefined}
                    className={kelasTautan(transparan, { aktif: pathname === grup.href })}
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
                  aktif={pathname !== TAUTAN_BERANDA && (grup.bagian ?? []).some((b) => b.item.some((i) => !i.eksternal && jalur(i.href) === pathname))}
                  onSorot={() => sorotMenu(grup.label)}
                  onTinggal={tinggalkanMenu}
                  onKlik={(e) => klikMenu(grup.label, e)}
                  onTutup={() => setBuka(null)}
                />
              ),
            )}
          </ul>

          {/* Tombol Masuk dihapus (27 November 2026, permintaan user): petugas
              masuk lewat tombol di bagian Penilaian IKSI beranda atau menu
              Layanan, yang mengarah ke halaman masuk bila belum masuk. */}
          <div className="ml-auto flex items-center gap-1 lg:ml-2">
            <button
              type="button"
              onClick={() => {
                setBuka(null);
                setCariBuka(true);
              }}
              aria-label="Cari (Ctrl + K)"
              aria-haspopup="dialog"
              title="Cari (Ctrl + K)"
              className={cn(
                "grid size-11 place-items-center rounded-full transition-colors",
                transparan ? "text-white hover:bg-white/15" : "text-jt-tinta hover:bg-jt-embun hover:text-jt-kobalt",
              )}
            >
              <Search className="size-5" aria-hidden />
            </button>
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
      {cariBuka && <CariSitus onTutup={() => setCariBuka(false)} />}
    </>
  );
}

/**
 * Gaya tautan dan tombol menu. Semuanya, termasuk menu ber-dropdown, memakai
 * garis bawah yang sama (28 November 2026, user: tombol dropdown yang terbuka
 * "jangan putih rounded gitu, ttp sama kek yg lain garis bawah aja"; kapsul
 * putih/embun dan latar tipis saat disorot dihapus):
 *   - disorot atau difokus papan ketik: garis bawah tumbuh dan menyusut dari
 *     TENGAH. Dulu tumbuh dari kiri dan menyusut ke kanan; titik tumbuh yang
 *     berpindah membuat garisnya meloncat ("kadang besar kadang kecil") bila
 *     kursor keluar di tengah animasi;
 *   - halaman aktif, atau panel dropdown-nya sedang terbuka: garis bawah tetap
 *     (kuning padi di atas hero, kobalt di navbar putih) dan teksnya terang
 *     penuh, jadi menu yang terbuka tetap terlihat terpilih saat kursor sudah
 *     pindah ke panelnya.
 */
function kelasTautan(terang: boolean, { aktif = false, terbuka = false }: { aktif?: boolean; terbuka?: boolean } = {}) {
  return cn(
    "relative inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-[0.94rem] font-semibold transition-colors duration-200",
    "after:pointer-events-none after:absolute after:inset-x-3.5 after:bottom-1 after:h-0.5 after:origin-center after:rounded-full after:transition-[scale] after:duration-300 after:ease-out",
    terang ? "text-white/90 hover:text-white after:bg-jt-padi" : "text-jt-tinta hover:text-jt-kobalt after:bg-jt-kobalt",
    aktif || terbuka
      ? cn("after:scale-x-100", terang ? "text-white" : "text-jt-kobalt")
      : "after:scale-x-0 hover:after:scale-x-100 focus-visible:after:scale-x-100",
  );
}

/* ------------------------------------------------------------------ */
/* Merek: lambang kabupaten + logo jagaTeman                           */
/* ------------------------------------------------------------------ */

function MerekNavbar({ terang }: { terang: boolean }) {
  return (
    <Link
      href={TAUTAN_BERANDA}
      onClick={klikTautanHalamanSama}
      aria-label="jagaTeman, kembali ke beranda"
      className="flex shrink-0 items-center gap-3"
    >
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
          src={LOGO.putih}
          data-a11y-tetap
          data-a11y-logo
          alt=""
          fill
          sizes="211px"
          loading="eager"
          className={cn("object-contain object-left transition-opacity duration-300", terang ? "opacity-100" : "opacity-0")}
        />
        <Image
          src={LOGO.berwarna}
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
  /** Halaman yang sedang dibuka termasuk menu ini (mis. /peta untuk Peta Irigasi). */
  aktif: boolean;
  onSorot: () => void;
  onTinggal: () => void;
  onKlik: (e: ReactMouseEvent) => void;
  onTutup: () => void;
}

function DropdownNavbar({ grup, terang, terbuka, aktif, onSorot, onTinggal, onKlik, onTutup }: PropsDropdown) {
  const id = `menu-${grup.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    // Tanpa `relative`: panel diletakkan terhadap <nav>, selebar wadah menu.
    // Panel tetap anak <li> ini, jadi kursor yang pindah dari tombol ke panel
    // tidak dianggap meninggalkan menu. Sorotan hanya untuk mouse; pada layar
    // sentuh ketukan memicu pointerenter lalu klik, yang akan saling meniadakan.
    <li
      className="flex items-center"
      onPointerEnter={(e) => e.pointerType === "mouse" && onSorot()}
      onPointerLeave={(e) => e.pointerType === "mouse" && onTinggal()}
    >
      <button
        type="button"
        aria-expanded={terbuka}
        aria-controls={id}
        onClick={onKlik}
        className={kelasTautan(terang, { aktif, terbuka })}
      >
        {grup.label}
        <ChevronDown className={cn("size-4 transition-transform duration-200", terbuka && "rotate-180")} aria-hidden />
      </button>

      {terbuka && <PanelMenu id={id} grup={grup} onTutup={onTutup} />}
    </li>
  );
}

/**
 * Panel dropdown gaya portal rujukan user: selebar wadah menu, tokoh di kiri
 * (layar lebar; gambar penari jathilan buatan user per menu), judul +
 * keterangan + tombol tutup, lalu kartu-kartu menu dalam grid tiga kolom.
 * Tinggi minimal 16rem saat kolom tokoh tampil: panel Layanan dan Informasi
 * Publik hanya berisi satu baris kartu, dan tanpa itu tokohnya mengecil.
 */
function PanelMenu({ id, grup, onTutup }: { id: string; grup: GrupMenu; onTutup: () => void }) {
  const bagian = grup.bagian ?? [];
  return (
    <div id={id} className="absolute inset-x-4 top-full z-10 pt-2 sm:inset-x-6 lg:inset-x-8">
      <div className="jt-turun flex max-h-[calc(100dvh-6.5rem)] overflow-hidden rounded-[1.75rem] bg-white shadow-[0_40px_90px_-30px_rgba(10,31,92,0.55)] ring-1 ring-jt-garis xl:min-h-64">
        {grup.gambar && (
          <div
            aria-hidden
            className="relative hidden w-64 shrink-0 border-r border-jt-garis bg-[radial-gradient(90%_70%_at_50%_60%,#e6f0ff_0%,#f5f8ff_55%,#ffffff_100%)] xl:block"
          >
            <Image src={grup.gambar} alt="" fill sizes="256px" className="object-contain p-4" />
          </div>
        )}
        <div className="jt-gulir min-w-0 flex-1 overflow-y-auto p-6 lg:px-7">
          <div className="flex items-start justify-between gap-6 border-b border-jt-garis pb-4">
            <div>
              <p className="text-xl font-extrabold tracking-[-0.01em] text-jt-tinta">{grup.label}</p>
              {grup.deskripsi && <p className="mt-1 text-sm text-jt-kabut">{grup.deskripsi}</p>}
            </div>
            <button
              type="button"
              onClick={onTutup}
              aria-label={`Tutup menu ${grup.label}`}
              className="grid size-10 shrink-0 place-items-center rounded-full bg-jt-salju text-jt-kabut ring-1 ring-jt-garis transition-colors hover:bg-jt-embun hover:text-jt-kobalt"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          {bagian.map((b, i) => (
            <div key={b.judul ?? i} className="mt-4">
              {b.judul && bagian.length > 1 && (
                <p className="mb-2 px-1 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-jt-kabut">{b.judul}</p>
              )}
              {/* Bagian berisi 2 kartu memakai 2 kolom: kartu lebih lebar dan panel terisi penuh. */}
              <ul className={cn("grid gap-2.5", b.item.length > 2 ? "lg:grid-cols-3" : "lg:grid-cols-2")}>
                {b.item.map((item) => (
                  <li key={item.label}>
                    <KartuMenu item={item} onPilih={onTutup} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Kartu menu di panel. Disorot (seperti gambar rujukan user): bingkai menyala
 * kobalt, judul jadi kobalt, panah kecil berlingkar muncul di kanan. Panah
 * hanya tampil saat disorot; tautan ke situs lain tidak diberi ikon panah
 * miring (permintaan user), cukup keterangan untuk pembaca layar.
 */
function KartuMenu({ item, onPilih }: { item: ItemMenu; onPilih: () => void }) {
  const Ikon = item.ikon ? IKON_MENU[item.ikon] : null;
  const isi = (
    <>
      {item.gambar ? (
        <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white ring-1 ring-jt-garis transition-transform duration-200 group-hover/kartu:scale-105">
          <Image src={item.gambar} alt="" width={44} height={36} className="h-9 w-11 object-contain" />
        </span>
      ) : Ikon ? (
        <span
          className={cn(
            "grid size-12 shrink-0 place-items-center rounded-2xl",
            item.ikon === "wa" ? "bg-jt-wa/10 text-jt-wa" : "bg-jt-embun text-jt-kobalt",
          )}
        >
          <Ikon className="size-5.5" />
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block text-[0.95rem] font-bold text-jt-tinta transition-colors group-hover/kartu:text-jt-kobalt">
          {item.label}
        </span>
        {/* Tanpa `block`: line-clamp sendiri memasang display -webkit-box. */}
        {item.deskripsi && <span className="mt-0.5 line-clamp-2 text-sm leading-snug text-jt-kabut">{item.deskripsi}</span>}
      </span>
      <span
        aria-hidden
        className="grid size-7 shrink-0 -translate-x-1 place-items-center rounded-full bg-jt-embun text-jt-kobalt opacity-0 transition-[opacity,translate] duration-200 group-hover/kartu:translate-x-0 group-hover/kartu:opacity-100 group-focus-visible/kartu:translate-x-0 group-focus-visible/kartu:opacity-100"
      >
        <ChevronRight className="size-4" />
      </span>
      {item.eksternal && <span className="sr-only"> (membuka tab baru)</span>}
    </>
  );
  // Kartu tetap putih saat disorot: hanya bingkainya yang menyala (user, 30
  // November 2026: tombol/kartu putih yang berubah warna saat disorot "kayak
  // aneh", "mending gausah pakai warna").
  const kelas =
    "group/kartu flex h-full items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-jt-garis transition-shadow duration-200 hover:ring-jt-kobalt/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-kobalt";

  if (item.eksternal) {
    return (
      <a href={item.href} target="_blank" rel="noopener noreferrer" className={kelas} onClick={onPilih}>
        {isi}
      </a>
    );
  }
  return (
    <Link
      href={item.href}
      className={kelas}
      onClick={(e) => {
        klikTautanHalamanSama(e);
        onPilih();
      }}
    >
      {isi}
    </Link>
  );
}

/** Baris menu di laci ponsel. Tanpa ikon panah miring untuk tautan luar (permintaan user). */
function TautanMenu({ item, onPilih }: { item: ItemMenu; onPilih: () => void }) {
  const Ikon = item.ikon ? IKON_MENU[item.ikon] : null;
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
        <span className="block text-sm font-semibold text-jt-tinta group-hover:text-jt-kobalt">{item.label}</span>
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
    <Link
      href={item.href}
      className={kelas}
      onClick={(e) => {
        klikTautanHalamanSama(e);
        onPilih();
      }}
    >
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
          <Image src={LOGO.berwarna} alt="jagaTeman" data-a11y-tetap data-a11y-logo className="h-8 w-auto" />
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
                    onClick={(e) => {
                      klikTautanHalamanSama(e);
                      onTutup();
                    }}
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

        {/* Tombol "Masuk petugas" dihapus bersama tombol Masuk navbar; menu
            Layanan > Penilaian IKSI di atas tetap mengarah ke halaman masuk. */}
        <div className="border-t border-jt-garis p-4">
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
