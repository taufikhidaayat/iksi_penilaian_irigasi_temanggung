import Image from "next/image";

import { cn } from "@/lib/utils";

import tokoh from "../../../public/img/masuk/tokoh-iksi.webp";

/**
 * Panel biru melengkung halaman Masuk (desain ulang 2 Desember 2026, rujukan
 * user: halaman masuk SITABA Kementerian PU). Layar lebar: kolom kiri yang
 * tepi kanannya melengkung, dengan pita pucat di luar lengkungnya. Ponsel dan
 * tablet: pita di atas form yang tepi bawahnya melengkung.
 *
 * Ilustrasinya dua tokoh berompi IKSI buatan user (`icon_login_iksi.png`,
 * latar putihnya dibuang lewat `npm run gambar:masuk`). Celana dan topi tokoh
 * biru tua seperti panelnya, jadi tokoh berdiri di depan cakram terang supaya
 * tidak tenggelam; dua cincin tipis di luarnya seperti riak air.
 *
 * Kredit "Sudiyono, S.T." (sudah ada sejak desain lama) ada di pojok kiri
 * bawah panel seperti tanda tangan. Di ponsel dan tablet tepi bawah pitanya
 * melengkung, jadi kreditnya pindah ke kaki halaman (page.tsx).
 */
export function PanelMerek() {
  return (
    <div className="relative isolate h-74 shrink-0 overflow-hidden sm:h-80 lg:h-auto lg:min-h-dvh lg:w-[46%]">
      {/* Pita pucat di luar lengkung. Di layar lebar elipsnya digeser sedikit ke
          atas, jadi pitanya menebal di atas dan menipis di bawah seperti rujukan. */}
      <div aria-hidden className={cn(ELIPS, "bottom-0 bg-[#d8dff2] lg:right-0 lg:top-[47%] dark:bg-white/[0.07]")} />
      <div
        aria-hidden
        className={cn(
          ELIPS,
          "bottom-4 overflow-hidden bg-linear-to-br from-[#172f73] via-brand-900 to-[#2647a3] lg:right-6",
          "dark:from-[#0b1842] dark:via-[#10235c] dark:to-[#18317a]",
        )}
      >
        <div className="jt-kontur absolute inset-0 opacity-[0.07]" />
      </div>

      {/* Ponsel: pt-16 menurunkan tokoh supaya papan "Penilaian IKSI" di kanan
          atas tidak tertutup saklar tema di pojok halaman. */}
      <div className="relative flex h-full items-center justify-center px-6 pt-16 pb-11 sm:pt-12 sm:pb-14 lg:py-16 lg:pr-24 lg:pl-12">
        <Panggung />
      </div>

      <p className="absolute bottom-8 left-10 hidden items-center gap-3 text-sm font-medium tracking-wide text-white/85 lg:flex">
        <span aria-hidden className="h-0.5 w-8 rounded-full bg-[#ffcd00]" />
        Sudiyono, S.T.
      </p>
    </div>
  );
}

/**
 * Elips yang tepinya menjadi lengkung panel: tepi bawah di ponsel dan tablet,
 * tepi kanan di layar lebar. Di layar lebar tingginya 160% panel dan lebarnya
 * 136%, jadi lengkungnya mundur sekitar 15% lebar panel di tepi atas dan
 * bawah layar (rujukan: sekitar 100 px pada layar 1440 px).
 */
const ELIPS = cn(
  "absolute left-1/2 h-[250%] w-[180%] -translate-x-1/2 rounded-[50%]",
  "lg:bottom-auto lg:left-auto lg:top-1/2 lg:h-[160%] lg:w-[136%] lg:translate-x-0 lg:-translate-y-1/2",
);

/** Pusat mendatar tokoh di dalam gambar (tokoh menempati 0 sampai 76% lebar; papan di kanannya). */
const PUSAT = "left-[38%] top-1/2 -translate-x-1/2 -translate-y-1/2";

/** Tokoh di depan cakram terang, dengan cincin riak dan kilau kecil. */
function Panggung() {
  return (
    <div className="relative w-52 sm:w-64 lg:w-[min(32vw,38rem)]">
      <div
        aria-hidden
        className={cn(
          PUSAT,
          "absolute aspect-square w-[150%] rounded-full bg-[radial-gradient(closest-side,rgba(96,146,255,0.32),transparent)]",
        )}
      />
      <div aria-hidden className={cn(PUSAT, "absolute aspect-square w-[126%] rounded-full border border-white/10")} />
      <div aria-hidden className={cn(PUSAT, "absolute aspect-square w-[107%] rounded-full border border-white/20")} />
      <div
        aria-hidden
        className={cn(
          PUSAT,
          "absolute aspect-square w-[88%] rounded-full shadow-[0_30px_60px_-24px_rgba(4,12,40,0.7)]",
          "bg-[radial-gradient(circle_at_50%_30%,#ffffff_0%,#edf2ff_55%,#d3defb_100%)]",
          "dark:bg-[radial-gradient(circle_at_50%_30%,#e3eafa_0%,#cfdbf6_55%,#b3c5ee_100%)]",
        )}
      />
      {/* Bayang lembut di bawah kaki, supaya tokoh tampak berpijak. */}
      <div aria-hidden className="absolute bottom-[-1.5%] left-[3%] h-[6%] w-[72%] rounded-[50%] bg-[#0b1a45]/25 blur-[6px]" />

      <Kilau className="absolute left-[-4%] top-[10%] size-5 text-[#ffcd00] lg:size-7" />
      <Kilau className="absolute right-[2%] bottom-[14%] size-3.5 text-white/80 lg:size-5" />
      <span aria-hidden className="absolute left-[8%] bottom-[22%] size-1.5 rounded-full bg-white/60 lg:size-2" />

      <Image
        src={tokoh}
        alt=""
        sizes="(min-width: 1024px) 32vw, (min-width: 640px) 16rem, 13rem"
        // `priority` sudah usang di Next.js 16; gambar di atas lipatan dimuat
        // segera lewat loading="eager".
        loading="eager"
        className="relative h-auto w-full"
      />
    </div>
  );
}

/** Kilau bersudut empat, hiasan seperti pada ilustrasi bangunan di beranda. */
function Kilau({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path fill="currentColor" d="M12 0c.7 6.2 3.6 9.6 12 12-8.4 2.4-11.3 5.8-12 12-.7-6.2-3.6-9.6-12-12 8.4-2.4 11.3-5.8 12-12Z" />
    </svg>
  );
}
