import Link from "next/link";

import { ChevronRight } from "lucide-react";

import { KartuIdentitas, KartuNilai, RincianHasil } from "@/components/hasil/rincian-hasil";
import { FilterPeriode } from "@/components/layout/filter-periode";
import { KepalaHalaman } from "@/components/layout/kepala-halaman";
import { Kartu, KosongData, Tombol } from "@/components/ui";
import { ambilSesi } from "@/lib/auth";
import { ambilDaerahIrigasi, ambilHasilPenilaian } from "@/lib/data/hasil";
import { ambilPapanPenilaian, type KartuPenilaian } from "@/lib/data/penilaian";
import { hitungSkor, nilaiBerlaku } from "@/lib/iksi/scoring";
import { bacaPeriode } from "@/lib/periode";
import { SARINGAN, tentukanPilihan } from "@/lib/saringan-hasil";
import { createClient } from "@/lib/supabase/server";
import { INFO_STATUS } from "@/lib/tampilan";

import { PilihUpt } from "../rekap/pilih-upt";
import { PilihDi, type OpsiDi } from "./pilih-di";

function satu(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

/** Label pilihan D.I.: status dan kelengkapannya ikut terbaca tanpa membuka. */
function labelOpsi(k: KartuPenilaian): string {
  if (!k.penilaianId || !k.status) return `${k.nama} (${k.kode}) · Belum dinilai`;
  const isi = k.jmlIndikator ? ` · ${k.jmlTerisi ?? 0}/${k.jmlIndikator} terisi` : "";
  return `${k.nama} (${k.kode}) · ${INFO_STATUS[k.status].label}${isi}`;
}

function keOpsi(k: KartuPenilaian | undefined): OpsiDi | null {
  return k ? { kode: k.kode, label: labelOpsi(k) } : null;
}

/**
 * Hasil penilaian per D.I.: seluruh nilai indikator dan nilai akhir IKSI satu
 * daerah irigasi pada satu periode, dengan tombol unduh dalam format sheet
 * "Form Penilaian" file master Dinas.
 *
 * Sengaja tidak menunggu persetujuan. Penilaian draft yang belum lengkap pun
 * sudah punya hasil sementara, dan petugas UPT perlu melihatnya sebelum
 * mengajukan. Halaman maupun berkasnya menandai angka sementara itu dengan
 * jelas, jadi tidak tertukar dengan nilai final.
 */
export default async function HalamanHasil({ searchParams }: PageProps<"/hasil">) {
  const sesi = await ambilSesi();
  const sp = await searchParams;
  const { tahun, triwulan } = bacaPeriode(sp);

  const uptParam = satu(sp.upt);
  // UPT non-admin selalu terkunci ke UPT-nya sendiri, apa pun isi URL-nya.
  const uptId = sesi.isAdmin ? (uptParam ? Number(uptParam) : null) : sesi.profil.upt_id;
  const diParam = satu(sp.di).trim();

  const supabase = await createClient();
  const [daftar, { data: daftarUpt }] = await Promise.all([
    ambilPapanPenilaian({ tahun, triwulan, uptId }),
    sesi.isAdmin
      ? supabase.from("upt").select("id, nama").order("urutan")
      : Promise.resolve({ data: null }),
  ]);

  const { saringan, tersaring, terpilih, jumlah, diTidakDitemukan, jatuhKeSemua, bawaan } =
    tentukanPilihan(daftar, { di: diParam, status: satu(sp.status) });

  const [hasil, diBelumDinilai] = await Promise.all([
    terpilih?.penilaianId
      ? ambilHasilPenilaian(terpilih.penilaianId, { diId: terpilih.diId })
      : null,
    terpilih && !terpilih.penilaianId ? ambilDaerahIrigasi(terpilih.diId) : null,
  ]);

  const opsi: OpsiDi[] = tersaring.map((k) => ({ kode: k.kode, label: labelOpsi(k) }));

  // Panah kiri/kanan berpindah di dalam daftar yang sedang tersaring.
  const posisi = terpilih ? tersaring.findIndex((k) => k.kode === terpilih.kode) : -1;
  const sebelum = posisi > 0 ? keOpsi(tersaring[posisi - 1]) : null;
  const sesudah = posisi >= 0 ? keOpsi(tersaring[posisi + 1]) : null;

  const lingkup = sesi.isAdmin
    ? (daftarUpt?.find((u) => String(u.id) === uptParam)?.nama ?? "seluruh UPT")
    : (sesi.upt?.nama ?? "UPT Anda");

  const labelSaringan = SARINGAN.find((s) => s.nilai === saringan)!.label;
  const periode = `${triwulan} ${tahun}`;
  const keterangan = [
    saringan === "dinilai"
      ? `${tersaring.length} dari ${daftar.length} D.I. di ${lingkup} sudah dinilai pada ${periode}.`
      : saringan === "belum"
        ? `${tersaring.length} dari ${daftar.length} D.I. di ${lingkup} belum dinilai pada ${periode}.`
        : `${tersaring.length} dari ${daftar.length} D.I. di ${lingkup} berstatus ${labelSaringan} pada ${periode}.`,
    jatuhKeSemua ? "Belum ada yang diajukan, jadi semua yang sudah dinilai ditampilkan." : null,
    bawaan && saringan !== "belum"
      ? saringan === "diajukan"
        ? "Yang dibuka: paling akhir diajukan."
        : "Yang dibuka: paling akhir diperbarui."
      : null,
  ]
    .filter(Boolean)
    .join(" ");

  const tautanPenilaian = `/penilaian?${new URLSearchParams({ tahun: String(tahun), triwulan })}`;

  let isi: React.ReactNode;

  if (diTidakDitemukan) {
    isi = (
      <Kartu>
        <KosongData
          judul="Daerah irigasi tidak ditemukan"
          pesan={`Kode ${diParam} tidak ada di daftar ${lingkup}. Pilih D.I. lain dari daftar di atas.`}
        />
      </Kartu>
    );
  } else if (!terpilih && jumlah.dinilai === 0 && saringan !== "belum") {
    isi = (
      <Kartu>
        <KosongData
          judul={`Belum ada penilaian pada ${periode}`}
          pesan="Hasil penilaian per D.I. muncul di sini begitu penilaian mulai diisi di halaman Penilaian."
          aksi={
            <Link href={tautanPenilaian}>
              <Tombol>
                Buka Halaman Penilaian
                <ChevronRight className="h-4 w-4" aria-hidden />
              </Tombol>
            </Link>
          }
        />
      </Kartu>
    );
  } else if (!terpilih) {
    isi = (
      <Kartu>
        <KosongData
          judul={
            saringan === "belum"
              ? `Semua D.I. sudah dinilai pada ${periode}`
              : `Tidak ada D.I. berstatus ${labelSaringan} pada ${periode}`
          }
          pesan="Pilih status lain di kolom Status Penilaian di atas."
        />
      </Kartu>
    );
  } else if (hasil) {
    const kl = hasil.penilaian.kantong_lumpur;
    const nilai = nilaiBerlaku(hasil.nilai, kl);
    const skor = hitungSkor(nilai, kl);

    isi = (
      <>
        <div className="mb-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <KartuIdentitas
            di={hasil.di}
            uptNama={hasil.uptNama}
            penilaian={hasil.penilaian}
            tahun={tahun}
            triwulan={triwulan}
          />
          <KartuNilai
            skor={skor}
            penilaian={hasil.penilaian}
            namaDi={hasil.di.nama}
            isAdmin={sesi.isAdmin}
          />
        </div>

        <RincianHasil
          skor={skor}
          nilai={nilai}
          keterangan={hasil.keterangan}
          kantongLumpur={kl}
          jumlahP3a={hasil.penilaian.jumlah_p3a}
          jumlahGp3a={hasil.penilaian.jumlah_gp3a}
        />
      </>
    );
  } else if (diBelumDinilai) {
    isi = (
      <div className="space-y-4">
        <KartuIdentitas
          di={diBelumDinilai}
          uptNama={terpilih.uptNama === "–" ? null : terpilih.uptNama}
          penilaian={null}
          tahun={tahun}
          triwulan={triwulan}
        />
        <Kartu>
          <KosongData
            judul={`${terpilih.nama} belum dinilai pada ${triwulan} ${tahun}`}
            pesan="Mulai penilaiannya dari halaman Penilaian. Hasilnya langsung tampil di sini, walau belum lengkap."
            aksi={
              <Link href={tautanPenilaian}>
                <Tombol>
                  Buka Halaman Penilaian
                  <ChevronRight className="h-4 w-4" aria-hidden />
                </Tombol>
              </Link>
            }
          />
        </Kartu>
      </div>
    );
  } else {
    isi = (
      <Kartu>
        <KosongData
          judul="Penilaian tidak dapat dibuka"
          pesan="Penilaian ini mungkin baru saja dihapus. Muat ulang halaman, lalu pilih lagi D.I.-nya."
        />
      </Kartu>
    );
  }

  return (
    <>
      <KepalaHalaman
        judul="Hasil Penilaian per D.I."
        deskripsi={`Nilai tiap indikator dan nilai akhir IKSI satu daerah irigasi · ${triwulan} ${tahun}`}
        aksi={
          <>
            {/* Ganti UPT membuang D.I. dan status yang sedang dibuka: keduanya
                belum tentu ada di UPT tujuan, dan tanpa itu aturan bawaan
                (Diajukan, atau semua yang dinilai) berlaku lagi. */}
            {sesi.isAdmin && daftarUpt ? (
              <PilihUpt daftar={daftarUpt} terpilih={uptParam} hapusParam={["di", "status"]} />
            ) : null}
            <FilterPeriode tahun={tahun} triwulan={triwulan} />
          </>
        }
      />

      <PilihDi
        daftar={opsi}
        terpilih={terpilih?.kode ?? ""}
        sebelum={sebelum}
        sesudah={sesudah}
        saringan={saringan}
        opsiSaringan={SARINGAN.map((s) => ({
          nilai: s.nilai,
          label: `${s.label} (${jumlah[s.nilai]})`,
          nonaktif: jumlah[s.nilai] === 0 && s.nilai !== saringan,
        }))}
        keterangan={keterangan}
      />

      {isi}
    </>
  );
}
