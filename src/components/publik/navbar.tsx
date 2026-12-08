"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type MouseEvent as ReactMouseEvent, type Ref, useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { ChevronDown, ChevronRight, Search, X } from "lucide-react";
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

import { useGulirMelewati, useKurangiGerak } from "./gerak";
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
  /*
   * Laci dipasang (dalam keadaan tertutup) baru saat tombol menu pertama kali
   * disentuh, disorot, atau difokus, lalu dibiarkan terpasang supaya bisa
   * beranimasi saat membuka dan menutup. Pengunjung yang tidak pernah membuka
   * menu, dan semua pengunjung desktop (tombolnya hanya ada di bawah lg),
   * tidak ikut membayar puluhan elemen laci saat halaman dimuat.
   */
  const [laciTerpasang, setLaciTerpasang] = useState(false);
  const pasangLaci = () => setLaciTerpasang(true);
  const [cariBuka, setCariBuka] = useState(false);
  const [jalurTerakhir, setJalurTerakhir] = useState(pathname);
  const navRef = useRef<HTMLElement>(null);
  const tombolLaci = useRef<HTMLButtonElement>(null);
  const laciRef = useRef<HTMLDivElement>(null);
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
        setLaci(false);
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

  // Laci terbuka: navbar putih penuh, menyambung dengan laci di bawahnya
  // (lapis putih di dalam header, lihat di bawah). Latar header sendiri tetap
  // mengikuti posisi gulir.
  const transparanDasar = HALAMAN_HERO_GELAP.includes(pathname) && !tergulir;
  const transparan = transparanDasar && !laci;

  // Stabil antar-render: dipakai sebagai dependensi efek laci di bawah.
  const tutupLaci = useCallback(() => {
    setLaci(false);
    tombolLaci.current?.focus();
  }, []);

  /*
   * Laci menu ponsel terbuka. Tombol menu (yang kini bergambar silang) tetap
   * di navbar, di atas laci, jadi laci bukan dialog modal; supaya tetap
   * berperilaku seperti modal, semua saudara navbar selain laci (tautan
   * lewati, isi halaman, footer, tombol mengambang) dibekukan dengan `inert`:
   * tidak bisa difokus, diklik, atau dibaca pembaca layar. Gulir halaman di
   * belakangnya dikunci. Escape menutup laci; layar yang melebar sampai lg
   * (diputar, jendela diperlebar) juga, karena laci dan tombolnya hanya ada
   * di bawah lg.
   *
   * Membekukan dan mengunci (juga melepasnya) menghitung ulang gaya dan tata
   * letak SELURUH halaman: diukur 8 Desember 2026, main thread tertahan ±480
   * ms di emulasi ponsel ber-CPU 4x lebih lambat. Karena itu keduanya ditunda
   * sampai bingkai pertama gerak laci tergambar. Gerak laci dikerjakan
   * compositor (transform/opacity), jadi kerja berat sesudahnya tidak
   * membuatnya tersendat; yang dicegah hanya mulainya yang tertunda.
   */
  useEffect(() => {
    if (!laci) return;
    const header = navRef.current;
    const elLaci = laciRef.current;
    let semula: string | null = null;
    let beku: HTMLElement[] = [];
    const kunci = () => {
      semula = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      beku = [...(header?.parentElement?.children ?? [])].filter(
        (el): el is HTMLElement => el instanceof HTMLElement && el !== header && el !== elLaci && !el.inert,
      );
      for (const el of beku) el.inert = true;
    };
    const lepasKunci = () => {
      if (semula !== null) document.body.style.overflow = semula;
      for (const el of beku) el.inert = false;
    };
    let tunda = 0;
    const bingkai = requestAnimationFrame(() => {
      tunda = window.setTimeout(kunci, 0);
    });
    const tombol = (e: KeyboardEvent) => {
      if (e.key === "Escape") tutupLaci();
    };
    const lebar = window.matchMedia("(min-width: 64rem)");
    const cekLebar = () => {
      if (lebar.matches) setLaci(false);
    };
    document.addEventListener("keydown", tombol);
    lebar.addEventListener("change", cekLebar);
    return () => {
      cancelAnimationFrame(bingkai);
      window.clearTimeout(tunda);
      requestAnimationFrame(() => window.setTimeout(lepasKunci, 0));
      document.removeEventListener("keydown", tombol);
      lebar.removeEventListener("change", cekLebar);
    };
  }, [laci, tutupLaci]);

  return (
    <>
      <header
        ref={navRef}
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow] duration-300",
          transparanDasar
            ? "bg-transparent"
            : "bg-white/90 shadow-[0_12px_32px_-20px_rgba(10,31,92,0.45)] backdrop-blur-md",
        )}
      >
        {/* Laci terbuka: header memutih lewat lapis putih yang memudar
            (opacity, dikerjakan compositor), bukan transisi warna latar yang
            digambar ulang di main thread dan ikut tersendat bila main thread
            sibuk. */}
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 bg-white transition-opacity duration-300 motion-reduce:transition-none",
            laci ? "opacity-100" : "opacity-0",
          )}
        />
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
                setLaci(false);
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
            {/* Satu tombol untuk membuka dan menutup: tiga garisnya berubah
                jadi silang saat laci terbuka (IkonMenu). */}
            <button
              ref={tombolLaci}
              type="button"
              onPointerEnter={pasangLaci}
              onPointerDown={pasangLaci}
              onFocus={pasangLaci}
              onClick={() => {
                if (laciTerpasang) return setLaci((v) => !v);
                // Belum terpasang (mis. klik tanpa sentuhan/fokus sebelumnya):
                // pasang tertutup dulu, buka di bingkai berikutnya supaya
                // animasi membukanya tetap jalan.
                setLaciTerpasang(true);
                requestAnimationFrame(() => requestAnimationFrame(() => setLaci(true)));
              }}
              aria-label={laci ? "Tutup menu" : "Buka menu"}
              aria-expanded={laci}
              aria-controls="laci-menu"
              className={cn(
                "grid size-11 place-items-center rounded-full transition-colors lg:hidden",
                transparan ? "text-white hover:bg-white/10" : "text-jt-tinta hover:bg-jt-embun",
              )}
            >
              <IkonMenu terbuka={laci} />
            </button>
          </div>
        </nav>
      </header>

      {/* Di luar <header>: backdrop-blur pada header menjadikannya wadah bagi
          elemen `fixed`, sehingga laci di dalamnya akan terpotong setinggi
          header. Setelah terpasang, laci tetap ada (tersembunyi dan inert saat
          tertutup) supaya bisa beranimasi saat menutup juga, bukan hanya saat
          membuka. */}
      {laciTerpasang && (
        <LaciMenu
          ref={laciRef}
          buka={laci}
          atas={tergulir ? "top-16" : "top-20"}
          pathname={pathname}
          onTutup={tutupLaci}
        />
      )}
      {cariBuka && <CariSitus onTutup={() => setCariBuka(false)} />}
    </>
  );
}

