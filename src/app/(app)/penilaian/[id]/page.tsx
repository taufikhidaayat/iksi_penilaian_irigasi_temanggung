import Link from "next/link";
import { notFound } from "next/navigation";

import { ChevronLeft } from "lucide-react";

import { FormPenilaian } from "@/components/penilaian/form-penilaian";
import { ambilSesi } from "@/lib/auth";
import { ambilAsetPerDi } from "@/lib/data/aset";
import {
  ambilBarisPenilaian,
  ambilPenilaian,
  ambilRiwayatPenilaianDi,
} from "@/lib/data/penilaian";

import {
  ambilSumberSalin,
  hapusPenilaian,
  simpanPenilaian,
  ubahStatus,
  ulangiPenilaian,
} from "../actions";

export default async function HalamanFormPenilaian({ params }: PageProps<"/penilaian/[id]">) {
  const { id } = await params;

  // Semua pengambilan berjalan bersamaan, bukan antre. Aset dan riwayat cukup
  // menunggu nomor D.I. dari baris penilaian (yang di-cache, jadi tidak
  // ditanyakan dua kali), tidak perlu menunggu nilai per bangunan yang bisa
  // ribuan baris. Datanya tetap aman: RLS yang menyaring, dan pemeriksaan UPT
  // di bawah tetap dijalankan sebelum apa pun dirender.
  const konteksDi = ambilBarisPenilaian(id).then((p) =>
    p ? Promise.all([ambilAsetPerDi(p.di_id), ambilRiwayatPenilaianDi(p.di_id, id)]) : null,
  );
  const [sesi, data, konteks] = await Promise.all([ambilSesi(), ambilPenilaian(id), konteksDi]);

  if (!data || !konteks) notFound();

  const { penilaian, di, upt, nilai, keterangan, nilaiAset, areal } = data;
  const [aset, riwayat] = konteks;

  // RLS sudah membatasi, tetapi tegaskan juga di lapisan render.
  if (!sesi.isAdmin && penilaian.upt_id !== sesi.profil.upt_id) notFound();

  const bisaEdit = sesi.isAdmin || ["draft", "revisi"].includes(penilaian.status);

  async function simpan(muatan: Parameters<typeof simpanPenilaian>[0]) {
    "use server";
    return simpanPenilaian(muatan);
  }

  async function salinDari(idSumber: string) {
    "use server";
    return ambilSumberSalin(id, idSumber);
  }

  async function ajukan() {
    "use server";
    return ubahStatus(id, "diajukan");
  }

  async function setujui() {
    "use server";
    return ubahStatus(id, "disetujui");
  }

  async function revisi() {
    "use server";
    return ubahStatus(id, "revisi");
  }

  async function ulangi() {
    "use server";
    return ulangiPenilaian(id);
  }

  async function hapus() {
    "use server";
    return hapusPenilaian(id);
  }

  return (
    <>
      <Link
        href="/penilaian"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 transition-colors hover:text-brand-600"
      >
        <ChevronLeft className="h-4 w-4" />
        Kembali ke daftar penilaian
      </Link>

      <FormPenilaian
        penilaian={penilaian}
        di={di}
        namaUpt={upt?.nama ?? "–"}
        nilaiAwal={nilai}
        keteranganAwal={keterangan}
        nilaiAsetAwal={nilaiAset}
        arealAwal={areal}
        bisaEdit={bisaEdit}
        isAdmin={sesi.isAdmin}
        aset={aset}
        riwayat={riwayat}
        onSimpan={simpan}
        onSalinDari={salinDari}
        onAjukan={ajukan}
        onSetujui={setujui}
        onRevisi={revisi}
        onUlangi={ulangi}
        onHapus={hapus}
      />
    </>
  );
}
