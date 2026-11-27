import type { MouseEvent } from "react";

/*
 * Tautan ke halaman yang SEDANG dibuka (mis. "Tentang Kami" = /#tentang saat
 * sudah di beranda, "Beranda" atau logo saat sudah di beranda) ditangani
 * sendiri, bukan oleh Next.
 *
 * Next 16 hanya menggulir bila bagian #-nya BERBEDA dari alamat sekarang
 * (`onlyHashChange` di next/dist/client/components/segment-cache/navigation.js).
 * Akibatnya (terjadi 27 November 2026):
 *   - klik "Tentang Kami" kedua kalinya setelah menggulir ke atas tidak bereaksi,
 *     karena alamatnya sudah /#tentang;
 *   - klik "Beranda"/logo di tengah beranda tidak bereaksi; kalau alamatnya
 *     masih /#tentang, malah melompat ke bagian Tentang (jangkar lama dipakai lagi).
 * Di sini: gulir ke jangkarnya, atau ke puncak halaman bila tanpa #, lalu
 * perbarui alamat lewat history.pushState (didukung Next 16, tetap sinkron
 * dengan usePathname). Tautan ke halaman lain tetap diserahkan ke Next.
 */

/** Bila `href` menuju halaman yang sedang dibuka, gulir sendiri dan kembalikan true. */
export function gulirHalamanSama(href: string): boolean {
  const tujuan = new URL(href, window.location.href);
  const kini = window.location;
  if (tujuan.origin !== kini.origin || tujuan.pathname !== kini.pathname || tujuan.search !== kini.search) return false;
  const id = tujuan.hash ? decodeURIComponent(tujuan.hash.slice(1)) : "";
  const sasaran = id ? document.getElementById(id) : null;
  // Jangkar tidak ada di halaman ini: biarkan perilaku bawaan.
  if (id && !sasaran) return false;
  if (tujuan.href !== kini.href) window.history.pushState(null, "", tujuan.href);
  // Bingkai berikutnya: laci menu ponsel dan kotak cari sempat menutup dan
  // melepas kunci gulirnya. scroll-behavior: smooth di globals.css berlaku,
  // dan otomatis mati bila pengunjung meminta gerakan dikurangi.
  requestAnimationFrame(() => (sasaran ? sasaran.scrollIntoView() : window.scrollTo({ top: 0 })));
  return true;
}

/** Pasang di onClick tautan (Link/a). Klik dengan tombol pengubah (tab baru, dsb.) dibiarkan. */
export function klikTautanHalamanSama(e: MouseEvent<HTMLAnchorElement>) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (e.currentTarget.target === "_blank") return;
  if (gulirHalamanSama(e.currentTarget.href)) e.preventDefault();
}
