import { createClient } from "@/lib/supabase/server";
import type { DaerahIrigasi, Penilaian } from "@/lib/supabase/types";

import type { IsiFormPenilaian } from "@/lib/ekspor/form-penilaian-excel";
import type { NilaiInput } from "@/lib/iksi/types";

/**
 * Hasil penilaian satu D.I. pada satu periode: bahan halaman "Hasil Penilaian per D.I."
 * dan ekspor Form Penilaian.
 *
 * Nilainya dibaca dari `penilaian_nilai` apa adanya, termasuk rata-rata
 * indikator yang dinilai per bangunan, sama seperti rekap dan ekspor rekap.
 * Itulah keadaan yang tersimpan terakhir kali form disimpan, jadi angka di
 * halaman, di berkas Excel, dan di Rekapitulasi bersumber dari data yang sama.
 */
export interface HasilPenilaian {
  penilaian: Penilaian;
  di: DaerahIrigasi;
  /** UPT pengelola D.I., mis. "Regional III - Ngadirejo". */
  uptNama: string | null;
  /** Nilai 0..100 per indikator input. Indikator yang belum dinilai tidak hadir. */
  nilai: NilaiInput;
  keterangan: Record<string, string>;
}

/**
 * Penilaian beserta seluruh isinya. `null` bila tidak ada, atau tidak boleh
 * dibaca pengguna ini: RLS hanya membuka penilaian milik UPT-nya sendiri.
 *
 * `diId` boleh dioper bila pemanggil sudah tahu D.I.-nya (halaman Hasil
 * mengetahuinya dari daftar D.I.), supaya D.I. ikut ditanyakan bersamaan dan
 * tidak menunggu baris penilaiannya pulang lebih dulu. Tiap pulang-pergi ke
 * Supabase makan 100-200 ms.
 */
export async function ambilHasilPenilaian(
  id: string,
  petunjuk: { diId?: number } = {},
): Promise<HasilPenilaian | null> {
  const supabase = await createClient();

  const ambilDi = (diId: number) =>
    supabase.from("daerah_irigasi").select("*").eq("id", diId).maybeSingle();

  const [{ data: penilaian }, { data: baris }, { data: daftarUpt }, tebakanDi] = await Promise.all([
    supabase.from("penilaian").select("*").eq("id", id).maybeSingle(),
    // Paling banyak 158 baris (satu per indikator input), di bawah batas 1000
    // baris PostgREST, jadi tidak perlu ditarik per halaman.
    supabase
      .from("penilaian_nilai")
      .select("indikator_kode, nilai, keterangan")
      .eq("penilaian_id", id),
    supabase.from("upt").select("id, nama"),
    petunjuk.diId !== undefined ? ambilDi(petunjuk.diId) : null,
  ]);
  if (!penilaian) return null;

  const di =
    tebakanDi?.data && tebakanDi.data.id === penilaian.di_id
      ? tebakanDi.data
      : (await ambilDi(penilaian.di_id)).data;
  if (!di) return null;

  const nilai: NilaiInput = {};
  const keterangan: Record<string, string> = {};
  for (const b of baris ?? []) {
    nilai[b.indikator_kode] = Number(b.nilai);
    if (b.keterangan?.trim()) keterangan[b.indikator_kode] = b.keterangan.trim();
  }

  // UPT pengelola D.I. saat ini, sama seperti kolom UPT di Rekapitulasi.
  // Jatuh ke UPT pada baris penilaian bila D.I.-nya belum punya UPT.
  const uptId = di.upt_id ?? penilaian.upt_id;
  const uptNama = (daftarUpt ?? []).find((u) => u.id === uptId)?.nama ?? null;

  return { penilaian, di, uptNama, nilai, keterangan };
}

/** Satu D.I. saja (tanpa penilaian), untuk identitas D.I. yang belum dinilai. */
export async function ambilDaerahIrigasi(id: number): Promise<DaerahIrigasi | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("daerah_irigasi").select("*").eq("id", id).maybeSingle();
  return data ?? null;
}

/** Bentuk masukan pembangun berkas Excel Form Penilaian. */
export function keIsiFormPenilaian(h: HasilPenilaian): IsiFormPenilaian {
  const angka = (v: number | null) => (v === null || v === undefined ? null : Number(v));
  return {
    di: {
      kode: h.di.kode,
      nama: h.di.nama,
      kecamatan: h.di.kecamatan,
      desa: h.di.desa,
      luasBaku: angka(h.di.luas_baku),
      luasPotensial: angka(h.di.luas_potensial),
      luasFungsional: angka(h.di.luas_fungsional),
    },
    uptNama: h.uptNama,
    tahun: h.penilaian.tahun,
    triwulan: h.penilaian.triwulan,
    kantongLumpur: h.penilaian.kantong_lumpur,
    status: h.penilaian.status,
    nilai: h.nilai,
    keterangan: h.keterangan,
    jumlahP3a: h.penilaian.jumlah_p3a,
    jumlahGp3a: h.penilaian.jumlah_gp3a,
  };
}
