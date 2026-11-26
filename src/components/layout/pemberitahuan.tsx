"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";

import {
  BadgeCheck,
  Bell,
  CheckCircle2,
  ChevronRight,
  RotateCcw,
  Send,
  type LucideIcon,
} from "lucide-react";

import { useToast } from "@/components/ui/toast";
import {
  type DataPemberitahuan,
  type ItemPemberitahuan,
  type RingkasanPeran,
  diajukanUlang,
  kejadianBaru,
  ringkasUntuk,
  waktuKejadian,
  waktuRelatif,
} from "@/lib/pemberitahuan";
import { RUTE_DASBOR } from "@/lib/nav";
import type { StatusPenilaian } from "@/lib/supabase/types";
import { cn, formatAngka } from "@/lib/utils";

/*
 * Pemberitahuan untuk Administrator (pengajuan yang menunggu verifikasi) dan
 * petugas UPT (penilaian yang dikembalikan atau disetujui).
 *
 * Datanya pertama kali dikirim layout bersama halaman, jadi lonceng dan angka
 * di menu sudah benar sejak tampilan pertama tanpa berkedip. Sesudahnya
 * browser menarik ulang `/api/pemberitahuan`:
 *   - tiap menit,
 *   - saat tab kembali dibuka atau jendela kembali difokus,
 *   - saat pindah halaman (paling sering tiap 5 detik),
 *   - seketika setelah aksi yang mengubah status (`segarkanPemberitahuan()`).
 *
 * Tarikan sendiri ini perlu karena layout tidak dirender ulang saat berpindah
 * menu, dan cache halaman (`staleTimes.dynamic: 30`) bisa menahan data lama.
 */

const ALAMAT = "/api/pemberitahuan";
const SELANG = 60_000;
const JEDA_MINIMAL = 5_000;
const PERISTIWA = "siksi:pemberitahuan";

/**
 * Halaman yang angkanya dirender server dan harus ikut berubah begitu ada
 * pengajuan masuk atau keputusan verifikasi: kartu dan bilah status di
 * Dashboard, grup di papan Penilaian. Form penilaian sengaja tidak termasuk:
 * menyegarkannya menarik ulang ribuan baris nilai (gotcha 29).
 */
const HALAMAN_BERANGKA = new Set(["/", "/penilaian"]);

/** Minta data pemberitahuan ditarik ulang sekarang, mis. setelah mengajukan. */
export function segarkanPemberitahuan() {
  window.dispatchEvent(new Event(PERISTIWA));
}

/* ------------------------------------------------------------------ */
/* Jam bersama untuk tulisan "x menit lalu"                            */
/*                                                                     */
/* Dibaca lewat useSyncExternalStore: saat hidrasi dipakai jam server   */
/* tempat data diambil (sama persis dengan hasil render server), lalu   */
/* jam browser yang berdetak tiap 30 detik.                             */
/* ------------------------------------------------------------------ */

let jamKini = 0;
let pewaktuJam: ReturnType<typeof setInterval> | null = null;
const pendengarJam = new Set<() => void>();

function langgananJam(cb: () => void) {
  pendengarJam.add(cb);
  if (pewaktuJam === null) {
    pewaktuJam = setInterval(() => {
      jamKini = Date.now();
      for (const f of pendengarJam) f();
    }, 30_000);
  }
  return () => {
    pendengarJam.delete(cb);
    if (pendengarJam.size === 0 && pewaktuJam !== null) {
      clearInterval(pewaktuJam);
      pewaktuJam = null;
    }
  };
}

function bacaJam() {
  if (jamKini === 0) jamKini = Date.now();
  return jamKini;
}

/* ------------------------------------------------------------------ */
/* Kapan lonceng terakhir dibuka (localStorage, per akun)              */
/* ------------------------------------------------------------------ */

const pendengarDilihat = new Set<() => void>();

