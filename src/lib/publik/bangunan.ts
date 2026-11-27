import indeks from "./peta-indeks.json";

/**
 * Sepuluh jenis bangunan irigasi yang punya lapisan sendiri di peta
 * jagaTeman (/peta), sama dengan sepuluh berkas GIS Dinas (1. bendung sampai
 * 10. bangunan ukur). Saluran irigasi termasuk: bangunan pembawa. Datanya
 * lewat `npm run peta:impor` (lihat scripts/peta-impor.mjs).
 *
 * Ilustrasinya SVG gaya datar isometrik buatan jagaTeman, dibuat oleh
 * scripts/ilustrasi-bangunan.mjs. Tiap jenis punya dua versi: dengan latar
 * gumpalan berwarna khas jenisnya (untuk kartu, menu, dan panel peta berlatar
 * terang) dan polos (untuk hero berlatar biru gelap).
 */
export type KunciBangunan =
  | "bendung"
  | "saluran"
  | "sadap"
  | "ukur"
  | "talang"
  | "terjunan"
  | "gorong-gorong"
  | "pelimpah"
  | "jembatan"
  | "pengaman";

export interface InfoBangunan {
  kunci: KunciBangunan;
  nama: string;
  fungsi: string;
  /** Jumlah di berkas GIS terbaru. */
  jumlah: number;
  /** Satuan jumlahnya: saluran dan pengaman dicatat per ruas. */
  satuan: "bangunan" | "ruas";
  gambar: { src: string; width: number; height: number };
  /** Versi tanpa latar gumpalan, untuk latar gelap. */
  gambarPolos: { src: string; width: number; height: number };
  /** Halaman peta dengan hanya lapisan ini yang tampil. */
  peta: string;
}

const UKURAN_ILUSTRASI = { width: 480, height: 360 };
const ilustrasi = (kunci: KunciBangunan) => ({
  gambar: { src: `/img/jagateman/bangunan/${kunci}.svg`, ...UKURAN_ILUSTRASI },
  gambarPolos: { src: `/img/jagateman/bangunan/${kunci}-polos.svg`, ...UKURAN_ILUSTRASI },
});

export const TAUTAN_PETA = "/peta";
export const tautanPeta = (kunci?: KunciBangunan | "daerah-irigasi") =>
  kunci ? `${TAUTAN_PETA}?lapisan=${kunci}` : TAUTAN_PETA;

const jumlahDi = (kunci: KunciBangunan) => indeks.lapisan[kunci].jumlah;

const DATA: (Omit<InfoBangunan, "gambar" | "gambarPolos" | "peta" | "jumlah" | "satuan"> & { satuan?: "ruas" })[] = [
  {
    kunci: "bendung",
    nama: "Bendung",
    fungsi: "Bangunan melintang sungai yang menaikkan muka air agar bisa dialirkan ke saluran irigasi.",
  },
  {
    kunci: "saluran",
    nama: "Saluran irigasi",
    fungsi: "Jalur pembawa air dari bendung menuju bangunan bagi dan sadap, sampai ke petak-petak sawah.",
    satuan: "ruas",
  },
  {
    kunci: "sadap",
    nama: "Sadap & bagi",
    fungsi: "Bangunan berpintu yang membagi dan mengatur air dari saluran ke saluran yang lebih kecil dan petak sawah.",
  },
  {
    kunci: "ukur",
    nama: "Bangunan ukur",
    fungsi: "Mengukur banyaknya air yang mengalir, supaya pembagian air ke tiap petak bisa diatur dengan tepat.",
  },
  {
    kunci: "talang",
    nama: "Talang",
    fungsi: "Saluran yang dibawa melintas di atas lembah, sungai, atau jalan dengan tiang penyangga.",
  },
  {
    kunci: "terjunan",
    nama: "Terjunan",
    fungsi: "Menurunkan muka air di medan curam supaya aliran tidak menggerus dasar saluran.",
  },
  {
    kunci: "gorong-gorong",
    nama: "Gorong-gorong",
    fungsi: "Saluran tertutup yang membawa air melintas di bawah jalan atau tanggul.",
  },
  {
    kunci: "pelimpah",
    nama: "Pelimpah & pembuang",
    fungsi: "Membuang kelebihan air dari saluran supaya saluran tidak meluap.",
  },
  {
    kunci: "jembatan",
    nama: "Jembatan",
    fungsi: "Penyeberangan di atas saluran irigasi untuk warga, kendaraan, dan petugas operasi.",
  },
  {
    kunci: "pengaman",
    nama: "Pengaman saluran",
    fungsi: "Talud atau dinding penahan yang menjaga tebing saluran dari longsor dan gerusan air.",
    satuan: "ruas",
  },
];

export const BANGUNAN: InfoBangunan[] = DATA.map((b) => ({
  ...b,
  ...ilustrasi(b.kunci),
  jumlah: jumlahDi(b.kunci),
  satuan: b.satuan ?? "bangunan",
  peta: tautanPeta(b.kunci),
}));

export function bangunan(kunci: KunciBangunan): InfoBangunan {
  const b = BANGUNAN.find((x) => x.kunci === kunci);
  if (!b) throw new Error(`Bangunan tidak dikenal: ${kunci}`);
  return b;
}
