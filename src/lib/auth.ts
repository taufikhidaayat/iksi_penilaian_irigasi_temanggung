import { redirect } from "next/navigation";
import { cache } from "react";

import { RUTE_DASBOR } from "@/lib/nav";
import { createClient } from "@/lib/supabase/server";
import type { Profil, Upt } from "@/lib/supabase/types";

export interface SesiPengguna {
  id: string;
  email: string | null;
  profil: Profil;
  upt: Upt | null;
  isAdmin: boolean;
}

/**
 * Ambil sesi + profil pengguna saat ini.
 * Middleware sudah menjaga rute, tetapi ini tetap memverifikasi ulang di server
 * agar halaman tidak pernah dirender dengan identitas yang tidak valid.
 *
 * Dibungkus `cache()` supaya layout dan halaman dalam satu permintaan berbagi
 * satu hasil. Tanpa itu, setiap muat halaman penuh menanyakan hal yang sama
 * dua kali ke Supabase, dan servernya ada di Singapura.
 *
 * Identitas dibaca lewat `getClaims()`, bukan `getUser()`. Proyek ini memakai
 * kunci JWT asimetris (ES256), sehingga tanda tangan token diperiksa di sini
 * tanpa bolak-balik ke server Auth. Keamanannya setara untuk kebutuhan ini:
 * token palsu atau kedaluwarsa tetap ditolak, dan akun yang dinonaktifkan
 * tetap tertahan oleh pemeriksaan `profil.aktif` di bawah, yang selalu
 * dibaca segar dari database.
 */
export const ambilSesi = cache(async (): Promise<SesiPengguna> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const klaim = data?.claims;

  if (!klaim?.sub) redirect("/masuk");

  const { data: profil } = await supabase
    .from("profil")
    .select("*, upt(*)")
    .eq("id", klaim.sub)
    .single<Profil & { upt: Upt | null }>();

  if (!profil || !profil.aktif) redirect("/masuk");

  const { upt, ...sisa } = profil;
  return {
    id: klaim.sub,
    email: klaim.email ?? null,
    profil: sisa,
    upt,
    isAdmin: sisa.peran === "admin",
  };
});

/** Sama seperti ambilSesi, tetapi menolak pengguna non-admin. */
export async function ambilSesiAdmin(): Promise<SesiPengguna> {
  const sesi = await ambilSesi();
  if (!sesi.isAdmin) redirect(RUTE_DASBOR);
  return sesi;
}
