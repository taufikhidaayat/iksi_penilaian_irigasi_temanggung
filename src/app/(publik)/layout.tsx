import type { Viewport } from "next";
import { Lexend, Plus_Jakarta_Sans } from "next/font/google";

import { AksesibilitasMelayang } from "@/components/publik/aksesibilitas";
import { FooterPublik } from "@/components/publik/footer";
import { GulirMelayang } from "@/components/publik/gulir-melayang";
import { NavbarPublik } from "@/components/publik/navbar";
import { PencatatKunjungan } from "@/components/publik/pencatat-kunjungan";
import { TombolMelayang } from "@/components/publik/tombol-melayang";

/*
 * Huruf situs publik jagaTeman. Aplikasi IKSI tetap memakai Inter dari layout
 * akar; Plus Jakarta Sans hanya dimuat di halaman publik.
 */
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  display: "swap",
});

/*
 * Huruf untuk pengaturan "Huruf ramah disleksia" di panel Aksesibilitas.
 * preload: false, jadi berkasnya baru diunduh saat pengaturan itu dinyalakan,
 * bukan pada setiap kunjungan.
 */
const lexend = Lexend({
  variable: "--font-lexend",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

export const viewport: Viewport = {
  themeColor: "#0a1f5c",
};

/**
 * Kerangka situs publik jagaTeman (beranda dan halaman publik berikutnya).
 *
 * Selalu tampil terang: warna latarnya ditetapkan sendiri dan komponennya
 * tidak memakai varian `dark:`, jadi tema gelap pilihan pengguna di aplikasi
 * IKSI tidak ikut mengubah situs publik.
 */
export default function LayoutPublik({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${jakarta.variable} ${lexend.variable} situs-publik flex min-h-screen flex-col bg-white font-jakarta text-jt-tinta antialiased`}
      style={{ colorScheme: "light" }}
    >
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-100 focus:rounded-full focus:bg-white focus:px-5 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-jt-kobalt focus:shadow-lg"
      >
        Lewati ke konten utama
      </a>
      <NavbarPublik />
      <main id="konten" className="flex-1">
        {children}
      </main>
      <FooterPublik />
      <TombolMelayang />
      <AksesibilitasMelayang />
      <GulirMelayang />
      <PencatatKunjungan />
    </div>
  );
}
