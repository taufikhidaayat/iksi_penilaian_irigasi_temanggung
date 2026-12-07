import { createClient } from "@/lib/supabase/server";
import type { OpsiKantongLumpur, PeriodeTriwulan, StatusPenilaian } from "@/lib/supabase/types";

import type { KategoriIksi, NilaiInput } from "@/lib/iksi/types";
import {
  KOMPONEN_PRASARANA,
  hitungSkor,
  kategoriIksi,
  nilaiBerlaku,
  nilaiPrasarana,
} from "@/lib/iksi/scoring";

import { tarikSemua } from "./tarik-semua";

/** Satu baris tabel "Areal Terdampak dan IKSI". */
export interface BarisRekap {
  /** Nomor urut baris di tabel ini, 1, 2, 3, dan seterusnya. */
  no: number;
  /**
   * Nomor D.I., yaitu 4 digit terakhir kode (33230191 -> 191). Sama dengan
   * kolom "Nomor DI" di berkas GIS Dinas. Pada rekap seluruh kabupaten sama
   * dengan `no`; pada rekap per UPT, inilah satu-satunya penunjuk D.I.-nya.
   */
  nomorDi: number;
  diId: number;
  kode: string;
  nama: string;
  kecamatan: string | null;
  uptNama: string;
  luasBaku: number | null;

  /** Areal terdampak (Ha), kolom 4–9 template. */
  areal: {
    bangunanUtama: number | null;
    saluranPembawa: number | null;
    bangunanSaluranPembawa: number | null;
    saluranPembuang: number | null;
    jalanInspeksi: number | null;
    kantorPerumahanGudang: number | null;
  };

  /**
   * Nilai enam komponen Prasarana Fisik, dikunci kode "I.1".."I.6" (lihat
   * `KOMPONEN_PRASARANA`). `null` bila D.I. belum dinilai atau komponen itu
   * belum punya isian. Kolom Bangunan Utama dan seterusnya di Rekapitulasi
   * web menampilkan ini; berkas Excel rekap tetap memakai `areal`.
   */
  prasarana: Record<string, number | null>;

  /** Nilai enam komponen IKSI. `null` bila D.I. belum dinilai. */
  skor: {
    prasaranaFisik: number | null;
    produktivitas: number | null;
    saranaPenunjang: number | null;
    organisasi: number | null;
    dokumentasi: number | null;
    p3a: number | null;
  };

  total: number | null;
  kategori: KategoriIksi | null;
  status: StatusPenilaian | null;
  penilaianId: string | null;
}

export interface RekapPeriode {
  tahun: number;
  triwulan: PeriodeTriwulan;
  baris: BarisRekap[];
  /** Baris "Total": luas dijumlah, skor dirata-rata (mengikuti formula template). */
  total: {
    luasBaku: number;
    areal: BarisRekap["areal"];
    /** Rata-rata tiap komponen Prasarana Fisik atas D.I. yang punya nilainya. */
    prasarana: Record<string, number>;
    skor: BarisRekap["skor"];
    total: number;
  };
  jumlahDinilai: number;
  distribusi: Record<KategoriIksi, number>;
}

export interface OpsiRekap {
  tahun: number;
  triwulan: PeriodeTriwulan;
  uptId: number | null;
  /**
   * Bila true, hanya penilaian berstatus 'disetujui' yang diambil.
   * Dipakai untuk ekspor laporan resmi.
   */
  hanyaDisetujui?: boolean;
}

const NOL_AREAL: BarisRekap["areal"] = {
  bangunanUtama: null,
  saluranPembawa: null,
  bangunanSaluranPembawa: null,
  saluranPembuang: null,
  jalanInspeksi: null,
  kantorPerumahanGudang: null,
};

/** Rata-rata yang mengabaikan nilai kosong, seperti AVERAGE di Excel. */
function rerata(nilai: (number | null)[]): number {
  const ada = nilai.filter((v): v is number => v !== null);
  return ada.length ? ada.reduce((a, b) => a + b, 0) / ada.length : 0;
}

function jumlah(nilai: (number | null)[]): number {
  return nilai.reduce<number>((a, b) => a + (b ?? 0), 0);
}

const PRASARANA_KOSONG: Record<string, null> = Object.fromEntries(
  KOMPONEN_PRASARANA.map((n) => [n.kode, null]),
);

/** Berapa id penilaian per permintaan, supaya alamat permintaannya tidak kepanjangan. */
const ID_PER_PERMINTAAN = 40;

/**
 * Nilai komponen Prasarana Fisik untuk penilaian yang tersimpan SEBELUM
 * `skor_komponen` memuat kunci "I.1".."I.6" (7 Desember 2026), dihitung dari
 * isian Komponen I-nya. Penilaian yang disimpan sesudahnya tidak lewat sini;
 * begitu disimpan ulang, kuncinya ikut tersimpan.
 *
 * Yang ditarik hanya isian berkode "I.%", paling banyak 109 baris per
 * penilaian. `LIKE 'I.%'` tidak ikut menangkap "II.", "III.", maupun "IV.",
 * karena huruf keduanya bukan titik.
 */
