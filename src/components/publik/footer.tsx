import Image from "next/image";

import { ChevronRight } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";

import { LOGO } from "@/lib/publik/logo";
import {
  DOKUMEN_OP,
  DOKUMEN_PERATURAN,
  TAUTAN_BERANDA,
  TAUTAN_GALERI,
  TAUTAN_IKSI,
  TAUTAN_MATUR,
  TAUTAN_PETA,
} from "@/lib/publik/tautan";

import { OMBAK_FOOTER, OMBAK_LATAR_FOOTER, OmbakAir } from "./ombak-air";
import { TautanJangkar } from "./tautan-jangkar";

const JELAJAHI = [
  { label: "Beranda", href: TAUTAN_BERANDA },
  { label: "Peta Interaktif", href: TAUTAN_PETA },
  { label: "Galeri Kegiatan", href: TAUTAN_GALERI },
  { label: "Kenali Bangunan Irigasi", href: `${TAUTAN_BERANDA}#bangunan` },
  { label: "Penilaian IKSI", href: TAUTAN_IKSI },
  { label: "Tentang Kami", href: `${TAUTAN_BERANDA}#tentang` },
];

const INFORMASI = [
  { label: "O & P Irigasi", href: DOKUMEN_OP },
  { label: "Peraturan Irigasi", href: DOKUMEN_PERATURAN },
];

/**
 * Footer situs publik. Kontak sengaja hanya WhatsApp MATUR: itu satu-satunya
 * kontak resmi yang tercantum di jagaTeman lama. Nomornya tidak ditulis,
 * cukup tombol chat (permintaan user, 29 November 2026). Alamat kantor, surel,
 * dan media sosial ditambahkan setelah datanya diberikan Dinas.
 */
export function FooterPublik() {
  const tahun = new Date().getFullYear();

  return (
    <footer className="relative isolate mt-32 bg-jt-malam text-white sm:mt-40">
      {/* Ombak di tepi atas, senada dengan pembatas hero tetapi lebih tenang.
          Ditumpangkan 1 px ke dalam footer supaya sambungannya tidak bergaris. */}
      <OmbakAir lapis={OMBAK_FOOTER} className="absolute inset-x-0 bottom-[calc(100%-1px)] h-20 sm:h-28" />
      {/* Ombak samar di latar footer, bergerak sangat pelan di belakang isi. */}
      <OmbakAir lapis={OMBAK_LATAR_FOOTER} className="absolute inset-x-0 bottom-0 -z-10 h-[80%]" />

      <div className="mx-auto max-w-7xl px-4 pb-8 pt-10 sm:px-6 lg:px-8 lg:pt-14">
        {/* Ponsel juga dua kolom: Jelajahi dan Informasi Publik berdampingan
            (dulu bertumpuk), logo dan Hubungi Kami tetap selebar layar. */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:gap-12 lg:grid-cols-12">
          <div className="col-span-2 lg:col-span-4">
            <div className="flex items-center gap-3">
              <Image src="/img/lambang-temanggung.png" alt="" width={320} height={487} data-a11y-tetap className="h-12 w-auto" />
              <Image
                src={LOGO.putih}
                data-a11y-tetap
                data-a11y-logo
                alt="jagaTeman, Jaringan Irigasi Temanggung"
                className="h-10 w-auto"
              />
            </div>
            <p className="mt-6 max-w-sm leading-relaxed text-white/70">
              Portal informasi jaringan irigasi Kabupaten Temanggung: peta bangunan irigasi, dokumen operasi dan
              pemeliharaan, peraturan, dan penilaian kinerja sistem irigasi.
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/55">
              Dikelola Bidang Sumber Daya Air, Dinas Pekerjaan Umum dan Penataan Ruang Kabupaten Temanggung.
            </p>
          </div>

          <nav aria-label="Jelajahi" className="lg:col-span-2">
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-white/50">Jelajahi</h2>
            <ul className="mt-5 space-y-3">
              {JELAJAHI.map((t) => (
                <li key={t.href} className="text-[0.94rem]/snug sm:text-base">
                  <TautanJangkar href={t.href} className="text-white/80 transition-colors hover:text-white">
                    {t.label}
                  </TautanJangkar>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Informasi publik" className="lg:col-span-3">
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-white/50">Informasi Publik</h2>
            <ul className="mt-5 space-y-3">
              {INFORMASI.map((t) => (
                <li key={t.href} className="text-[0.94rem]/snug sm:text-base">
                  <a
                    href={t.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1 text-white/80 transition-colors hover:text-white"
                  >
                    {t.label}
                    <ChevronRight
                      className="size-3.5 text-white/40 transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                    <span className="sr-only"> (membuka tab baru)</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="col-span-2 lg:col-span-3">
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-white/50">Hubungi Kami</h2>
            <div className="mt-5 rounded-2xl bg-white/5 p-5 ring-1 ring-white/10">
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-xl bg-jt-wa text-white">
                  <FaWhatsapp className="size-6" aria-hidden />
                </span>
                <div>
                  <p className="font-semibold">MATUR</p>
                  <p className="text-sm text-white/60">WhatsApp Bidang SDA</p>
                </div>
              </div>
              <a
                href={TAUTAN_MATUR}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-jt-wa px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-jt-wa-tua"
              >
                <FaWhatsapp className="size-4" aria-hidden />
                Chat Sekarang
                <span className="sr-only"> (membuka WhatsApp di tab baru)</span>
              </a>
            </div>
          </div>
        </div>

        <p className="mt-14 border-t border-white/10 pt-6 text-center text-sm leading-relaxed text-white/60">
          © {tahun} Bidang Sumber Daya Air, Dinas Pekerjaan Umum dan Penataan Ruang Kabupaten Temanggung
        </p>
      </div>
    </footer>
  );
}
