"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import {
  BarChart3,
  Boxes,
  ClipboardCheck,
  FileDown,
  FileStack,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { FaUserGear } from "react-icons/fa6";

import { useKonfirmasi } from "@/components/ui/konfirmasi";
import { KUNCI_SIDEBAR, type ItemNav, type KunciIkon, aktif } from "@/lib/nav";
import { cn } from "@/lib/utils";

import { TombolPemberitahuan, teksJumlah, usePemberitahuan } from "./pemberitahuan";

/**
 * Pemetaan kunci ikon -> komponen. Harus di sisi klien: komponen lucide adalah
 * objek forwardRef yang tidak bisa dikirim menembus batas server/klien.
 */
const IKON: Record<KunciIkon, LucideIcon> = {
  dasbor: LayoutDashboard,
  penilaian: FileSpreadsheet,
  hasil: ClipboardCheck,
  rekap: BarChart3,
  ekspor: FileDown,
  daerahIrigasi: MapPin,
  aset: Boxes,
  asetDraf: FileStack,
  pengguna: Users,
};

interface ShellProps {
  menu: ItemNav[];
  nama: string;
  peran: string;
  namaUpt: string;
  /** Kode singkat UPT ("R1"…"R6") dipakai sebagai inisial avatar; null untuk admin. */
  kodeUpt: string | null;
  /** Admin memakai ikon khusus sebagai avatar, bukan inisial. */
  isAdmin: boolean;
  /** Keadaan sidebar dari cookie, dipakai sebagai nilai awal. */
  ciutAwal: boolean;
  onKeluar: () => Promise<void>;
  children: React.ReactNode;
}

