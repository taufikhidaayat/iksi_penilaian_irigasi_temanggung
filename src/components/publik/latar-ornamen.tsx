import { cn } from "@/lib/utils";

import { OrnamenKeris, OrnamenKudaLumping } from "./ornamen-budaya";

/**
 * Latar biru malam berornamen: bagian Galeri di beranda dan kepala halaman
 * publik (KepalaHalaman: /galeri, /iksi). Isinya gradien,
 * dua cahaya lembut, dan ornamen budaya Temanggung yang samar. Kuda lumping
 * di kanan bergoyang pelan (dimatikan bila pengunjung meminta gerakan
 * dikurangi), keris miring di kiri.
 *
 * Kesamarannya diukur di layar: kuda lumping kuning muda 12% (desain user
 * sejak 29 November 2026, siluet kertas potong; isi siluetnya hanya 30% dari
 * itu, garis hiasnya penuh) dan keris putih 6% tetap terlihat di atas biru
 * malam tanpa mengganggu teks putih di depannya.
 *
 * `kepalaHalaman`: pita pendek di puncak halaman (sekitar 300 px termasuk
 * navbar), jadi ornamennya diperkecil dan diletakkan di bawah navbar; bagian
 * bawah kuda lumping boleh terpotong tepi pita.
 */
export function LatarOrnamen({ kepalaHalaman = false }: { kepalaHalaman?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(160deg,#06133b_0%,#0a1f5c_48%,#13398f_100%)]" />
      <div className="absolute -right-40 -top-48 size-144 rounded-full bg-jt-kobalt/30 blur-3xl" />
      <div className="absolute -bottom-56 -left-40 size-128 rounded-full bg-jt-azure/15 blur-3xl" />

      <div
        className={cn(
          "absolute origin-[40%_70%] text-[#ffd27a]/12 motion-safe:animate-jt-jaran",
          kepalaHalaman
            ? "-right-20 top-20 w-72 sm:-right-6 sm:w-80 lg:right-[5%] lg:top-[4.5rem] lg:w-104"
            : "-right-32 top-4 w-120 sm:-right-24 lg:-right-10 lg:top-6 lg:w-184",
        )}
      >
        <OrnamenKudaLumping className="w-full" />
      </div>

      <OrnamenKeris
        className={cn(
          "absolute w-auto text-white/6",
          kepalaHalaman
            ? "-left-12 top-14 h-72 -rotate-24 lg:left-[4%] lg:top-10 lg:h-88"
            : "-left-20 -top-10 h-112 -rotate-28 lg:-left-8 lg:h-160",
        )}
      />
    </div>
  );
}
