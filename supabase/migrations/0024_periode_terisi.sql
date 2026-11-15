-- =====================================================================
-- Periode yang sudah punya isian, sebagai pilihan sumber tombol "Salin dari
-- periode lain" di papan penilaian.
--
-- Sebelumnya pilihan itu dihitung mundur delapan triwulan tanpa melihat
-- data. Akibatnya yang ditawarkan sering periode kosong, sedangkan periode
-- SESUDAH periode tujuan tidak pernah muncul, padahal sah dijadikan sumber
-- (mis. mengisi susulan Triwulan II dari Triwulan III yang sudah selesai).
--
-- Dihitung di SQL karena PostgREST tidak bisa GROUP BY. Tanpa fungsi ini
-- papan harus menarik sampai 577 baris `penilaian` per periode setiap kali
-- dibuka, hanya untuk dihitung jumlahnya di TypeScript.
--
-- Syarat "berisi" sengaja sama dengan `salin_penilaian_periode` (0021), yaitu
-- jml_terisi > 0, jadi periode yang muncul di daftar pasti punya bahan untuk
-- disalin. Satu baris `penilaian` = satu D.I. karena unique (di_id, tahun,
-- triwulan), jadi count(*) langsung berarti jumlah D.I.
--
-- SECURITY INVOKER (bawaan), jadi RLS tetap berlaku: petugas UPT hanya
-- menghitung penilaian wilayahnya sendiri, sama dengan yang bisa ia salin.
-- =====================================================================

create or replace function periode_terisi(p_upt_id smallint default null)
returns table (tahun smallint, triwulan periode_triwulan, jumlah int)
language sql
stable
set search_path = public
as $$
  select p.tahun, p.triwulan, count(*)::int
  from penilaian p
  where coalesce(p.jml_terisi, 0) > 0
    and (p_upt_id is null or p.upt_id = p_upt_id)
  group by p.tahun, p.triwulan
  -- Urutan enum periode_triwulan mengikuti urutan deklarasinya (I sampai IV),
  -- jadi ini memang terbaru dulu.
  order by p.tahun desc, p.triwulan desc
$$;

comment on function periode_terisi is
  'Periode yang punya penilaian berisi (jml_terisi > 0) beserta jumlah D.I.-nya, '
  'terbaru dulu, dalam lingkup satu UPT bila p_upt_id diisi. '
  'Bahan pilihan sumber "Salin dari periode lain".';