function langgananDilihat(cb: () => void) {
  pendengarDilihat.add(cb);
  // Tab lain yang membuka lonceng ikut memadamkan penanda "Baru" di sini.
  window.addEventListener("storage", cb);
  return () => {
    pendengarDilihat.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function bacaDilihat(kunci: string): number | null {
  try {
    const t = Number(localStorage.getItem(kunci));
    return Number.isFinite(t) && t > 0 ? t : null;
  } catch {
    return null;
  }
}

/**
 * Item yang terjadi sesudah lonceng terakhir dibuka.
 * `undefined` = belum terbaca (render server): jangan tandai apa pun.
 * `null` = lonceng belum pernah dibuka: semuanya baru.
 */
export function itemBaru(item: ItemPemberitahuan, dilihatPada: number | null | undefined): boolean {
  if (dilihatPada === undefined) return false;
  if (dilihatPada === null) return true;
  return (Date.parse(waktuKejadian(item) ?? "") || 0) > dilihatPada;
}

/* ------------------------------------------------------------------ */
/* Konteks                                                             */
/* ------------------------------------------------------------------ */

interface NilaiPemberitahuan {
  isAdmin: boolean;
  /** null bila belum pernah berhasil dimuat. */
  data: DataPemberitahuan | null;
  ringkas: RingkasanPeran | null;
  /** Acuan tulisan "x menit lalu", dalam milidetik. */
  sekarang: number;
  dilihatPada: number | null | undefined;
  /** Catat bahwa pemberitahuan sampai data terakhir sudah dilihat. */
  tandaiDilihat: () => void;
}

const Konteks = createContext<NilaiPemberitahuan | null>(null);

export function usePemberitahuan(): NilaiPemberitahuan {
  const k = useContext(Konteks);
  if (!k) throw new Error("usePemberitahuan harus dipakai di dalam <PenyediaPemberitahuan>.");
  return k;
}

export function PenyediaPemberitahuan({
  awal,
  isAdmin,
  idPengguna,
  children,
}: {
  /** Data dari layout; null bila gagal dimuat, dan browser akan mencoba sendiri. */
  awal: DataPemberitahuan | null;
  isAdmin: boolean;
  idPengguna: string;
  children: React.ReactNode;
}) {
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const [ditarik, setDitarik] = useState<DataPemberitahuan | null>(null);

  // Mana yang lebih segar: kiriman layout (dirender ulang setelah aksi yang
  // memanggil revalidatePath) atau tarikan browser sendiri.
  const data = useMemo(() => {
    if (!awal) return ditarik;
    if (!ditarik) return awal;
    return Date.parse(ditarik.diambilPada) > Date.parse(awal.diambilPada) ? ditarik : awal;
  }, [awal, ditarik]);

  const ringkas = useMemo(() => (data ? ringkasUntuk(isAdmin, data) : null), [data, isAdmin]);

  const msAwal = awal ? Date.parse(awal.diambilPada) : 0;
  const sekarang = useSyncExternalStore(langgananJam, bacaJam, () => msAwal);

  const kunciDilihat = `siksi-pemberitahuan-dilihat:${idPengguna}`;
  const bacaDilihatIni = useCallback(() => bacaDilihat(kunciDilihat), [kunciDilihat]);
  const dilihatPada = useSyncExternalStore<number | null | undefined>(
    langgananDilihat,
    bacaDilihatIni,
    () => undefined,
  );

  const tandaiDilihat = useCallback(() => {
    if (!data) return;
    // Jam server, bukan jam browser: waktu kejadian juga dicatat server,
    // jadi selisih jam komputer petugas tidak membuat penanda "Baru" meleset.
    try {
      localStorage.setItem(kunciDilihat, String(Date.parse(data.diambilPada)));
    } catch {
      /* mode privat: penanda "Baru" cukup bertahan selama halaman terbuka */
    }
    for (const f of pendengarDilihat) f();
  }, [data, kunciDilihat]);

  /* ------------------------------------------------- toast kejadian baru */

  const umumkan = useCallback(
    (daftar: ItemPemberitahuan[]) => {
      if (daftar.length === 0) return;

      if (isAdmin) {
        const [a, b] = daftar;
        if (daftar.length === 1) {
          toast.tampilkan({
            jenis: "info",
            judul: diajukanUlang(a) ? "Pengajuan ulang masuk" : "Pengajuan baru masuk",
            pesan: `${a.namaDi} dari ${a.namaUpt} menunggu verifikasi.`,
            tautan: { href: `/penilaian/${a.id}`, label: "Periksa sekarang" },
            durasi: 10_000,
          });
          return;
        }
        const nama =
          daftar.length === 2
            ? `${a.namaDi} dan ${b.namaDi}`
            : `${a.namaDi}, ${b.namaDi}, dan ${daftar.length - 2} lainnya`;
        toast.tampilkan({
          jenis: "info",
          judul: `${daftar.length} pengajuan baru masuk`,
          pesan: `${nama} menunggu verifikasi.`,
          tautan: { href: RUTE_DASBOR, label: "Lihat antrean" },
          durasi: 10_000,
        });
        return;
      }

      for (const i of daftar.slice(0, 3)) {
        const periode = `${i.triwulan} ${i.tahun}`;
        if (i.status === "revisi") {
          toast.tampilkan({
            jenis: "peringatan",
            judul: "Penilaian dikembalikan",
            pesan: `${i.namaDi} (${periode}) perlu diperbaiki, lalu diajukan lagi.`,
            tautan: { href: `/penilaian/${i.id}`, label: "Buka penilaian" },
            durasi: 10_000,
          });
        } else {
          toast.tampilkan({
            jenis: "sukses",
            judul: "Penilaian disetujui",
            pesan: `${i.namaDi} (${periode}) sudah masuk rekapitulasi.`,
            durasi: 8_000,
          });
        }
      }
    },
    [isAdmin, toast],
  );

  // Data pertama tidak diumumkan: isinya sudah tampil di lonceng dan dasbor.
  const diumumkan = useRef<DataPemberitahuan | null>(awal);
  useEffect(() => {
    const lama = diumumkan.current;
    if (!data || data === lama) return;
    diumumkan.current = data;
    if (!lama) return;

    const baru = kejadianBaru(isAdmin, lama, data);
    umumkan(baru);

    // Lonceng dan panel dasbor sudah memakai data ini, tetapi kartu angka dan
    // bilah status dirender server. Disegarkan supaya semuanya menyebut angka
    // yang sama. Penyegaran itu ikut membawa data layout yang sama dengan ini,
    // jadi tidak berulang.
    const angkaBerubah =
      lama.jumlah.diajukan !== data.jumlah.diajukan || lama.jumlah.revisi !== data.jumlah.revisi;
    if ((angkaBerubah || baru.length > 0) && HALAMAN_BERANGKA.has(pathname)) router.refresh();
  }, [data, isAdmin, umumkan, pathname, router]);

  /* ---------------------------------------------------- tarikan berkala */

  const tarikRef = useRef<((paksa: boolean) => void) | null>(null);
  const adaAwal = awal !== null;

  useEffect(() => {
    let pengendali: AbortController | null = null;
    // Data layout dihitung tarikan pertama, supaya pindah halaman pertama
    // kali tidak langsung menarik ulang data yang baru saja tiba.
    let terakhir = adaAwal ? Date.now() : 0;

    async function tarik(paksa: boolean) {
      const kini = Date.now();
      if (!paksa && kini - terakhir < JEDA_MINIMAL) return;
      terakhir = kini;

      pengendali?.abort();
      const p = new AbortController();
      pengendali = p;
      try {
        const res = await fetch(ALAMAT, {
          cache: "no-store",
          signal: p.signal,
          headers: { accept: "application/json" },
        });
        // Sesi habis: proxy mengalihkan ke halaman Masuk (HTML). Dibiarkan;
        // halaman berikutnya yang akan meminta masuk ulang.
        if (!res.ok || !(res.headers.get("content-type") ?? "").includes("application/json")) return;
        const baru = (await res.json()) as DataPemberitahuan;
        setDitarik((lama) =>
          lama && Date.parse(lama.diambilPada) >= Date.parse(baru.diambilPada) ? lama : baru,
        );
      } catch {
        /* jaringan putus atau tarikan dibatalkan: dicoba lagi di putaran berikutnya */
      }
    }

    tarikRef.current = (paksa) => void tarik(paksa);

    const berkala = setInterval(() => void tarik(false), SELANG);
    const saatTampak = () => {
      if (document.visibilityState === "visible") void tarik(false);
    };
    const saatDiminta = () => void tarik(true);
    document.addEventListener("visibilitychange", saatTampak);
    window.addEventListener("focus", saatTampak);
    window.addEventListener(PERISTIWA, saatDiminta);
    if (!adaAwal) void tarik(true);

    return () => {
      clearInterval(berkala);
      document.removeEventListener("visibilitychange", saatTampak);
      window.removeEventListener("focus", saatTampak);
      window.removeEventListener(PERISTIWA, saatDiminta);
      pengendali?.abort();
      tarikRef.current = null;
    };
  }, [adaAwal]);

  const pathTerakhir = useRef(pathname);
  useEffect(() => {
    if (pathTerakhir.current === pathname) return;
    pathTerakhir.current = pathname;
    tarikRef.current?.(false);
  }, [pathname]);

  /* -------------------------------------------- angka di judul tab peramban */

  const jumlah = ringkas?.jumlah ?? 0;
  useEffect(() => {
    const AWALAN = /^\(\d+\+?\) /;
    const atur = () => {
      const dasar = document.title.replace(AWALAN, "");
      const judul = jumlah > 0 ? `(${jumlah > 99 ? "99+" : jumlah}) ${dasar}` : dasar;
      if (document.title !== judul) document.title = judul;
    };
    atur();
    // Next menulis ulang <title> tiap pindah halaman; awalannya dipasang lagi.
    const pengamat = new MutationObserver(atur);
    pengamat.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => {
      pengamat.disconnect();
      document.title = document.title.replace(AWALAN, "");
    };
  }, [jumlah]);

  const nilai = useMemo<NilaiPemberitahuan>(
    () => ({ isAdmin, data, ringkas, sekarang, dilihatPada, tandaiDilihat }),
    [isAdmin, data, ringkas, sekarang, dilihatPada, tandaiDilihat],
  );

  return <Konteks.Provider value={nilai}>{children}</Konteks.Provider>;
}

/* ------------------------------------------------------------------ */
/* Lonceng                                                             */
/* ------------------------------------------------------------------ */

/** Teks lencana angka: 100 ke atas disingkat supaya bulatannya tetap kecil. */
export function teksJumlah(n: number): string {
  return n > 99 ? "99+" : String(n);
}

/**
 * Tombol lonceng dan panelnya.
 *
 * `sidebar`: di sidebar desktop; panelnya muncul di kanan sidebar.
 * `kepala`: di header layar sempit; panelnya turun di bawah header.
 *
 * Panel dititipkan ke <body> lewat portal: sidebar memakai overflow-hidden,
 * dan header layar sempit memakai backdrop-blur yang menjadikannya acuan
 * posisi `fixed` bagi isinya.
 */
export function TombolPemberitahuan({ letak }: { letak: "sidebar" | "kepala" }) {
  const { ringkas, dilihatPada, tandaiDilihat } = usePemberitahuan();
  const [buka, setBuka] = useState(false);
  const [posisi, setPosisi] = useState<React.CSSProperties>({});
  // Patokan "Baru" dibekukan saat lonceng dibuka, supaya penandanya tetap
  // terlihat selama panel terbuka walau saat itu juga dicatat sudah dilihat.
  const [patokanBaru, setPatokanBaru] = useState<number | null | undefined>(undefined);
  const tombolRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const idPanel = useId();

  const jumlah = ringkas?.jumlah ?? 0;
  const adaBaru = ringkas
    ? [...ringkas.tindakan, ...ringkas.kabar].some((i) => itemBaru(i, dilihatPada))
    : false;

  const hitungPosisi = useCallback(() => {
    const t = tombolRef.current;
    if (!t) return;
    const r = t.getBoundingClientRect();
    const lebar = Math.min(384, window.innerWidth - 16);
    const sidebar = letak === "sidebar" ? t.closest("aside") : null;
    if (sidebar) {
      const atas = Math.max(8, r.top);
      setPosisi({
        top: atas,
        left: sidebar.getBoundingClientRect().right + 8,
        width: lebar,
        maxHeight: window.innerHeight - atas - 16,
      });
    } else {
      const atas = r.bottom + 8;
      setPosisi({ top: atas, right: 8, width: lebar, maxHeight: window.innerHeight - atas - 16 });
    }
  }, [letak]);

  function alihkan() {
    if (buka) {
      setBuka(false);
      return;
    }
    hitungPosisi();
    setPatokanBaru(dilihatPada);
    tandaiDilihat();
    setBuka(true);
  }

  const tutup = useCallback(() => setBuka(false), []);

  useEffect(() => {
    if (!buka) return;
    panelRef.current?.focus({ preventScroll: true });

    const saatTekan = (e: PointerEvent) => {
      const sasaran = e.target as Node;
      if (panelRef.current?.contains(sasaran) || tombolRef.current?.contains(sasaran)) return;
      setBuka(false);
    };
    const saatTombol = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setBuka(false);
      tombolRef.current?.focus();
    };
    document.addEventListener("pointerdown", saatTekan);
    document.addEventListener("keydown", saatTombol);
    window.addEventListener("resize", hitungPosisi);
    return () => {
      document.removeEventListener("pointerdown", saatTekan);
      document.removeEventListener("keydown", saatTombol);
      window.removeEventListener("resize", hitungPosisi);
    };
  }, [buka, hitungPosisi]);

  const label =
    jumlah > 0
      ? `Pemberitahuan: ${jumlah} ${ringkas?.label}`
      : adaBaru
        ? "Pemberitahuan: ada kabar baru"
        : "Pemberitahuan";

  const diSidebar = letak === "sidebar";

  return (
    <>
      <button
        ref={tombolRef}
        type="button"
        onClick={alihkan}
        aria-label={label}
        title={label}
        aria-haspopup="dialog"
        aria-expanded={buka}
        aria-controls={buka ? idPanel : undefined}
        className={cn(
          "relative transition-colors",
          diSidebar
            ? "rounded-lg p-2 text-brand-200 hover:bg-white/10 hover:text-white"
            : "rounded-md p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
          buka && (diSidebar ? "bg-white/10 text-white" : "bg-slate-100 dark:bg-slate-800"),
        )}
      >
        <Bell className={diSidebar ? "h-4.5 w-4.5" : "h-5 w-5"} aria-hidden />
        {jumlah > 0 ? (
          <span
            aria-hidden
            className={cn(
              "absolute -top-0.5 -right-0.5 min-w-4.5 rounded-full bg-rose-500 px-1 text-center",
              "text-[10px] leading-4.5 font-semibold tabular-nums text-white ring-2",
              diSidebar ? "ring-brand-900" : "ring-white dark:ring-slate-900",
            )}
          >
            {teksJumlah(jumlah)}
          </span>
        ) : adaBaru ? (
          <span
            aria-hidden
            className={cn(
              "absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2",
              diSidebar ? "ring-brand-900" : "ring-white dark:ring-slate-900",
            )}
          />
        ) : null}
      </button>

      {buka
        ? createPortal(
            <PanelPemberitahuan
              id={idPanel}
              panelRef={panelRef}
              gaya={posisi}
              patokanBaru={patokanBaru}
              onTutup={tutup}
            />,
            document.body,
          )
        : null}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Panel                                                               */
/* ------------------------------------------------------------------ */

const GAYA_STATUS: Record<StatusPenilaian, { ikon: LucideIcon; latar: string }> = {
  diajukan: {
    ikon: Send,
    latar: "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300",
  },
  revisi: {
    ikon: RotateCcw,
    latar: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
  },
  disetujui: {
    ikon: BadgeCheck,
    latar: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
  draft: {
    ikon: Send,
    latar: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
  },
};

/** Kalimat kejadian satu item, mis. "Diajukan 5 menit lalu". */
export function teksKejadian(item: ItemPemberitahuan, sekarang: number): string {
  const kapan = waktuRelatif(waktuKejadian(item), sekarang);
  const apa =
    item.status === "diajukan"
      ? diajukanUlang(item)
        ? "Diajukan ulang"
        : "Diajukan"
      : item.status === "revisi"
        ? "Dikembalikan"
        : "Disetujui";
  return kapan ? `${apa} ${kapan}` : apa;
}

/** Batas item tindakan di panel. Sisanya di dasbor dan menu Penilaian. */
const BATAS_PANEL = 8;

function PanelPemberitahuan({
  id,
  panelRef,
  gaya,
  patokanBaru,
  onTutup,
}: {
  id: string;
  panelRef: React.RefObject<HTMLDivElement | null>;
  gaya: React.CSSProperties;
  patokanBaru: number | null | undefined;
  onTutup: () => void;
}) {
  const { isAdmin, data, ringkas, sekarang } = usePemberitahuan();

  const tindakan = ringkas?.tindakan.slice(0, BATAS_PANEL) ?? [];
  const kabar = ringkas?.kabar.slice(0, 5) ?? [];
  const jumlah = ringkas?.jumlah ?? 0;
  const sisa = Math.max(0, jumlah - tindakan.length);

  const subjudul = !data
    ? "Belum bisa dimuat. Dicoba lagi otomatis."
    : isAdmin
      ? jumlah > 0
        ? `${jumlah} penilaian menunggu verifikasi`
        : "Tidak ada yang menunggu verifikasi"
      : jumlah > 0
        ? `${jumlah} penilaian perlu direvisi`
        : "Tidak ada yang perlu diperbaiki";

  const baris = (item: ItemPemberitahuan) => (
    <BarisPemberitahuan
      key={`${item.id}-${item.status}`}
      item={item}
      sekarang={sekarang}
      baru={itemBaru(item, patokanBaru)}
      tampilkanUpt={isAdmin}
      onPilih={onTutup}
    />
  );

  return (
    <div
      ref={panelRef}
      id={id}
      role="dialog"
      aria-label="Pemberitahuan"
      tabIndex={-1}
      style={gaya}
      className={cn(
        "fixed z-60 flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl outline-none",
        "dark:border-slate-700 dark:bg-slate-900",
      )}
    >
      <div className="shrink-0 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Pemberitahuan</p>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subjudul}</p>
      </div>

      <div className="scroll-halus min-h-0 flex-1 overflow-y-auto">
        {data && tindakan.length === 0 && kabar.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-8 text-center">
            <CheckCircle2 className="h-8 w-8 text-emerald-500" aria-hidden />
            <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">
              {isAdmin ? "Semua pengajuan sudah diperiksa" : "Belum ada kabar baru"}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {isAdmin
                ? "Pengajuan dari petugas UPT akan muncul di sini begitu dikirim."
                : "Kabar penilaian yang dikembalikan atau disetujui Administrator akan muncul di sini."}
            </p>
          </div>
        ) : null}

        {tindakan.length > 0 ? (
          <section>
            <JudulBagian>{isAdmin ? "Menunggu verifikasi" : "Perlu direvisi"}</JudulBagian>
            <ul>{tindakan.map(baris)}</ul>
            {sisa > 0 ? (
              <p className="px-4 pb-2 text-xs text-slate-500 dark:text-slate-400">
                dan {sisa} pengajuan lainnya.
              </p>
            ) : null}
          </section>
        ) : null}

        {kabar.length > 0 ? (
          <section>
            <JudulBagian>Baru disetujui</JudulBagian>
            <ul>{kabar.map(baris)}</ul>
          </section>
        ) : null}

        {/* Keadaan di pihak lain, sebagai keterangan saja. */}
        {data && isAdmin && data.jumlah.revisi > 0 ? (
          <Catatan>{data.jumlah.revisi} penilaian dikembalikan dan masih menunggu perbaikan UPT.</Catatan>
        ) : null}
        {data && !isAdmin && data.jumlah.diajukan > 0 ? (
          <Catatan>{data.jumlah.diajukan} pengajuan Anda masih diperiksa Administrator.</Catatan>
        ) : null}
      </div>

      <div className="shrink-0 border-t border-slate-100 px-4 py-2.5 dark:border-slate-800">
        <Link
          href={RUTE_DASBOR}
          onClick={onTutup}
          className="inline-flex items-center gap-0.5 text-xs font-medium text-brand-700 hover:underline dark:text-brand-300"
        >
          {isAdmin ? "Lihat antrean verifikasi di Dashboard" : "Buka Dashboard"}
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>
    </div>
  );
}

function JudulBagian({ children }: { children: React.ReactNode }) {
  return (
    <p className="px-4 pt-3 pb-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
      {children}
    </p>
  );
}

function Catatan({ children }: { children: React.ReactNode }) {
  return (
    <p className="mx-4 my-3 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
      {children}
    </p>
  );
}

function BarisPemberitahuan({
  item,
  sekarang,
  baru,
  tampilkanUpt,
  onPilih,
}: {
  item: ItemPemberitahuan;
  sekarang: number;
  baru: boolean;
  tampilkanUpt: boolean;
  onPilih: () => void;
}) {
  const { ikon: Ikon, latar } = GAYA_STATUS[item.status];

  return (
    <li>
      <Link
        href={`/penilaian/${item.id}`}
        onClick={onPilih}
        className="flex gap-3 px-4 py-2.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
      >
        <span className={cn("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full", latar)}>
          <Ikon className="h-4 w-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
              {item.namaDi}
            </span>
            {baru ? (
              <span className="shrink-0 rounded-full bg-rose-50 px-1.5 text-[10px] font-semibold text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
                Baru
              </span>
            ) : null}
          </span>
          <span className="mt-0.5 block truncate text-xs text-slate-500 dark:text-slate-400">
            {tampilkanUpt ? `${item.namaUpt} · ` : ""}
            {item.triwulan} {item.tahun}
            {item.total !== null ? ` · IKSI ${formatAngka(item.total, 2)}` : ""}
          </span>
          <span className="mt-0.5 block text-[11px] text-slate-400" suppressHydrationWarning>
            {teksKejadian(item, sekarang)}
          </span>
        </span>
      </Link>
    </li>
  );
}
