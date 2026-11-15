-- =====================================================================
-- Register aset hanya diubah Administrator (6 November 2026).
--
-- Sejak migrasi 0007 petugas UPT boleh menambah dan mengubah aset di
-- wilayahnya sendiri. Izin itu dicabut di sini: petugas UPT tetap membaca
-- seluruh register lewat policy "baca aset", sedangkan tambah, ubah, dan
-- hapus tinggal lewat policy "admin kelola aset".
--
-- Alasannya:
--   - Mengubah D.I. atau jenis sebuah aset ikut membuang nilai per bangunan
--     aset itu begitu penilaian D.I. lamanya disimpan lagi, karena
--     `simpanPenilaian` menyaring nilai terhadap register D.I.-nya.
--   - Tujuh jenis bangunan bersumber berkas GIS Dinas. D.I. dan ruas saluran
--     yang disunting tangan kembali ke isi berkas tiap `npm run ganti-aset-gis`
--     dijalankan.
--   - Tabel aset tidak mencatat siapa yang mengubah.
--
-- Pemeriksaan peran juga dipasang di server action dan tampilan, tetapi
-- policy inilah kuncinya: akun UPT bisa memanggil API Supabase langsung
-- tanpa melewati aplikasi.
-- =====================================================================

drop policy if exists "upt ubah aset wilayahnya" on aset;
drop policy if exists "upt tambah aset wilayahnya" on aset;
