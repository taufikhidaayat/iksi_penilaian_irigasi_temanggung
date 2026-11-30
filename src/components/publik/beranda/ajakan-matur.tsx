import Image from "next/image";

import { CheckCheck, SendHorizontal } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";

import { LOGO } from "@/lib/publik/logo";
import { TAUTAN_MATUR } from "@/lib/publik/tautan";
import { cn } from "@/lib/utils";

// Static import supaya alamatnya ikut berubah saat berkasnya dibuat ulang (gotcha 47 PROGRESS.md).
import tokohMatur from "../../../../public/img/jagateman/ilustrasi/tokoh-matur.webp";

/**
 * Pita ajakan menghubungi MATUR, penutup beranda sebelum footer.
 *
 * Rujukan user (30 November 2026): spanduk "SiBakul Jogja" portal Pemda DIY,
 * yaitu kartu bergradasi terang ke pekat dengan maskot yang muncul melewati
 * garis atas kartu. Di sini maskotnya tokoh penari jathilan "Layanan" buatan
 * user (`npm run ilustrasi:matur`, label pitanya dibuang) yang menyodorkan
 * tangan ke ponsel berisi obrolan MATUR.
 *
 * Susunan lapisnya:
 *   - latar kartu (gradasi, kontur, cahaya) di lapis sendiri yang terpotong
 *     sudut membulat, jadi kartunya sendiri tidak `overflow-hidden`;
 *   - wadah ilustrasi terpotong (`overflow-hidden`): mulai lg, tepi bawahnya
 *     tepat di tepi bawah kartu dan tepi atasnya 6rem di atas kartu. Tokoh
 *     duduk di tepi bawah itu (gambarnya memang terpotong lurus di kaki) dan
 *     ponsel muncul dari baliknya, sedangkan kepala tokoh dan ujung ponsel
 *     menjulang melewati garis atas kartu. Di ponsel wadah ini menjadi baris
 *     bawah kartu.
 *
 * Teks gelap hanya di bagian kiri gradasi yang terang (paling pekat #c9dcff
 * di ujung kolom teks: jt-malam 11 : 1, deskripsi jt-tinta/75 di atas 6 : 1);
 * biru pekat di kanan hanya ditempati ilustrasi. Di bawah lg gradasinya dari
 * atas ke bawah: teks di bagian atas yang terang, ilustrasi di bawah.
 * Nomor WhatsApp sengaja tidak ditulis, cukup tombolnya (permintaan user, 29
 * November 2026).
 */
