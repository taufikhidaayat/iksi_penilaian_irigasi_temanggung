-- =====================================================================
-- Urutan tampil Data Aset Draf: menurut nomor D.I., dari kecil ke besar.
--
-- Berkas GIS terbaru dari Dinas (November 2026) membawa nomor D.I. hasil
-- koreksi untuk tiap bangunan. `scripts/padukan-draf-baru.mjs` menaruhnya di
-- `data` dengan kunci "Nomor DI", sama seperti kolom draf lainnya, supaya ikut
-- tampil di tabel, ikut diekspor, dan bisa disunting langsung.
--
-- Mengurutkan langsung dari jsonb tidak bisa: PostgREST hanya mengurutkan
-- `data->>'Nomor DI'` sebagai teks, sehingga D.I. 10 jatuh sebelum D.I. 2.
-- Karena itu nomornya dibaca ulang sebagai kolom angka. Kolom ini dihitung
-- Postgres sendiri dari `data`, jadi tidak pernah berselisih dengan isi sel:
-- admin yang menyunting sel Nomor DI langsung menggeser letak barisnya juga.
-- Isi yang bukan angka (kosong, "-", salah ketik) dan angka 0 dianggap belum
-- punya D.I. dan diletakkan paling bawah.
--
-- `urutan` menyimpan nomor baris ("No.") di berkas terbaru, dipakai sebagai
-- urutan kedua di dalam satu D.I. Berkas itu sudah urut per D.I., dan di dalam
-- satu D.I. urutan Dinas yang dipakai (umumnya per nama bangunan: Sd.Abk.01,
-- Sd.Abk.02, ...; sebagian saluran tidak).
--
-- `dari_berkas_baru` menandai baris yang hanya ada di berkas terbaru dan
-- ditambahkan skrip padukan. Banyak di antaranya tidak berkoordinat, jadi
-- tidak ada kunci alami untuk mengenalinya kembali. Tanpa penanda ini,
-- menjalankan skrip dua kali akan menyisipkan baris kembar.
-- =====================================================================

alter table aset_draf
  add column nomor_di integer generated always as (
    nullif(
      case
        when (data ->> 'Nomor DI') ~ '^\s*[0-9]{1,6}\s*$' then (data ->> 'Nomor DI')::integer
      end,
      0
    )
  ) stored,
  add column urutan integer,
  add column dari_berkas_baru boolean not null default false;

create index aset_draf_urutan_tampil on aset_draf (jenis, nomor_di, urutan, baris_ke);

comment on column aset_draf.nomor_di is
  'Nomor D.I. dari data->>''Nomor DI'' sebagai angka, untuk mengurutkan. Dihitung Postgres, tidak bisa ditulis.';
comment on column aset_draf.urutan is
  'Nomor baris di berkas GIS terbaru; urutan kedua di dalam satu D.I. Null bila baris tidak ada di berkas itu.';
comment on column aset_draf.dari_berkas_baru is
  'true bila baris ini hanya ada di berkas GIS terbaru dan ditambahkan scripts/padukan-draf-baru.mjs.';
