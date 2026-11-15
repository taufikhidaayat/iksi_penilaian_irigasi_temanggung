-- =====================================================================
-- Register aset bersumber berkas GIS terbaru (November 2026).
--
-- Dinas memakai berkas GIS terbaru ("DATA Aset Draf IKSI 2026 baru fix",
-- salinannya di data/aset-draf-baru/) sebagai data bangunan yang sesungguhnya,
-- bukan sekadar bahan pembanding di menu Aset Draf. Tujuh jenis yang dinilai
-- per bangunan (bendung, saluran, sadap, saluran pelimpah, terjunan, talang,
-- gorong-gorong) karena itu diisi ulang dari berkas itu lewat
-- `npm run ganti-aset-gis`. Migrasi ini hanya menyiapkan wadahnya.
--
-- nama_bang  Kode bangunan dari Dinas, mis. "Sd.Abk.01" (sadap ke-1 D.I. Aji
--            Bangkong). Untuk bendung isinya nama bendung, mis. "BD AJI
--            BANGKONG". Inilah pengenal yang dipakai petugas di lapangan.
--            Sistem TIDAK membentuk kode sendiri untuk bangunan yang belum
--            punya nomor aset; kolom `kode`-nya dibiarkan kosong.
-- no_gis     Nomor baris (kolom "No.") di berkas GIS jenisnya. Menautkan aset
--            ke baris Excel sumbernya, dan membuat skrip pengisinya aman diulang.
-- atribut    Kolom ukuran dan bahan dari berkas GIS apa adanya (mis. `panjang`,
--            `Lebar tnh`, `jml_pintu`, `T_Bend`), kuncinya sama dengan judul
--            kolom berkas. Susunannya berbeda per jenis, jadi disimpan sebagai
--            jsonb; label tampilannya diatur aplikasi di `src/lib/aset.ts`.
-- =====================================================================

alter table aset add column if not exists nama_bang text;
alter table aset add column if not exists no_gis integer;
alter table aset add column if not exists atribut jsonb;

create index if not exists aset_nama_bang_idx on aset (nama_bang);

-- Satu baris berkas GIS menjadi paling banyak satu aset.
create unique index if not exists aset_no_gis_unik on aset (jenis, no_gis) where no_gis is not null;

comment on column aset.nama_bang is
  'Kode bangunan dari berkas GIS Dinas (kolom "Nama Bang"), mis. Sd.Abk.01. Pengenal utama di form penilaian.';
comment on column aset.no_gis is
  'Nomor baris (kolom "No.") di berkas GIS terbaru untuk jenis ini. Null bila tidak bersumber dari berkas itu.';
comment on column aset.atribut is
  'Kolom ukuran, bahan, dan koordinat dari berkas GIS terbaru, kunci = judul kolom berkas.';

-- ---------------------------------------------------------------------
-- Jumlah aset (identitas berbeda) ikut menghitung Nama Bang dan nomor baris
-- GIS. Tanpa keduanya, bangunan yang hanya ada di berkas GIS (belum punya
-- nomenklatur, nomor aset, maupun desa) melebur jadi satu "aset" per D.I. di
-- kartu jumlah, padahal tiap barisnya titik yang berbeda di lapangan.
-- Kolom keluaran view tidak berubah, jadi `create or replace` cukup.
-- ---------------------------------------------------------------------
create or replace view ringkasan_aset
with (security_invoker = true)
as
select
  a.jenis,
  d.upt_id,
  count(*)::int                                        as jumlah,
  count(*) filter (where a.perlu_tinjau)::int          as perlu_tinjau,
  count(*) filter (where a.di_id is null)::int         as tanpa_di,
  count(distinct concat_ws(
    '|',
    coalesce(a.nomenklatur, ''),
    a.nama,
    coalesce(a.kode, ''),
    coalesce(a.di_id::text, ''),
    coalesce(a.desa, ''),
    coalesce(a.kecamatan, ''),
    coalesce(a.nama_bang, ''),
    coalesce(a.no_gis::text, '')
  ))::int                                              as jumlah_aset,
  count(distinct a.di_id)::int                         as jumlah_di
from aset a
left join daerah_irigasi d on d.id = a.di_id
group by a.jenis, d.upt_id;
