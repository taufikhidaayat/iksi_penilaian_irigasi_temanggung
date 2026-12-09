"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { nomorAset, type JenisAsetResmi, type WilayahAset } from "@/lib/aset";
import { ambilSesi } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { JenisAset } from "@/lib/supabase/types";

export interface HasilAset {
  ok: boolean;
  pesan?: string;
}

/**
 * Jenis yang boleh disimpan. Aset tanah (golongan 02) sengaja tidak ada:
 * seluruhnya dihapus atas keputusan Dinas (9 Desember 2026) karena penilaian
 * IKSI tidak menilai tanah, jadi server menolak bila ada yang mengirimnya.
 */
const JENIS = [
  "bendung",
  "saluran",
  "sadap",
  "saluran_pelimpah",
  "terjunan",
  "talang",
  "gorong_gorong",
  "bangunan_pengaman",
  // `satisfies` menolak jenis yang hanya ada di menu Aset Draf, mis.
  // `bendung_baru`, supaya tidak pernah bisa tersimpan sebagai aset resmi.
] as const satisfies readonly JenisAsetResmi[];

const kosongJadiNull = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? null : typeof v === "string" ? v.trim() : v;

const SkemaAset = z.object({
  jenis: z.enum(JENIS),
  nama: z.string().trim().min(1, "Nama aset wajib diisi.").max(200),
  nomenklatur: z.preprocess(kosongJadiNull, z.string().max(60).nullable()),
  // Nomor aset sengaja tidak dipaksa unik: buku sumber memuat kode berulang.
  kode: z.preprocess(
    kosongJadiNull,
    z
      .string()
      .max(60)
      .regex(/^[0-9.\s]+$/, "Nomor aset hanya boleh angka dan titik.")
      .nullable(),
  ),
  diId: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z.number().int().positive().nullable(),
  ),
  desa: z.preprocess(kosongJadiNull, z.string().max(120).nullable()),
  kecamatan: z.preprocess(kosongJadiNull, z.string().max(120).nullable()),
  bangunanHulu: z.preprocess(kosongJadiNull, z.string().max(120).nullable()),
  bangunanHilir: z.preprocess(kosongJadiNull, z.string().max(120).nullable()),
  tahun: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z.number().int().min(1900).max(2100).nullable(),
  ),
  catatan: z.preprocess(kosongJadiNull, z.string().max(1000).nullable()),
  /** Dicentang bila petugas menganggap datanya sudah beres. */
  sudahDitinjau: z.boolean().optional(),
});

export type MuatanAset = z.input<typeof SkemaAset>;

/**
 * Register aset hanya diubah Administrator; petugas UPT cukup melihat.
 *
 * Kuncinya RLS (migrasi 0026), tetapi pemeriksaan ini tetap wajib. UPDATE
 * yang ditolak RLS tidak menghasilkan galat, hanya 0 baris yang berubah, jadi
 * tanpa ini aksi melapor "Aset diperbarui" padahal tidak ada yang tersimpan.
 */
async function tolakBukanAdmin(): Promise<HasilAset | null> {
  const sesi = await ambilSesi();
  return sesi.isAdmin ? null : { ok: false, pesan: "Hanya Administrator yang dapat mengubah data aset." };
}

/** UPT dan kode D.I. tujuan, untuk menyusun segmen wilayah pada nomor aset. */
async function ambilWilayah(diId: number | null): Promise<WilayahAset | null> {
  if (diId === null) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("daerah_irigasi")
    .select("upt_id, kode")
    .eq("id", diId)
    .maybeSingle();
  return data ? { uptId: data.upt_id, kodeDi: data.kode } : null;
}

function keBaris(m: z.output<typeof SkemaAset>, wilayah: WilayahAset | null) {
  const jenis = m.jenis as JenisAset;
  return {
    jenis,
    nama: m.nama,
    nomenklatur: m.nomenklatur,
    // Golongan dan wilayah ditegakkan di server, bukan diserahkan ke ketikan.
    // Petugas menyalin nomor dari buku, yang tidak pernah memuat kode UPT
    // (dan dulu menulis `010306` bahkan untuk aset tanah); tanpa ini satu
    // penyuntingan biasa diam-diam mengembalikan nomor ke format buku.
    kode: nomorAset(m.kode ? m.kode.replace(/\s+/g, "") : null, jenis, wilayah),
    di_id: m.diId,
    desa: m.desa,
    kecamatan: m.kecamatan,
    bangunan_hulu: m.bangunanHulu,
    bangunan_hilir: m.bangunanHilir,
    tahun: m.tahun,
    catatan: m.catatan,
  };
}

export async function simpanAset(id: number, muatan: MuatanAset): Promise<HasilAset> {
  const ditolak = await tolakBukanAdmin();
  if (ditolak) return ditolak;

  const parsed = SkemaAset.safeParse(muatan);
  if (!parsed.success) {
    return { ok: false, pesan: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  }

  const supabase = await createClient();
  const baris = keBaris(parsed.data, await ambilWilayah(parsed.data.diId));

  const { error } = await supabase
    .from("aset")
    .update({
      ...baris,
      // Menandai selesai ditinjau sekaligus membersihkan alasannya.
      ...(parsed.data.sudahDitinjau ? { perlu_tinjau: false, alasan_tinjau: null } : {}),
    })
    .eq("id", id);

  if (error) return { ok: false, pesan: `Gagal menyimpan: ${error.message}` };

  revalidatePath("/aset");
  return { ok: true };
}

export async function tambahAset(muatan: MuatanAset): Promise<HasilAset> {
  const ditolak = await tolakBukanAdmin();
  if (ditolak) return ditolak;

  const parsed = SkemaAset.safeParse(muatan);
  if (!parsed.success) {
    return { ok: false, pesan: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  }
  if (parsed.data.diId === null) {
    return { ok: false, pesan: "Aset baru wajib ditautkan ke sebuah Daerah Irigasi." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("aset").insert({
    ...keBaris(parsed.data, await ambilWilayah(parsed.data.diId)),
    // Aset yang lahir di aplikasi tidak punya asal-usul di buku.
    kode_buku: null,
    kode_di_buku: null,
    nama_di_buku: null,
    seksi_buku: null,
    // Panjang saluran datang dari berkas GIS, bukan dari form ini. Lihat
    // `npm run lengkapi-saluran`.
    panjang: null,
    perlu_tinjau: false,
    alasan_tinjau: null,
  });

  if (error) return { ok: false, pesan: `Gagal menambah aset: ${error.message}` };

  revalidatePath("/aset");
  return { ok: true };
}

export async function hapusAset(id: number): Promise<HasilAset> {
  const ditolak = await tolakBukanAdmin();
  if (ditolak) return ditolak;

  const supabase = await createClient();
  const { data: aset } = await supabase.from("aset").select("id").eq("id", id).maybeSingle();
  if (!aset) return { ok: false, pesan: "Aset tidak ditemukan." };

  const { error } = await supabase.from("aset").delete().eq("id", id);
  if (error) return { ok: false, pesan: `Gagal menghapus: ${error.message}` };

  revalidatePath("/aset");
  return { ok: true };
}
