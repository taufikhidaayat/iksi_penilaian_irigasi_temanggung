"use client";

import * as React from "react";

import { Loader2, Search, X } from "lucide-react";

import { cn } from "@/lib/utils";

export interface KotakCariProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type" | "size"> {
  value: string;
  onUbah: (nilai: string) => void;
  /** Hasil pencarian sedang diambil dari server: ikon kaca pembesar jadi pemutar. */
  menunggu?: boolean;
  /**
   * Tombol "/" di mana pun di halaman memindahkan kursor ke kotak ini, sama
   * seperti kotak cari di papan Penilaian. Pasang di SATU kotak per halaman.
   */
  pintasan?: boolean;
  /** "sm" untuk bilah penyaring (h-9, teks kecil), "md" untuk form biasa. */
  ukuran?: "sm" | "md";
  /** Kelas untuk pembungkusnya; lebar diatur dari sini. */
  className?: string;
}

/**
 * Kotak cari yang seragam di semua tabel: kaca pembesar di kiri, tombol
 * kosongkan di kanan, Esc untuk mengosongkan.
 *
 * Sebelumnya tiap tabel punya kotaknya sendiri dan hanya papan Penilaian yang
 * bisa dikosongkan sekali klik. Di tabel lain kata kunci harus dihapus huruf
 * demi huruf, dan tidak ada tanda apa pun selagi hasilnya diambil dari server.
 */
export function KotakCari({
  value,
  onUbah,
  menunggu = false,
  pintasan = false,
  ukuran = "sm",
  className,
  onKeyDown,
  ...props
}: KotakCariProps) {
  const dalamRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!pintasan) return;
    function saatTekan(e: KeyboardEvent) {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      // Dialog yang terbuka punya isiannya sendiri; jangan menarik kursor keluar.
      if (document.querySelector("dialog[open]")) return;
      e.preventDefault();
      dalamRef.current?.focus();
      dalamRef.current?.select();
    }
    window.addEventListener("keydown", saatTekan);
    return () => window.removeEventListener("keydown", saatTekan);
  }, [pintasan]);

  const kecil = ukuran === "sm";

  return (
    <div className={cn("relative min-w-0", className)}>
      {menunggu ? (
        <Loader2
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 animate-spin text-brand-500"
          aria-hidden
        />
      ) : (
        <Search
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden
        />
      )}
      <input
        ref={dalamRef}
        type="search"
        value={value}
        onChange={(e) => onUbah(e.target.value)}
        onKeyDown={(e) => {
          // Esc mengosongkan kotak yang berisi. Kotak yang sudah kosong
          // membiarkan Esc lewat, mis. untuk menutup dialog.
          if (e.key === "Escape" && value) {
            e.preventDefault();
            e.stopPropagation();
            onUbah("");
          }
          onKeyDown?.(e);
        }}
        autoComplete="off"
        spellCheck={false}
        aria-busy={menunggu || undefined}
        className={cn(
          "w-full rounded-lg border border-slate-300 bg-white pr-9 pl-9 text-slate-900 placeholder:text-slate-400 transition-colors",
          "focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none",
          "dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500",
          // Tombol silang bawaan peramban untuk type="search" disembunyikan;
          // tombol kosongkan di bawah yang dipakai, supaya sama di semua peramban.
          "[&::-webkit-search-cancel-button]:appearance-none",
          kecil ? "h-9 text-xs" : "h-10 text-sm",
        )}
        {...props}
      />
      {value ? (
        <button
          type="button"
          onClick={() => {
            onUbah("");
            dalamRef.current?.focus();
          }}
          aria-label="Kosongkan pencarian"
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      ) : pintasan ? (
        <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border border-slate-200 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:block dark:border-slate-700">
          /
        </kbd>
      ) : null}
    </div>
  );
}