export function AjakanMatur() {
  return (
    // lg: jarak atas lebih besar karena kepala tokoh menjulang ±70 px di atas kartu.
    <section aria-labelledby="judul-matur" className="px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8 lg:pt-36">
      <div className="jt-muncul relative isolate mx-auto max-w-7xl">
        {/* Latar kartu: gradasi terang ke biru kobalt (di bawah lg: atas ke bawah). */}
        <div
          aria-hidden
          className="absolute inset-0 -z-10 overflow-hidden rounded-[2rem] bg-[linear-gradient(180deg,#f5f9ff_0%,#e6efff_40%,#8fb6ff_66%,#3a72f2_88%,#1e50e6_100%)] shadow-[0_40px_80px_-48px_rgba(30,80,230,0.65)] ring-1 ring-inset ring-jt-kobalt/10 lg:bg-[linear-gradient(100deg,#f5f9ff_0%,#e9f1ff_36%,#c9dcff_48%,#86b0ff_58%,#4a7ff5_72%,#2a5eea_86%,#1a46cf_100%)]"
        >
          <div className="jt-kontur absolute inset-0 opacity-30 mask-[linear-gradient(100deg,transparent_40%,#000_70%)]" />
          {/* Cahaya lembut di belakang tokoh: tokoh tetap menonjol tanpa memucatkan birunya. */}
          <div className="absolute -bottom-28 left-1/2 size-96 -translate-x-1/2 rounded-full bg-[#9cc4ff]/45 blur-3xl lg:left-auto lg:right-[10%] lg:translate-x-0 xl:right-[25%]" />
          <div className="absolute -right-24 -top-28 size-80 rounded-full bg-jt-azure/50 blur-3xl" />
        </div>

        <div className="px-6 pt-9 sm:px-10 sm:pt-11 lg:min-h-76 lg:py-11 lg:pl-14 lg:pr-0">
          <div className="max-w-xl lg:max-w-lg xl:max-w-xl">
            <p className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-sm font-bold text-jt-wa shadow-[0_6px_16px_-10px_rgba(10,31,92,0.5)] ring-1 ring-jt-wa/15">
              <FaWhatsapp className="size-4" aria-hidden />
              MATUR
            </p>
            <h2
              id="judul-matur"
              className="mt-4 text-[1.7rem] font-extrabold leading-[1.15] tracking-[-0.015em] text-jt-malam sm:text-[2rem] lg:text-[1.9rem] xl:text-[2.15rem]"
            >
              Ada Pertanyaan atau Laporan seputar Irigasi?
            </h2>
            <p className="mt-3 text-base leading-relaxed text-jt-tinta/75 sm:text-[1.05rem]">
              Sampaikan lewat MATUR, layanan WhatsApp Bidang Sumber Daya Air Dinas PUPR Kabupaten Temanggung.
            </p>
            <a
              href={TAUTAN_MATUR}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2.5 rounded-full bg-jt-wa px-6 py-3.5 font-bold text-white shadow-[0_16px_32px_-14px_rgba(13,124,70,0.75)] transition-all hover:-translate-y-0.5 hover:bg-jt-wa-tua focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-jt-wa/35"
            >
              <FaWhatsapp className="size-5" aria-hidden />
              Chat MATUR
              <span className="sr-only"> (membuka WhatsApp di tab baru)</span>
            </a>
          </div>
        </div>

        {/* Ilustrasi (hiasan). Di bawah lg: baris bawah kartu. lg ke atas:
            menempel di kanan, menjulang 6rem di atas kartu, terpotong rata di
            tepi bawahnya. */}
        <div
          aria-hidden
          className="pointer-events-none relative mt-2 h-64 overflow-hidden rounded-b-[2rem] sm:h-72 md:h-80 lg:absolute lg:-top-24 lg:bottom-0 lg:right-0 lg:mt-0 lg:h-auto lg:w-100 lg:rounded-bl-none xl:w-148"
        >
          <Image
            src={tokohMatur}
            alt=""
            sizes="(min-width: 1024px) 420px, (min-width: 640px) 300px, 240px"
            className="absolute bottom-0 left-0 h-56 w-auto sm:left-[12%] sm:h-68 md:left-[16%] md:h-76 lg:left-1 lg:h-100 xl:left-2 xl:h-108"
          />
          <PonselMatur className="absolute -bottom-20 right-[5%] rotate-[7deg] text-[7.5px] sm:right-[12%] sm:text-[8.5px] md:right-[16%] md:text-[9px] lg:hidden xl:-bottom-12 xl:right-6 xl:block xl:text-[10px]" />
        </div>
      </div>
    </section>
  );
}

/**
 * Ponsel hiasan berisi obrolan MATUR: kepala obrolan hijau WhatsApp, foto
 * saluran yang dikirim warga, dan balasan. Seperti dasbor mini sorotan IKSI,
 * isinya kerangka tanpa kata sungguhan (user, 29 November 2026: "gausah kata
 * kata beneran"), kecuali nama MATUR di kepala obrolan.
 *
 * Semua ukuran dalam em, jadi seluruh ponsel diperbesar atau diperkecil cukup
 * lewat font-size pembungkusnya (17,6em x 35em).
 */