export function Shell({
  menu,
  nama,
  peran,
  namaUpt,
  kodeUpt,
  isAdmin,
  ciutAwal,
  onKeluar,
  children,
}: ShellProps) {
  const pathname = usePathname();
  const konfirmasi = useKonfirmasi();
  const { ringkas: pemberitahuan } = usePemberitahuan();
  const [bukaMobile, setBukaMobile] = useState(false);
  const [ciut, setCiut] = useState(ciutAwal);
  const [sedangKeluar, setSedangKeluar] = useState(false);

  function ubahCiut() {
    const berikut = !ciut;
    setCiut(berikut);
    document.cookie = `${KUNCI_SIDEBAR}=${berikut ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`;
  }

  async function mintaKeluar() {
    const setuju = await konfirmasi({
      judul: "Keluar dari Penilaian IKSI?",
      pesan: `Anda akan keluar dari akun ${nama}. Perlu masuk lagi untuk melanjutkan.`,
      catatan: "Perubahan penilaian yang belum tersimpan akan hilang.",
      tombolYa: "Ya, keluar",
      tombolTidak: "Batal",
      nada: "peringatan",
    });
    if (!setuju) return;
    setSedangKeluar(true);
    await onKeluar();
  }

  // Akun bersifat per-posisi ("Petugas Regional I - Temanggung"), bukan nama
  // orang — jadi kata jabatan generiknya disembunyikan dari baris nama...
  const namaTampil = nama.replace(/^petugas\s+/i, "").trim() || nama;

  // ...dan inisial avatar memakai kode UPT ("R1"…"R6") yang tidak ambigu,
  // bukan huruf pertama "Petugas Regional" yang jadi "PR" untuk semua UPT.
  const inisial =
    kodeUpt ||
    namaTampil
      .split(/\s+/)
      .slice(0, 2)
      .map((k) => k[0]?.toUpperCase() ?? "")
      .join("");

  // `ringkas` = versi sidebar yang hanya ikon. Laci mobile selalu versi lebar,
  // jadi keadaannya dioper sebagai argumen, bukan dibaca dari state.
  const daftarMenu = (ringkas: boolean) => (
    <nav
      className={cn(
        "scroll-halus flex flex-1 flex-col gap-0.5 overflow-y-auto",
        ringkas ? "px-2" : "px-3",
      )}
    >
      {menu.map((item) => {
        const ini = aktif(pathname, item);
        const Ikon = IKON[item.ikon];
        // Angka di menu Penilaian = yang menunggu tindakan pengguna ini,
        // sama dengan angka di lonceng: admin menunggu verifikasi, UPT
        // perlu direvisi.
        const jumlah = item.ikon === "penilaian" ? (pemberitahuan?.jumlah ?? 0) : 0;
        const keterangan = jumlah > 0 ? `${item.label}: ${jumlah} ${pemberitahuan?.label}` : item.label;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setBukaMobile(false)}
            aria-current={ini ? "page" : undefined}
            aria-label={ringkas ? keterangan : undefined}
            title={ringkas || jumlah > 0 ? keterangan : undefined}
            className={cn(
              "relative flex items-center rounded-lg py-2.5 text-sm font-medium transition-colors",
              ringkas ? "justify-center px-2" : "gap-3 px-3",
              ini
                ? "bg-white text-brand-700 shadow-sm"
                : "text-brand-100 hover:bg-white/10 hover:text-white",
            )}
          >
            <Ikon className="h-4.5 w-4.5 shrink-0" aria-hidden />
            {/* Selalu satu baris. Label terpanjang ("Hasil Penilaian per D.I.")
                muat dengan ukuran huruf yang sama; elipsis hanya jaring
                pengaman bila huruf peramban diperbesar. */}
            {ringkas ? null : <span className="min-w-0 truncate">{item.label}</span>}
            {jumlah > 0 ? (
              ringkas ? (
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-0.5 right-0.5 min-w-4 rounded-full bg-rose-500 px-1 text-center",
                    "text-[10px] leading-4 font-semibold tabular-nums text-white ring-2",
                    ini ? "ring-white" : "ring-brand-900",
                  )}
                >
                  {teksJumlah(jumlah)}
                </span>
              ) : (
                <>
                  <span
                    aria-hidden
                    className="ml-auto rounded-full bg-rose-500 px-1.5 py-0.5 text-[11px] leading-none font-semibold tabular-nums text-white"
                  >
                    {teksJumlah(jumlah)}
                  </span>
                  <span className="sr-only">
                    {", "}
                    {jumlah} {pemberitahuan?.label}
                  </span>
                </>
              )
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  const isiSidebar = (ringkas: boolean) => (
    <>
      {/* Blok lambang tetap dirender dan tingginya yang disusutkan. Kalau
          dicopot begitu saja, seluruh menu melompat naik seketika sementara
          lebar sidebar masih bergerak. Isinya dipatok selebar sidebar penuh
          supaya tulisannya tidak membungkus ulang selagi animasi berjalan. */}
      <div
        className={cn(
          "shrink-0 overflow-hidden transition-[max-height,opacity] duration-200",
          ringkas ? "max-h-0 opacity-0" : "max-h-48 opacity-100",
        )}
      >
        <div className="flex w-64 flex-col items-center gap-2.5 px-6 pb-6 text-center">
          {/* Ukurannya ditulis sesuai yang tampil (tinggi 64 px), bukan ukuran
              asli berkas 320x487. next/image memilih berkas dari angka ini,
              jadi 320 berarti mengunduh versi 384-640 px untuk gambar yang
              tampil selebar 42 px, di setiap halaman. */}
          <Image
            src="/img/lambang-temanggung.png"
            alt="Lambang Kabupaten Temanggung"
            width={42}
            height={64}
            className="h-16 w-auto drop-shadow-sm"
          />
          <div>
            {/* Tanpa nama "SIKSI" (user, 2 Desember 2026: S-nya "Sistem", dobel
                dengan S di IKSI). Judul dan kepanjangannya sama dengan halaman masuk. */}
            <p className="text-sm font-semibold tracking-tight text-white">Penilaian IKSI</p>
            <p className="mt-0.5 text-[11px] leading-snug text-brand-300">
              Indeks Kinerja Sistem Irigasi
            </p>
            <p className="mt-1 text-[11px] text-brand-400">Kab. Temanggung</p>
          </div>
        </div>
      </div>

      <div
        className={cn(
          "mt-1 mb-4 h-px shrink-0 bg-linear-to-r from-transparent via-white/25 to-transparent",
          ringkas ? "mx-3" : "mx-6",
        )}
      />

      {daftarMenu(ringkas)}

      <div className={cn("mt-auto shrink-0 border-t border-white/10", ringkas ? "p-2" : "p-3")}>
        <div
          className={cn(
            "flex items-center rounded-lg py-2",
            ringkas ? "justify-center px-2" : "gap-3 px-2",
          )}
          title={ringkas ? `${namaTampil} · ${namaUpt}` : undefined}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-semibold text-white">
            {isAdmin ? <FaUserGear className="h-4 w-5" aria-hidden /> : inisial || "?"}
          </div>
          {ringkas ? null : (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{namaTampil}</p>
              <p className="truncate text-[11px] text-brand-300">{namaUpt}</p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => void mintaKeluar()}
          disabled={sedangKeluar}
          aria-label={ringkas ? "Keluar" : undefined}
          title={ringkas ? "Keluar" : undefined}
          className={cn(
            "mt-1 flex w-full items-center rounded-lg py-2 text-sm font-medium",
            "text-brand-100 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-60",
            ringkas ? "justify-center px-2" : "gap-3 px-3",
          )}
        >
          <LogOut className="h-4.5 w-4.5 shrink-0" aria-hidden />
          {ringkas ? null : sedangKeluar ? "Keluar…" : "Keluar"}
        </button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-dvh">
      {/* Sidebar desktop */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 hidden overflow-hidden bg-brand-900 transition-[width] duration-200 lg:block",
          ciut ? "w-16" : "w-64",
        )}
      >
        {/* Isi sidebar dipatok pada lebar tujuannya dan hanya kotak luarnya yang
            beranimasi. Kalau isinya ikut melar bersama animasi, menu menata
            ulang dirinya di setiap frame: pil menu aktif ikut memanjang dan
            labelnya membungkus, persis yang membuat gerakannya terasa patah. */}
        <div className={cn("flex h-full flex-col", ciut ? "w-16" : "w-64")}>
          {/* Lonceng di kiri dan tombol ciut di kanan. Saat diciutkan keduanya
              ditumpuk dan tombol ciut tetap teratas seperti biasa. Urutannya
              di DOM ikut ditukar (bukan sekadar CSS) supaya urutan Tab papan
              ketik sama dengan yang terlihat. */}
          <div
            className={cn(
              "flex shrink-0 px-3 pt-3 pb-1",
              ciut ? "flex-col items-center gap-1" : "items-center justify-between",
            )}
          >
            {ciut ? null : <TombolPemberitahuan letak="sidebar" />}
            <button
              type="button"
              onClick={ubahCiut}
              aria-label={ciut ? "Lebarkan menu" : "Ciutkan menu"}
              title={ciut ? "Lebarkan menu" : "Ciutkan menu"}
              aria-expanded={!ciut}
              className="rounded-lg p-2 text-brand-200 transition-colors hover:bg-white/10 hover:text-white"
            >
              {ciut ? (
                <PanelLeftOpen className="h-4.5 w-4.5" aria-hidden />
              ) : (
                <PanelLeftClose className="h-4.5 w-4.5" aria-hidden />
              )}
            </button>
            {ciut ? <TombolPemberitahuan letak="sidebar" /> : null}
          </div>
          {isiSidebar(ciut)}
        </div>
      </aside>

      {/* Sidebar mobile */}
      {bukaMobile ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-slate-900/60"
            onClick={() => setBukaMobile(false)}
            aria-label="Tutup menu"
          />
          <aside className="relative flex h-full w-64 flex-col bg-brand-900 pt-6">
            <button
              onClick={() => setBukaMobile(false)}
              className="absolute top-4 right-3 rounded-md p-1.5 text-brand-200 hover:bg-white/10"
              aria-label="Tutup menu"
            >
              <X className="h-5 w-5" />
            </button>
            {isiSidebar(false)}
          </aside>
        </div>
      ) : null}

      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col transition-[padding] duration-200",
          ciut ? "lg:pl-16" : "lg:pl-64",
        )}
      >
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-900/85">
          <button
            onClick={() => setBukaMobile(true)}
            className="rounded-md p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Buka menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-semibold text-brand-700">Penilaian IKSI</span>
          <div className="ml-auto flex items-center gap-1.5">
            <TombolPemberitahuan letak="kepala" />
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
              {peran}
            </span>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
