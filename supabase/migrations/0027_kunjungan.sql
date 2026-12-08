-- =====================================================================
-- Statistik pengunjung situs publik jagaTeman (8 Desember 2026).
--
-- Strip "Statistik Pengunjung" di akhir beranda menampilkan pengunjung dan
-- tayangan hari ini, pengunjung 7 hari, serta totalnya. Angkanya dihitung
-- sendiri di sini, bukan lewat Google Analytics atau Vercel Analytics, supaya
-- ikut ke mana pun situsnya pindah: ganti domain atau pindah hosting tidak
-- mengubah apa-apa, dan pindah database cukup membawa tabel ini.
--
-- Disimpan SATU BARIS PER HARI (tanggal WIB), bukan satu baris per kunjungan:
-- setahun hanya 365 baris, dan tidak ada IP, peramban, atau data pribadi lain
-- yang tersimpan. "Pengunjung" = satu peramban per hari (ditandai cookie
-- berisi tanggal saja, lihat src/app/api/kunjungan/route.ts), "tayangan" =
-- setiap halaman publik yang dibuka.
--
-- Tabel dan fungsinya tertutup bagi anon dan authenticated. Satu-satunya
-- jalan masuk adalah rute /api/kunjungan yang memakai kunci service-role,
-- tempat bot disaring dan cookie pengunjung diperiksa. Tanpa pencabutan ini
-- siapa pun bisa menaikkan angka lewat API Supabase dengan kunci anon yang
-- memang terbuka di peramban.
-- =====================================================================

create table if not exists kunjungan_harian (
  tanggal date primary key,
  pengunjung integer not null default 0 check (pengunjung >= 0),
  tayangan integer not null default 0 check (tayangan >= 0)
);

comment on table kunjungan_harian is
  'Jumlah pengunjung (peramban unik per hari) dan tayangan halaman publik jagaTeman per tanggal WIB.';

alter table kunjungan_harian enable row level security;
-- Sengaja tanpa policy: hanya service-role (yang melewati RLS) yang menyentuhnya.
revoke all on table kunjungan_harian from anon, authenticated;

-- ---------------------------------------------------------------------
-- Mencatat satu tayangan (bila p_catat) lalu mengembalikan ringkasannya,
-- dalam satu kali panggil supaya rute API cukup sekali bolak-balik ke
-- database. Penambahannya atomik (insert ... on conflict), jadi kunjungan
-- yang datang bersamaan tidak saling menimpa. Bot dipanggil dengan
-- p_catat = false: hanya membaca ringkasan.
-- ---------------------------------------------------------------------
create or replace function catat_kunjungan(p_catat boolean, p_pengunjung_baru boolean)
returns table (
  pengunjung_hari_ini bigint,
  tayangan_hari_ini bigint,
  pengunjung_7_hari bigint,
  total_pengunjung bigint,
  total_tayangan bigint,
  sejak date
)
language plpgsql
set search_path = public
as $$
declare
  v_hari_ini date := (now() at time zone 'Asia/Jakarta')::date;
begin
  if p_catat then
    insert into kunjungan_harian as k (tanggal, pengunjung, tayangan)
    values (v_hari_ini, case when p_pengunjung_baru then 1 else 0 end, 1)
    on conflict (tanggal) do update
      set pengunjung = k.pengunjung + excluded.pengunjung,
          tayangan = k.tayangan + excluded.tayangan;
  end if;

  return query
  select
    coalesce(sum(k.pengunjung) filter (where k.tanggal = v_hari_ini), 0)::bigint,
    coalesce(sum(k.tayangan) filter (where k.tanggal = v_hari_ini), 0)::bigint,
    -- Hari ini dan enam hari sebelumnya.
    coalesce(sum(k.pengunjung) filter (where k.tanggal > v_hari_ini - 7), 0)::bigint,
    coalesce(sum(k.pengunjung), 0)::bigint,
    coalesce(sum(k.tayangan), 0)::bigint,
    min(k.tanggal)
  from kunjungan_harian k;
end;
$$;

comment on function catat_kunjungan is
  'Menambah satu tayangan hari ini (dan satu pengunjung bila p_pengunjung_baru) bila p_catat, '
  'lalu mengembalikan ringkasan: hari ini, 7 hari, total, dan tanggal pertama tercatat. '
  'Hanya untuk service-role lewat /api/kunjungan.';

revoke all on function catat_kunjungan(boolean, boolean) from public, anon, authenticated;
grant execute on function catat_kunjungan(boolean, boolean) to service_role;