/**
 * Ikon tombol menu ponsel: tiga garis yang berubah jadi tanda silang saat
 * laci terbuka (user, 1 Desember 2026: "dri hamburger ke silang kayak web
 * modern"). Saat membuka, garis atas dan bawah meluncur ke tengah dulu
 * (garis tengah memudar), baru berputar dengan sedikit pegas; saat menutup
 * urutannya dibalik: putarannya dilepas dulu, baru garisnya kembali ke
 * tempat. Urutan itu didapat dari jeda `translate` dan `rotate` yang ditukar
 * menurut keadaan tujuannya. Gerakan dikurangi: langsung berganti.
 *
 * Kotak 18 x 14 px (selebar ikon Menu lucide yang dulu dipakai), garis 2 px
 * di y = 0, 6, dan 12, jadi garis atas dan bawah bertemu di tengah setelah
 * bergeser 6 px.
 */
function IkonMenu({ terbuka }: { terbuka: boolean }) {
  const garis = "absolute left-0 h-0.5 w-full rounded-full bg-current motion-reduce:transition-none";
  const gerak = terbuka
    ? "[transition:translate_150ms_ease-out,rotate_260ms_cubic-bezier(0.34,1.56,0.64,1)_150ms]"
    : "[transition:rotate_150ms_ease-in,translate_200ms_ease-out_150ms]";
  return (
    <span aria-hidden className="relative block h-3.5 w-4.5">
      <span className={cn(garis, gerak, "top-0", terbuka && "translate-y-1.5 rotate-45")} />
      <span
        className={cn(
          garis,
          "top-1.5 transition-[opacity,scale] duration-150",
          terbuka ? "scale-x-0 opacity-0" : "delay-150",
        )}
      />
      <span className={cn(garis, gerak, "top-3", terbuka && "-translate-y-1.5 -rotate-45")} />
    </span>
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

/**
 * Baris menu di laci ponsel. Tanpa ikon panah miring untuk tautan luar
 * (permintaan user). `aktif`: halaman yang sedang dibuka (mis. Galeri
 * Kegiatan di /galeri), ditandai tulisan kobalt.
 */
function TautanMenu({ item, aktif = false, onPilih }: { item: ItemMenu; aktif?: boolean; onPilih: () => void }) {
  const Ikon = item.ikon ? IKON_MENU[item.ikon] : null;
  const isi = (
    <>
      {Ikon && (
        <span
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-xl",
            item.ikon === "wa" ? "bg-jt-wa/10 text-jt-wa" : "bg-jt-embun text-jt-kobalt",
          )}
        >
          <Ikon className="size-5" />
        </span>
      )}
      <span className="min-w-0">
        <span
          className={cn(
            "block text-sm font-semibold group-hover:text-jt-kobalt",
            aktif ? "text-jt-kobalt" : "text-jt-tinta",
          )}
        >
          {item.label}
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
    <Link
      href={item.href}
      aria-current={aktif ? "page" : undefined}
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

/**
 * Ubin jenis bangunan di laci ponsel: ilustrasi kecil, nama, dan jumlahnya,
 * dua kolom (dulu sepuluh baris bertumpuk yang membuat laci sangat panjang).
 * Tetap putih saat disorot; cukup bingkainya yang menyala. Bingkainya garis
 * DALAM (inset-ring): ring biasa digambar 1 px di luar kotak dan terpotong
 * overflow-hidden akordeon di tepi kiri dan kanan.
 */
function UbinMenu({ item, onPilih }: { item: ItemMenu; onPilih: () => void }) {
  return (
    <Link
      href={item.href}
      onClick={(e) => {
        klikTautanHalamanSama(e);
        onPilih();
      }}
      className="group flex h-full items-center gap-2.5 rounded-xl bg-white p-2 inset-ring-1 inset-ring-jt-garis transition-shadow duration-200 hover:inset-ring-jt-kobalt/45 focus-visible:outline-none focus-visible:inset-ring-2 focus-visible:inset-ring-jt-kobalt"
    >
      {/* Dimuat begitu laci terpasang (eager), bukan saat grupnya dibuka:
          ubin yang tersembunyi (hidden) tidak dimuat lazy, jadi gambarnya
          akan muncul belakangan, di tengah gerak akordeon. */}
      {item.gambar && (
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-jt-salju">
          <Image src={item.gambar} alt="" width={40} height={30} loading="eager" className="h-7 w-9 object-contain" />
        </span>
      )}
      <span className="min-w-0">
        <span className="block text-[0.8rem] font-semibold leading-snug text-jt-tinta group-hover:text-jt-kobalt">
          {item.label}
        </span>
        {item.deskripsi && <span className="block text-[0.7rem] text-jt-kabut">{item.deskripsi}</span>}
      </span>
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Laci menu ponsel                                                    */
/* ------------------------------------------------------------------ */

/**
 * Gerak masuk baris laci: memudar sambil turun sedikit, bergiliran dari atas
 * (jedanya di `style`). Saat menutup semua baris memudar bersamaan.
 */
const GERAK_BARIS = "transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none";

/**
 * Gerak tirai laci: dua kotak bertumpuk bergeser berlawanan (lihat LaciMenu).
 * Lama dan kurvanya ditulis di kelas yang sama untuk keduanya, supaya selalu
 * serempak.
 */
const GERAK_TIRAI = "transition-[translate] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none";
/** Kurva dan lama gerak akordeon laci (ms). */
const KURVA_AKORDEON = "cubic-bezier(0.32, 0.72, 0, 1)";
const LAMA_AKORDEON = 340;

const idIsiGrup = (label: string) => `laci-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

/**
 * Laci menu ponsel dan tablet (di bawah lg), terbuka TEPAT DI BAWAH navbar,
 * jadi tombol menu bergambar silang tetap terlihat dan dipakai untuk
 * menutupnya (1 Desember 2026; dulu laci menutupi navbar dan punya kepala
 * sendiri berlogo + tombol X). `atas` = tinggi navbar saat itu (h-20 di
 * puncak halaman, h-16 setelah digulir).
 *
 * Gerak: panel terbuka seperti tirai dari tepi navbar ke bawah, baris menunya
 * menyusul bergiliran; menutup dengan urutan terbalik yang lebih cepat. Di
 * ponsel panel selebar layar; mulai sm panel 24rem di kanan dengan latar
 * redup di kirinya (diklik = tutup). Sepuluh jenis bangunan tampil sebagai
 * ubin dua kolom.
 *
 * Semua gerak laci memakai transform dan opacity, yang dikerjakan compositor
 * (GPU), jadi tetap mulus walau main thread sedang sibuk (user, 8 Desember
 * 2026: animasi menu "kurang smooth ... kayak frame frame"). Dulu tirainya
 * clip-path dan akordeonnya menganimasikan tinggi (grid-template-rows 0fr ke
 * 1fr); keduanya digambar ulang di main thread tiap bingkai dan tersendat.
 *
 * - Tirai: kotak luar turun dari balik tepi navbar, isinya digeser balik
 *   sejauh yang sama, jadi isi diam di tempat dan hanya tepi bawah tirai yang
 *   bergerak (tampilannya sama dengan clip-path dulu). Latar redupnya tanpa
 *   blur: backdrop-filter selebar layar mahal digambar ulang tiap bingkai.
 * - Akordeon (FLIP, lihat `alihGrup`): isi grup langsung dipasang atau dilepas
 *   dari tata letak, lalu baris di bawahnya digerakkan dari letak lamanya ke
 *   letak baru dengan transform. Barisnya berlatar putih, jadi saat membuka
 *   mereka menutupi isi yang baru lalu menyingkapnya sambil turun; isi yang
 *   menutup dilepas dari alur (absolute) dan memudar di bawah baris yang naik
 *   menutupinya. Garis pemisah milik baris di bawahnya (border-top), jadi ikut
 *   bergerak bersamanya.
 */
function LaciMenu({
  ref,
  buka,
  atas,
  pathname,
  onTutup,
}: {
  ref: Ref<HTMLDivElement>;
  buka: boolean;
  atas: "top-16" | "top-20";
  pathname: string;
  onTutup: () => void;
}) {
  const [grupBuka, setGrupBuka] = useState<string | null>(null);
  /** Grup yang sedang menutup: isinya tetap tampil, lepas dari alur, sampai selesai memudar. */
  const [grupTutup, setGrupTutup] = useState<string | null>(null);
  const [bukaTerakhir, setBukaTerakhir] = useState(buka);
  const daftarRef = useRef<HTMLUListElement>(null);
  const kurangiGerak = useKurangiGerak();

  // Setiap kali laci dibuka, semua grup mulai tertutup (pola "sesuaikan
  // state saat props berubah", tanpa efek).
  if (buka !== bukaTerakhir) {
    setBukaTerakhir(buka);
    if (buka) {
      setGrupBuka(null);
      setGrupTutup(null);
    }
  }

  const alihGrup = (label: string) => {
    const baru = grupBuka === label ? null : label;
    const lama = grupBuka !== null && grupBuka !== baru ? grupBuka : null;
    const daftar = daftarRef.current;
    if (kurangiGerak || !daftar || typeof daftar.animate !== "function") {
      setGrupBuka(baru);
      setGrupTutup(null);
      return;
    }
    // FIRST: letak tampak tiap baris sekarang, termasuk gerak yang belum selesai.
    const baris = [...daftar.children] as HTMLElement[];
    const atasAwal = baris.map((el) => el.getBoundingClientRect().top);
    // Gerak akordeon sebelumnya dihentikan (transisi CSS laci dibiarkan),
    // supaya letak barunya terukur tanpa transform.
    for (const a of daftar.getAnimations({ subtree: true })) {
      if (!(a instanceof CSSTransition) && !(a instanceof CSSAnimation)) a.cancel();
    }
    // Ubah sekarang juga (bukan di render berikutnya) supaya letak barunya bisa diukur.
    flushSync(() => {
      setGrupBuka(baru);
      setGrupTutup(lama);
    });
    // LAST, INVERT, PLAY: tiap baris mulai dari letak lamanya, meluncur ke letak baru.
    baris.forEach((el, i) => {
      const dy = atasAwal[i] - el.getBoundingClientRect().top;
      if (Math.abs(dy) < 0.5) return;
      el.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], {
        duration: LAMA_AKORDEON,
        easing: KURVA_AKORDEON,
      });
    });
    if (baru) {
      document
        .getElementById(idIsiGrup(baru))
        ?.animate([{ opacity: 0, transform: "translateY(-0.5rem)" }, { opacity: 1, transform: "none" }], {
          duration: 280,
          delay: 40,
          easing: "ease-out",
          fill: "backwards",
        });
    }
    if (lama) {
      document
        .getElementById(idIsiGrup(lama))
        ?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: "ease-in", fill: "forwards" })
        .finished.then(
          () => setGrupTutup((g) => (g === lama ? null : g)),
          () => undefined,
        );
    }
  };

  const jeda = (i: number) => ({ transitionDelay: buka ? `${120 + i * 45}ms` : "0ms" });
  const kelasBaris = (i: number) =>
    cn(
      "relative bg-white",
      i > 0 && "border-t border-jt-garis",
      i === MENU_PUBLIK.length - 1 && "border-b border-jt-garis",
      GERAK_BARIS,
      buka ? "opacity-100" : "-translate-y-1.5 opacity-0",
    );

  return (
    <div
      ref={ref}
      id="laci-menu"
      inert={!buka}
      className={cn(
        "fixed inset-x-0 bottom-0 z-56 overflow-hidden lg:hidden",
        atas,
        // Tampak seketika saat dibuka, tetapi baru tersembunyi setelah tirai
        // selesai menutup. Kalau transisi visibility juga berlaku saat
        // membuka, bingkai pertamanya masih tersembunyi; Chrome lalu menilai
        // semua gerak laci "tidak berefek" dan menolak menjalankannya di
        // compositor, jadi geraknya jatuh ke main thread dan tersendat
        // (terukur lewat jejak Chrome, 8 Desember 2026).
        buka ? "visible" : "invisible transition-[visibility] duration-300",
      )}
    >
      <div
        aria-hidden
        onClick={onTutup}
        className={cn(
          "absolute inset-0 bg-jt-malam/40 transition-opacity duration-300 motion-reduce:transition-none",
          buka ? "opacity-100" : "opacity-0",
        )}
      />

      <div
        className={cn(
          "absolute inset-y-0 right-0 w-full overflow-hidden bg-white sm:max-w-sm",
          GERAK_TIRAI,
          buka ? "translate-y-0 duration-420" : "-translate-y-full duration-300",
        )}
      >
        <div
          className={cn(
            "flex h-full flex-col",
            GERAK_TIRAI,
            buka ? "translate-y-0 duration-420" : "translate-y-full duration-300",
          )}
        >
          <nav aria-label="Menu navigasi" className="jt-gulir flex-1 overflow-y-auto overscroll-contain px-5 pb-6 pt-2">
            <ul ref={daftarRef}>
              {MENU_PUBLIK.map((grup, i) => {
                const halamanIni = grup.href
                  ? pathname === grup.href
                  : pathname !== TAUTAN_BERANDA &&
                    (grup.bagian ?? []).some((b) => b.item.some((it) => !it.eksternal && jalur(it.href) === pathname));

                if (grup.href) {
                  return (
                    <li key={grup.label} style={jeda(i)} className={kelasBaris(i)}>
                      <Link
                        href={grup.href}
                        onClick={(e) => {
                          klikTautanHalamanSama(e);
                          onTutup();
                        }}
                        aria-current={halamanIni ? "page" : undefined}
                        className={cn(
                          "group flex items-center justify-between gap-3 py-4 text-[1.05rem] font-bold transition-colors hover:text-jt-kobalt",
                          halamanIni ? "text-jt-kobalt" : "text-jt-tinta",
                        )}
                      >
                        {grup.label}
                        {halamanIni ? (
                          <span aria-hidden className="mr-3 size-2 rounded-full bg-jt-kobalt" />
                        ) : (
                          <ChevronRight
                            className="mr-1.5 size-5 text-jt-kabut/70 transition-transform group-hover:translate-x-0.5"
                            aria-hidden
                          />
                        )}
                      </Link>
                    </li>
                  );
                }

                const terbuka = grupBuka === grup.label;
                const menutup = !terbuka && grupTutup === grup.label;
                const idIsi = idIsiGrup(grup.label);
                return (
                  <li key={grup.label} style={jeda(i)} className={kelasBaris(i)}>
                    <button
                      type="button"
                      aria-expanded={terbuka}
                      aria-controls={idIsi}
                      onClick={() => alihGrup(grup.label)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 py-4 text-left text-[1.05rem] font-bold transition-colors hover:text-jt-kobalt",
                        terbuka || halamanIni ? "text-jt-kobalt" : "text-jt-tinta",
                      )}
                    >
                      {grup.label}
                      <span
                        aria-hidden
                        className={cn(
                          "grid size-8 shrink-0 place-items-center rounded-full transition-[background-color,color,rotate] duration-300 motion-reduce:transition-none",
                          terbuka ? "rotate-180 bg-jt-embun text-jt-kobalt" : "bg-jt-salju text-jt-kabut",
                        )}
                      >
                        <ChevronDown className="size-4.5" />
                      </span>
                    </button>

                    {/* Tertutup: tidak dipasang di tata letak (hidden). Sedang
                        menutup: masih tampil tetapi lepas dari alur, tepat di
                        bawah tombolnya, sambil memudar (lihat alihGrup). */}
                    <div
                      id={idIsi}
                      hidden={!terbuka && !menutup}
                      inert={!terbuka}
                      className={cn(menutup && "pointer-events-none absolute inset-x-0 top-full")}
                    >
                      <div className="space-y-4 pb-5">
                        {grup.bagian?.map((b, j) => (
                          <div key={b.judul ?? j}>
                            {b.judul && (
                              <p className="px-1 pb-2 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-jt-kabut">
                                {b.judul}
                              </p>
                            )}
                            {b.item.every((it) => it.gambar) ? (
                              <ul className="grid grid-cols-2 gap-2">
                                {b.item.map((item) => (
                                  <li key={item.label}>
                                    <UbinMenu item={item} onPilih={onTutup} />
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <ul className="-mx-2.5 space-y-0.5">
                                {b.item.map((item) => (
                                  <li key={item.label}>
                                    <TautanMenu
                                      item={item}
                                      aktif={!item.eksternal && item.href === pathname}
                                      onPilih={onTutup}
                                    />
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Tombol "Masuk petugas" dihapus bersama tombol Masuk navbar; menu
              Layanan > Penilaian IKSI di atas tetap mengarah ke halaman /iksi. */}
          <div
            style={jeda(MENU_PUBLIK.length)}
            className={cn(
              "border-t border-jt-garis p-4 pb-[max(1rem,env(safe-area-inset-bottom))]",
              GERAK_BARIS,
              buka ? "opacity-100" : "translate-y-1.5 opacity-0",
            )}
          >
            <a
              href={TAUTAN_MATUR}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-jt-wa px-5 py-3 font-semibold text-white transition-colors hover:bg-jt-wa-tua"
            >
              <FaWhatsapp className="size-5" aria-hidden />
              Chat MATUR
              <span className="sr-only"> (membuka WhatsApp di tab baru)</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
