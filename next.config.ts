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
};

export default nextConfig;
