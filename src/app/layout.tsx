import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";

import { Penyedia } from "@/components/penyedia";
import { SKRIP_TEMA } from "@/components/ui/tema";

import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  /*
   * Judul tab peramban. Dipendekkan dengan menyebut kabupatennya, bukan
   * memanjangkannya: tab yang sempit memotong judul panjang di tengah, dan
   * yang tersisa terbaca justru bagian depannya.
   *
   * Yang lama, "Sistem Penilaian Kinerja Sistem Irigasi", memuat kata "Sistem"
   * dua kali dan menghilangkan kata "Indeks" yang justru jadi inti singkatan
   * IKSI.
   */
  title: {
    default: "Penilaian IKSI · Kabupaten Temanggung",
    template: "%s · Penilaian IKSI Kabupaten Temanggung",
  },
  description:
    "Penilaian Indeks Kinerja Sistem Irigasi (IKSI) Kabupaten Temanggung sesuai Permen PUPR No. 12/PRT/M/2015.",
};

export const viewport: Viewport = {
  themeColor: "#1d4ed8",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-scroll-behavior: situs publik memasang scroll-behavior: smooth di
    // <html> (untuk tautan #jangkar, globals.css). Tanpa atribut ini Next 16
    // ikut menggulir halus saat PINDAH HALAMAN: halaman baru tampil dari posisi
    // gulir lama lalu meluncur ke atas, dan navbar beranda sempat putih
    // sebelum transparan. Dengan atribut ini Next mematikan gulir halus
    // sebentar selama perpindahan halaman; gulir ke #jangkar tetap halus.
    <html lang="id" data-scroll-behavior="smooth" className={`${inter.variable} h-full`} suppressHydrationWarning>
      <head>
        {/* Menyetel kelas tema sebelum halaman digambar, mencegah kedipan. */}
        <script dangerouslySetInnerHTML={{ __html: SKRIP_TEMA }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <Penyedia>{children}</Penyedia>
      </body>
    </html>
  );
}
