"use client";

import { type PointerEvent as PointerEventReact, type ReactNode, useEffect, useEffectEvent, useRef } from "react";

import { X } from "lucide-react";

import { cn } from "@/lib/utils";

import { useKurangiGerak } from "../gerak";

/** Gerakan sekecil ini (px) belum dianggap menyeret: masih ketukan. */
const MULUR = 6;
/** Dilepas setelah turun sejauh ini (px), atau sepertiga tinggi lembar bila lebih pendek: lembar menutup. */
const AMBANG_JARAK = 120;
const AMBANG_PORSI = 0.3;
/** Dilempar ke bawah secepat ini (px/ms) juga menutup, walau baru turun sedikit. */
const AMBANG_LAJU = 0.5;
const LAMA_TUTUP = 220;
const LAMA_KEMBALI = 280;

interface Sampel {
  t: number;
  y: number;
}

/** Laju akhir seretan (px/ms, positif = ke bawah) dari sampel 100 ms terakhir. */
function lajuAkhir(sampel: Sampel[]): number {
  const akhir = sampel.at(-1);
  if (!akhir) return 0;
  const awal = sampel.find((s) => akhir.t - s.t <= 100) ?? akhir;
  return akhir.t > awal.t ? (akhir.y - awal.y) / (akhir.t - awal.t) : 0;
}

function catatSampel(sampel: Sampel[], t: number, y: number) {
  sampel.push({ t, y });
  if (sampel.length > 8) sampel.shift();
}

/**
 * Lembar bawah peta di ponsel dan tablet (Pilih Layer, Rincian) yang bisa
 * diseret ke bawah untuk menutupnya, selain lewat tombol silang (user, 8
 * Desember 2026: "gabisa diseret kebawah gitu yaa? hanya bisa disilang aja?").
 *
 * - Kepala lembar (garis pegangan dan judul) bisa diseret kapan saja.
 * - Isi lembar ikut menyeret bila sudah di puncak gulirannya dan jari turun;
 *   selain itu isinya digulir seperti biasa.
 * - Dilepas setelah turun cukup jauh, atau dilempar cepat ke bawah: lembar
 *   meluncur turun lalu tertutup. Kalau tidak, ia kembali ke tempatnya.
 *
 * Selama diseret, posisinya diubah langsung lewat properti `translate`
 * (tanpa render React per gerakan jari); animasi naik saat muncul memakai
 * `transform`, jadi keduanya tidak saling menimpa. Gerakan dikurangi atau
 * "Hentikan animasi": tanpa luncuran, lembar langsung tertutup.
 */
