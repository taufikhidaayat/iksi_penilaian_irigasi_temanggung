"use client";

import Image from "next/image";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { X } from "lucide-react";

import type { FotoGaleri } from "@/lib/publik/galeri";

import { useKurangiGerak } from "../gerak";

/** Perbesaran terjauh, dalam kelipatan ukuran foto saat pas di layar. */
const SKALA_MAKS = 4;
/** Perbesaran sekali klik tetikus, atau ketuk dua kali di layar sentuh. */
const SKALA_KETUK = 2.5;
/** Dua ketukan dalam selang (ms) dan jarak (px) ini dihitung ketuk dua kali. */
const SELANG_KETUK_GANDA = 300;
const JARAK_KETUK_GANDA = 40;
/** Seberapa jauh foto masih ikut tertarik saat diseret melewati tepinya. */
const LENTUR = 0.35;

type Titik = { x: number; y: number };
/** Letak foto: perbesaran `s`, geseran `x` dan `y` (px) dari tengah layar. */
type Pose = { s: number; x: number; y: number };
/** Tekanan yang masih bisa jadi ketukan/klik (belum bergeser, belum ada jari kedua). */
type Ketukan = { id: number; awal: Titik; waktu: number; diFoto: boolean; tetikus: boolean };

const POSE_AWAL: Pose = { s: 1, x: 0, y: 0 };

const apit = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);
const diperbesar = (p: Pose) => p.s > 1.01;

/**
 * Satu foto album memenuhi layar, tanpa apa pun selain tombol Tutup di
 * kanan atas (permintaan user, 9 Desember 2026). Dibuka dengan mengklik
 * foto di modal album.
 *
 *   - Tetikus: roda menggulir = perbesar/perkecil di titik kursor; klik foto =
 *     perbesar 2,5x di titik itu, klik lagi = kembali; seret = geser foto yang
 *     sedang diperbesar; klik di luar foto = tutup.
 *   - Layar sentuh: cubit dua jari, ketuk dua kali = perbesar/kembali, seret
 *     satu jari = geser (meluncur sedikit saat dilepas); ketuk di luar foto = tutup.
 *   - Papan ketik: + dan - memperbesar/memperkecil, 0 kembali, panah menggeser.
 *     Esc menutup (bawaan <dialog>).
 *
 * `<dialog>` kedua lewat showModal(), jadi tampil di atas modal album: Esc
 * dan tombol Kembali Android hanya menutup foto ini, album tetap terbuka.
 * Ukuran dan letak foto dihitung di sini, lalu perbesaran dan geserannya
 * ditulis langsung ke `transform` tanpa render ulang React. Foto ukuran
 * penuh (berkas induk 1600 px, tanpa diperkecil next/image) dimuat di atas
 * versi modal yang sudah ada di cache, jadi foto langsung tampil lalu
 * menajam.
 */
