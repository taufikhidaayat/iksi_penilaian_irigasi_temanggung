import "server-only";

import { unstable_cache } from "next/cache";

import { createAdminClient } from "@/lib/supabase/admin";
import type { JenisAset } from "@/lib/supabase/types";

/**
 * Angka ringkasan untuk beranda publik jagaTeman. (Peta beranda sejak 30
 * November 2026 memakai peta interaktif yang membaca public/data/peta/, bukan
 * titik dari basis data.)
 *
 * Pengunjung beranda belum masuk, sedangkan RLS seluruh tabel hanya membuka
 * akses baca bagi pengguna yang sudah masuk. Karena itu data diambil di server
 * dengan klien service-role. Ini aman karena:
 *   - kuerinya tetap, tidak menerima masukan apa pun dari pengunjung;
 *   - yang sampai ke peramban hanya angka ringkasan.
 * Jangan menambah kolom rinci (nama petugas, nilai penilaian, catatan) ke
 * sini tanpa keputusan bahwa data itu boleh publik.
 *
 * Halaman pemakainya memasang `revalidate`, jadi di produksi kueri ini
 * berjalan paling sering sekali per jam, bukan pada setiap kunjungan. Di
 * server dev hasilnya ditahan cache data 10 menit (`statistikTersimpan`).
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

/** `hitung`: halaman pertama sekaligus meminta jumlah seluruh baris. */
type Halaman<T> = (
  dari: number,
  sampai: number,
  hitung: boolean,
) => PromiseLike<{ data: T[] | null; count?: number | null; error: unknown }>;

/** Opsi `select` untuk halaman pertama (dengan jumlah baris) dan halaman lainnya. */
const opsiHitung = (hitung: boolean) => (hitung ? { count: "exact" as const } : undefined);

/**
 * Ambil seluruh baris kueri, 1000 baris per permintaan. Halaman pertama
 * sekaligus meminta jumlah baris, lalu sisa halaman diminta serentak. Dulu
 * berurutan: 4.578 ruas saluran = lima kali bolak-balik ke Supabase (diukur 2
 * Desember 2026: 0,4 sampai 1 detik, serentak 0,15 sampai 0,5 detik).
 */
async function ambilSemua<T>(halaman: Halaman<T>): Promise<T[]> {
  const pertama = await halaman(0, UKURAN_HALAMAN - 1, true);
  if (pertama.error) throw pertama.error;
  const hasil = [...(pertama.data ?? [])];
  const sisa = Math.ceil((pertama.count ?? hasil.length) / UKURAN_HALAMAN) - 1;
  const lanjutan = await Promise.all(
    Array.from({ length: Math.max(0, sisa) }, (_, i) => {
      const dari = (i + 1) * UKURAN_HALAMAN;
      return halaman(dari, dari + UKURAN_HALAMAN - 1, false);
    }),
  );
  for (const h of lanjutan) {
    if (h.error) throw h.error;
    hasil.push(...(h.data ?? []));
  }
  return hasil;
}

/**
 * Hasil kueri disimpan di cache data Next. Di produksi beranda memang statis
 * (`revalidate` sejam), tetapi server dev (`npm run dev`) merender ulang
 * halaman pada setiap kunjungan, jadi tanpa cache ini setiap klik "Beranda"
 * menunggu kueri Supabase (user, 2 Desember 2026: pindah ke beranda "lama
 * responnya").
 *
 * Lamanya beda per lingkungan. Next memakai revalidate TERPENDEK di antara
 * data sebuah halaman, jadi cache 10 menit di produksi membuat beranda ikut
 * dibangun ulang tiap 10 menit, bukan sejam (terlihat di keluaran `next
 * build`). Karena itu produksi sejam, sama dengan `revalidate` halaman; dev
 * 10 menit supaya data yang baru diimpor cepat tampil saat menguji lokal.
 *
 * `unstable_cache` dianjurkan diganti `"use cache"` di Next 16, tetapi itu
 * baru jalan bila Cache Components dinyalakan untuk seluruh aplikasi.
 */
const statistikTersimpan = unstable_cache(async () => hitungStatistik(), ["statistik-beranda"], {
  revalidate: process.env.NODE_ENV === "development" ? 600 : 3600,
});

export async function ambilStatistikBeranda(): Promise<StatistikBeranda | null> {
  try {
    return await statistikTersimpan();
  } catch (e) {
    // Ditangkap di luar cache, jadi kegagalan sesaat tidak ikut tersimpan.
    console.error("Statistik beranda gagal dimuat:", e);
    return null;
  }
}

async function hitungStatistik(): Promise<StatistikBeranda> {
  const db = createAdminClient();
  const [di, ringkasan, saluran] = await Promise.all([
    ambilSemua((dari, sampai, hitung) =>
      db
        .from("daerah_irigasi")
        .select("luas_baku, upt_id", opsiHitung(hitung))
        .eq("aktif", true)
        .order("id")
        .range(dari, sampai),
    ),
    db.from("ringkasan_aset").select("jenis, jumlah").in("jenis", [...JENIS_TITIK]),
    ambilSemua((dari, sampai, hitung) =>
      db.from("aset").select("panjang", opsiHitung(hitung)).eq("jenis", "saluran").order("id").range(dari, sampai),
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
}
