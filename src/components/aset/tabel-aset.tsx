"use client";

import { useRef, useState, useTransition } from "react";

import { AlertTriangle, ExternalLink, Eye, Pencil, Plus } from "lucide-react";

import { KosongData, KotakCari, Lencana, Paginasi, Pilihan, Tombol } from "@/components/ui";
import {
  JENIS_ASET,
  URUTAN_JENIS,
  keteranganDesa,
  koordinatAset,
  namaDiBerbeda,
  pengenalAset,
  ruasAset,
  tautanPeta,
  ukuranRingkas,
} from "@/lib/aset";
import type { BarisAset } from "@/lib/data/aset";
import { PER_HALAMAN_BAKU, halamanUntukBaris } from "@/lib/paginasi";
import { useSaringanUrl } from "@/lib/saringan-url";
import type { JenisAset } from "@/lib/supabase/types";
import { cn, formatPanjang } from "@/lib/utils";

import { DialogAset, DialogDetailAset, type PilihanDi } from "./dialog-aset";

export function TabelAset({
  baris,
  total,
  halaman,
  perHalaman,
  filter,
  daftarUpt,
  daftarDi,
  bisaUbah,
}: {
  baris: BarisAset[];
  total: number;
  halaman: number;
  perHalaman: number;
  filter: { jenis: string; upt: string; cari: string; tinjau: boolean };
  daftarUpt?: { id: number; nama: string }[];
  daftarDi: PilihanDi[];
  /**
   * Administrator menambah, mengubah, dan menghapus. Tanpa izin ini tabelnya
   * hanya untuk dilihat: ikon pensil jadi ikon mata, dialognya tanpa form.
   */
  bisaUbah: boolean;
}) {
  const [menunggu, mulai] = useTransition();
  const { terapkan, teks, setTeks, mencari } = useSaringanUrl(filter.cari, mulai);

  const [dipilih, setDipilih] = useState<BarisAset | null>(null);
  const [bukaTambah, setBukaTambah] = useState(false);
  const jangkar = useRef<HTMLDivElement>(null);

  const jmlHalaman = Math.max(1, Math.ceil(total / perHalaman));
  const awal = total === 0 ? 0 : (halaman - 1) * perHalaman + 1;
  const adaSaringan = Boolean(filter.cari || filter.jenis || filter.upt || filter.tinjau);

  function hapusSaringan() {
    setTeks("");
    terapkan({ cari: "", jenis: "", upt: "", tinjau: "" });
  }

  return (
    <>
      <div ref={jangkar} className="mb-3 flex flex-wrap items-center gap-2">
        <KotakCari
          value={teks}
          onUbah={setTeks}
          menunggu={mencari}
          pintasan
          placeholder="Cari nomenklatur, nama aset, nomor, atau D.I.…"
          aria-label="Cari aset"
          className="min-w-60 flex-1"
        />

        <Pilihan
          value={filter.jenis}
          onChange={(e) => terapkan({ jenis: e.target.value })}
          className="h-9 w-60 text-xs"
          aria-label="Saring jenis aset"
        >
          <option value="">Semua jenis</option>
          {URUTAN_JENIS.map((j) => (
            <option key={j} value={j}>
              {JENIS_ASET[j].label}
            </option>
          ))}
        </Pilihan>

        {daftarUpt ? (
          <Pilihan
            value={filter.upt}
            onChange={(e) => terapkan({ upt: e.target.value })}
            className="h-9 w-52 text-xs"
            aria-label="Saring UPT"
          >
            <option value="">Semua UPT</option>
            {daftarUpt.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nama}
              </option>
            ))}
          </Pilihan>
        ) : null}

        <Tombol
          varian={filter.tinjau ? "utama" : "garis"}
          ukuran="sm"
          onClick={() => terapkan({ tinjau: filter.tinjau ? "" : "1" })}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          Perlu Ditinjau
        </Tombol>

        {bisaUbah ? (
          <Tombol ukuran="sm" onClick={() => setBukaTambah(true)}>
            <Plus className="h-3.5 w-3.5" />
            Tambah
          </Tombol>
        ) : null}
      </div>

      {baris.length === 0 ? (
        halaman > 1 ? (
          // Halaman yang diminta melewati ujung data, mis. alamat lama yang
          // dibuka lagi setelah asetnya berkurang.
          <KosongData
            judul={`Halaman ${halaman} sudah tidak berisi aset`}
            pesan="Jumlah asetnya mungkin berkurang sejak halaman ini dibuka."
            aksi={
              <Tombol varian="garis" ukuran="sm" onClick={() => terapkan({ hal: "" })}>
                Kembali ke halaman 1
              </Tombol>
            }
          />
        ) : (
          <KosongData
            judul="Tidak ada aset"
            pesan="Coba ubah kata kunci atau penyaringnya."
            aksi={
              adaSaringan ? (
                <Tombol varian="garis" ukuran="sm" onClick={hapusSaringan}>
                  Hapus semua penyaring
                </Tombol>
              ) : undefined
            }
          />
        )
      ) : (
        <>
          <div
            aria-busy={menunggu || undefined}
            className={cn(
              "scroll-halus overflow-x-auto rounded-lg border border-slate-200 transition-opacity",
              // Diredupkan selagi halaman berikutnya diambil, supaya jelas
              // baris yang tampil belum yang baru.
              menunggu && "opacity-60",
            )}
          >
            <table className="w-full min-w-[62rem] text-sm">
              <thead className="bg-slate-50">
                <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                  <th className="px-4 py-2.5 font-medium">Aset</th>
                  <th className="px-4 py-2.5 font-medium">Jenis</th>
                  <th className="px-4 py-2.5 font-medium">Daerah Irigasi</th>
                  <th className="px-4 py-2.5 font-medium">Lokasi</th>
                  <th className="px-4 py-2.5 font-medium">Nomor Aset</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {baris.map((a) => {
                  const pengenal = pengenalAset(a);
                  const ukuran =
                    a.jenis === "saluran" && a.panjang !== null
                      ? formatPanjang(a.panjang)
                      : ukuranRingkas(a, a.jenis as JenisAset);
                  const titik = koordinatAset(a);
                  const desa = keteranganDesa(a);
                  return (
                    <tr
                      key={a.id}
                      className={cn("hover:bg-slate-50/70", a.perlu_tinjau && "bg-amber-50/40")}
                    >
                      <td className="px-4 py-2.5">
                        <span className="flex flex-wrap items-center gap-1.5">
                          {pengenal ? (
                            <code
                              className="rounded bg-brand-50 px-1.5 py-0.5 font-mono text-[11px] font-medium text-brand-700"
                              title={a.nama_bang ? 'Kolom "Nama Bang" di berkas GIS Dinas' : "Nomenklatur Buku Aset"}
                            >
                              {pengenal}
                            </code>
                          ) : null}
                          {/* Nomenklatur buku tetap ditampilkan di samping Nama Bang,
                              supaya baris ini masih bisa dicocokkan dengan Buku Aset. */}
                          {a.nama_bang && a.nomenklatur ? (
                            <code
                              className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500"
                              title="Nomenklatur Buku Aset"
                            >
                              {a.nomenklatur}
                            </code>
                          ) : null}
                          {a.perlu_tinjau ? (
                            <span title={a.alasan_tinjau ?? "Perlu ditinjau"}>
                              <AlertTriangle className="h-3.5 w-3.5 text-amber-500" aria-hidden />
                            </span>
                          ) : null}
                        </span>
                        <span className="mt-0.5 block font-medium text-slate-800">{a.nama}</span>
                      </td>
  
                      <td className="px-4 py-2.5">
                        <Lencana nada="netral">{JENIS_ASET[a.jenis as JenisAset].singkat}</Lencana>
                      </td>
  
                      <td className="px-4 py-2.5">
                        {a.diNama ? (
                          <>
                            <span className="block text-slate-700">{a.diNama}</span>
                            <span className="mt-0.5 block text-[11px] text-slate-400">
                              {a.uptNama ?? "–"}
                            </span>
                            {/* Penautan aset buku dibuat dari kode pada nomor aset,
                                tanpa pernah mencocokkan nama. Nama buku yang berbeda
                                karena itu ditampilkan, bukan disembunyikan. Aset
                                dari berkas GIS ditautkan lewat Nomor DI berkasnya,
                                jadi nama buku tidak lagi jadi dasar curiga. */}
                            {!a.nama_bang && namaDiBerbeda(a.nama_di_buku, a.diNama) ? (
                              <span className="mt-0.5 block text-[11px] text-amber-700">
                                di buku: {a.nama_di_buku}
                              </span>
                            ) : null}
                          </>
                        ) : (
                          <span className="text-xs text-amber-700">
                            {a.nama_di_buku ?? "belum ditautkan"}
                          </span>
                        )}
                      </td>
  
                      <td className="px-4 py-2.5 text-xs text-slate-600">
                        {desa.ada ? (
                          <>
                            {a.desa ?? "–"}
                            {a.kecamatan ? (
                              <span className="block text-slate-400">{a.kecamatan}</span>
                            ) : null}
                          </>
                        ) : (
                          // Desa tetap disebut dulu walau kosong. Titik petanya
                          // hanya pelengkap di bawahnya, bukan pengganti desa.
                          <>
                            <span
                              className={desa.peringatan ? "text-amber-700 italic" : "text-slate-400"}
                              title={desa.penjelasan}
                            >
                              {desa.teks}
                            </span>
                            {titik?.wajar ? (
                              <a
                                href={tautanPeta(titik)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-0.5 flex w-fit items-center gap-1 text-[11px] text-brand-700 hover:underline"
                              >
                                Lihat di peta
                                <ExternalLink className="h-3 w-3" aria-hidden />
                              </a>
                            ) : null}
                          </>
                        )}
                        {ruasAset(a) ? (
                          <span className="mt-0.5 block text-[11px] text-slate-400">
                            {ruasAset(a)}
                          </span>
                        ) : null}
                        {ukuran ? (
                          <span className="mt-0.5 block text-[11px] tabular-nums text-slate-500">
                            {ukuran}
                          </span>
                        ) : null}
                      </td>
  
                      <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500">
                        {a.kode ?? (
                          // Bangunan dari berkas GIS memang belum punya nomor aset;
                          // sistem sengaja tidak membuatkannya.
                          <span className={a.nama_bang ? "text-slate-400" : "text-amber-600"}>
                            belum ada
                          </span>
                        )}
                      </td>
  
                      <td className="pr-3">
                        <button
                          type="button"
                          onClick={() => setDipilih(a)}
                          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-brand-50 hover:text-brand-600"
                          aria-label={`${bisaUbah ? "Ubah" : "Lihat"} ${pengenal ?? a.nama}`}
                        >
                          {bisaUbah ? <Pencil className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Paginasi
            className="mt-3"
            halaman={halaman}
            jumlahHalaman={jmlHalaman}
            total={total}
            perHalaman={perHalaman}
            satuan="aset"
            menunggu={menunggu}
            jangkar={jangkar}
            onGanti={(h) => terapkan({ hal: h > 1 ? String(h) : "" })}
            onGantiPerHalaman={(n) => {
              // Baris pertama yang sedang dibaca tetap ada di halaman tujuan.
              const h = halamanUntukBaris(awal, n);
              terapkan({ per: n === PER_HALAMAN_BAKU ? "" : String(n), hal: h > 1 ? String(h) : "" });
            }}
          />
        </>
      )}

      {dipilih && bisaUbah ? (
        <DialogAset
          key={dipilih.id}
          aset={dipilih}
          buka
          daftarDi={daftarDi}
          bisaHapus
          onTutup={() => setDipilih(null)}
        />
      ) : null}

      {dipilih && !bisaUbah ? (
        <DialogDetailAset key={dipilih.id} aset={dipilih} buka onTutup={() => setDipilih(null)} />
      ) : null}

      {bukaTambah ? (
        <DialogAset
          key="baru"
          aset={null}
          buka
          daftarDi={daftarDi}
          bisaHapus={false}
          onTutup={() => setBukaTambah(false)}
        />
      ) : null}
    </>
  );
}
