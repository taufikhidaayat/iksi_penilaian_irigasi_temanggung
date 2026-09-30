"use client";

import dynamic from "next/dynamic";

/**
 * Grafik dasbor yang dimuat belakangan.
 *
 * Recharts adalah pustaka terberat di bundel aplikasi ini, dan dasbor adalah
 * halaman pertama yang dibuka setelah masuk. Dengan dimuat terpisah, isi
 * dasbor (angka dan tabel progres) sudah bisa dibaca dan diklik sementara
 * grafiknya menyusul. Server memang tidak bisa menggambarnya sejak awal:
 * `ResponsiveContainer` baru tahu ukurannya setelah ada di browser.
 */
function Tempat() {
  return <div className="kerangka h-64 w-full rounded-lg" aria-hidden />;
}

export const GrafikKategori = dynamic(
  () => import("./grafik-kategori").then((m) => m.GrafikKategori),
  { ssr: false, loading: Tempat },
);

export const GrafikUpt = dynamic(() => import("./grafik-upt").then((m) => m.GrafikUpt), {
  ssr: false,
  loading: Tempat,
});