async function hitungPrasaranaLama(
  supabase: Awaited<ReturnType<typeof createClient>>,
  penilaian: { id: string; kantong_lumpur: OpsiKantongLumpur }[],
): Promise<Map<string, Record<string, number | null>>> {
  const hasil = new Map<string, Record<string, number | null>>();
  if (penilaian.length === 0) return hasil;

  const potongan: string[][] = [];
  for (let i = 0; i < penilaian.length; i += ID_PER_PERMINTAAN) {
    potongan.push(penilaian.slice(i, i + ID_PER_PERMINTAAN).map((p) => p.id));
  }

  const baris = (
    await Promise.all(
      potongan.map((ids) =>
        tarikSemua<{ penilaian_id: string; indikator_kode: string; nilai: number }>(
          (dari, sampai, hitung) =>
            supabase
              .from("penilaian_nilai")
              .select("penilaian_id, indikator_kode, nilai", hitung ? { count: "exact" } : undefined)
              .in("penilaian_id", ids)
              .like("indikator_kode", "I.%")
              .order("penilaian_id")
              .order("indikator_kode")
              .range(dari, sampai),
        ),
      ),
    )
  ).flatMap((r) => r.data);

  const isian = new Map<string, NilaiInput>();
  for (const b of baris) {
    const n = isian.get(b.penilaian_id) ?? {};
    n[b.indikator_kode] = Number(b.nilai);
    isian.set(b.penilaian_id, n);
  }

  for (const p of penilaian) {
    const kl = p.kantong_lumpur;
    hasil.set(p.id, nilaiPrasarana(hitungSkor(nilaiBerlaku(isian.get(p.id) ?? {}, kl), kl)));
  }
  return hasil;
}

