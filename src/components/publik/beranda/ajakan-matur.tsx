import { FaWhatsapp } from "react-icons/fa6";

import { TAUTAN_MATUR } from "@/lib/publik/tautan";

/** Pita ajakan menghubungi MATUR, penutup beranda sebelum footer. */
export function AjakanMatur() {
  return (
    <section aria-labelledby="judul-matur" className="px-4 pt-24 sm:px-6 lg:px-8 lg:pt-28">
      <div className="jt-muncul relative isolate mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-[linear-gradient(120deg,#1e50e6_0%,#1840c4_45%,#0a1f5c_100%)] px-6 py-12 text-white sm:px-12 lg:flex lg:items-center lg:justify-between lg:gap-10 lg:py-14">
        <div aria-hidden className="jt-kontur absolute inset-0 -z-10 opacity-[0.12]" />
        <div aria-hidden className="absolute -bottom-24 -left-16 -z-10 size-72 rounded-full bg-jt-azure/40 blur-3xl" />

        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-sm font-semibold ring-1 ring-white/20">
            <FaWhatsapp className="size-4" aria-hidden />
            MATUR
          </p>
          <h2 id="judul-matur" className="mt-5 text-3xl font-extrabold leading-tight sm:text-4xl">
            Ada pertanyaan atau laporan seputar irigasi?
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-white/80">
            Sampaikan lewat MATUR, layanan WhatsApp Bidang Sumber Daya Air Dinas PUPR Kabupaten Temanggung.
          </p>
        </div>

        {/* Nomor WhatsApp sengaja tidak ditulis, cukup tombolnya (permintaan user, 29 November 2026). */}
        <div className="mt-8 flex shrink-0 flex-col items-start lg:mt-0 lg:items-end">
          <a
            href={TAUTAN_MATUR}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-3 rounded-full bg-white px-7 py-4 text-lg font-bold text-jt-malam shadow-[0_18px_40px_-16px_rgba(0,0,0,0.5)] transition-all hover:-translate-y-0.5 hover:bg-jt-embun"
          >
            <FaWhatsapp className="size-6 text-jt-wa" aria-hidden />
            Chat MATUR
            <span className="sr-only"> (membuka WhatsApp di tab baru)</span>
          </a>
        </div>
      </div>
    </section>
  );
}
