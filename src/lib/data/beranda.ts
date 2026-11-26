import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { JenisAset } from "@/lib/supabase/types";

/**
 * Angka ringkasan dan titik peta untuk beranda publik jagaTeman.
 *
 * Pengunjung beranda belum masuk, sedangkan RLS seluruh tabel hanya membuka
 * akses baca bagi pengguna yang sudah masuk. Karena itu data diambil di server
 * dengan klien service-role. Ini aman karena:
 *   - kuerinya tetap, tidak menerima masukan apa pun dari pengunjung;
 *   - yang sampai ke peramban hanya angka ringkasan dan koordinat bangunan,
 *     yang memang sudah terbuka di peta jagaTeman lama.
 * Jangan menambah kolom rinci (nama petugas, nilai penilaian, catatan) ke
 * sini tanpa keputusan bahwa data itu boleh publik.
 *
 * Halaman pemakainya memasang `revalidate`, jadi di produksi kueri ini
 * berjalan paling sering sekali per jam, bukan pada setiap kunjungan.
 */

/** Batas baris per permintaan PostgREST di Supabase. */
const UKURAN_HALAMAN = 1000;

/** Bangunan yang tercatat sebagai titik (punya koordinat X/Y dari berkas GIS). */
export const JENIS_TITIK = [
  "bendung",
  "sadap",
  "saluran_pelimpah",
  "terjunan",
  "talang",
  "gorong_gorong",
] as const satisfies readonly JenisAset[];
export type JenisTitik = (typeof JENIS_TITIK)[number];

/**
 * Peta sebaran memakai tiga kelompok, bukan enam jenis. Pada peta titik,
 * warna mana pun bisa bersebelahan dengan warna mana pun, dan lebih dari tiga
 * warna tidak lagi bisa dibedakan dengan aman oleh pembaca buta warna.
 */
export type KelompokTitik = "sadap" | "bendung" | "pelengkap";

const KELOMPOK_JENIS: Record<JenisTitik, KelompokTitik> = {
  bendung: "bendung",
  sadap: "sadap",
  saluran_pelimpah: "pelengkap",
  terjunan: "pelengkap",
  talang: "pelengkap",
  gorong_gorong: "pelengkap",
};

/** Kotak kasar Kabupaten Temanggung. Titik di luarnya hampir pasti salah ketik koordinat. */
const BATAS = { bujurMin: 109.8, bujurMaks: 110.5, lintangMin: -7.6, lintangMaks: -7.0 };

export interface StatistikBeranda {
  jumlahDi: number;
  jumlahUpt: number;
  luasBakuHa: number;
  panjangSaluranKm: number;
  jumlahRuasSaluran: number;
  /** Jumlah aset per jenis bangunan titik, dari register aset. */
  bangunan: Record<JenisTitik, number>;
  totalBangunan: number;
}

export interface TitikSebaran {
  kelompok: KelompokTitik;
  bujur: number;
  lintang: number;
}

type Halaman<T> = (dari: number, sampai: number) => PromiseLike<{ data: T[] | null; error: unknown }>;

/** Ambil seluruh baris kueri, 1000 baris per permintaan. */
async function ambilSemua<T>(halaman: Halaman<T>): Promise<T[]> {
  const hasil: T[] = [];
  for (let dari = 0; ; dari += UKURAN_HALAMAN) {
    const { data, error } = await halaman(dari, dari + UKURAN_HALAMAN - 1);
    if (error) throw error;
    const baris = data ?? [];
    hasil.push(...baris);
    if (baris.length < UKURAN_HALAMAN) return hasil;
  }
}

export async function ambilStatistikBeranda(): Promise<StatistikBeranda | null> {
  try {
    const db = createAdminClient();
    const [di, ringkasan, saluran] = await Promise.all([
      ambilSemua((dari, sampai) =>
        db.from("daerah_irigasi").select("luas_baku, upt_id").eq("aktif", true).order("id").range(dari, sampai),
      ),
      db.from("ringkasan_aset").select("jenis, jumlah").in("jenis", [...JENIS_TITIK]),
      ambilSemua((dari, sampai) =>
        db.from("aset").select("panjang").eq("jenis", "saluran").order("id").range(dari, sampai),
      ),
    ]);
    if (ringkasan.error) throw ringkasan.error;

    const bangunan = Object.fromEntries(JENIS_TITIK.map((j) => [j, 0])) as Record<JenisTitik, number>;
    // View dikelompokkan per jenis DAN per UPT, jadi satu jenis bisa beberapa baris.
    for (const r of ringkasan.data ?? []) {
      if (r.jenis in bangunan) bangunan[r.jenis as JenisTitik] += r.jumlah;
    }

    return {
      jumlahDi: di.length,
      jumlahUpt: new Set(di.map((d) => d.upt_id).filter((u) => u != null)).size,
      luasBakuHa: di.reduce((s, d) => s + Number(d.luas_baku ?? 0), 0),
      // Kolom `panjang` dalam meter (berkas GIS).
      panjangSaluranKm: saluran.reduce((s, r) => s + Number(r.panjang ?? 0), 0) / 1000,
      jumlahRuasSaluran: saluran.length,
      bangunan,
      totalBangunan: Object.values(bangunan).reduce((a, b) => a + b, 0),
    };
  } catch (e) {
    console.error("Statistik beranda gagal dimuat:", e);
    return null;
  }
}

/** Koordinat bangunan titik untuk peta sebaran. Bangunan tanpa koordinat dilewati. */
export async function ambilTitikSebaran(): Promise<TitikSebaran[] | null> {
  try {
    const db = createAdminClient();
    const baris = await ambilSemua((dari, sampai) =>
      db
        .from("aset")
        .select("jenis, x:atribut->X, y:atribut->Y")
        .in("jenis", [...JENIS_TITIK])
        .order("id")
        .range(dari, sampai),
    );

    const titik: TitikSebaran[] = [];
    for (const r of baris as { jenis: string; x: unknown; y: unknown }[]) {
      if (r.x == null || r.y == null) continue;
      const bujur = Number(r.x);
      const lintang = Number(r.y);
      if (!Number.isFinite(bujur) || !Number.isFinite(lintang)) continue;
      if (bujur < BATAS.bujurMin || bujur > BATAS.bujurMaks) continue;
      if (lintang < BATAS.lintangMin || lintang > BATAS.lintangMaks) continue;
      const kelompok = KELOMPOK_JENIS[r.jenis as JenisTitik];
      if (kelompok) titik.push({ kelompok, bujur, lintang });
    }
    return titik;
  } catch (e) {
    console.error("Titik peta sebaran gagal dimuat:", e);
    return null;
  }
}

/** Jumlah titik per kelompok, untuk keterangan peta. */
export function hitungPerKelompok(titik: TitikSebaran[]): Record<KelompokTitik, number> {
  const n: Record<KelompokTitik, number> = { sadap: 0, bendung: 0, pelengkap: 0 };
  for (const t of titik) n[t.kelompok]++;
  return n;
}
