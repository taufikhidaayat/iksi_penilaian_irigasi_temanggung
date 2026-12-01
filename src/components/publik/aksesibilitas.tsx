"use client";

import dynamic from "next/dynamic";
import {
  type PointerEvent as PointerEventReact,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { cn } from "@/lib/utils";

import { IkonAksesibilitas } from "./ikon-aksesibilitas";
import { PanduanBaca } from "./panduan-baca";
import { type PosisiPreset, type PosisiTombol, ubahPosisi, useSimpananAksesibilitas } from "./aksesibilitas-store";
import { suaraDidukung, useTerapkanAksesibilitas } from "./aksesibilitas-terapkan";

/**
 * Sidebar (±700 baris, puluhan ikon) baru diunduh saat pertama dibuka, tidak
 * ikut dimuat di setiap halaman; diunduh lebih awal begitu tombolnya disorot
 * atau difokus (`pemanasan`), jadi biasanya sudah siap saat diklik.
 */
const muatSidebar = () => import("./aksesibilitas-sidebar");
const SidebarAksesibilitas = dynamic(() => muatSidebar().then((m) => m.SidebarAksesibilitas), { ssr: false });
const pemanasan = () => void muatSidebar();

/** Diameter tombol, px. */
const UKURAN = 56;
/** Jarak tombol ke tepi kiri/kanan layar setelah menempel. */
const TEPI = 20;
const BAWAH_MIN = 20;
/** Tombol tidak boleh naik menutupi navbar. */
const ATAS_MIN = 96;
/** Sisi kanan bawah sudah berisi tombol WhatsApp dan "kembali ke atas". */
const BAWAH_MIN_KANAN = 156;
/** Geser kurang dari ini dianggap klik biasa. */
const AMBANG_GESER = 6;

/* Ukuran layar lewat useSyncExternalStore. Snapshot berupa string supaya
   nilainya stabil di antara pembacaan; di server kosong. Lebar memakai
   clientWidth, bukan innerWidth: innerWidth ikut menghitung scrollbar, jadi
   tombol di sisi kanan akan terlalu mepet ke scrollbar. */
function langgananUkuran(cb: () => void) {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
}

function useUkuranLayar(): { lebar: number; tinggi: number } | null {
  const s = useSyncExternalStore(
    langgananUkuran,
    () => `${document.documentElement.clientWidth}x${window.innerHeight}`,
    () => "",
  );
  if (!s) return null;
  const [lebar, tinggi] = s.split("x").map(Number);
  return { lebar, tinggi };
}

const tanpaLangganan = () => () => {};

/** Jaga tombol tetap di dalam layar dan tidak menimpa tumpukan tombol di kanan bawah. */
function rapikanBawah(posisi: PosisiTombol, tinggiLayar: number): number {
  const min = posisi.sisi === "kanan" ? BAWAH_MIN_KANAN : BAWAH_MIN;
  const maks = Math.max(min, tinggiLayar - ATAS_MIN - UKURAN);
  return Math.min(Math.max(posisi.bawah, min), maks);
}

/**
 * Tombol Aksesibilitas yang mengambang dan bisa digeser, pembuka sidebar
 * Aksesibilitas (juga lewat pintasan Alt + A).
 *
 * Saat dilepas setelah digeser, tombol menempel ke tepi kiri atau kanan yang
 * terdekat dan posisinya diingat. Label "Aksesibilitas" melebar saat tombol
 * disorot atau difokus keyboard, ke arah tengah layar. Sidebar terbuka dari
 * sisi tempat tombol berada.
 */
export function AksesibilitasMelayang() {
  const { pref, posisi } = useSimpananAksesibilitas();
  const layar = useUkuranLayar();
  const suaraTersedia = useSyncExternalStore(tanpaLangganan, suaraDidukung, () => true);
  /**
   * Sisi tempat sidebar terbuka, atau null bila tertutup. Dikunci saat
   * dibuka: memilih posisi tombol di sisi lain dari dalam sidebar tidak
   * membuat sidebarnya ikut melompat ke seberang.
   */
  const [bukaDi, setBukaDi] = useState<PosisiTombol["sisi"] | null>(null);
  const [seret, setSeret] = useState<{ x: number; y: number } | null>(null);

  const awal = useRef<{ px: number; py: number; x: number; y: number; bergerak: boolean } | null>(null);
  const posisiSeret = useRef<{ x: number; y: number } | null>(null);
  const abaikanKlik = useRef(false);
  const tombolRef = useRef<HTMLButtonElement>(null);
  const sisiTerkini = useRef(posisi.sisi);

  useTerapkanAksesibilitas(pref);

  useEffect(() => {
    sisiTerkini.current = posisi.sisi;
  }, [posisi.sisi]);

  const tutup = useCallback(() => {
    setBukaDi(null);
    tombolRef.current?.focus();
  }, []);

  // Pintasan Alt + A membuka/menutup sidebar, kecuali saat sedang mengetik.
  useEffect(() => {
    const tombol = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.code !== "KeyA") return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable='true']")) return;
      e.preventDefault();
      setBukaDi((b) => (b ? null : sisiTerkini.current));
    };
    document.addEventListener("keydown", tombol);
    return () => document.removeEventListener("keydown", tombol);
  }, []);

  /* ---------------------------- posisi tampil ---------------------------- */
  const bawah = layar ? rapikanBawah(posisi, layar.tinggi) : posisi.bawah;
  const kiri = seret ? seret.x : layar ? (posisi.sisi === "kiri" ? TEPI : layar.lebar - TEPI - UKURAN) : null;
  const atas = seret ? seret.y : layar ? layar.tinggi - bawah - UKURAN : null;
  // Selama digeser, label mengikuti sisi tempat tombol sedang berada.
  const sisi: PosisiTombol["sisi"] =
    seret && layar ? (seret.x + UKURAN / 2 < layar.lebar / 2 ? "kiri" : "kanan") : posisi.sisi;
  // Posisi siap pakai yang paling cocok dengan letak tombol sekarang.
  const posisiAktif: PosisiPreset = `${posisi.sisi}-${
    atas !== null && layar && atas + UKURAN / 2 < layar.tinggi / 2 ? "atas" : "bawah"
  }`;

  /* ------------------------------- geser ------------------------------- */
  const mulai = (e: PointerEventReact<HTMLButtonElement>) => {
    abaikanKlik.current = false;
    if (e.button !== 0 || !layar) return;
    const kotak = e.currentTarget.getBoundingClientRect();
    // Kotak tombol melebar ke kiri (label) saat di sisi kanan; yang dicatat
    // posisi lingkarannya.
    const x = sisi === "kanan" ? kotak.right - UKURAN : kotak.left;
    awal.current = { px: e.clientX, py: e.clientY, x, y: kotak.top, bergerak: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const gerak = (e: PointerEventReact<HTMLButtonElement>) => {
    const a = awal.current;
    if (!a || !layar) return;
    const dx = e.clientX - a.px;
    const dy = e.clientY - a.py;
    if (!a.bergerak && Math.hypot(dx, dy) < AMBANG_GESER) return;
    a.bergerak = true;
    const baru = {
      x: Math.min(Math.max(a.x + dx, 8), layar.lebar - UKURAN - 8),
      y: Math.min(Math.max(a.y + dy, ATAS_MIN), layar.tinggi - UKURAN - 8),
    };
    posisiSeret.current = baru;
    setSeret(baru);
  };

  const lepas = () => {
    const a = awal.current;
    awal.current = null;
    const akhir = posisiSeret.current;
    posisiSeret.current = null;
    if (!a?.bergerak || !akhir || !layar) return;
    // Klik yang menyusul pointerup ini bukan klik sungguhan.
    abaikanKlik.current = true;
    const sisiBaru = akhir.x + UKURAN / 2 < layar.lebar / 2 ? "kiri" : "kanan";
    const posisiBaru: PosisiTombol = { sisi: sisiBaru, bawah: layar.tinggi - akhir.y - UKURAN };
    ubahPosisi({ ...posisiBaru, bawah: rapikanBawah(posisiBaru, layar.tinggi) });
    setSeret(null);
  };

  return (
    <>
      <div
        className={cn(
          "fixed z-40 size-14",
          !seret && "transition-[left,top] duration-300 ease-out",
          // Sebelum ukuran layar terbaca (render server), pakai posisi bawaan.
          (kiri === null || atas === null) && "bottom-6 left-5",
        )}
        style={kiri === null || atas === null ? undefined : { left: kiri, top: atas }}
      >
        <button
          ref={tombolRef}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={bukaDi !== null}
          onPointerEnter={pemanasan}
          onFocus={pemanasan}
          onPointerDown={(e) => {
            pemanasan();
            mulai(e);
          }}
          onPointerMove={gerak}
          onPointerUp={lepas}
          onPointerCancel={lepas}
          onClick={() => {
            if (abaikanKlik.current) {
              abaikanKlik.current = false;
              return;
            }
            setBukaDi((b) => (b ? null : posisi.sisi));
          }}
          className={cn(
            "group absolute top-0 flex h-14 touch-none select-none items-center rounded-full bg-jt-kobalt text-white ring-4 ring-white/70 shadow-[0_14px_30px_-10px_rgba(30,80,230,0.7)] transition-colors hover:bg-jt-kobalt-tua",
            sisi === "kanan" ? "right-0 flex-row-reverse" : "left-0",
            seret ? "cursor-grabbing" : "cursor-pointer",
          )}
        >
          <span className="grid size-14 shrink-0 place-items-center">
            <IkonAksesibilitas className="size-7" />
          </span>
          <span
            className={cn(
              "max-w-0 overflow-hidden whitespace-nowrap text-sm font-semibold transition-all duration-300",
              !seret &&
                (sisi === "kanan"
                  ? "group-hover:max-w-40 group-hover:pl-5 group-focus-visible:max-w-40 group-focus-visible:pl-5"
                  : "group-hover:max-w-40 group-hover:pr-5 group-focus-visible:max-w-40 group-focus-visible:pr-5"),
            )}
          >
            Aksesibilitas
          </span>
          <span className="sr-only"> (tombol bisa digeser, pintasan Alt + A)</span>
        </button>
      </div>

      {bukaDi && (
        <SidebarAksesibilitas
          sisi={bukaDi}
          pref={pref}
          posisiAktif={posisiAktif}
          suaraTersedia={suaraTersedia}
          onTutup={tutup}
        />
      )}
      {pref.panduan && <PanduanBaca />}
    </>
  );
}
