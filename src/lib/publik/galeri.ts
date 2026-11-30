/**
 * Isi galeri kegiatan jagaTeman: halaman /galeri dan bagian Galeri di beranda.
 *
 * Foto dari folder "kegiatan" yang dikirim user (28 November 2026), sudah
 * diubah ke WebP oleh `npm run galeri:foto` (src/assets/galeri). Judul diambil
 * dari nama berkas aslinya, salah ketiknya dibetulkan. Foto yang jelas satu
 * rangkaian (mis. "Pemeliharaan saluran irigasi" 1 sampai 4) dijadikan satu
 * album.
 *
 * URUTAN ALBUM = URUTAN TAMPIL, yang paling atas dianggap paling baru. Tanggal
 * belum ada datanya; Sidang Komisi Irigasi diletakkan paling atas atas
 * permintaan user karena itulah kegiatan terbaru. Bila nanti tanggalnya ada,
 * isi `tanggal` (YYYY-MM-DD): kartu dan modal langsung menampilkannya.
 *
 * Menambah foto: jalankan `npm run galeri:foto -- "<folder>"`, impor berkas
 * WebP-nya di bawah, lalu tambahkan album baru (atau foto di album yang sudah
 * ada). Foto diimpor statis, bukan lewat alamat /public, supaya alamatnya
 * berisi hash isi berkas (lihat gotcha 47 di PROGRESS.md) dan Next membuatkan
 * versi buram untuk ditampilkan selagi foto dimuat.
 */
import type { StaticImageData } from "next/image";

import bendungDiSiglodog from "@/assets/galeri/bendung-di-siglodog.webp";
import gotongRoyongPemeliharaanDiTegalwungu from "@/assets/galeri/gotong-royong-pemeliharaan-di-tegalwungu.webp";
import gotongRoyongPemeliharaanSaluran from "@/assets/galeri/gotong-royong-pemeliharaan-saluran.webp";
import gotongRoyongPerbaikanSaluran1 from "@/assets/galeri/gotong-royong-perbaikan-saluran-1.webp";
import gotongRoyongPerbaikanSaluran2 from "@/assets/galeri/gotong-royong-perbaikan-saluran-2.webp";
import gotongRoyongPerbaikanSaluran3 from "@/assets/galeri/gotong-royong-perbaikan-saluran-3.webp";
import identifikasiKebocoranSaluran from "@/assets/galeri/identifikasi-kebocoran-saluran.webp";
import lombaPengelolaanIrigasiJateng from "@/assets/galeri/lomba-pengelolaan-irigasi-jateng.webp";
import operasiPemeliharaanSaluran1 from "@/assets/galeri/operasi-pemeliharaan-saluran-1.webp";
import operasiPemeliharaanSaluran2 from "@/assets/galeri/operasi-pemeliharaan-saluran-2.webp";
import pelaksanaanEPaksi from "@/assets/galeri/pelaksanaan-e-paksi.webp";
import pemantauanKementerianPuDiAjiJaya from "@/assets/galeri/pemantauan-kementerian-pu-di-aji-jaya.webp";
import pemantauanPintuIrigasi from "@/assets/galeri/pemantauan-pintu-irigasi.webp";
import pemantauanSaluran from "@/assets/galeri/pemantauan-saluran.webp";
import pemberdayaanP3a1 from "@/assets/galeri/pemberdayaan-p3a-1.webp";
import pemberdayaanP3a2 from "@/assets/galeri/pemberdayaan-p3a-2.webp";
import pemeliharaanPintuAir from "@/assets/galeri/pemeliharaan-pintu-air.webp";
import pemeliharaanSaluran1 from "@/assets/galeri/pemeliharaan-saluran-1.webp";
import pemeliharaanSaluran2 from "@/assets/galeri/pemeliharaan-saluran-2.webp";
import pemeliharaanSaluran3 from "@/assets/galeri/pemeliharaan-saluran-3.webp";
import pemeliharaanSaluran4 from "@/assets/galeri/pemeliharaan-saluran-4.webp";
import penangananDaruratDiDepok from "@/assets/galeri/penanganan-darurat-di-depok.webp";
import penelusuranJaringanGp3a from "@/assets/galeri/penelusuran-jaringan-gp3a.webp";
import pengecekanPintuPengurasBendung from "@/assets/galeri/pengecekan-pintu-penguras-bendung.webp";
import penilaianIksi from "@/assets/galeri/penilaian-iksi.webp";
import saluranDiSinongko from "@/assets/galeri/saluran-di-sinongko.webp";
import saluranGendong from "@/assets/galeri/saluran-gendong.webp";
import saluranPrecastDiKalimandang from "@/assets/galeri/saluran-precast-di-kalimandang.webp";
import saluranPrecastDiSemiling from "@/assets/galeri/saluran-precast-di-semiling.webp";
import saluranTanah from "@/assets/galeri/saluran-tanah.webp";
import sidangKomisiIrigasi1 from "@/assets/galeri/sidang-komisi-irigasi-1.webp";
import sidangKomisiIrigasi2 from "@/assets/galeri/sidang-komisi-irigasi-2.webp";
import surveiPengelolaanAset from "@/assets/galeri/survei-pengelolaan-aset.webp";
import surveiSaluran from "@/assets/galeri/survei-saluran.webp";
import surveiSaluranPutus from "@/assets/galeri/survei-saluran-putus.webp";

