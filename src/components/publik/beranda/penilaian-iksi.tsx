import Link from "next/link";

import { ArrowRight, BadgeCheck, ClipboardCheck, FileSpreadsheet, Send } from "lucide-react";

import { KATALOG_INDIKATOR } from "@/lib/iksi/catalog";
import { INFO_KATEGORI_IKSI } from "@/lib/iksi/scoring";
import type { KategoriIksi } from "@/lib/iksi/types";
import { TAUTAN_IKSI } from "@/lib/publik/tautan";
import { cn } from "@/lib/utils";

import { WARNA_ATAS_IKSI } from "../ombak-air";
import { JudulBagian } from "./judul-bagian";

/** Label komponen di katalog ditulis kapital semua; tampilkan dengan huruf kalimat. */
function hurufKalimat(label: string): string {
  const kecil = label
    .toLowerCase()
    .replace(/\bop\b/g, "OP")
    .replace(/\bp3a\b/g, "P3A");
  return kecil.charAt(0).toUpperCase() + kecil.slice(1);
}

/** Komponen IKSI tingkat pertama (I sampai VI) beserta bobotnya, langsung dari katalog. */
const KOMPONEN = KATALOG_INDIKATOR.filter((n) => n.level === 1).map((n) => ({
  kode: n.kode,
  label: hurufKalimat(n.label),
  bobot: n.bobotAda,
}));

/** Rentang ditulis ulang tanpa tanda pisah; ambangnya sama dengan `kategoriIksi()`. */
const KATEGORI: { kunci: KategoriIksi; rentang: string; warna: string }[] = [
  { kunci: "SANGAT_BAIK", rentang: "80 sampai 100", warna: "bg-kat-sb" },
  { kunci: "BAIK", rentang: "70 sampai 79", warna: "bg-kat-b" },
  { kunci: "KURANG", rentang: "55 sampai 69", warna: "bg-kat-k" },
  { kunci: "JELEK", rentang: "di bawah 55", warna: "bg-kat-j" },
];

/**
 * Latar section: hijau daun (#22b573, palet jagaTeman) yang menebal dari atas
 * ke bawah. Tepi atasnya sudah hijau sangat muda (WARNA_ATAS_IKSI, sama
 * dengan lapis terakhir ombak hero), tipis hanya di sekitar judul, sudah hijau sedang di deretan kartu langkah, pekat
 * mulai kartu bobot, dan sedikit lebih tua di kaki section yang berakhir
 * tegas, tanpa ombak dan tanpa memudar.
 *
 * Titik henti bagian atas memakai rem, bukan persen: tinggi judul sekitar 16
 * sampai 18rem di semua ukuran layar (tinggi section-nya sendiri hampir dua
 * kali lipat di HP), dan rem ikut membesar bersama judul saat ukuran teks
 * dinaikkan lewat menu Aksesibilitas.
 */
const GRADASI_IKSI = `linear-gradient(180deg, ${WARNA_ATAS_IKSI} 0, #d9f2e6 9rem, #b8e8d1 17rem, #7cd2aa 25rem, #3fbf84 50%, #22b573 70%, #1aa065 100%)`;

/**
 * Section Penilaian IKSI, tepat di bawah hero.
 *
 * Urutan warnanya dari atas: biru hero, ombak putih, lalu latar section yang
 * menghijau pelan dari putih sampai hijau daun pekat di kakinya (lihat
 * GRADASI_IKSI). Kartu Akses cepat di bawahnya tidak menumpang, karena batas
 * bawah section ini memang dibuat tegas.
 */
