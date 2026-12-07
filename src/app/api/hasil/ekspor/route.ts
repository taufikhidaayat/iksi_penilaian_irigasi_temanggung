import { NextResponse, type NextRequest } from "next/server";

import { ambilHasilPenilaian, keIsiFormPenilaian } from "@/lib/data/hasil";
import { bangunFormPenilaianExcel, namaBerkasFormPenilaian } from "@/lib/ekspor/form-penilaian-excel";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const POLA_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Unduhan hasil penilaian satu D.I. dalam format sheet "Form Penilaian" file
 * master Dinas. Boleh diunduh dalam status apa pun, termasuk draft yang belum
 * lengkap: berkasnya sendiri mencetak status dan kelengkapannya di bawah
 * judul, supaya angka sementara tidak terbaca sebagai angka final.
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ pesan: "Tidak terautentikasi." }, { status: 401 });
  }

  const { data: profil } = await supabase
    .from("profil")
    .select("peran, upt_id, aktif")
    .eq("id", user.id)
    .single();

  if (!profil?.aktif) {
    return NextResponse.json({ pesan: "Akun tidak aktif." }, { status: 403 });
  }

  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (!POLA_UUID.test(id)) {
    return NextResponse.json({ pesan: "Penilaian tidak valid." }, { status: 400 });
  }

  const hasil = await ambilHasilPenilaian(id);

  // RLS sudah menyembunyikan penilaian UPT lain; ditegaskan lagi di sini.
  if (!hasil || (profil.peran !== "admin" && hasil.penilaian.upt_id !== profil.upt_id)) {
    return NextResponse.json({ pesan: "Penilaian tidak ditemukan." }, { status: 404 });
  }

  const buffer = await bangunFormPenilaianExcel(keIsiFormPenilaian(hasil));

  const namaBerkas = namaBerkasFormPenilaian({
    nama: hasil.di.nama,
    kode: hasil.di.kode,
    triwulan: hasil.penilaian.triwulan,
    tahun: hasil.penilaian.tahun,
  });
  // Nama ASCII sebagai cadangan untuk peramban lama, nama UTF-8 untuk yang lain.
  const namaAscii = namaBerkas.replace(/[^\x20-\x7e]/g, "_");

  return new NextResponse(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${namaAscii}"; filename*=UTF-8''${encodeURIComponent(namaBerkas)}`,
      "Cache-Control": "no-store",
    },
  });
}
