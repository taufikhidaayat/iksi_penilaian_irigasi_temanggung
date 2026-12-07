import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    /*
     * Halaman yang baru dikunjungi disimpan 30 detik di memori browser.
     * Bolak-balik Dasbor, Penilaian, dan Rekap dalam rentang itu tampil
     * seketika tanpa bertanya ke server lagi (bawaannya 0 detik: tiap klik
     * menu selalu menunggu Supabase).
     *
     * Aman bagi perubahan milik sendiri: setiap server action yang memanggil
     * revalidatePath, dan login/keluar (yang mengubah cookie), mengosongkan
     * cache ini. Yang bisa tertinggal paling lama 30 detik hanyalah perubahan
     * dari pengguna LAIN, dan F5 selalu menampilkan data terbaru.
     */
    staleTimes: {
      dynamic: 30,
    },
  },

  /*
   * Ekspor "Hasil Penilaian per D.I." mengisi templat Excel yang dibaca dari disk saat
   * permintaan datang (src/lib/ekspor/templat/). Berkas yang dibaca lewat fs
   * tidak selalu terlacak otomatis ke fungsi server Vercel, jadi diikutkan
   * terang-terangan; tanpa ini unduhan bisa gagal di produksi padahal lancar
   * di komputer sendiri.
   */
  outputFileTracingIncludes: {
    "/api/hasil/ekspor": ["./src/lib/ekspor/templat/*.xlsx"],
  },

  /*
   * Beranda jagaTeman sempat di /beranda sebelum pindah ke akar situs. Tautan
   * lama yang terlanjur dibagikan tetap sampai, lewat pengalihan permanen
   * (308). Dashboard IKSI kini di /dasbor; "/" adalah beranda publik.
   */
  async redirects() {
    return [{ source: "/beranda", destination: "/", permanent: true }];
  },

  /*
   * Data peta (public/data/peta, hasil `npm run peta:impor`) disimpan
   * sehari di browser. Halaman /peta selalu memintanya dengan ?v=<versi
   * data>, jadi begitu data baru diimpor dan diterbitkan, alamatnya berubah
   * dan browser langsung mengambil yang baru.
   */
  async headers() {
    return [
      {
        source: "/data/peta/:berkas*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
};

export default nextConfig;
