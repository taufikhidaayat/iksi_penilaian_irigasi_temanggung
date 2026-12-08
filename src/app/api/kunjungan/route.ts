import { NextResponse, type NextRequest } from "next/server";

import {
  NAMA_COOKIE_KUNJUNGAN,
  apakahBot,
  keRingkasanKunjungan,
  tanggalWib,
} from "@/lib/publik/kunjungan";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * Kunjungan hanya dicatat di situs produksi. Server dev dan Preview Vercel
 * memakai database yang SAMA dengan produksi, jadi tanpa ini setiap kali
 * situs dicoba saat pengembangan ikut menaikkan angka. Di sana ringkasannya
 * tetap dibaca, hanya tidak ditambah. `VERCEL_ENV` kosong di luar Vercel,
 * jadi build produksi di server sendiri (mis. server Pemkab) tetap mencatat.
 */
function pencatatanAktif(): boolean {
  return process.env.NODE_ENV === "production" && process.env.VERCEL_ENV !== "preview";
}

/**
 * Mencatat satu tayangan halaman publik jagaTeman dan mengembalikan ringkasan
 * statistik pengunjung, dipanggil peramban setiap kali halaman publik dibuka
 * (lihat `catatKunjungan`).
 *
 * Halaman publik sendiri statis (ISR), jadi penghitungan tidak bisa dilakukan
 * saat halaman dirender; peramban yang melapor. Dengan begitu perayap yang
 * tidak menjalankan JavaScript otomatis tidak terhitung, sisanya disaring
 * lewat user agent (`apakahBot`).
 *
 * Rute ini dilewati proxy (src/proxy.ts): pengunjungnya tidak pernah masuk,
 * dan proxy akan mengalihkannya ke /masuk.
 */
export async function POST(request: NextRequest) {
  const hariIni = tanggalWib(new Date());
  const catat = pencatatanAktif() && !apakahBot(request.headers.get("user-agent"));
  // Peramban yang belum membawa tanggal hari ini dihitung sebagai pengunjung baru.
  const pengunjungBaru = request.cookies.get(NAMA_COOKIE_KUNJUNGAN)?.value !== hariIni;

  const { data, error } = await createAdminClient()
    .rpc("catat_kunjungan", { p_catat: catat, p_pengunjung_baru: pengunjungBaru })
    .single();

  if (error || !data) {
    console.error("Gagal mencatat kunjungan:", error?.message);
    return NextResponse.json({ pesan: "Statistik pengunjung tidak tersedia." }, { status: 503 });
  }

  const res = NextResponse.json(keRingkasanKunjungan(data), {
    headers: { "Cache-Control": "no-store" },
  });

  if (catat && pengunjungBaru) {
    res.cookies.set(NAMA_COOKIE_KUNJUNGAN, hariIni, {
      httpOnly: true,
      sameSite: "lax",
      secure: true,
      path: "/",
      // Cukup melewati pergantian hari; yang dibandingkan isinya, bukan umurnya.
      maxAge: 60 * 60 * 48,
    });
  }

  return res;
}
