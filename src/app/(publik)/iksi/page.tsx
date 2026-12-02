import type { Metadata } from "next";
import Image from "next/image";

import { JudulBagian } from "@/components/publik/beranda/judul-bagian";
import {
  AlurIksi,
  BobotKategoriIksi,
  GRADASI_IKSI,
  ILUSTRASI_IKSI,
  JUMLAH_INDIKATOR_IKSI,
  KATEGORI_IKSI,
  KOMPONEN_IKSI,
  TOPENG_PITA_IKSI,
} from "@/components/publik/iksi/rincian-iksi";
import { KepalaHalaman } from "@/components/publik/kepala-halaman";

export const metadata: Metadata = {
  title: { absolute: "Penilaian IKSI · jagaTeman Kabupaten Temanggung" },
  description:
    "Cara kerja Penilaian Indeks Kinerja Sistem Irigasi (IKSI) di Kabupaten Temanggung: alur penilaian, bobot enam komponen, dan kategori kinerja menurut Permen PUPR Nomor 12/PRT/M/2015.",
};

const ANGKA = [
  { nilai: KOMPONEN_IKSI.length, label: "Komponen Penilaian" },
  { nilai: JUMLAH_INDIKATOR_IKSI, label: "Indikator Tiap Daerah Irigasi" },
  { nilai: KATEGORI_IKSI.length, label: "Kategori Kinerja" },
];

/**
 * Halaman Penilaian IKSI (29 November 2026). User: IKSI bukan bagian utama
 * jagaTeman, jadi beranda cukup memuat sorotannya (SorotanIksi) dan rinciannya
 * pindah ke sini: pengantar berilustrasi, lalu pita hijau berisi alur
 * penilaian serta bobot dan kategori kinerja (dulu section tepat di bawah hero
 * beranda). Tombol ke aplikasi hanya satu, di kartu peluncur biru tua di
 * ujung kartu bobot dan kategori; kartu "Aplikasi Penilaian IKSI" di samping
 * pengantar dihapus (user, 29 November 2026) dan tempatnya diisi ilustrasi.
 *
 * Tanpa kata "petugas" di halaman publik (user, 29 November 2026: "masuk
 * petugas" terasa aneh); yang menilai disebut UPT Regional, tombolnya
 * "Buka Aplikasi Penilaian" (2 Desember 2026, dulu "Mulai menilai").
 *
 * Kepala halaman bersama halaman publik lain (KepalaHalaman). Rute aplikasi
 * IKSI sendiri tetap di /dasbor, /penilaian, dst. (wajib masuk); alamat
 * /iksi sengaja beda dari /penilaian supaya tidak tertukar dengan rute
 * aplikasi itu.
 */
export default function HalamanIksi() {
  const fmt = new Intl.NumberFormat("id-ID");

  return (
    <>
      <KepalaHalaman
        judul="Penilaian IKSI"
        jejak={[{ label: "Layanan" }, { label: "Penilaian IKSI" }]}
        idJudul="judul-halaman-iksi"
      />

      <section aria-labelledby="judul-apa-itu-iksi" className="px-4 pt-12 sm:px-6 lg:px-8 lg:pt-16">
        <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <JudulBagian
              label="Indeks Kinerja Sistem Irigasi"
              judul="Apa Itu IKSI?"
              idJudul="judul-apa-itu-iksi"
              className="max-w-none"
            />
            <div className="jt-muncul mt-6 space-y-4 text-lg leading-relaxed text-jt-kabut">
              <p>
                IKSI menggambarkan kondisi dan kinerja sebuah daerah irigasi dalam satu nilai 0 sampai 100. Nilainya
                disusun dari enam komponen, mulai dari prasarana fisik sampai perkumpulan petani pemakai air, mengikuti
                Permen PUPR Nomor 12/PRT/M/2015.
              </p>
              {/* Deskripsi saja (user, 2 Desember 2026): tanpa membandingkan
                  dengan cara lama ("jangan sebut tidak lagi menggunakan
                  Excel") dan tanpa rincian teknis seperti triwulan atau
                  pemeriksaan Administrator, karena itu sudah dijelaskan alur
                  penilaian di bawahnya. */}
              <p>
                Di Kabupaten Temanggung, penilaian IKSI dilakukan langsung di jagaTeman, supaya kondisi setiap
                daerah irigasi bisa dipantau dari waktu ke waktu.
              </p>
            </div>
            <dl className="jt-muncul mt-8 grid grid-cols-3 gap-3 sm:gap-4">
              {ANGKA.map((a) => (
                <div key={a.label} className="flex flex-col rounded-2xl bg-jt-salju p-4 ring-1 ring-jt-garis sm:p-5">
                  <dt className="text-xs font-medium leading-snug text-jt-kabut sm:text-sm">{a.label}</dt>
                  <dd className="order-first mb-1 text-3xl font-extrabold tracking-[-0.02em] text-jt-kobalt sm:text-4xl">
                    {fmt.format(a.nilai)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Ilustrasi penilaian yang sama dengan sorotan IKSI di beranda,
              pengganti kartu "Aplikasi Penilaian IKSI" (user, 29 November
              2026: tombolnya cukup satu, di kartu bobot dan kategori di bawah).
              Latar gumpalannya sudah bawaan gambar, jadi cocok di latar putih. */}
          <Image
            src={ILUSTRASI_IKSI.src}
            width={ILUSTRASI_IKSI.width}
            height={ILUSTRASI_IKSI.height}
            alt=""
            className="jt-muncul mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none"
          />
        </div>
      </section>

      <section
        aria-labelledby="judul-alur-iksi"
        className="relative isolate mt-16 overflow-hidden pb-28 pt-14 sm:pb-32 lg:mt-20 lg:pb-36 lg:pt-16"
      >
        {/* Seluruh latar pita (gradasi, semburat, kontur) dalam satu lapis
            bertopeng yang memudar di tepi atas dan bawah. Hijaunya paling
            pekat di tengah dan kembali muda di kaki (GRADASI_IKSI), jadi
            pudaran bawah sehalus pudaran atas. */}
        <div
          aria-hidden
          className="absolute inset-0 -z-10"
          style={{ backgroundImage: GRADASI_IKSI, maskImage: TOPENG_PITA_IKSI, WebkitMaskImage: TOPENG_PITA_IKSI }}
        >
          {/* Semburat biru di kiri bawah dan cahaya putih di kanan, supaya hijaunya tidak rata. */}
          <div className="absolute inset-0 bg-[radial-gradient(45%_30%_at_0%_82%,rgba(59,140,255,0.25),transparent_70%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(40%_25%_at_100%_58%,rgba(255,255,255,0.28),transparent_70%)]" />
          {/* Pola kontur bergaris putih, makin jelas ke bawah seiring hijaunya. */}
          <div className="jt-kontur absolute inset-0 opacity-[0.16] mask-[linear-gradient(to_bottom,transparent_20%,#000_60%)]" />
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <JudulBagian
            tengah
            label="Alur Penilaian"
            judul="Dari Lapangan sampai Rekap Kabupaten"
            deskripsi="Empat langkah yang dilalui setiap penilaian, lalu bobot komponen dan kategori yang menentukan nilainya."
            // Lebih gelap dari jt-kabut bawaan: abu-abu itu turun di bawah
            // 4,5 : 1 begitu latarnya mulai hijau.
            kelasDeskripsi="text-jt-tinta/80"
            idJudul="judul-alur-iksi"
          />
          <AlurIksi className="mt-12" />
          <BobotKategoriIksi className="mt-5" />
        </div>
      </section>
    </>
  );
}
