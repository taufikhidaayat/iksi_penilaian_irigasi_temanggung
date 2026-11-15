import { tarikSemua } from "@/lib/data/tarik-semua";
import {
  HARI_KABAR_DISETUJUI,
  type DataPemberitahuan,
  type ItemPemberitahuan,
  type JumlahPerPeriode,
} from "@/lib/pemberitahuan";
import { urutanPeriode } from "@/lib/periode";
import { createClient } from "@/lib/supabase/server";
import type { Penilaian } from "@/lib/supabase/types";

/**
 * Kolom satu item pemberitahuan. Nama D.I. dan UPT ikut diambil lewat relasi
 * kunci asing (`di_id`, `upt_id`), jadi cukup satu permintaan per daftar.
 * Satu literal utuh: string sambungan membuat postgrest-js salah menebak tipe
 * (gotcha 23).
 */
const KOLOM_ITEM =
  "id, status, total, tahun, triwulan, diajukan_pada, diverifikasi_pada, daerah_irigasi(kode, nama), upt(nama)";

/**
 * Bentuk baris di atas. Ditulis tangan lewat `overrideTypes` karena
 * `types.ts` tidak mendaftarkan relasi antartabel, sama seperti `ambilSesi()`
 * yang membaca `profil` beserta `upt`-nya.
 */
type BarisItem = Pick<
  Penilaian,
  "id" | "status" | "total" | "tahun" | "triwulan" | "diajukan_pada" | "diverifikasi_pada"
> & {
  daerah_irigasi: { kode: string; nama: string } | null;
  upt: { nama: string } | null;
};

/**
 * Pengajuan terlama yang dibawa untuk antrean Dashboard. Panelnya
 * menampilkan 5 dulu dan sisanya lewat "Tampilkan semua"; yang lebih dari
 * ini diarahkan ke papan Penilaian, supaya tarikan tiap menit tetap kecil
 * walau pengajuan menumpuk ratusan di akhir triwulan.
 */
const BATAS_ANTREAN = 20;
/** Kejadian terakhir yang dibawa untuk lonceng dan pendeteksi kejadian baru. */
const BATAS_TERBARU = 30;
const BATAS_DISETUJUI = 10;

function keItem(b: BarisItem): ItemPemberitahuan {
  return {
    id: b.id,
    status: b.status,
    namaDi: b.daerah_irigasi?.nama ?? "D.I. tidak dikenal",
    kodeDi: b.daerah_irigasi?.kode ?? "",
    namaUpt: b.upt?.nama ?? "",
    tahun: b.tahun,
    triwulan: b.triwulan,
    total: b.total === null ? null : Number(b.total),
    diajukanPada: b.diajukan_pada,
    diverifikasiPada: b.diverifikasi_pada,
  };
}

/**
 * Seluruh bahan pemberitahuan untuk pengguna yang sedang masuk.
 *
 * Tidak perlu tahu perannya: RLS sudah membatasi petugas UPT ke UPT-nya
 * sendiri, dan pilihan status mana yang relevan dikerjakan `ringkasUntuk()`.
 * Karena itu fungsi ini bisa berjalan BERSAMAAN dengan `ambilSesi()` di
 * layout, tanpa menunggu profil pengguna terbaca lebih dulu.
 *
 * Keempat query berjalan bersamaan, jadi biayanya satu kali pulang-pergi ke
 * Supabase. Hitungan memakai `tarikSemua` supaya tetap benar walau antrean
 * suatu saat melewati batas 1000 baris PostgREST.
 */
export async function ambilPemberitahuan(): Promise<DataPemberitahuan> {
  const supabase = await createClient();
  const diambilPada = new Date();
  const sejak = new Date(diambilPada.getTime() - HARI_KABAR_DISETUJUI * 86_400_000).toISOString();

  const [ringkas, antrean, aktif, disetujui] = await Promise.all([
    tarikSemua((dari, sampai, hitung) =>
      supabase
        .from("penilaian")
        .select("id, tahun, triwulan, status", hitung ? { count: "exact" } : undefined)
        .in("status", ["diajukan", "revisi"])
        .order("id")
        .range(dari, sampai),
    ),
    supabase
      .from("penilaian")
      .select(KOLOM_ITEM)
      .eq("status", "diajukan")
      .order("diajukan_pada", { ascending: true })
      .limit(BATAS_ANTREAN)
      .overrideTypes<BarisItem[], { merge: false }>(),
    // `updated_at` ikut bergeser setiap kali status berubah, jadi pengajuan
    // dan pengembalian yang paling baru selalu masuk jendela ini.
    supabase
      .from("penilaian")
      .select(KOLOM_ITEM)
      .in("status", ["diajukan", "revisi"])
      .order("updated_at", { ascending: false })
      .limit(BATAS_TERBARU)
      .overrideTypes<BarisItem[], { merge: false }>(),
    supabase
      .from("penilaian")
      .select(KOLOM_ITEM)
      .eq("status", "disetujui")
      .gte("diverifikasi_pada", sejak)
      .order("diverifikasi_pada", { ascending: false })
      .limit(BATAS_DISETUJUI)
      .overrideTypes<BarisItem[], { merge: false }>(),
  ]);

  if (ringkas.error || antrean.error || aktif.error || disetujui.error) {
    throw new Error("Gagal memuat pemberitahuan.");
  }

  const jumlah = { diajukan: 0, revisi: 0 };
  const perPeriode = new Map<string, JumlahPerPeriode>();
  for (const r of ringkas.data) {
    if (r.status !== "diajukan" && r.status !== "revisi") continue;
    jumlah[r.status] += 1;
    const kunci = `${r.tahun}|${r.triwulan}`;
    const p = perPeriode.get(kunci) ?? { tahun: r.tahun, triwulan: r.triwulan, diajukan: 0, revisi: 0 };
    p[r.status] += 1;
    perPeriode.set(kunci, p);
  }

  return {
    diambilPada: diambilPada.toISOString(),
    jumlah,
    perPeriode: [...perPeriode.values()].sort((a, b) => urutanPeriode(b) - urutanPeriode(a)),
    antrean: (antrean.data ?? []).map(keItem),
    terbaru: [...(aktif.data ?? []), ...(disetujui.data ?? [])].map(keItem),
  };
}