export function PenilaianIksi({ jumlahIndikator }: { jumlahIndikator: number }) {
  const ALUR = [
    {
      ikon: ClipboardCheck,
      judul: "Petugas UPT menilai",
      isi: `Petugas UPT Regional mengisi ${jumlahIndikator} indikator untuk setiap daerah irigasi di wilayahnya.`,
    },
    { ikon: Send, judul: "Penilaian diajukan", isi: "Penilaian yang sudah lengkap dikirim untuk diperiksa." },
    {
      ikon: BadgeCheck,
      judul: "Administrator memverifikasi",
      isi: "Penilaian disetujui, atau dikembalikan kepada petugas untuk direvisi.",
    },
    {
      ikon: FileSpreadsheet,
      judul: "Direkap dan diekspor",
      isi: "Rekap kabupaten tersusun otomatis dan siap diunduh sebagai berkas Excel.",
    },
  ];

  return (
    <section
      id="iksi"
      aria-labelledby="judul-iksi"
      // Margin negatif: judul naik 24 sampai 32 px ke bagian putih padat ombak
      // hero, supaya jarak dari ombak ke judul tidak terlalu renggang. Lembah
      // terdalam lapis terakhir OMBAK_HERO_KE_IKSI ada di 109/200 tinggi
      // ombak, jadi bagian yang tertumpang seluruhnya berwarna WARNA_ATAS_IKSI,
      // sama dengan warna tepi atas gradasi.
      className="relative isolate -mt-6 scroll-mt-20 overflow-hidden pb-20 pt-4 sm:-mt-8 sm:pb-24 lg:pb-28 lg:pt-6"
      style={{ backgroundImage: GRADASI_IKSI }}
    >
      <div aria-hidden className="absolute inset-0 -z-10">
        {/* Semburat biru di kiri bawah: hijau di sisi kiri bergeser ke toska,
            mengingatkan pada warna hero di atasnya. */}
        <div className="absolute inset-0 bg-[radial-gradient(45%_30%_at_0%_82%,rgba(59,140,255,0.25),transparent_70%)]" />
        {/* Cahaya putih di kanan, supaya hijaunya tidak rata. */}
        <div className="absolute inset-0 bg-[radial-gradient(40%_25%_at_100%_58%,rgba(255,255,255,0.28),transparent_70%)]" />
        {/* Pola kontur bergaris putih, makin jelas ke bawah seiring hijaunya. */}
        <div className="jt-kontur absolute inset-0 opacity-[0.16] mask-[linear-gradient(to_bottom,transparent_20%,#000_60%)]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <JudulBagian
          tengah
          label="Penilaian kinerja"
          judul="Penilaian Indeks Kinerja Sistem Irigasi (IKSI)"
          deskripsi="IKSI mengukur kondisi dan kinerja setiap daerah irigasi mengikuti Permen PUPR Nomor 12/PRT/M/2015. Penilaiannya diisi langsung di jagaTeman, tidak lagi lewat berkas Excel terpisah."
          // Lebih gelap dari jt-kabut bawaan: abu-abu itu turun di bawah
          // 4,5 : 1 begitu latarnya mulai hijau, sedangkan tinta 80% tetap
          // di atas 4,5 : 1 bahkan di hijau daun pekat.
          kelasDeskripsi="text-jt-tinta/80"
          idJudul="judul-iksi"
        />

        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {ALUR.map((a, i) => (
            <li
              key={a.judul}
              className="jt-muncul relative overflow-hidden rounded-3xl bg-white p-6 text-jt-tinta shadow-[0_24px_50px_-30px_rgba(10,70,45,0.5)] ring-1 ring-jt-garis/70"
            >
              <span
                aria-hidden
                className="absolute -right-1 -top-3 text-7xl font-extrabold leading-none text-jt-embun/70"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="relative grid size-12 place-items-center rounded-2xl bg-jt-embun text-jt-kobalt">
                <a.ikon className="size-6" aria-hidden />
              </span>
              <h3 className="relative mt-5 text-lg font-bold">
                <span className="sr-only">Langkah {i + 1}: </span>
                {a.judul}
              </h3>
              <p className="relative mt-2 text-sm leading-relaxed text-jt-kabut">{a.isi}</p>
            </li>
          ))}
        </ol>

        <div className="jt-muncul mt-5 grid overflow-hidden rounded-3xl bg-white text-jt-tinta shadow-[0_30px_70px_-35px_rgba(10,70,45,0.6)] ring-1 ring-jt-garis/70 lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-7">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-lg font-bold">Bobot komponen IKSI</h3>
              <span className="text-sm text-jt-kabut">Total 100%</span>
            </div>
            {/* Satu warna, urut sesuai nomor komponen (I sampai VI), dengan
                jalur latar warna lebih muda: lebar batang = bagian dari 100%. */}
            <ul className="mt-6 space-y-4">
              {KOMPONEN.map((k) => (
                <li key={k.kode}>
                  <div className="flex items-baseline justify-between gap-4 text-sm">
                    <span className="font-semibold">
                      <span className="mr-2 inline-block w-6 text-jt-kabut">{k.kode}</span>
                      {k.label}
                    </span>
                    <span className="font-bold tabular-nums">{k.bobot}%</span>
                  </div>
                  <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-jt-embun">
                    <div className="h-full rounded-full bg-jt-kobalt" style={{ width: `${k.bobot}%` }} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-xs text-jt-kabut">Sumber bobot dan kategori: Permen PUPR Nomor 12/PRT/M/2015.</p>
          </div>

          <div className="flex flex-col border-t border-jt-garis bg-jt-salju p-6 sm:p-8 lg:col-span-5 lg:border-l lg:border-t-0">
            <h3 className="text-lg font-bold">Kategori kinerja</h3>
            <ul className="mt-5 grid grid-cols-2 gap-3">
              {KATEGORI.map((k) => (
                <li key={k.kunci} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-jt-garis">
                  <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", k.warna)} />
                  <span>
                    <span className="block text-sm font-semibold">{INFO_KATEGORI_IKSI[k.kunci].singkat}</span>
                    <span className="block text-xs text-jt-kabut">Nilai {k.rentang}</span>
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-8 lg:mt-auto lg:pt-8">
              <Link
                href={TAUTAN_IKSI}
                className="group flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-jt-kobalt px-7 py-3.5 font-bold text-white shadow-[0_14px_30px_-12px_rgba(30,80,230,0.7)] transition-all hover:-translate-y-0.5 hover:bg-jt-kobalt-tua"
              >
                Masuk ke Penilaian IKSI
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
              <p className="mt-3 text-center text-sm text-jt-kabut">
                Khusus petugas UPT dan Administrator yang sudah punya akun.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
