import { NextResponse } from "next/server";

import { ambilPemberitahuan } from "@/lib/data/pemberitahuan";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const TANPA_CACHE = { "Cache-Control": "no-store" };

/**
 * Bahan lonceng pemberitahuan, ditarik ulang browser tiap menit.
 *
 * Sengaja Route Handler (GET), bukan Server Action: aksi server yang dipanggil
 * berulang dari halaman yang sama ikut merender ulang halaman itu (gotcha 29),
 * sedangkan yang dibutuhkan di sini cuma JSON kecil.
 *
 * Identitas diperiksa lewat `getClaims()` yang memverifikasi token secara
 * lokal, sama seperti `ambilSesi()`, supaya tarikan tiap menit tidak menambah
 * bolak-balik ke server Auth. Isinya sendiri dibatasi RLS.
 */
export async function GET() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) {
    return NextResponse.json({ pesan: "Tidak terautentikasi." }, { status: 401, headers: TANPA_CACHE });
  }

  try {
    return NextResponse.json(await ambilPemberitahuan(), { headers: TANPA_CACHE });
  } catch {
    return NextResponse.json({ pesan: "Gagal memuat pemberitahuan." }, { status: 502, headers: TANPA_CACHE });
  }
}
