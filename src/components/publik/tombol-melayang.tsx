"use client";

import { ChevronUp } from "lucide-react";
import { useEffect, useRef } from "react";
import { FaWhatsapp } from "react-icons/fa6";

import { TAUTAN_MATUR } from "@/lib/publik/tautan";
import { cn } from "@/lib/utils";

import { useGulirMelewati, useKurangiGerak } from "./gerak";

/** Jari-jari cincin pada viewBox 48 (selebar tombol), garisnya 3 tebalnya. */
const JARI_CINCIN = 22.5;

/**
 * Tombol mengambang di pojok kanan bawah: kembali ke atas dan WhatsApp MATUR.
 *
 * Bingkai tombol "Kembali ke atas" sekaligus menunjukkan seberapa jauh
 * halaman sudah digulir: cincin biru terisi searah jarum jam dari atas, dan
 * penuh begitu sampai di ujung halaman (permintaan user 9 Desember 2026).
 * Scrollbar bawaan ponsel tetap dibiarkan.
 */
export function TombolMelayang() {
  const tampilKeAtas = useGulirMelewati(700);
  const kurangiGerak = useKurangiGerak();
  const cincin = useCincinGulir();

  return (
    <div className="fixed bottom-5 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: kurangiGerak ? "auto" : "smooth" })}
        aria-label="Kembali ke atas"
        aria-hidden={!tampilKeAtas}
        tabIndex={tampilKeAtas ? 0 : -1}
        className={cn(
          "relative grid size-12 place-items-center rounded-full bg-white text-jt-malam shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:text-jt-kobalt",
          tampilKeAtas ? "opacity-100" : "pointer-events-none translate-y-3 opacity-0",
        )}
      >
        {/* Diputar -90 derajat supaya cincin mulai terisi dari atas. */}
        <svg
          viewBox="0 0 48 48"
          aria-hidden
          className="pointer-events-none absolute inset-0 size-full -rotate-90"
        >
          <circle
            cx="24"
            cy="24"
            r={JARI_CINCIN}
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            className="text-jt-garis"
          />
          <circle
            ref={cincin}
            cx="24"
            cy="24"
            r={JARI_CINCIN}
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray="100"
            strokeDashoffset="100"
            className="text-jt-kobalt"
          />
        </svg>
        <ChevronUp className="relative size-5" aria-hidden />
      </button>

      {/* Label "Chat MATUR" melebar saat disorot; tetap terbaca pembaca layar
          karena hanya lebarnya yang diciutkan. */}
      <a
        href={TAUTAN_MATUR}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex h-14 items-center rounded-full bg-jt-wa px-4 text-white shadow-[0_14px_30px_-10px_rgba(13,124,70,0.7)] transition-colors hover:bg-jt-wa-tua"
      >
        <FaWhatsapp className="size-6 shrink-0" aria-hidden />
        <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm font-semibold transition-all duration-300 group-hover:ml-2 group-hover:max-w-40 group-focus-visible:ml-2 group-focus-visible:max-w-40">
          Chat MATUR
        </span>
        <span className="sr-only"> (WhatsApp, membuka tab baru)</span>
      </a>
    </div>
  );
}

/**
 * Menulis kemajuan gulir halaman (0 sampai 100) ke stroke-dashoffset cincin,
 * paling banyak sekali per bingkai. Sengaja tidak lewat state React supaya
 * tombol tidak digambar ulang pada setiap piksel gulir. Panjang halaman yang
 * berubah (gambar selesai dimuat, bagian yang dibuka-tutup, bilah alamat
 * ponsel yang muncul dan hilang) ikut terhitung lewat ResizeObserver dan
 * peristiwa resize.
 */
function useCincinGulir() {
  const cincin = useRef<SVGCircleElement>(null);

  useEffect(() => {
    let bingkai = 0;
    const gambar = () => {
      bingkai = 0;
      const jarak = document.documentElement.scrollHeight - window.innerHeight;
      const porsi = jarak > 0 ? Math.min(1, Math.max(0, window.scrollY / jarak)) : 0;
      if (cincin.current) cincin.current.style.strokeDashoffset = String(100 - porsi * 100);
    };
    const jadwalkan = () => {
      if (!bingkai) bingkai = requestAnimationFrame(gambar);
    };

    gambar();
    window.addEventListener("scroll", jadwalkan, { passive: true });
    window.addEventListener("resize", jadwalkan);
    const pengamat = new ResizeObserver(jadwalkan);
    pengamat.observe(document.body);
    return () => {
      cancelAnimationFrame(bingkai);
      window.removeEventListener("scroll", jadwalkan);
      window.removeEventListener("resize", jadwalkan);
      pengamat.disconnect();
    };
  }, []);

  return cincin;
}