export function LembarBawah({
  id,
  label,
  judul,
  labelTutup,
  onTutup,
  className,
  kelasIsi,
  children,
}: {
  id?: string;
  /** Nama lembar untuk pembaca layar. */
  label: string;
  /** Judul kecil kapital di kepala lembar. */
  judul: string;
  labelTutup: string;
  onTutup: () => void;
  /** Letak dan tinggi maksimal lembar. */
  className?: string;
  kelasIsi?: string;
  children: ReactNode;
}) {
  const lembarRef = useRef<HTMLElement>(null);
  const kepalaRef = useRef<HTMLDivElement>(null);
  const isiRef = useRef<HTMLDivElement>(null);
  const seretKepala = useRef<{ y0: number; dy: number; aktif: boolean; sampel: Sampel[] } | null>(null);
  const kurangiGerak = useKurangiGerak();

  const geser = (dy: number) => {
    const el = lembarRef.current;
    if (!el || el.dataset.menutup) return;
    el.style.transition = "none";
    // Ke atas tidak ikut: tepi bawah lembar tetap menempel di bawah layar.
    el.style.translate = `0 ${Math.max(0, dy)}px`;
  };

  const kembalikan = () => {
    const el = lembarRef.current;
    if (!el || el.dataset.menutup) return;
    el.style.transition = kurangiGerak ? "none" : `translate ${LAMA_KEMBALI}ms cubic-bezier(0.2, 0.7, 0.2, 1)`;
    el.style.translate = "";
  };

  const tutup = () => {
    const el = lembarRef.current;
    if (!el || kurangiGerak) return onTutup();
    if (el.dataset.menutup) return;
    el.dataset.menutup = "1";
    el.style.transition = `translate ${LAMA_TUTUP}ms cubic-bezier(0.4, 0, 1, 1)`;
    el.style.translate = "0 calc(100% + 2rem)";
    let cadangan = 0;
    let selesai = false;
    const akhiri = () => {
      if (selesai) return;
      selesai = true;
      window.clearTimeout(cadangan);
      el.removeEventListener("transitionend", akhirTransisi);
      // Lembar sudah dilepas lebih dulu oleh hal lain: jangan menutup apa pun lagi.
      if (!el.isConnected) return;
      onTutup();
      // Lembar yang masih terpasang setelah ditutup kembali ke tempatnya.
      requestAnimationFrame(() => {
        delete el.dataset.menutup;
        el.style.transition = "";
        el.style.translate = "";
      });
    };
    const akhirTransisi = (e: TransitionEvent) => {
      if (e.target === el && e.propertyName === "translate") akhiri();
    };
    el.addEventListener("transitionend", akhirTransisi);
    cadangan = window.setTimeout(akhiri, LAMA_TUTUP + 120);
  };

  const lepas = (dy: number, laju: number) => {
    const el = lembarRef.current;
    if (!el) return;
    const ambang = Math.min(AMBANG_JARAK, el.offsetHeight * AMBANG_PORSI);
    if (dy > ambang || (laju > AMBANG_LAJU && dy > MULUR * 2)) tutup();
    else kembalikan();
  };

  /* Kepala lembar: pointer (sentuh, pena, tetikus). touch-action none, jadi
     sentuhan di sini tidak menggulir halaman atau menggeser peta. */
  const mulaiSeret = (e: PointerEventReact<HTMLDivElement>) => {
    if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest("button, a")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    seretKepala.current = { y0: e.clientY, dy: 0, aktif: false, sampel: [{ t: e.timeStamp, y: e.clientY }] };
  };
  const gerakSeret = (e: PointerEventReact<HTMLDivElement>) => {
    const s = seretKepala.current;
    if (!s) return;
    const dy = e.clientY - s.y0;
    catatSampel(s.sampel, e.timeStamp, e.clientY);
    if (!s.aktif && Math.abs(dy) < MULUR) return;
    s.aktif = true;
    s.dy = dy;
    geser(dy);
  };
  const akhiriSeret = () => {
    const s = seretKepala.current;
    seretKepala.current = null;
    if (s?.aktif) lepas(s.dy, lajuAkhir(s.sampel));
  };

  /* Gerak jari di kepala lembar selalu milik lembar, jadi touchmove-nya
     dicegah (pendengar tidak pasif). touch-action none saja menyaring gulirnya,
     tetapi seretan yang dilepas cepat tetap dicatat Chrome sebagai fling, dan
     ketukan berikutnya (mis. Pilih Layer yang muncul lagi) dianggap penghenti
     fling sehingga tidak menjadi klik. Terukur lewat jejak input Chrome, 8
     Desember 2026: tanpa ini ketukan pertama sesudah seret cepat sering
     hilang. */
  useEffect(() => {
    const kepala = kepalaRef.current;
    if (!kepala) return;
    const cegah = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
    };
    kepala.addEventListener("touchmove", cegah, { passive: false });
    return () => kepala.removeEventListener("touchmove", cegah);
  }, []);

  /* Isi lembar: sentuhan saja (tetikus memakai roda gulir). Pendengar
     touchmove harus tidak pasif supaya gulir dan pantulan bawaan bisa dicegah
     selama lembar diseret. */
  const seretIsi = useEffectEvent((dy: number) => geser(dy));
  const lepasIsi = useEffectEvent((dy: number, laju: number) => lepas(dy, laju));
  const batalIsi = useEffectEvent(() => kembalikan());
  useEffect(() => {
    const isi = isiRef.current;
    if (!isi) return;
    let awal: { x: number; y: number } | null = null;
    let mode: "tunggu" | "seret" | "gulir" = "tunggu";
    let dy = 0;
    let sampel: Sampel[] = [];

    const mulai = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        if (mode === "seret") batalIsi();
        awal = null;
        mode = "gulir";
        return;
      }
      const t = e.touches[0];
      awal = { x: t.clientX, y: t.clientY };
      mode = "tunggu";
      dy = 0;
      sampel = [{ t: e.timeStamp, y: t.clientY }];
    };
    const gerak = (e: TouchEvent) => {
      if (!awal || mode === "gulir") return;
      const t = e.touches[0];
      const dx = t.clientX - awal.x;
      const dyBaru = t.clientY - awal.y;
      if (mode === "tunggu") {
        // Isi yang sudah tergulir, jari yang naik, atau gulir yang sudah
        // berjalan: biarkan isi digulir seperti biasa.
        if (isi.scrollTop > 0 || dyBaru < 0 || !e.cancelable) {
          mode = "gulir";
          return;
        }
        // Di puncak isi dan jari turun: isi tidak bisa digulir ke arah ini,
        // jadi gerakannya milik lembar.
        e.preventDefault();
        if (Math.abs(dx) >= MULUR && Math.abs(dx) > dyBaru) {
          mode = "gulir";
          return;
        }
        if (dyBaru < MULUR) return;
        mode = "seret";
      } else {
        e.preventDefault();
      }
      dy = dyBaru;
      catatSampel(sampel, e.timeStamp, t.clientY);
      seretIsi(dy);
    };
    const selesai = () => {
      if (mode === "seret") lepasIsi(dy, lajuAkhir(sampel));
      awal = null;
      mode = "tunggu";
    };
    const batal = () => {
      if (mode === "seret") batalIsi();
      awal = null;
      mode = "tunggu";
    };

    isi.addEventListener("touchstart", mulai, { passive: true });
    isi.addEventListener("touchmove", gerak, { passive: false });
    isi.addEventListener("touchend", selesai);
    isi.addEventListener("touchcancel", batal);
    return () => {
      isi.removeEventListener("touchstart", mulai);
      isi.removeEventListener("touchmove", gerak);
      isi.removeEventListener("touchend", selesai);
      isi.removeEventListener("touchcancel", batal);
    };
  }, []);

  return (
    <section
      ref={lembarRef}
      id={id}
      aria-label={label}
      className={cn(
        "jt-lembar-naik flex flex-col rounded-t-[1.75rem] bg-white shadow-[0_-24px_60px_-24px_rgba(10,31,92,0.5)]",
        className,
      )}
    >
      <div
        ref={kepalaRef}
        onPointerDown={mulaiSeret}
        onPointerMove={gerakSeret}
        onPointerUp={akhiriSeret}
        onPointerCancel={akhiriSeret}
        className="relative flex cursor-grab touch-none select-none items-center justify-between px-5 pb-1 pt-4 active:cursor-grabbing"
      >
        <span aria-hidden className="absolute left-1/2 top-2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-jt-garis" />
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-jt-kabut">{judul}</p>
        <button
          type="button"
          onClick={tutup}
          aria-label={labelTutup}
          className="grid size-9 shrink-0 place-items-center rounded-full text-jt-kabut transition-colors hover:text-jt-tinta"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div
        ref={isiRef}
        className={cn(
          "jt-gulir relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]",
          kelasIsi,
        )}
      >
        {children}
      </div>
    </section>
  );
}
