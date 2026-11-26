"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

import { useKurangiGerak } from "./gerak";

/**
 * Pengganti scrollbar halaman di perangkat bertetikus: jempol tipis yang
 * melayang di tepi kanan layar, tanpa jalur.
 *
 * Scrollbar bawaan Windows memakan jalur 12 px di sisi kanan. Jalur itu tampak
 * sebagai pita abu-abu atau putih di samping section berwarna penuh (hero,
 * section IKSI, footer), dan CSS tidak bisa membuatnya melayang di atas isi.
 * Karena itu scrollbar bawaan disembunyikan di globals.css, khusus
 * `(hover: hover) and (pointer: fine)`, dan komponen ini menggambar
 * penggantinya:
 *   - muncul saat halaman digulir atau tetikus mendekati tepi kanan, lalu
 *     memudar sesudah 1,2 detik diam;
 *   - bisa diseret seperti scrollbar biasa, dan klik di jalurnya menggulir
 *     satu layar ke arah klik;
 *   - selalu tampil (tanpa memudar) bila pengunjung meminta gerakan dikurangi.
 *
 * Elemennya aria-hidden dan tidak bisa difokus: pengguna papan ketik dan
 * pembaca layar tetap menggulir dengan cara bawaan. Di layar sentuh tidak
 * digambar sama sekali; scrollbar bawaan di sana sudah melayang dan hilang
 * sendiri.
 */

const MEDIA_TETIKUS = "(hover: hover) and (pointer: fine)";
/** Jeda sebelum jempol memudar setelah gulir atau sorot terakhir. */
const JEDA_PUDAR = 1200;
const TINGGI_MIN = 40;
/** Jarak ujung jalur dari tepi atas dan bawah layar. */
const SELA = 4;

