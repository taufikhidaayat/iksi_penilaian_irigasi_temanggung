"use client";

import { useEffect, useRef } from "react";

import { useKurangiGerak } from "../gerak";

const DURASI = 1600;

/**
 * Angka yang menghitung naik dari 0 saat pertama kali terlihat.
 *
 * Server sudah menulis angka akhirnya, jadi tanpa JavaScript (atau bila
 * gerakan dikurangi) yang tampil langsung angka yang benar. Animasi hanya
 * berjalan untuk angka yang masih di luar layar saat halaman dibuka; angka
 * yang sudah terlihat dibiarkan supaya tidak berkedip ke 0.
 *
 * Teksnya diubah langsung pada simpul teks milik React (nodeValue), bukan
 * lewat state, supaya animasi 60 fps tidak memicu render ulang.
 */
export function AngkaBergerak({ nilai, desimal = 0 }: { nilai: number; desimal?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const kurangiGerak = useKurangiGerak();
  const format = new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: desimal,
    maximumFractionDigits: desimal,
  });
  const akhir = format.format(nilai);

  useEffect(() => {
    const el = ref.current;
    const teks = el?.firstChild;
    if (!el || !teks || kurangiGerak) return;

    const kotak = el.getBoundingClientRect();
    if (kotak.top < window.innerHeight && kotak.bottom > 0) return;

    const fmt = new Intl.NumberFormat("id-ID", { minimumFractionDigits: desimal, maximumFractionDigits: desimal });
    teks.nodeValue = fmt.format(0);
    let rangka = 0;

    const amati = new IntersectionObserver(
      ([masuk]) => {
        if (!masuk?.isIntersecting) return;
        amati.disconnect();
        const mulai = performance.now();
        const langkah = (kini: number) => {
          const t = Math.min(1, (kini - mulai) / DURASI);
          const halus = 1 - Math.pow(1 - t, 3);
          teks.nodeValue = fmt.format(nilai * halus);
          if (t < 1) rangka = requestAnimationFrame(langkah);
        };
        rangka = requestAnimationFrame(langkah);
      },
      { threshold: 0.4 },
    );
    amati.observe(el);

    return () => {
      amati.disconnect();
      cancelAnimationFrame(rangka);
      teks.nodeValue = fmt.format(nilai);
    };
  }, [nilai, desimal, kurangiGerak]);

  return <span ref={ref}>{akhir}</span>;
}