export function FotoLayarPenuh({
  foto,
  pratinjau,
  onTutup,
}: {
  foto: FotoGaleri;
  /** Alamat foto versi modal yang sudah termuat, tampil selagi foto ukuran penuh dimuat. */
  pratinjau?: string;
  onTutup: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const panggung = useRef<HTMLDivElement>(null);
  const bingkai = useRef<HTMLDivElement>(null);
  const [termuat, setTermuat] = useState(false);
  const kurangiGerak = useKurangiGerak();
  const rasio = foto.gambar.width / foto.gambar.height;

  const gerakDikurangi = useEffectEvent(() => kurangiGerak);
  const tutup = useEffectEvent(() => dialog.current?.close());

  useEffect(() => {
    const dlg = dialog.current;
    const el = panggung.current;
    const bk = bingkai.current;
    if (!dlg || !el || !bk) return;
    // Tidak ditutup di cleanup, alasannya sama dengan modal album.
    if (!dlg.open) dlg.showModal();

    /* Ukuran panggung (W x H) dan ukuran foto saat pas di layar. */
    let W = 0;
    let H = 0;
    let lebar = 0;
    let tinggi = 0;
    let pose = POSE_AWAL;
    let animasi = 0;
    let tundaTutup = 0;
    let seretTetikus = false;
    /** Titik tengah cubitan terakhir: poros saat perbesaran yang kebablasan dikembalikan. */
    let poros: Titik = { x: 0, y: 0 };
    /** Jari/tetikus yang sedang menekan, menurut pointerId. */
    const penunjuk = new Map<number, Titik>();
    let geser: { awal: Titik; pose: Pose } | null = null;
    let cubit: { jarak: number; s: number; isi: Titik } | null = null;
    let ketuk: Ketukan | null = null;
    let ketukLalu: { waktu: number; titik: Titik } | null = null;
    let jejak: { t: number; x: number; y: number }[] = [];
    /** Cubitan touchpad Safari di Mac (gesturechange, bukan pointer). */
    let cubitPad: { titik: Titik; pose: Pose } | null = null;

    const kursor = () => {
      const c = diperbesar(pose) ? (seretTetikus ? "grabbing" : "grab") : "zoom-in";
      if (bk.style.cursor !== c) bk.style.cursor = c;
    };
    const pasang = (p: Pose) => {
      pose = p;
      bk.style.transform = `translate(${p.x}px, ${p.y}px) scale(${p.s})`;
      kursor();
    };

    /** Batas geser: foto yang lebih besar dari layar boleh digeser sampai tepinya menyentuh tepi layar. */
    const batas = (s: number): Titik => ({
      x: Math.max(0, (s * lebar - W) / 2),
      y: Math.max(0, (s * tinggi - H) / 2),
    });
    const jepit = (p: Pose): Pose => {
      const b = batas(p.s);
      return { s: p.s, x: apit(p.x, -b.x, b.x), y: apit(p.y, -b.y, b.y) };
    };
    /** Pose berperbesaran `s` yang menjaga titik layar `t` tetap di bawah kursor/jari. */
    const zoomDi = (s: number, t: Titik, dari: Pose = pose): Pose => {
      const k = s / dari.s;
      return { s, x: t.x - k * (t.x - dari.x), y: t.y - k * (t.y - dari.y) };
    };
    /** Titik layar diukur dari tengah panggung. */
    const relatif = (x: number, y: number): Titik => {
      const r = el.getBoundingClientRect();
      return { x: x - r.left - r.width / 2, y: y - r.top - r.height / 2 };
    };

    const ukur = () => {
      W = el.clientWidth;
      H = el.clientHeight;
      lebar = Math.min(W, H * rasio);
      tinggi = lebar / rasio;
      bk.style.width = `${lebar}px`;
      bk.style.height = `${tinggi}px`;
      bk.style.left = `${(W - lebar) / 2}px`;
      bk.style.top = `${(H - tinggi) / 2}px`;
      pasang(jepit(pose));
    };

    const henti = () => {
      cancelAnimationFrame(animasi);
      animasi = 0;
    };
    /** Bergerak halus ke pose `akhir` (langsung, bila gerakan dikurangi). */
    const tuju = (akhir: Pose) => {
      henti();
      if (gerakDikurangi()) return pasang(akhir);
      const awal = pose;
      const mulai = performance.now();
      const langkah = (kini: number) => {
        const t = Math.min((kini - mulai) / 280, 1);
        const e = 1 - (1 - t) ** 3;
        pasang({
          s: awal.s + (akhir.s - awal.s) * e,
          x: awal.x + (akhir.x - awal.x) * e,
          y: awal.y + (akhir.y - awal.y) * e,
        });
        animasi = t < 1 ? requestAnimationFrame(langkah) : 0;
      };
      animasi = requestAnimationFrame(langkah);
    };
    /** Foto yang dilepas sambil diseret cepat meluncur sedikit lalu berhenti. */
    const luncur = (vx: number, vy: number) => {
      henti();
      if (gerakDikurangi()) return;
      let lalu = performance.now();
      const langkah = (kini: number) => {
        const dt = Math.min(kini - lalu, 40);
        lalu = kini;
        const redam = 0.995 ** dt;
        vx *= redam;
        vy *= redam;
        const b = batas(pose.s);
        let x = pose.x + vx * dt;
        let y = pose.y + vy * dt;
        // Berhenti di tepi foto, tanpa memantul.
        if (Math.abs(x) > b.x) {
          x = Math.sign(x) * b.x;
          vx = 0;
        }
        if (Math.abs(y) > b.y) {
          y = Math.sign(y) * b.y;
          vy = 0;
        }
        pasang({ s: pose.s, x, y });
        animasi = Math.hypot(vx, vy) > 0.02 ? requestAnimationFrame(langkah) : 0;
      };
      animasi = requestAnimationFrame(langkah);
    };
    /** Setelah dilepas: perbesaran dan geseran yang kebablasan kembali ke batasnya. */
    const mapankan = () => {
      if (pose.s < 1.05) return tuju(POSE_AWAL);
      tuju(jepit(pose.s > SKALA_MAKS ? zoomDi(SKALA_MAKS, poros) : pose));
    };
    const alihZoom = (t: Titik) => tuju(diperbesar(pose) ? POSE_AWAL : jepit(zoomDi(SKALA_KETUK, t)));

    /* ---------------- Tetikus, jari, pena ---------------- */

    const lentur = (n: number, b: number) => (n > b ? b + (n - b) * LENTUR : n < -b ? -b + (n + b) * LENTUR : n);
    const lenturSkala = (s: number) =>
      s < 1 ? 1 - (1 - s) * 0.4 : s > SKALA_MAKS ? SKALA_MAKS + (s - SKALA_MAKS) * 0.3 : s;

    const mulaiGeser = () => {
      const [p] = penunjuk.values();
      geser = { awal: { ...p }, pose };
      cubit = null;
      jejak = [];
    };
    const mulaiCubit = () => {
      const [a, b] = penunjuk.values();
      const m = relatif((a.x + b.x) / 2, (a.y + b.y) / 2);
      cubit = {
        jarak: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        s: pose.s,
        isi: { x: (m.x - pose.x) / pose.s, y: (m.y - pose.y) / pose.s },
      };
      geser = null;
    };

    const turun = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      henti();
      window.clearTimeout(tundaTutup);
      el.setPointerCapture(e.pointerId);
      penunjuk.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (penunjuk.size === 1) {
        ketuk = {
          id: e.pointerId,
          awal: { x: e.clientX, y: e.clientY },
          waktu: e.timeStamp,
          diFoto: bk.contains(e.target as Node),
          tetikus: e.pointerType === "mouse",
        };
        seretTetikus = ketuk.tetikus;
        mulaiGeser();
        kursor();
      } else {
        ketuk = null;
        if (penunjuk.size === 2) mulaiCubit();
      }
    };

    const gerak = (e: PointerEvent) => {
      const p = penunjuk.get(e.pointerId);
      if (!p) return;
      p.x = e.clientX;
      p.y = e.clientY;
      if (ketuk && Math.hypot(p.x - ketuk.awal.x, p.y - ketuk.awal.y) > (ketuk.tetikus ? 4 : 10)) ketuk = null;

      if (cubit && penunjuk.size >= 2) {
        const [a, b] = penunjuk.values();
        const m = relatif((a.x + b.x) / 2, (a.y + b.y) / 2);
        const s = lenturSkala((cubit.s * Math.hypot(a.x - b.x, a.y - b.y)) / cubit.jarak);
        poros = m;
        pasang({ s, x: m.x - s * cubit.isi.x, y: m.y - s * cubit.isi.y });
      } else if (geser && diperbesar(pose)) {
        const b = batas(pose.s);
        pasang({
          s: pose.s,
          x: lentur(geser.pose.x + p.x - geser.awal.x, b.x),
          y: lentur(geser.pose.y + p.y - geser.awal.y, b.y),
        });
        jejak.push({ t: performance.now(), x: p.x, y: p.y });
        if (jejak.length > 8) jejak.shift();
      }
    };

    /** Kecepatan seretan (px/ms) dalam 100 ms terakhir, bila cukup cepat untuk meluncur. */
    const kecepatan = (): Titik | null => {
      const kini = performance.now();
      const baru = jejak.filter((j) => kini - j.t < 100);
      if (baru.length < 2) return null;
      const a = baru[0];
      const b = baru[baru.length - 1];
      const dt = b.t - a.t;
      if (dt < 8) return null;
      const v = { x: (b.x - a.x) / dt, y: (b.y - a.y) / dt };
      return Math.hypot(v.x, v.y) > 0.15 ? v : null;
    };

    const ketukan = (k: Ketukan, e: PointerEvent) => {
      const t = relatif(e.clientX, e.clientY);
      if (k.tetikus) return k.diFoto ? alihZoom(t) : tutup();
      const lalu = ketukLalu;
      if (
        lalu &&
        e.timeStamp - lalu.waktu < SELANG_KETUK_GANDA &&
        Math.hypot(e.clientX - lalu.titik.x, e.clientY - lalu.titik.y) < JARAK_KETUK_GANDA
      ) {
        ketukLalu = null;
        return alihZoom(t);
      }
      ketukLalu = { waktu: e.timeStamp, titik: { x: e.clientX, y: e.clientY } };
      // Ketuk sekali di luar foto menutup, setelah pasti bukan ketuk dua kali.
      if (!k.diFoto) tundaTutup = window.setTimeout(() => tutup(), SELANG_KETUK_GANDA);
    };

    const naik = (e: PointerEvent) => {
      if (!penunjuk.delete(e.pointerId)) return;
      // Dari cubitan ke satu jari: lanjut menggeser dari letak jari itu, tanpa melompat.
      if (penunjuk.size >= 2) return mulaiCubit();
      if (penunjuk.size === 1) return mulaiGeser();

      const k = ketuk;
      const g = geser;
      ketuk = null;
      geser = null;
      cubit = null;
      seretTetikus = false;
      kursor();
      if (k && e.type === "pointerup" && (k.tetikus || e.timeStamp - k.waktu < 500)) return ketukan(k, e);

      const b = batas(pose.s);
      if (pose.s < 1.05 || pose.s > SKALA_MAKS || Math.abs(pose.x) > b.x + 0.5 || Math.abs(pose.y) > b.y + 0.5) {
        return mapankan();
      }
      const v = g && kecepatan();
      if (v) luncur(v.x, v.y);
    };

    /* ---------------- Roda, touchpad, papan ketik ---------------- */

    const roda = (e: WheelEvent) => {
      e.preventDefault();
      if (penunjuk.size) return;
      henti();
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1);
      // Ctrl + roda = cubitan touchpad di Chrome/Edge/Firefox: langkahnya kecil, jadi lebih peka.
      const s = apit(pose.s * Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.002)), 1, SKALA_MAKS);
      if (s !== pose.s) pasang(jepit(zoomDi(s, relatif(e.clientX, e.clientY))));
    };

    // Safari: cubitan touchpad Mac datang sebagai gesturechange. Di iPhone peristiwa
    // ini ikut terkirim bersama pointer, jadi diabaikan selama ada jari yang menekan;
    // preventDefault tetap perlu supaya halaman tidak ikut diperbesar.
    const gestur = (e: Event) => {
      e.preventDefault();
      const g = e as Event & { scale?: number; clientX?: number; clientY?: number };
      if (penunjuk.size || typeof g.scale !== "number") return;
      if (e.type === "gesturestart") {
        henti();
        const r = el.getBoundingClientRect();
        const x = Number.isFinite(g.clientX) ? Number(g.clientX) : r.left + r.width / 2;
        const y = Number.isFinite(g.clientY) ? Number(g.clientY) : r.top + r.height / 2;
        cubitPad = { titik: relatif(x, y), pose };
      } else if (e.type === "gesturechange" && cubitPad) {
        const s = apit(cubitPad.pose.s * g.scale, 1, SKALA_MAKS);
        pasang(jepit(zoomDi(s, cubitPad.titik, cubitPad.pose)));
      } else {
        cubitPad = null;
      }
    };

    const tombol = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const tengah = { x: 0, y: 0 };
      const langkah = 80;
      if (e.key === "+" || e.key === "=") tuju(jepit(zoomDi(Math.min(pose.s * 1.5, SKALA_MAKS), tengah)));
      else if (e.key === "-" || e.key === "_") tuju(jepit(zoomDi(Math.max(pose.s / 1.5, 1), tengah)));
      else if (e.key === "0") tuju(POSE_AWAL);
      else if (diperbesar(pose) && e.key === "ArrowLeft") tuju(jepit({ ...pose, x: pose.x + langkah }));
      else if (diperbesar(pose) && e.key === "ArrowRight") tuju(jepit({ ...pose, x: pose.x - langkah }));
      else if (diperbesar(pose) && e.key === "ArrowUp") tuju(jepit({ ...pose, y: pose.y + langkah }));
      else if (diperbesar(pose) && e.key === "ArrowDown") tuju(jepit({ ...pose, y: pose.y - langkah }));
      else return;
      e.preventDefault();
    };

    // Seretan jari tidak boleh meninggalkan "fling" bawaan peramban, yang membuat
    // ketukan berikutnya (mis. ke tombol Tutup) tertelan (gotcha 65 PROGRESS.md).
    const cegah = (e: Event) => e.preventDefault();

    ukur();
    const amati = new ResizeObserver(ukur);
    amati.observe(el);
    el.addEventListener("pointerdown", turun);
    el.addEventListener("pointermove", gerak);
    el.addEventListener("pointerup", naik);
    el.addEventListener("pointercancel", naik);
    el.addEventListener("dragstart", cegah);
    dlg.addEventListener("wheel", roda, { passive: false });
    dlg.addEventListener("touchmove", cegah, { passive: false });
    dlg.addEventListener("keydown", tombol);
    for (const jenis of ["gesturestart", "gesturechange", "gestureend"]) dlg.addEventListener(jenis, gestur);

    return () => {
      henti();
      window.clearTimeout(tundaTutup);
      amati.disconnect();
      el.removeEventListener("pointerdown", turun);
      el.removeEventListener("pointermove", gerak);
      el.removeEventListener("pointerup", naik);
      el.removeEventListener("pointercancel", naik);
      el.removeEventListener("dragstart", cegah);
      dlg.removeEventListener("wheel", roda);
      dlg.removeEventListener("touchmove", cegah);
      dlg.removeEventListener("keydown", tombol);
      for (const jenis of ["gesturestart", "gesturechange", "gestureend"]) dlg.removeEventListener(jenis, gestur);
    };
  }, [rasio]);

  const sumberPratinjau = termuat ? undefined : (pratinjau ?? foto.gambar.blurDataURL);

  return (
    <dialog
      ref={dialog}
      aria-label={foto.alt}
      onClose={(e) => {
        // React meneruskan close ke dialog induknya (modal album) walau di DOM
        // peristiwa ini tidak menggelembung; album jangan ikut tertutup.
        e.stopPropagation();
        onTutup();
      }}
      className="jt-pudar-masuk fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden bg-black p-0 text-white"
    >
      {/* Di depan panggung di urutan DOM, jadi tombol inilah yang difokus saat dibuka. */}
      <button
        type="button"
        onClick={() => dialog.current?.close()}
        className="absolute right-3 top-3 z-10 inline-flex h-11 items-center gap-2 rounded-full bg-black/55 pl-3 pr-4 text-sm font-bold text-white ring-1 ring-white/25 backdrop-blur-md transition-colors hover:bg-black/80 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-jt-emas/60 sm:right-4 sm:top-4"
      >
        <X className="size-5" aria-hidden />
        Tutup
      </button>

      {/* tabIndex -1: setelah foto diklik, fokus tetap di dalam dialog, jadi tombol + - 0 dan panah tetap sampai. */}
      <div ref={panggung} tabIndex={-1} className="absolute inset-0 touch-none select-none overflow-hidden outline-none">
        <div ref={bingkai} className="absolute">
          {sumberPratinjau && (
            <Image
              src={sumberPratinjau}
              alt=""
              fill
              unoptimized
              loading="eager"
              draggable={false}
              className="object-contain"
            />
          )}
          <Image
            src={foto.gambar}
            alt={foto.alt}
            fill
            unoptimized
            loading="eager"
            draggable={false}
            onLoad={() => setTermuat(true)}
            className="object-contain"
          />
        </div>
      </div>
    </dialog>
  );
}
