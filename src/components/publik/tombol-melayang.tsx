"use client";

import { ChevronUp } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";

import { TAUTAN_MATUR } from "@/lib/publik/tautan";
import { cn } from "@/lib/utils";

import { useGulirMelewati, useKurangiGerak } from "./gerak";

/** Tombol mengambang di pojok kanan bawah: kembali ke atas dan WhatsApp MATUR. */
export function TombolMelayang() {
  const tampilKeAtas = useGulirMelewati(700);
  const kurangiGerak = useKurangiGerak();

  return (
    <div className="fixed bottom-5 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: kurangiGerak ? "auto" : "smooth" })}
        aria-label="Kembali ke atas"
        aria-hidden={!tampilKeAtas}
        tabIndex={tampilKeAtas ? 0 : -1}
        className={cn(
          "grid size-12 place-items-center rounded-full bg-white text-jt-malam shadow-lg ring-1 ring-jt-garis transition-all duration-300 hover:-translate-y-0.5 hover:text-jt-kobalt",
          tampilKeAtas ? "opacity-100" : "pointer-events-none translate-y-3 opacity-0",
        )}
      >
        <ChevronUp className="size-5" aria-hidden />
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
