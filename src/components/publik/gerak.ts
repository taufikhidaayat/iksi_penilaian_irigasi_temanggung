"use client";

import { useSyncExternalStore } from "react";

import { useSimpananAksesibilitas } from "./aksesibilitas-store";

const MEDIA = "(prefers-reduced-motion: reduce)";

function langganan(cb: () => void) {
  const mq = window.matchMedia(MEDIA);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function langgananGulir(cb: () => void) {
  window.addEventListener("scroll", cb, { passive: true });
  return () => window.removeEventListener("scroll", cb);
}

/**
 * `true` bila halaman sudah digulir melewati `ambang` piksel. Dibaca lewat
 * useSyncExternalStore: komponen hanya digambar ulang saat nilai benar/salahnya
 * berubah, bukan pada setiap piksel gulir.
 */
export function useGulirMelewati(ambang: number): boolean {
  return useSyncExternalStore(
    langgananGulir,
    () => window.scrollY > ambang,
    () => false,
  );
}

/**
 * `true` bila pengunjung meminta gerakan dikurangi, lewat setelan sistemnya
 * ATAU lewat "Hentikan animasi" di panel Aksesibilitas situs ini. Saat render
 * di server dianggap `false`; nilai sebenarnya terbaca begitu halaman hidup di
 * peramban.
 */
export function useKurangiGerak(): boolean {
  const sistem = useSyncExternalStore(
    langganan,
    () => window.matchMedia(MEDIA).matches,
    () => false,
  );
  const { pref } = useSimpananAksesibilitas();
  return sistem || pref.diam;
}