import { TAUTAN_GALERI } from "./tautan";

export type KunciKategoriGaleri = "kelembagaan" | "pemeliharaan" | "pemantauan" | "penilaian" | "jaringan";

export interface KategoriGaleri {
  kunci: KunciKategoriGaleri;
  label: string;
}

/** Urutan tombol saring di /galeri. */
export const KATEGORI_GALERI: readonly KategoriGaleri[] = [
  { kunci: "kelembagaan", label: "Kelembagaan" },
  { kunci: "pemeliharaan", label: "Operasi & Pemeliharaan" },
  { kunci: "pemantauan", label: "Pemantauan & Survei" },
  { kunci: "penilaian", label: "Penilaian & Aset" },
  { kunci: "jaringan", label: "Jaringan Irigasi" },
];

export interface FotoGaleri {
  gambar: StaticImageData;
  /** Teks pengganti untuk pembaca layar: apa yang tampak di foto. */
  alt: string;
  /** Keterangan khusus foto ini, mis. lokasinya bila berbeda dari foto lain di album. */
  keterangan?: string;
  /** `object-position` saat foto dipotong menjadi sampul kartu. Bawaannya tengah. */
  posisi?: string;
}

export interface AlbumGaleri {
  /** Bagian alamat (/galeri?album=<slug>). Jangan diubah setelah tayang: tautan yang sudah dibagikan akan putus. */
  slug: string;
  judul: string;
  kategori: KunciKategoriGaleri;
  /** Daerah irigasi atau tempat kegiatan, bila diketahui. */
  lokasi?: string;
  /** Tanggal kegiatan, YYYY-MM-DD. Kosong = tidak ditampilkan. */
  tanggal?: string;
  /** Uraian singkat kegiatan untuk modal. */
  keterangan?: string;
  /** Foto pertama menjadi sampul. */
  foto: [FotoGaleri, ...FotoGaleri[]];
}