export async function ambilRekap(opsi: OpsiRekap): Promise<RekapPeriode> {
  const supabase = await createClient();

  // Urut menurut KODE, bukan nama. Template "Areal Terdampak dan IKSI" memakai
  // urutan nomenklatur (33230001…33230577) — diverifikasi identik baris demi
  // baris terhadap IKSI 2026 FINAL.xlsx. Mengurutkan alfabetis akan menggeser
  // seluruh baris karena sebagian D.I. baru diberi kode di akhir rentang.
  let qDi = supabase
    .from("daerah_irigasi")
    .select("id, kode, nama, kecamatan, luas_baku, upt_id")
    .eq("aktif", true)
    .order("kode");
  if (opsi.uptId !== null) qDi = qDi.eq("upt_id", opsi.uptId);

  let qPenilaian = supabase
    .from("penilaian")
    .select("id, di_id, status, total, skor_komponen, kantong_lumpur")
    .eq("tahun", opsi.tahun)
    .eq("triwulan", opsi.triwulan);
  if (opsi.uptId !== null) qPenilaian = qPenilaian.eq("upt_id", opsi.uptId);
  if (opsi.hanyaDisetujui) qPenilaian = qPenilaian.eq("status", "disetujui");

  const [{ data: diRows }, { data: penilaianRows }, { data: uptRows }] = await Promise.all([
    qDi,
    qPenilaian,
    supabase.from("upt").select("id, nama"),
  ]);

  const penilaian = penilaianRows ?? [];
  const uptMap = new Map((uptRows ?? []).map((u) => [u.id, u.nama]));
  const penilaianByDi = new Map(penilaian.map((p) => [p.di_id, p]));

  // Penilaian yang tersimpan sebelum skor_komponen memuat komponen Prasarana
  // Fisik ("I.1".."I.6"): nilainya dihitung dari isiannya.
  const kunciPrasarana = KOMPONEN_PRASARANA[0]?.kode ?? "I.1";
  const lama = penilaian.filter((p) => p.skor_komponen && !(kunciPrasarana in p.skor_komponen));

  // Areal terdampak diambil terpisah agar query utama tetap ringan; nilai
  // Prasarana Fisik penilaian lama ditarik bersamaan.
  const idPenilaian = penilaian.map((p) => p.id);
  const arealMap = new Map<string, Record<string, number>>();
  const [{ data: arealRows }, prasaranaLama] = await Promise.all([
    idPenilaian.length
      ? supabase.from("areal_terdampak").select("*").in("penilaian_id", idPenilaian)
      : Promise.resolve({ data: null }),
    hitungPrasaranaLama(supabase, lama),
  ]);
  for (const a of arealRows ?? []) {
    arealMap.set(a.penilaian_id, a as unknown as Record<string, number>);
  }

  const baris: BarisRekap[] = (diRows ?? []).map((d, i) => {
    const p = penilaianByDi.get(d.id);
    const sk = p?.skor_komponen ?? null;
    // Baris areal yang keenam angkanya 0 adalah isian bawaan: form dulu
    // menyimpan 0 di setiap autosave walau tab Areal Terdampak tidak pernah
    // dibuka. Sejak tab itu dihapus (7 Desember 2026) tidak ada lagi yang bisa
    // mengisinya, jadi nol semacam itu dikosongkan, seragam dengan penilaian
    // baru yang memang tidak punya baris areal, dan tidak terbaca sebagai
    // "tidak ada areal terdampak" di berkas Excel.
    const arTersimpan = p ? arealMap.get(p.id) : undefined;
    const ar =
      arTersimpan &&
      [
        arTersimpan.bangunan_utama,
        arTersimpan.saluran_pembawa,
        arTersimpan.bangunan_saluran_pembawa,
        arTersimpan.saluran_pembuang,
        arTersimpan.jalan_inspeksi,
        arTersimpan.kantor_perumahan_gudang,
      ].some((v) => Number(v) !== 0)
        ? arTersimpan
        : undefined;
    const prasarana =
      sk && kunciPrasarana in sk
        ? Object.fromEntries(KOMPONEN_PRASARANA.map((n) => [n.kode, sk[n.kode] ?? null]))
        : p
          ? (prasaranaLama.get(p.id) ?? PRASARANA_KOSONG)
          : PRASARANA_KOSONG;

    return {
      no: i + 1,
      nomorDi: Number(String(d.kode).slice(-4)),
      diId: d.id,
      kode: d.kode,
      nama: d.nama,
      kecamatan: d.kecamatan,
      uptNama: d.upt_id ? (uptMap.get(d.upt_id) ?? "–") : "–",
      luasBaku: d.luas_baku,
      areal: ar
        ? {
            bangunanUtama: Number(ar.bangunan_utama),
            saluranPembawa: Number(ar.saluran_pembawa),
            bangunanSaluranPembawa: Number(ar.bangunan_saluran_pembawa),
            saluranPembuang: Number(ar.saluran_pembuang),
            jalanInspeksi: Number(ar.jalan_inspeksi),
            kantorPerumahanGudang: Number(ar.kantor_perumahan_gudang),
          }
        : NOL_AREAL,
      prasarana,
      skor: {
        prasaranaFisik: sk?.I ?? null,
        produktivitas: sk?.II ?? null,
        saranaPenunjang: sk?.III ?? null,
        organisasi: sk?.IV ?? null,
        dokumentasi: sk?.V ?? null,
        p3a: sk?.VI ?? null,
      },
      total: p?.total ?? null,
      kategori: p?.total != null ? kategoriIksi(p.total) : null,
      status: p?.status ?? null,
      penilaianId: p?.id ?? null,
    };
  });

  const distribusi: Record<KategoriIksi, number> = {
    SANGAT_BAIK: 0,
    BAIK: 0,
    KURANG: 0,
    JELEK: 0,
  };
  for (const b of baris) if (b.kategori) distribusi[b.kategori] += 1;

  // Baris Total mengikuti template: luas & areal dijumlahkan, skor dirata-ratakan.
  const skorTotal = {
    prasaranaFisik: rerata(baris.map((b) => b.skor.prasaranaFisik)),
    produktivitas: rerata(baris.map((b) => b.skor.produktivitas)),
    saranaPenunjang: rerata(baris.map((b) => b.skor.saranaPenunjang)),
    organisasi: rerata(baris.map((b) => b.skor.organisasi)),
    dokumentasi: rerata(baris.map((b) => b.skor.dokumentasi)),
    p3a: rerata(baris.map((b) => b.skor.p3a)),
  };

  return {
    tahun: opsi.tahun,
    triwulan: opsi.triwulan,
    baris,
    total: {
      luasBaku: jumlah(baris.map((b) => b.luasBaku)),
      areal: {
        bangunanUtama: jumlah(baris.map((b) => b.areal.bangunanUtama)),
        saluranPembawa: jumlah(baris.map((b) => b.areal.saluranPembawa)),
        bangunanSaluranPembawa: jumlah(baris.map((b) => b.areal.bangunanSaluranPembawa)),
        saluranPembuang: jumlah(baris.map((b) => b.areal.saluranPembuang)),
        jalanInspeksi: jumlah(baris.map((b) => b.areal.jalanInspeksi)),
        kantorPerumahanGudang: jumlah(baris.map((b) => b.areal.kantorPerumahanGudang)),
      },
      // Nilai, jadi dirata-ratakan seperti kolom skor lain, bukan dijumlahkan.
      prasarana: Object.fromEntries(
        KOMPONEN_PRASARANA.map((n) => [n.kode, rerata(baris.map((b) => b.prasarana[n.kode] ?? null))]),
      ),
      skor: skorTotal,
      // Template: S587 = SUM(M587:R587), yakni jumlah dari rata-rata tiap komponen.
      total: Object.values(skorTotal).reduce((a, b) => a + b, 0),
    },
    jumlahDinilai: baris.filter((b) => b.total !== null).length,
    distribusi,
  };
}