function langgananMedia(cb: () => void) {
  const mq = window.matchMedia(MEDIA_TETIKUS);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function GulirMelayang() {
  const bertetikus = useSyncExternalStore(
    langgananMedia,
    () => window.matchMedia(MEDIA_TETIKUS).matches,
    () => false,
  );
  return bertetikus ? <JempolGulir /> : null;
}

function JempolGulir() {
  const jalur = useRef<HTMLDivElement>(null);
  const jempol = useRef<HTMLDivElement>(null);
  const kurangiGerak = useKurangiGerak();
  const gerakDikurangi = useRef(kurangiGerak);

  useEffect(() => {
    gerakDikurangi.current = kurangiGerak;
  }, [kurangiGerak]);

  useEffect(() => {
    const el = jalur.current;
    const j = jempol.current;
    if (!el || !j) return;
    const akar = document.documentElement;
    let bingkai = 0;
    let timerPudar = 0;
    let dekat = false;
    let seret: { y: number; gulir: number } | null = null;

    const geometri = () => {
      const layar = akar.clientHeight;
      const halaman = akar.scrollHeight;
      const panjang = layar - 2 * SELA;
      const tinggi = Math.max(TINGGI_MIN, (panjang * layar) / halaman);
      return { maks: halaman - layar, panjang, tinggi };
    };

    // Posisi dan tinggi jempol ditulis langsung ke DOM, bukan lewat state
    // React, supaya gulir tidak memicu render ulang di setiap bingkai.
    const gambar = () => {
      bingkai = 0;
      const { maks, panjang, tinggi } = geometri();
      if (maks <= 1) {
        el.hidden = true;
        return;
      }
      el.hidden = false;
      const rasio = Math.min(Math.max(window.scrollY / maks, 0), 1);
      j.style.height = `${tinggi}px`;
      j.style.transform = `translateY(${SELA + rasio * (panjang - tinggi)}px)`;
    };
    const jadwalkanGambar = () => {
      if (!bingkai) bingkai = requestAnimationFrame(gambar);
    };

    // Status tampil dan seret dipasang di jalur (elemen `group`); pil di
    // dalam jempol membacanya lewat group-data-[...].
    const tampilkan = () => {
      el.dataset.tampil = "ya";
      window.clearTimeout(timerPudar);
      timerPudar = window.setTimeout(() => {
        if (!dekat && !seret) delete el.dataset.tampil;
      }, JEDA_PUDAR);
    };

    const saatGulir = () => {
      jadwalkanGambar();
      tampilkan();
    };
    const saatMasuk = () => {
      dekat = true;
      tampilkan();
    };
    const saatKeluar = () => {
      dekat = false;
      tampilkan();
    };

    // Klik di jalur (di luar jempol): gulir satu layar ke arah klik.
    const saatTekanJalur = (e: PointerEvent) => {
      if (e.button !== 0 || j.contains(e.target as Node)) return;
      e.preventDefault();
      const arah = e.clientY < j.getBoundingClientRect().top ? -1 : 1;
      window.scrollBy({
        top: arah * akar.clientHeight * 0.9,
        behavior: gerakDikurangi.current ? "instant" : "smooth",
      });
    };

    // Seret jempol. preventDefault mencegah teks halaman ikut terseleksi.
    const saatTekanJempol = (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      j.setPointerCapture(e.pointerId);
      seret = { y: e.clientY, gulir: window.scrollY };
      el.dataset.seret = "ya";
      tampilkan();
    };
    const saatGeserJempol = (e: PointerEvent) => {
      if (!seret) return;
      const { maks, panjang, tinggi } = geometri();
      // "instant": html situs publik memakai scroll-behavior: smooth, yang
      // membuat jempol tertinggal dari tetikus.
      window.scrollTo({
        top: seret.gulir + ((e.clientY - seret.y) * maks) / Math.max(panjang - tinggi, 1),
        behavior: "instant",
      });
    };
    const saatLepasJempol = (e: PointerEvent) => {
      if (!seret) return;
      seret = null;
      delete el.dataset.seret;
      if (j.hasPointerCapture(e.pointerId)) j.releasePointerCapture(e.pointerId);
      tampilkan();
    };

    // Tinggi halaman berubah saat gambar dimuat atau ukuran teks diganti.
    const pengamat = new ResizeObserver(jadwalkanGambar);
    pengamat.observe(document.body);

    gambar();
    // Muncul sebentar saat halaman dibuka, tanda halaman ini bisa digulir.
    tampilkan();

    window.addEventListener("scroll", saatGulir, { passive: true });
    window.addEventListener("resize", jadwalkanGambar);
    el.addEventListener("pointerenter", saatMasuk);
    el.addEventListener("pointerleave", saatKeluar);
    el.addEventListener("pointerdown", saatTekanJalur);
    j.addEventListener("pointerdown", saatTekanJempol);
    j.addEventListener("pointermove", saatGeserJempol);
    j.addEventListener("pointerup", saatLepasJempol);
    j.addEventListener("pointercancel", saatLepasJempol);

    return () => {
      cancelAnimationFrame(bingkai);
      window.clearTimeout(timerPudar);
      pengamat.disconnect();
      window.removeEventListener("scroll", saatGulir);
      window.removeEventListener("resize", jadwalkanGambar);
      el.removeEventListener("pointerenter", saatMasuk);
      el.removeEventListener("pointerleave", saatKeluar);
      el.removeEventListener("pointerdown", saatTekanJalur);
      j.removeEventListener("pointerdown", saatTekanJempol);
      j.removeEventListener("pointermove", saatGeserJempol);
      j.removeEventListener("pointerup", saatLepasJempol);
      j.removeEventListener("pointercancel", saatLepasJempol);
    };
  }, []);

  return (
    // z-55: di atas navbar (z-50), di bawah laci menu (z-60) dan sidebar
    // Aksesibilitas (z-70). Lebar 14 px = daerah sorot, mirip jalur bawaan.
    <div ref={jalur} aria-hidden className="group fixed inset-y-0 right-0 z-55 w-3.5 select-none print:hidden">
      {/* Daerah pegang jempol selebar jalur (14 px), sampai ke tepi layar:
          tetikus yang didorong mentok ke kanan tetap memegang jempol, seperti
          scrollbar bawaan. Yang terlihat hanya pil tipis di dalamnya. */}
      <div ref={jempol} className="absolute inset-x-0 top-0">
        {/* Isi biru malam setengah transparan terlihat di latar terang, garis
            putihnya terlihat di latar gelap (hero, footer). */}
        <div
          className={cn(
            "absolute inset-y-0 right-0.75 w-1.5 rounded-full bg-jt-malam/50 ring-1 ring-white/70 group-hover:w-2.5 group-hover:bg-jt-malam/65 group-data-[seret=ya]:w-2.5 group-data-[seret=ya]:bg-jt-malam/65",
            kurangiGerak
              ? "opacity-100"
              : "opacity-0 transition-[width,opacity,background-color] duration-200 group-hover:opacity-100 group-data-[seret=ya]:opacity-100 group-data-[tampil=ya]:opacity-100",
          )}
        />
      </div>
    </div>
  );
}
