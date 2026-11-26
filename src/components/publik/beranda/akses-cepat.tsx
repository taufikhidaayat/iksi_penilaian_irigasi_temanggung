import Link from "next/link";
import type { ComponentType } from "react";

import { ArrowRight, ArrowUpRight, ClipboardCheck, FileText, MapPinned } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";

import { DOKUMEN_OP, TAUTAN_IKSI, TAUTAN_MATUR, TAUTAN_PETA } from "@/lib/publik/tautan";
import { cn } from "@/lib/utils";

interface KartuAkses {
  judul: string;
  deskripsi: string;
  aksi: string;
  href: string;
  ikon: ComponentType<{ className?: string }>;
  eksternal?: boolean;
  lencana?: string;
  wa?: boolean;
}

const KARTU: KartuAkses[] = [
  {
    judul: "Peta irigasi",
    deskripsi: "Bangunan, saluran, dan batas daerah irigasi se-kabupaten dalam satu peta interaktif.",
    aksi: "Buka peta",
    href: TAUTAN_PETA,
    ikon: MapPinned,
  },
  {
    judul: "Penilaian IKSI",
    deskripsi: "Penilaian kinerja daerah irigasi oleh petugas UPT Regional setiap triwulan.",
    aksi: "Masuk",
    href: TAUTAN_IKSI,
    ikon: ClipboardCheck,
    lencana: "Petugas",
  },
  {
    judul: "O & P irigasi",
    deskripsi: "Dokumen operasi dan pemeliharaan jaringan irigasi Kabupaten Temanggung.",
    aksi: "Buka dokumen",
    href: DOKUMEN_OP,
    ikon: FileText,
    eksternal: true,
  },
  {
    judul: "MATUR",
    deskripsi: "Tanya dan lapor seputar irigasi lewat WhatsApp Bidang SDA.",
    aksi: "Chat sekarang",
    href: TAUTAN_MATUR,
    ikon: FaWhatsapp,
    eksternal: true,
    wa: true,
  },
];

/**
 * Empat kartu tepat di bawah section IKSI. Section itu berakhir tegas di
 * hijau pekat (tanpa ombak dan tanpa memudar), jadi kartu ini berdiri di
 * latar putih dengan jarak atasnya sendiri, tidak menumpang ke section IKSI.
 */
export function AksesCepat() {
  return (
    <section aria-label="Akses cepat" className="px-4 pt-16 sm:px-6 lg:px-8 lg:pt-20">
      <ul className="mx-auto grid max-w-7xl gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {KARTU.map((k) => (
          <li key={k.judul}>
            <Kartu kartu={k} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Kartu({ kartu: k }: { kartu: KartuAkses }) {
  const Ikon = k.ikon;
  const Panah = k.eksternal ? ArrowUpRight : ArrowRight;
  const kelas =
    "group flex h-full flex-col rounded-3xl bg-white p-6 shadow-[0_24px_60px_-28px_rgba(10,31,92,0.45)] ring-1 ring-jt-garis transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_32px_70px_-30px_rgba(30,80,230,0.5)] hover:ring-jt-kobalt/30";
  const isi = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            "grid size-12 place-items-center rounded-2xl transition-transform duration-300 group-hover:scale-110",
            k.wa ? "bg-jt-wa/10 text-jt-wa" : "bg-jt-embun text-jt-kobalt",
          )}
        >
          <Ikon className="size-6" />
        </span>
        {k.lencana && (
          <span className="rounded-full bg-jt-salju px-2.5 py-1 text-xs font-semibold text-jt-kabut ring-1 ring-jt-garis">
            {k.lencana}
          </span>
        )}
      </div>
      <h2 className="mt-5 text-lg font-bold text-jt-tinta">{k.judul}</h2>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-jt-kabut">{k.deskripsi}</p>
      <span className={cn("mt-5 inline-flex items-center gap-1.5 text-sm font-semibold", k.wa ? "text-jt-wa" : "text-jt-kobalt")}>
        {k.aksi}
        <Panah className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
      </span>
    </>
  );

  if (k.eksternal) {
    return (
      <a href={k.href} target="_blank" rel="noopener noreferrer" className={kelas}>
        {isi}
        <span className="sr-only"> (membuka tab baru)</span>
      </a>
    );
  }
  if (k.href.startsWith("#")) {
    return (
      <a href={k.href} className={kelas}>
        {isi}
      </a>
    );
  }
  return (
    <Link href={k.href} className={kelas}>
      {isi}
    </Link>
  );
}
