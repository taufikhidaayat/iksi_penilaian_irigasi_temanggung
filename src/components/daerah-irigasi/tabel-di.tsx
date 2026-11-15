"use client";

import { useRef, useTransition } from "react";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

import { Kartu, KosongData, KotakCari, Lencana, Paginasi, Pilihan, Tombol } from "@/components/ui";
import { type BarisDi, type KolomUrutDi, URUTAN_BAKU_DI } from "@/lib/daerah-irigasi";
import { PER_HALAMAN_BAKU, halamanUntukBaris } from "@/lib/paginasi";
import { useSaringanUrl } from "@/lib/saringan-url";
import { type Urutan, tulisUrutan, urutanBerikut } from "@/lib/urutan";
import { cn, formatAngka } from "@/lib/utils";

/**
 * Tabel master Daerah Irigasi: cari, saring UPT, urutkan per kolom, dan
 * paginasi sisi server.
 *
 * Dulu halaman ini menarik paling banyak 500 baris sekaligus tanpa paginasi,
 * padahal D.I. aktif ada 577. Administrator yang membuka "Semua UPT" tidak
 * pernah melihat 77 D.I. terakhir, dan satu-satunya petunjuknya kalimat kecil
 * "dibatasi 500 baris" di atas tabel.
 */
export function TabelDaerahIrigasi({
  baris,
  total,
  halaman,
  perHalaman,
  cari,
  uptId,
  urutan,
  daftarUpt,
}: {
  baris: BarisDi[];
  total: number;
  halaman: number;
  perHalaman: number;
  cari: string;
  uptId: string;
  urutan: Urutan<KolomUrutDi>;
  /** Hanya untuk Administrator; petugas UPT selalu terkunci pada wilayahnya. */
  daftarUpt?: { id: number; nama: string }[];
}) {
  const [menunggu, mulai] = useTransition();
  const { terapkan, teks, setTeks, mencari } = useSaringanUrl(cari, mulai);
  const jangkar = useRef<HTMLDivElement>(null);

  const jmlHalaman = Math.max(1, Math.ceil(total / perHalaman));
  const awal = total === 0 ? 0 : (halaman - 1) * perHalaman + 1;
  const tampilUpt = daftarUpt !== undefined;

  function urutkan(kolom: KolomUrutDi, angka: boolean) {
    const berikut = urutanBerikut(urutan, kolom, angka);
    const bawaan = berikut.kolom === URUTAN_BAKU_DI.kolom && berikut.naik === URUTAN_BAKU_DI.naik;
    terapkan({ urut: bawaan ? "" : tulisUrutan(berikut) });
  }

  const judul = (label: string, kolom: KolomUrutDi, angka = false) => {
    const aktif = urutan.kolom === kolom;
    const Ikon = !aktif ? ArrowUpDown : urutan.naik ? ArrowUp : ArrowDown;
    return (
      <th
        aria-sort={aktif ? (urutan.naik ? "ascending" : "descending") : undefined}
        className={cn("px-5 py-3 font-medium", angka && "text-right")}
      >
        <button
          type="button"
          onClick={() => urutkan(kolom, angka)}
          title={`Urutkan menurut ${label.toLowerCase()}`}
          className={cn(
            "group inline-flex items-center gap-1 rounded transition-colors hover:text-slate-800 dark:hover:text-slate-100",
            aktif && "text-slate-800 dark:text-slate-100",
            // Kolom angka rata kanan: ikon di kiri supaya judulnya sejajar dengan angkanya.
            angka && "flex-row-reverse",
          )}
        >
          {label}
          <Ikon
            className={cn(
              "h-3 w-3 shrink-0",
              aktif ? "text-brand-600 dark:text-brand-400" : "text-slate-300 group-hover:text-slate-400 dark:text-slate-600",
            )}
            aria-hidden
          />
        </button>
      </th>
    );
  };

  return (
    <>
      <div ref={jangkar} className="mb-4 flex flex-wrap items-center gap-2">
        <KotakCari
          value={teks}
          onUbah={setTeks}
          menunggu={mencari}
          pintasan
          placeholder="Cari nama, kode, kecamatan, atau desa…"
          aria-label="Cari daerah irigasi"
          className="min-w-52 flex-1"
        />
        {daftarUpt ? (
          <Pilihan
            value={uptId}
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
      </div>

      <Kartu>
        {baris.length === 0 ? (
          halaman > 1 ? (
            <KosongData
              judul={`Halaman ${halaman} sudah tidak berisi D.I.`}
              aksi={
                <Tombol varian="garis" ukuran="sm" onClick={() => terapkan({ hal: "" })}>
                  Kembali ke halaman 1
                </Tombol>
              }
            />
          ) : (
            <KosongData
              judul="Tidak ada daerah irigasi"
              pesan="Coba ubah kata kunci pencarian atau filter UPT."
              aksi={
                cari || uptId ? (
                  <Tombol
                    varian="garis"
                    ukuran="sm"
                    onClick={() => {
                      setTeks("");
                      terapkan({ cari: "", upt: "" });
                    }}
                  >
                    Hapus semua penyaring
                  </Tombol>
                ) : undefined
              }
            />
          )
        ) : (
          <div
            aria-busy={menunggu || undefined}
            className={cn("scroll-halus overflow-x-auto transition-opacity", menunggu && "opacity-60")}
          >
            <table className="w-full min-w-190 text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  {judul("Kode", "kode")}
                  {judul("Nama Daerah Irigasi", "nama")}
                  {judul("Kecamatan", "kecamatan")}
                  <th className="px-5 py-3 font-medium">Desa/Kelurahan</th>
                  {judul("Luas Baku", "luas_baku", true)}
                  {judul("Potensial", "luas_potensial", true)}
                  {judul("Fungsional", "luas_fungsional", true)}
                  {tampilUpt ? <th className="px-5 py-3 font-medium">UPT</th> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {baris.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-2.5 font-mono text-xs text-slate-500">{d.kode}</td>
                    <td className="px-5 py-2.5 font-medium text-slate-800 dark:text-slate-100">
                      {d.nama}
                    </td>
                    <td className="px-5 py-2.5 text-slate-600 dark:text-slate-300">
                      {d.kecamatan ?? "–"}
                    </td>
                    <td className="px-5 py-2.5 text-slate-600 dark:text-slate-300">{d.desa ?? "–"}</td>
                    <td className="px-5 py-2.5 text-right text-slate-700 tabular-nums dark:text-slate-200">
                      {formatAngka(d.luasBaku, 2)}
                    </td>
                    <td className="px-5 py-2.5 text-right text-slate-600 tabular-nums dark:text-slate-300">
                      {formatAngka(d.luasPotensial, 2)}
                    </td>
                    <td className="px-5 py-2.5 text-right text-slate-600 tabular-nums dark:text-slate-300">
                      {formatAngka(d.luasFungsional, 2)}
                    </td>
                    {tampilUpt ? (
                      <td className="px-5 py-2.5">
                        <Lencana nada="biru">{d.uptNama ?? "–"}</Lencana>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Kartu>

      {baris.length > 0 ? (
        <Paginasi
          className="mt-3"
          halaman={halaman}
          jumlahHalaman={jmlHalaman}
          total={total}
          perHalaman={perHalaman}
          satuan="D.I."
          menunggu={menunggu}
          jangkar={jangkar}
          onGanti={(h) => terapkan({ hal: h > 1 ? String(h) : "" })}
          onGantiPerHalaman={(n) => {
            const h = halamanUntukBaris(awal, n);
            terapkan({ per: n === PER_HALAMAN_BAKU ? "" : String(n), hal: h > 1 ? String(h) : "" });
          }}
        />
      ) : null}
    </>
  );
}
