import type { ComponentType } from "react";

import { Building2, Route, Sprout, Waves } from "lucide-react";

import type { StatistikBeranda } from "@/lib/data/beranda";

import { AngkaBergerak } from "./angka-bergerak";
import { JudulBagian } from "./judul-bagian";

interface Tile {
  label: string;
  nilai: number;
  satuan?: string;
  catatan: string;
  ikon: ComponentType<{ className?: string }>;
}

/** Deret angka utama, semuanya dihitung dari database saat halaman dibangun. */
export function StatistikBerandaBagian({ statistik: s }: { statistik: StatistikBeranda }) {
  const fmt = new Intl.NumberFormat("id-ID");
  const tile: Tile[] = [
    {
      label: "Daerah Irigasi",
      nilai: s.jumlahDi,
      catatan: `Tersebar di ${fmt.format(s.jumlahUpt)} UPT Regional`,
      ikon: Waves,
    },
    {
      label: "Luas Baku Sawah",
      nilai: Math.round(s.luasBakuHa),
      satuan: "ha",
      catatan: "Luas baku seluruh daerah irigasi",
      ikon: Sprout,
    },
    {
      label: "Panjang Saluran",
      nilai: Math.round(s.panjangSaluranKm),
      satuan: "km",
      catatan: `${fmt.format(s.jumlahRuasSaluran)} ruas saluran irigasi`,
      ikon: Route,
    },
    {
      label: "Bangunan Irigasi",
      nilai: s.totalBangunan,
      catatan: "Bendung, sadap, dan bangunan pelengkap",
      ikon: Building2,
    },
  ];

  return (
    <section aria-labelledby="judul-angka" className="px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8 lg:pt-24">
      <div className="mx-auto max-w-7xl">
        <JudulBagian
          tengah
          label="Dalam Angka"
          judul="Irigasi Temanggung dalam Angka"
          deskripsi="Angka diambil langsung dari basis data jagaTeman dan ikut berubah setiap kali datanya diperbarui."
          idJudul="judul-angka"
        />
        {/* Ponsel: kisi 2 x 2 berukuran ringkas (dulu empat kartu besar
            bertumpuk). Mulai sm ukurannya kembali seperti semula. */}
        <dl className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
          {tile.map((t) => (
            <div
              key={t.label}
              className="jt-muncul relative overflow-hidden rounded-2xl bg-jt-salju p-4 ring-1 ring-jt-garis sm:rounded-3xl sm:p-6"
            >
              <div aria-hidden className="absolute -right-10 -top-10 size-32 rounded-full bg-jt-embun/70 blur-2xl" />
              <span className="relative grid size-9 place-items-center rounded-lg bg-white text-jt-kobalt shadow-sm ring-1 ring-jt-garis sm:size-11 sm:rounded-xl">
                <t.ikon className="size-4.5 sm:size-5" />
              </span>
              <dt className="relative mt-4 text-xs font-semibold text-jt-kabut sm:mt-6 sm:text-sm">{t.label}</dt>
              <dd className="relative mt-1 flex items-baseline gap-1 sm:gap-1.5">
                <span className="text-[1.6rem]/[1.15] font-extrabold tracking-tight text-jt-tinta sm:text-4xl lg:text-[2.6rem]">
                  <AngkaBergerak nilai={t.nilai} />
                </span>
                {t.satuan && <span className="text-sm font-bold text-jt-kabut sm:text-lg">{t.satuan}</span>}
              </dd>
              <dd className="relative mt-1.5 text-xs/snug text-jt-kabut sm:mt-2 sm:text-sm">{t.catatan}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
