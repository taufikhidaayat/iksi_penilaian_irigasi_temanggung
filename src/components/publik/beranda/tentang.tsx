import Image from "next/image";

import { CircleCheck } from "lucide-react";

import { LOGO } from "@/lib/publik/logo";

import { JudulBagian } from "./judul-bagian";

const LAYANAN = [
  "Peta geospasial jaringan irigasi",
  "Register aset bangunan irigasi",
  "Dokumen O & P dan peraturan irigasi",
  "Penilaian kinerja (IKSI) tiap triwulan",
];

export function Tentang({ jumlahUpt }: { jumlahUpt: number | null }) {
  return (
    <section id="tentang" aria-labelledby="judul-tentang" className="scroll-mt-20 px-4 pt-24 sm:px-6 lg:px-8 lg:pt-28">
      <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-2 lg:gap-16">
        <div className="jt-muncul relative">
          <div className="relative aspect-4/3 overflow-hidden rounded-[2rem] shadow-[0_40px_80px_-40px_rgba(10,31,92,0.55)]">
            <Image
              src="/img/ilustrasi-masuk.png"
              alt="Saluran irigasi kecil mengalir di antara hamparan sawah hijau"
              fill
              sizes="(min-width: 1024px) 45vw, 92vw"
              className="object-cover"
            />
            <div aria-hidden className="absolute inset-0 bg-linear-to-t from-jt-malam/70 via-jt-malam/10 to-transparent" />
            <p className="absolute inset-x-6 bottom-6 max-w-xs text-lg font-bold leading-snug text-white">
              Air yang terjaga, sawah yang terairi.
            </p>
          </div>

          <div className="absolute -bottom-8 -right-3 flex items-center gap-3 rounded-2xl bg-white p-4 shadow-[0_24px_50px_-24px_rgba(10,31,92,0.5)] ring-1 ring-jt-garis sm:-right-6">
            <Image src={LOGO.ikon} alt="" data-a11y-logo className="h-10 w-auto" />
            <div>
              <p className="text-sm font-bold text-jt-tinta">Bidang Sumber Daya Air</p>
              <p className="text-xs text-jt-kabut">
                {jumlahUpt ? `Bersama ${jumlahUpt} UPT Regional` : "Dinas PUPR Kabupaten Temanggung"}
              </p>
            </div>
          </div>
        </div>

        <div>
          <JudulBagian label="Tentang kami" judul="jagaTeman, Jaringan Irigasi Temanggung" idJudul="judul-tentang" />
          <div className="jt-muncul mt-6 space-y-4 text-lg leading-relaxed text-jt-kabut">
            <p>
              jagaTeman adalah portal informasi jaringan irigasi Kabupaten Temanggung yang dikelola Bidang Sumber Daya
              Air, Dinas Pekerjaan Umum dan Penataan Ruang Kabupaten Temanggung.
            </p>
            <p>
              Di sini tersedia informasi daerah irigasi, bangunan pengambilan (bendung), bangunan pembawa (saluran),
              bangunan pembuang, dan bangunan pelengkap dalam bentuk peta geospasial, beserta dokumen operasi dan
              pemeliharaan irigasi serta peraturan yang terkait.
            </p>
          </div>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {LAYANAN.map((l) => (
              <li key={l} className="jt-muncul flex items-start gap-3 rounded-2xl bg-jt-salju p-4 ring-1 ring-jt-garis">
                <CircleCheck className="mt-0.5 size-5 shrink-0 text-jt-daun" aria-hidden />
                <span className="text-sm font-semibold text-jt-tinta">{l}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