function PonselMatur({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "h-[35em] w-[17.6em] rounded-[2.6em] bg-[#0b1638] p-[0.6em] shadow-[0_3em_5em_-1.6em_rgba(6,19,59,0.7)] ring-1 ring-white/25",
        className,
      )}
    >
      <div className="relative flex h-full flex-col overflow-hidden rounded-[2.05em] bg-[#eef3fb]">
        {/* Kepala obrolan (dengan poni kamera). */}
        <div className="bg-jt-wa px-[1.1em] pb-[0.9em] pt-[2.6em] text-white">
          <span className="absolute left-1/2 top-[0.55em] h-[1.4em] w-[5.6em] -translate-x-1/2 rounded-full bg-[#0b1638]" />
          <div className="flex items-center gap-[0.7em]">
            <span className="grid size-[2.9em] shrink-0 place-items-center rounded-full bg-white">
              <Image src={LOGO.ikonVektor} alt="" className="h-[1.9em] w-auto" />
            </span>
            <span className="min-w-0">
              <span className="block text-[1.25em] font-extrabold leading-tight tracking-wide">MATUR</span>
              <span className="mt-[0.35em] flex items-center gap-[0.35em]">
                <span className="size-[0.55em] rounded-full bg-[#7dffb3]" />
                <span className="h-[0.5em] w-[5.5em] rounded-full bg-white/55" />
              </span>
            </span>
          </div>
        </div>

        {/* Isi obrolan. */}
        <div className="flex flex-1 flex-col gap-[0.75em] bg-[radial-gradient(120%_70%_at_50%_0%,#ffffff_0%,#eef3fb_60%)] px-[0.9em] py-[1.1em]">
          <div className="w-[72%] rounded-[1em] rounded-tl-[0.3em] bg-white p-[0.75em] shadow-[0_0.2em_0.5em_rgba(10,31,92,0.08)]">
            <span className="block h-[0.55em] w-full rounded-full bg-[#d6deeb]" />
            <span className="mt-[0.45em] block h-[0.55em] w-2/3 rounded-full bg-[#d6deeb]" />
          </div>
          <div className="ml-auto w-[80%] rounded-[1em] rounded-tr-[0.3em] bg-[#d6f7d4] p-[0.45em] shadow-[0_0.2em_0.5em_rgba(10,31,92,0.08)]">
            <span className="relative block aspect-4/3 overflow-hidden rounded-[0.7em] bg-[radial-gradient(80%_80%_at_50%_100%,#ddebff,#f7f9fd)]">
              <Image src="/img/jagateman/bangunan/saluran.svg" alt="" fill unoptimized className="object-contain p-[0.3em]" />
            </span>
            <span className="mt-[0.5em] flex items-center gap-[0.4em] px-[0.25em]">
              <span className="h-[0.55em] flex-1 rounded-full bg-[#a9dcae]" />
              <CheckCheck className="size-[1.2em] shrink-0 text-[#3b8cff]" strokeWidth={2.6} />
            </span>
          </div>
          <div className="w-[76%] rounded-[1em] rounded-tl-[0.3em] bg-white p-[0.75em] shadow-[0_0.2em_0.5em_rgba(10,31,92,0.08)]">
            <span className="block h-[0.55em] w-full rounded-full bg-[#d6deeb]" />
            <span className="mt-[0.45em] block h-[0.55em] w-5/6 rounded-full bg-[#d6deeb]" />
            <span className="mt-[0.45em] block h-[0.55em] w-1/2 rounded-full bg-[#d6deeb]" />
          </div>
        </div>

        {/* Kolom ketik. */}
        <div className="flex items-center gap-[0.55em] px-[0.8em] pb-[1.1em] pt-[0.4em]">
          <span className="flex h-[2.7em] flex-1 items-center rounded-full bg-white px-[1em] shadow-[0_0.2em_0.5em_rgba(10,31,92,0.08)]">
            <span className="h-[0.55em] w-1/2 rounded-full bg-[#d6deeb]" />
          </span>
          <span className="grid size-[2.7em] shrink-0 place-items-center rounded-full bg-jt-wa text-white">
            <SendHorizontal className="size-[1.25em]" />
          </span>
        </div>
      </div>
    </div>
  );
}