export const ALBUM_GALERI: readonly AlbumGaleri[] = [
  {
    // Judul sesuai tulisan di layar ruang sidang pada fotonya.
    slug: "sidang-ii-komisi-irigasi-2026",
    judul: "Sidang II Komisi Irigasi Kabupaten Temanggung Tahun 2026",
    kategori: "kelembagaan",
    foto: [
      { gambar: sidangKomisiIrigasi1, alt: "Peserta Sidang Komisi Irigasi berfoto bersama di aula" },
      { gambar: sidangKomisiIrigasi2, alt: "Peserta Sidang Komisi Irigasi menyimak paparan di aula" },
    ],
  },
  {
    slug: "penilaian-iksi",
    judul: "Pelaksanaan Penilaian Indeks Kinerja Sistem Irigasi (IKSI)",
    kategori: "penilaian",
    foto: [{ gambar: penilaianIksi, alt: "Tim penilai meninjau bangunan irigasi di antara rimbunan bambu" }],
  },
  {
    slug: "pemantauan-kementerian-pu-di-aji-jaya",
    judul: "Pemantauan Kementerian PU di Saluran Irigasi D.I. Aji Jaya",
    kategori: "pemantauan",
    lokasi: "D.I. Aji Jaya",
    foto: [
      {
        gambar: pemantauanKementerianPuDiAjiJaya,
        alt: "Tim Kementerian PU dan petugas menyusuri saluran irigasi D.I. Aji Jaya",
      },
    ],
  },
  {
    slug: "gotong-royong-perbaikan-saluran",
    judul: "Gotong-Royong Perbaikan Saluran Irigasi",
    kategori: "pemeliharaan",
    foto: [
      { gambar: gotongRoyongPerbaikanSaluran1, alt: "Warga bergotong-royong mengangkut material perbaikan saluran" },
      { gambar: gotongRoyongPerbaikanSaluran2, alt: "Warga mengolah pasir dan semen di tepi saluran yang diperbaiki" },
      { gambar: gotongRoyongPerbaikanSaluran3, alt: "Warga bekerja bersama di sepanjang saluran irigasi" },
    ],
  },
  {
    slug: "pemberdayaan-p3a",
    judul: "Pemberdayaan Kelompok Petani Pemakai Air (P3A)",
    kategori: "kelembagaan",
    foto: [
      { gambar: pemberdayaanP3a1, alt: "Pertemuan kelompok P3A di aula, peserta duduk mengelilingi meja" },
      { gambar: pemberdayaanP3a2, alt: "Peserta pemberdayaan kelompok P3A berfoto bersama di aula" },
    ],
  },
  {
    slug: "lomba-pengelolaan-irigasi-jateng",
    judul: "Penilaian Lomba Pengelolaan Irigasi Tingkat Provinsi Jawa Tengah",
    kategori: "penilaian",
    foto: [
      {
        gambar: lombaPengelolaanIrigasiJateng,
        alt: "Tim penilai lomba meninjau pintu air di bawah rumah jaga bangunan irigasi",
      },
    ],
  },
  {
    slug: "pemeliharaan-saluran",
    judul: "Pemeliharaan Saluran Irigasi",
    kategori: "pemeliharaan",
    foto: [
      { gambar: pemeliharaanSaluran1, alt: "Petugas membersihkan dasar saluran irigasi" },
      { gambar: pemeliharaanSaluran2, alt: "Petugas membersihkan saluran berdinding pasangan batu" },
      { gambar: pemeliharaanSaluran3, alt: "Dua petugas mengangkat endapan dari dalam saluran" },
      { gambar: pemeliharaanSaluran4, alt: "Petugas membersihkan saluran di tepi sawah" },
    ],
  },
  {
    slug: "pelaksanaan-e-paksi",
    judul: "Pelaksanaan e-PAKSI",
    kategori: "penilaian",
    foto: [{ gambar: pelaksanaanEPaksi, alt: "Petugas meninjau saluran di samping jembatan bambu di tengah ladang" }],
  },
  {
    slug: "penelusuran-jaringan-gp3a",
    judul: "Penelusuran Jaringan Irigasi bersama GP3A",
    kategori: "pemantauan",
    foto: [
      {
        gambar: penelusuranJaringanGp3a,
        alt: "Petugas berswafoto bersama anggota GP3A yang memeriksa aliran saluran",
        posisi: "60% 50%",
      },
    ],
  },
  {
    slug: "gotong-royong-pemeliharaan-saluran",
    judul: "Gotong-Royong Pemeliharaan Saluran Irigasi",
    kategori: "pemeliharaan",
    foto: [
      {
        gambar: gotongRoyongPemeliharaanDiTegalwungu,
        alt: "Warga bergotong-royong membersihkan saluran irigasi D.I. Tegalwungu",
        keterangan: "D.I. Tegalwungu",
      },
      { gambar: gotongRoyongPemeliharaanSaluran, alt: "Warga membersihkan saluran irigasi berdinding beton" },
    ],
  },
  {
    slug: "penanganan-darurat-di-depok",
    judul: "Penanganan Darurat Saluran Irigasi D.I. Depok",
    kategori: "pemeliharaan",
    lokasi: "D.I. Depok",
    foto: [{ gambar: penangananDaruratDiDepok, alt: "Perancah bambu penahan tebing pada penanganan darurat saluran" }],
  },
  {
    slug: "pengecekan-pintu-penguras-bendung",
    judul: "Pengecekan Laporan Kerusakan Pintu Penguras Bendung",
    kategori: "pemantauan",
    foto: [{ gambar: pengecekanPintuPengurasBendung, alt: "Petugas memeriksa pintu penguras bendung yang dilaporkan rusak" }],
  },
  {
    slug: "operasi-pemeliharaan-saluran",
    judul: "Operasi dan Pemeliharaan Saluran Irigasi",
    kategori: "pemeliharaan",
    foto: [
      { gambar: operasiPemeliharaanSaluran1, alt: "Pengerjaan dinding beton saluran irigasi" },
      { gambar: operasiPemeliharaanSaluran2, alt: "Pekerja memperbaiki saluran irigasi di tepi kebun" },
    ],
  },
  {
    slug: "pemeliharaan-pintu-air",
    judul: "Pemeliharaan Pintu Air",
    kategori: "pemeliharaan",
    foto: [{ gambar: pemeliharaanPintuAir, alt: "Petugas memutar roda pintu air berwarna biru" }],
  },
  {
    slug: "pemantauan-pintu-irigasi",
    judul: "Pemantauan Kondisi Pintu Irigasi",
    kategori: "pemantauan",
    foto: [{ gambar: pemantauanPintuIrigasi, alt: "Pintu air irigasi berwarna biru pada saluran di tepi jalan tanah" }],
  },
  {
    slug: "pemantauan-saluran",
    judul: "Pemantauan Saluran Irigasi",
    kategori: "pemantauan",
    foto: [{ gambar: pemantauanSaluran, alt: "Petugas memantau saluran irigasi di tepi sawah yang baru ditanami" }],
  },
  {
    slug: "identifikasi-kebocoran-saluran",
    judul: "Identifikasi Kebocoran Saluran",
    kategori: "pemantauan",
    foto: [{ gambar: identifikasiKebocoranSaluran, alt: "Petugas memeriksa dinding saluran yang bocor" }],
  },
  {
    slug: "survei-pengelolaan-aset",
    judul: "Survei Pengelolaan Aset Irigasi",
    kategori: "penilaian",
    foto: [{ gambar: surveiPengelolaanAset, alt: "Petugas memeriksa pintu air di tepi kolam tampungan saluran" }],
  },
  {
    slug: "survei-saluran-putus",
    judul: "Survei Saluran Irigasi Putus",
    kategori: "pemantauan",
    foto: [{ gambar: surveiSaluranPutus, alt: "Petugas meninjau lokasi saluran putus yang dialiri pipa sementara" }],
  },
  {
    slug: "survei-saluran",
    judul: "Survei Saluran Irigasi",
    kategori: "pemantauan",
    foto: [{ gambar: surveiSaluran, alt: "Petugas menyusuri saluran irigasi di bawah pepohonan" }],
  },
  {
    slug: "bendung-di-siglodog",
    judul: "Bendung D.I. Siglodog",
    kategori: "jaringan",
    lokasi: "D.I. Siglodog",
    foto: [{ gambar: bendungDiSiglodog, alt: "Air mengalir melewati mercu Bendung D.I. Siglodog" }],
  },
  {
    slug: "saluran-precast-di-semiling",
    judul: "Saluran Beton Precast D.I. Semiling",
    kategori: "jaringan",
    lokasi: "D.I. Semiling",
    foto: [{ gambar: saluranPrecastDiSemiling, alt: "Saluran beton precast melintasi ladang di D.I. Semiling" }],
  },
  {
    slug: "saluran-precast-di-kalimandang",
    judul: "Saluran Beton Precast D.I. Kalimandang",
    kategori: "jaringan",
    lokasi: "D.I. Kalimandang",
    foto: [{ gambar: saluranPrecastDiKalimandang, alt: "Saluran beton precast di antara rimbunan pohon, D.I. Kalimandang" }],
  },
  {
    slug: "saluran-di-sinongko",
    judul: "Saluran Irigasi D.I. Sinongko",
    kategori: "jaringan",
    lokasi: "D.I. Sinongko",
    foto: [{ gambar: saluranDiSinongko, alt: "Saluran irigasi berdinding pasangan batu di D.I. Sinongko" }],
  },
  {
    slug: "saluran-gendong",
    judul: "Saluran Irigasi Gendong",
    kategori: "jaringan",
    foto: [{ gambar: saluranGendong, alt: "Saluran irigasi Gendong yang lurus di antara lahan", posisi: "50% 60%" }],
  },
  {
    slug: "saluran-tanah",
    judul: "Saluran Irigasi Tanah",
    kategori: "jaringan",
    foto: [{ gambar: saluranTanah, alt: "Saluran irigasi tanah di tepi sawah padi yang menguning" }],
  },
];

export const JUMLAH_FOTO_GALERI = ALBUM_GALERI.reduce((n, a) => n + a.foto.length, 0);

export const PARAM_ALBUM = "album";

/** Alamat yang dibagikan dan dibuka di tab baru: /galeri dengan modal album itu terbuka. */
export const tautanAlbum = (slug: string) => `${TAUTAN_GALERI}?${PARAM_ALBUM}=${encodeURIComponent(slug)}`;

export const cariAlbum = (slug: string | null | undefined) =>
  slug ? ALBUM_GALERI.find((a) => a.slug === slug) : undefined;

const LABEL_KATEGORI = new Map(KATEGORI_GALERI.map((k) => [k.kunci, k.label]));
export const labelKategori = (kunci: KunciKategoriGaleri) => LABEL_KATEGORI.get(kunci) ?? kunci;

const FORMAT_TANGGAL = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
/** "2026-11-25" -> "25 November 2026". */
export const tanggalAlbum = (tanggal: string) => FORMAT_TANGGAL.format(new Date(`${tanggal}T00:00:00Z`));
