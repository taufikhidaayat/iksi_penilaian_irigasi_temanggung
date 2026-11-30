import Image from "next/image";

import { cn } from "@/lib/utils";

// Static import: alamatnya berisi hash isi berkas, jadi kalau ikonnya dibuat
// ulang tidak tertahan cache peramban (gotcha 47 PROGRESS.md).
import tugu from "../../../../public/img/jagateman/ikon/tugu.webp";

/**
 * Lencana label bagian: kapsul kuning bergradasi dengan medali tugu
 * Temanggung yang menyembul keluar dari kapsul, lalu label huruf kapital biru
 * malam. Ikon tugunya buatan user, diwarnai seperti Tugu Jam Temanggung dalam
 * palet situs (`npm run ikon:tugu`); hiasan (alt kosong), labelnya teks biasa.
 *
 * Riwayat 30 November 2026: rujukan bentuk lencana "PENGUMUMAN" portal Pemda
 * DIY. Warna biru kobalt ditolak ("kesannya kayak biru semua"), merah juga
 * ("tiba-tiba merah, ga sesuai color palet"); jadinya paduan kuning dan biru.
 * Lalu kapsul polos dinilai "terlalu simple"; dari empat pilihan yang
 * digambar, user memilih medali menyembul ("bagus bgt"), senada dengan tokoh
 * MATUR yang keluar dari kartunya.
 *
 * Ukuran: kapsul 32 px, medali 46 px dengan bingkai emas 2,5 px dan cincin
 * pemisah 5 px, jadi medali menyembul 12 px di atas dan bawah kapsul. `mb-3`
 * memesan ruang di bawah (sebelum judul); di atas medali cukup menumpang ke
 * jarak atas bagian (user, 30 November 2026: jarak antarbagian "terlalu
 * lebar"). Medali bergeser 4 px keluar dari tepi kiri kapsul.
 * Di latar gelap kapsulnya sama (penanda bagian seragam di seluruh situs),
 * hanya cincin pemisahnya tembus pandang, bukan putih.
 *
 * Berkas ikon cuma sekitar 7 KB, jadi disajikan apa adanya (`unoptimized`).
 */
export function LencanaBagian({
  label,
  gelap = false,
  className,
}: {
  label: string;
  gelap?: boolean;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "relative mb-3 inline-flex h-8 items-center rounded-full pl-13 pr-4.5 text-[0.8rem] font-extrabold uppercase leading-none tracking-[0.14em] text-jt-malam",
        "bg-[linear-gradient(90deg,#ffe9a0_0%,#fff6d8_55%,#fffbec_100%)] shadow-[inset_0_0_0_1px_rgba(245,172,0,0.45),0_10px_22px_-14px_rgba(200,132,0,0.75)]",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute -left-1 top-1/2 grid size-11.5 -translate-y-1/2 place-items-center rounded-full bg-[radial-gradient(circle_at_50%_35%,#fff_0%,#fff_55%,#fff4cf_100%)]",
          gelap
            ? "shadow-[0_0_0_2.5px_var(--color-jt-emas),0_0_0_5px_rgba(255,255,255,0.18),0_8px_16px_-6px_rgba(0,0,0,0.6)]"
            : "shadow-[0_0_0_2.5px_var(--color-jt-emas),0_0_0_5px_#ffffff,0_8px_16px_-6px_rgba(10,31,92,0.45)]",
        )}
      >
        <Image src={tugu} alt="" unoptimized data-a11y-tetap className="h-7.5 w-auto" />
      </span>
      {label}
    </p>
  );
}

/**
 * Garis hias di bawah judul: dua garis yang memudar ke luar dan satu titik di
 * tengah, seperti pemisah judul portal Pemda DIY. Di latar terang garisnya
 * kuning emas dan titiknya biru malam berlingkar kuning (paduan kuning dan
 * biru). Di judul rata kiri, garis kirinya pendek dan tegas supaya hiasannya
 * tetap berpangkal di tepi teks.
 */
function GarisHias({ tengah, gelap }: { tengah: boolean; gelap: boolean }) {
  const warnaGaris = gelap ? "to-[#ffd27a]" : "to-jt-emas";
  return (
    <div aria-hidden className={cn("mt-5 flex items-center gap-2", tengah && "justify-center")}>
      <span
        className={cn(
          "h-0.5 rounded-full",
          tengah ? cn("w-12 bg-linear-to-r from-transparent", warnaGaris) : gelap ? "w-6 bg-[#ffd27a]" : "w-6 bg-jt-emas",
        )}
      />
      <span className={cn("size-2 rounded-full ring-4", gelap ? "bg-[#ffd27a] ring-[#ffd27a]/20" : "bg-jt-malam ring-jt-emas/30")} />
      <span className={cn("h-0.5 w-12 rounded-full bg-linear-to-l from-transparent", warnaGaris)} />
    </div>
  );
}

/**
 * Judul bagian situs publik: lencana bertugu, judul besar, garis hias bertitik,
 * dan deskripsi (rujukan user 30 November 2026: judul bagian "Pengumuman
 * Terbaru" portal Pemda DIY). Dulu label kecil diapit garis tipis.
 */
export function JudulBagian({
  label,
  judul,
  deskripsi,
  idJudul,
  tengah = false,
  gelap = false,
  kelasDeskripsi,
  className,
}: {
  label: string;
  judul: string;
  deskripsi?: string;
  idJudul?: string;
  tengah?: boolean;
  gelap?: boolean;
  /** Kelas tambahan untuk deskripsi, mis. warna teks yang lebih gelap di latar berwarna. */
  kelasDeskripsi?: string;
  /** Kelas tambahan untuk pembungkus, mis. `max-w-none` supaya judul muat satu baris. */
  className?: string;
}) {
  return (
    <div className={cn("jt-muncul max-w-2xl", tengah && "mx-auto text-center", className)}>
      {/* Rata kiri: kapsul digeser 9 px (medali keluar 4 px + cincin 5 px), jadi
          tepi luar medali lurus dengan tepi judul dan deskripsi. */}
      <LencanaBagian label={label} gelap={gelap} className={tengah ? undefined : "ml-2.25"} />
      <h2
        id={idJudul}
        className={cn(
          "mt-4 text-3xl font-extrabold leading-[1.15] tracking-[-0.015em] sm:text-[2.6rem]",
          gelap ? "text-white" : "text-jt-tinta",
        )}
      >
        {judul}
      </h2>
      <GarisHias tengah={tengah} gelap={gelap} />
      {deskripsi && (
        <p className={cn("mt-5 text-lg leading-relaxed", gelap ? "text-white/85" : "text-jt-kabut", kelasDeskripsi)}>
          {deskripsi}
        </p>
      )}
    </div>
  );
}
