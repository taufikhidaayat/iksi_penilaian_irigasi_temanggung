import Link from "next/link";
import type { ReactNode } from "react";

import { ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Tombol kapsul bergaris tepi dengan panah chevron berlingkar di kanan, untuk
 * "Lihat Semua" (Galeri) dan "Buka Peta Interaktif Lengkap" (Peta) di beranda.
 *
 * Satu tombol utuh: seluruh kapsul (teks dan panah) berubah saat disorot,
 * bukan panahnya saja (permintaan user 28 November 2026).
 *   - Latar gelap (pita Galeri): tulisan kuning muda, saat disorot terisi
 *     kuning muda dengan tulisan biru malam.
 *   - Latar terang (bagian Peta; user 30 November 2026: tautan teks polos
 *     "terlalu simple", minta "kayak yang section galeri ini tapi sesuaikan
 *     warnanya"): tulisan biru malam, lingkaran panah kuning emas, saat
 *     disorot terisi biru malam bertulisan putih. Paduan kuning dan biru yang
 *     sama dengan lencana judul bagian.
 */
export function TautanLihatSemua({
  href,
  children,
  gelap = false,
  className,
}: {
  href: string;
  children: ReactNode;
  gelap?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-3 rounded-full py-1.5 pl-5 pr-1.5 font-semibold ring-1 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4",
        gelap
          ? "text-[#ffd27a] ring-[#ffd27a]/45 hover:bg-[#ffd27a] hover:text-jt-malam hover:ring-[#ffd27a] focus-visible:ring-[#ffd27a]/50"
          : "text-jt-malam ring-jt-malam/20 hover:bg-jt-malam hover:text-white hover:ring-jt-malam focus-visible:ring-jt-emas/50",
        className,
      )}
    >
      {children}
      <span
        className={cn(
          "grid size-9 place-items-center rounded-full transition-colors duration-200",
          gelap ? "bg-[#ffd27a]/15 group-hover:bg-jt-malam group-hover:text-[#ffd27a]" : "bg-jt-emas/20 text-jt-malam group-hover:bg-jt-emas",
        )}
      >
        <ChevronRight
          className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
          aria-hidden
        />
      </span>
    </Link>
  );
}
