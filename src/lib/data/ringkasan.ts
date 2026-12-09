import { createClient } from "@/lib/supabase/server";
import type { PeriodeTriwulan, StatusPenilaian } from "@/lib/supabase/types";

import { kategoriIksi } from "@/lib/iksi/scoring";
import type { KategoriIksi } from "@/lib/iksi/types";
import { STATUS_SUDAH_DINILAI } from "@/lib/tampilan";

export interface BarisRingkasanUpt {
  uptId: number;
  kode: string;
  nama: string;
  jumlahDi: number;
  selesai: number;
  draft: number;
  diajukan: number;
  rataIksi: number | null;
}

/** Sebaran D.I. menurut status penilaiannya. `belum` = belum punya penilaian. */
export type JumlahPerStatus = Record<StatusPenilaian | "belum", number>;

export interface RingkasanPeriode {
  jumlahDi: number;
  jumlahPenilaian: number;
  selesai: number;
  rataIksi: number | null;
  distribusi: Record<KategoriIksi, number>;
  perStatus: JumlahPerStatus;
  perUpt: BarisRingkasanUpt[];
}

/** Status yang dianggap "sudah masuk" untuk perhitungan rata-rata. */
const STATUS_FINAL = STATUS_SUDAH_DINILAI;

/**
 * Ringkasan satu periode, untuk dasbor.
 *
 * `uptId` boleh berupa janji (promise). Ketiga query di bawah tidak bergantung
 * pada UPT, sebab penyaringannya dikerjakan sesudahnya di memori, jadi dasbor
 * bisa langsung mulai mengambil data tanpa menunggu profil pengguna selesai
 * dibaca lebih dulu.
 */
export async function ambilRingkasan(
  tahun: number,
  triwulan: PeriodeTriwulan,
  uptIdAtauJanji: number | null | PromiseLike<number | null>,
): Promise<RingkasanPeriode> {
  const supabase = await createClient();

  const [{ data: upts }, { data: diRows }, { data: penilaian }, uptId] = await Promise.all([
    supabase.from("upt").select("*").order("urutan"),
    supabase
      .from("daerah_irigasi")
      .select("id, upt_id")
      .eq("aktif", true)
      .then((r) => r),
    supabase
      .from("penilaian")
      .select("id, upt_id, status, total")
      .eq("tahun", tahun)
      .eq("triwulan", triwulan),
    uptIdAtauJanji,
  ]);

  const diTerpakai = (diRows ?? []).filter((d) => uptId === null || d.upt_id === uptId);
  const penilaianTerpakai = (penilaian ?? []).filter((p) => uptId === null || p.upt_id === uptId);

  const distribusi: Record<KategoriIksi, number> = {
    SANGAT_BAIK: 0,
    BAIK: 0,
    KURANG: 0,
    JELEK: 0,
  };

  const nilaiFinal: number[] = [];
  for (const p of penilaianTerpakai) {
    if (!STATUS_FINAL.includes(p.status) || p.total === null) continue;
    nilaiFinal.push(p.total);
    distribusi[kategoriIksi(p.total)] += 1;
  }

  const perStatus: JumlahPerStatus = { belum: 0, draft: 0, revisi: 0, diajukan: 0, disetujui: 0 };
  for (const p of penilaianTerpakai) perStatus[p.status] += 1;
  perStatus.belum = Math.max(0, diTerpakai.length - penilaianTerpakai.length);

  const perUpt: BarisRingkasanUpt[] = (upts ?? [])
    .filter((u) => uptId === null || u.id === uptId)
    .map((u) => {
      const milik = penilaianTerpakai.filter((p) => p.upt_id === u.id);
      const final = milik.filter((p) => STATUS_FINAL.includes(p.status) && p.total !== null);
      return {
        uptId: u.id,
        kode: u.kode,
        nama: u.nama,
        jumlahDi: diTerpakai.filter((d) => d.upt_id === u.id).length,
        selesai: final.length,
        draft: milik.filter((p) => p.status === "draft").length,
        diajukan: milik.filter((p) => p.status === "diajukan").length,
        rataIksi: final.length ? final.reduce((a, p) => a + (p.total ?? 0), 0) / final.length : null,
      };
    });

  return {
    jumlahDi: diTerpakai.length,
    jumlahPenilaian: penilaianTerpakai.length,
    selesai: nilaiFinal.length,
    rataIksi: nilaiFinal.length
      ? nilaiFinal.reduce((a, b) => a + b, 0) / nilaiFinal.length
      : null,
    distribusi,
    perStatus,
    perUpt,
  };
}
