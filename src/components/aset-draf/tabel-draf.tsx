"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Loader2, Plus, Trash2 } from "lucide-react";

import { KosongData, KotakCari, Paginasi, Tombol } from "@/components/ui";
import { useKonfirmasi } from "@/components/ui/konfirmasi";
import { useToast } from "@/components/ui/toast";
import { selDraf } from "@/lib/aset-draf";
import { PER_HALAMAN_BAKU, halamanUntukBaris } from "@/lib/paginasi";
import { useSaringanUrl } from "@/lib/saringan-url";
import type { AsetDraf, JenisAset } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

import { hapusBarisDraf, tambahBarisDraf, ubahSelDraf } from "@/app/(app)/aset-draf/actions";

/** Lebar kolom nomor baris; dipakai juga sebagai offset kolom lengket kedua. */
const W_NOMOR = "3rem";

export function TabelDraf({
  jenis,
  baris,
  kolom,
  kolomKode,
  total,
  jumlahBaris,
  halaman,
  perHalaman,
  cari,
}: {
  jenis: JenisAset;
  baris: AsetDraf[];
  kolom: string[];
  /** Kolom yang isinya diganti nomor aset hasil kodefikasi. */
  kolomKode: string | null;
  /** Baris yang cocok dengan pencarian. */
  total: number;
  /** Seluruh baris jenis ini, tanpa memandang pencarian. */
  jumlahBaris: number;
  halaman: number;
  perHalaman: number;
  cari: string;
}) {
  const router = useRouter();
  const konfirmasi = useKonfirmasi();
  const toast = useToast();
  const [menunggu, mulai] = useTransition();
  const { terapkan, teks, setTeks, mencari } = useSaringanUrl(cari, mulai);
  const jangkar = useRef<HTMLDivElement>(null);
  const penggulir = useRef<HTMLDivElement>(null);

  // Salinan lokal supaya sel yang diedit langsung berubah di layar tanpa
  // menunggu bolak-balik ke server. Disinkronkan ulang tiap kali data dari
  // server berganti (pindah halaman, mencari, atau baris baru datang) —
  // disesuaikan langsung saat render, BUKAN lewat useEffect, supaya tidak ada
  // render sisipan yang sempat menampilkan data lama sepersekian detik.
  // Lihat https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
  const [barisSblmnya, setBarisSblmnya] = useState(baris);
  const [barisLokal, setBarisLokal] = useState(baris);
  if (baris !== barisSblmnya) {
    setBarisSblmnya(baris);
    setBarisLokal(baris);
  }

  const [sedangEdit, setSedangEdit] = useState<{ id: number; kolom: string } | null>(null);
  const [nilaiEdit, setNilaiEdit] = useState("");
  const [menambah, setMenambah] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [sedangEdit]);

  // Tabelnya punya penggulir sendiri (setinggi 70% layar). Tanpa ini, pindah
  // halaman dari kaki tabel membuka halaman baru dalam keadaan tergulir ke
  // bawah, dan baris pertamanya tersembunyi di atas.
  useEffect(() => {
    penggulir.current?.scrollTo({ top: 0 });
  }, [halaman, perHalaman, cari]);

  const jmlHalaman = Math.max(1, Math.ceil(total / perHalaman));
  const awal = total === 0 ? 0 : (halaman - 1) * perHalaman + 1;

  /**
   * Nilai satu sel.
   *
   * Kolom nomor aset diambil dari `b.kode`, yang sejak migrasi 0012 berisi
   * nomor ASLI dari berkas draf — sama dengan `b.data`, tetapi sudah
   * dibakukan spasinya. Nomor bentukan sistem tidak ditampilkan di mana pun.
   */
  function nilai(b: AsetDraf, nama: string): string {
    if (kolomKode && nama === kolomKode) return b.kode ?? "";
    return selDraf(b.data[nama]);
  }

  function mulaiEdit(b: AsetDraf, nama: string) {
    setSedangEdit({ id: b.id, kolom: nama });
    setNilaiEdit(nilai(b, nama));
  }

  async function simpanEdit() {
    if (!sedangEdit) return;
    const { id, kolom: namaKolom } = sedangEdit;
    const nilaiBaru = nilaiEdit;
    const sebelum = barisLokal;

    setSedangEdit(null);
    setBarisLokal((s) =>
      s.map((b) => {
        if (b.id !== id) return b;
        if (kolomKode && namaKolom === kolomKode) {
          return { ...b, kode: nilaiBaru || null, diedit_manual: true };
        }
        return { ...b, data: { ...b.data, [namaKolom]: nilaiBaru }, diedit_manual: true };
      }),
    );

    const hasil = await ubahSelDraf(id, namaKolom, nilaiBaru);
    if (!hasil.ok) {
      setBarisLokal(sebelum);
      toast.galat("Gagal menyimpan", hasil.pesan);
    }
  }

  async function tambahBaris() {
    setMenambah(true);
    const hasil = await tambahBarisDraf(jenis);
    setMenambah(false);

    if (!hasil.ok) {
      toast.galat("Gagal menambah baris", hasil.pesan);
      return;
    }

    // Baris baru belum punya Nomor DI dan bernomor baris_ke paling besar, jadi
    // selalu jatuh paling akhir: urutan tampil menaruh baris tanpa Nomor DI di
    // bawah, lalu mengurutkan menurut baris_ke. Pencarian dikosongkan supaya
    // halaman terakhir yang dituju benar-benar memuat baris barunya, bukan
    // halaman terakhir dari hasil saringan yang mungkin tidak mengenainya.
    // Karena itu pula hitungannya memakai jumlah SELURUH baris: selagi
    // mencari, `total` hanya menghitung baris yang cocok.
    const halamanTerakhir = Math.ceil(((cari ? jumlahBaris : total) + 1) / perHalaman);
    setTeks("");
    terapkan({ cari: "", hal: halamanTerakhir > 1 ? String(halamanTerakhir) : "" });
    toast.sukses("Baris ditambahkan", "Klik dua kali pada sel untuk mengisinya.");
  }

  async function hapusBaris(b: AsetDraf, nomor: number) {
    const setuju = await konfirmasi({
      judul: `Hapus baris #${nomor}?`,
      pesan: "Baris ini akan dihapus permanen dari data draf.",
      catatan: "Tindakan ini tidak bisa dibatalkan.",
      tombolYa: "Ya, hapus",
      nada: "bahaya",
    });
    if (!setuju) return;

    const barisTerakhirDiHalaman = barisLokal.length === 1;
    setBarisLokal((s) => s.filter((x) => x.id !== b.id));
    const hasil = await hapusBarisDraf(b.id);
    if (!hasil.ok) {
      setBarisLokal(baris);
      toast.galat("Gagal menghapus", hasil.pesan);
    } else {
      toast.sukses("Baris dihapus");
      // Menghapus satu-satunya baris di halaman terakhir membuat halaman itu
      // kosong. Mundur satu halaman, bukan menampilkan halaman kosong.
      if (barisTerakhirDiHalaman && halaman > 1) {
        terapkan({ hal: halaman > 2 ? String(halaman - 1) : "" });
      } else {
        router.refresh();
      }
    }
  }

  return (
    <>
      <div ref={jangkar} className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <KotakCari
          value={teks}
          onUbah={setTeks}
          menunggu={mencari}
          pintasan
          ukuran="md"
          placeholder="Cari nomenklatur, nama aset, nomor, atau D.I.…"
          aria-label="Cari data draf"
          className="w-full sm:max-w-xs"
        />
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {kolom.length} kolom · klik dua kali sel untuk mengubah
          </span>
          <Tombol varian="garis" ukuran="sm" onClick={() => void tambahBaris()} disabled={menambah}>
            {menambah ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            Tambah baris
          </Tombol>
        </div>
      </div>

      {barisLokal.length === 0 ? (
        <div className="kartu dark:border-slate-800 dark:bg-slate-900">
          {halaman > 1 ? (
            <KosongData
              judul={`Halaman ${halaman} sudah tidak berisi baris`}
              pesan="Jumlah barisnya mungkin berkurang sejak halaman ini dibuka."
              aksi={
                <Tombol varian="garis" ukuran="sm" onClick={() => terapkan({ hal: "" })}>
                  Kembali ke halaman 1
                </Tombol>
              }
            />
          ) : (
            <KosongData
              judul="Tidak ada baris yang cocok"
              pesan={
                cari
                  ? `Pencarian "${cari}" tidak menemukan apa pun di berkas ini.`
                  : "Berkas draf ini belum berisi data."
              }
              aksi={
                cari ? (
                  <Tombol
                    varian="garis"
                    ukuran="sm"
                    onClick={() => {
                      setTeks("");
                      terapkan({ cari: "" });
                    }}
                  >
                    Kosongkan pencarian
                  </Tombol>
                ) : undefined
              }
            />
          )}
        </div>
      ) : (
        <>
          {/*
            Dua sumbu gulir sekaligus: mendatar untuk 62 kolom, menegak untuk
            50 baris. Header dan dua kolom pertama dibuat lengket supaya
            konteks baris tidak hilang saat digeser jauh ke kanan.
          */}
          <div
            aria-busy={menunggu || undefined}
            className={cn(
              "kartu overflow-auto transition-opacity dark:border-slate-800 dark:bg-slate-900",
              menunggu && "opacity-60",
            )}
          >
            <div ref={penggulir} className="scroll-tabel max-h-[70vh] overflow-auto">
              <table className="w-max min-w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60">
                    <th
                      scope="col"
                      className="sticky top-0 left-0 z-30 border-r border-b border-slate-200 bg-slate-50 px-2 py-2.5 text-right font-medium text-slate-400 dark:border-slate-800 dark:bg-slate-800"
                      style={{ width: W_NOMOR, minWidth: W_NOMOR }}
                    >
                      #
                    </th>
                    {kolom.map((nama, i) => (
                      <th
                        key={nama}
                        scope="col"
                        className={cn(
                          "sticky top-0 z-20 border-b border-slate-200 px-3 py-2.5 text-left font-semibold whitespace-nowrap text-slate-600",
                          "bg-slate-50 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300",
                          i === 0 &&
                            "left-12 z-30 border-r border-slate-200 dark:border-slate-800",
                          kolomKode === nama && "text-brand-700 dark:text-brand-400",
                        )}
                      >
                        {nama}
                        {kolomKode === nama ? (
                          <span
                            className="ml-1.5 font-normal text-brand-500"
                            title="Sudah memakai kodefikasi golongan + UPT"
                          >
                            ✓
                          </span>
                        ) : null}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {barisLokal.map((b, iBaris) => {
                    const nomor = awal + iBaris;
                    return (
                      <tr
                        key={b.id}
                        className="group border-b border-slate-100 last:border-0 hover:bg-brand-50/40 dark:border-slate-800/70 dark:hover:bg-slate-800/40"
                      >
                        <td
                          className="sticky left-0 z-10 border-r border-slate-200 bg-white px-2 py-2 text-right text-[11px] text-slate-400 tabular-nums group-hover:bg-brand-50/40 dark:border-slate-800 dark:bg-slate-900 dark:group-hover:bg-slate-800/40"
                          style={{ width: W_NOMOR, minWidth: W_NOMOR }}
                        >
                          <button
                            type="button"
                            onClick={() => void hapusBaris(b, nomor)}
                            aria-label={`Hapus baris ${nomor}`}
                            title="Hapus baris ini"
                            className="hidden w-full justify-end text-rose-400 group-hover:flex hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                          <span className="group-hover:hidden">{nomor}</span>
                        </td>
                        {kolom.map((nama, i) => {
                          const isi = nilai(b, nama);
                          const diedit = sedangEdit?.id === b.id && sedangEdit.kolom === nama;

                          return (
                            <td
                              key={nama}
                              title={!diedit && isi.length > 28 ? isi : undefined}
                              onDoubleClick={() => mulaiEdit(b, nama)}
                              className={cn(
                                "max-w-[16rem] truncate px-3 py-2 text-slate-700 dark:text-slate-300",
                                !diedit && "cursor-text",
                                i === 0 &&
                                  "sticky left-12 z-10 border-r border-slate-200 bg-white font-medium text-slate-900 group-hover:bg-brand-50/40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:group-hover:bg-slate-800/40",
                                kolomKode === nama && "font-mono text-[11px] text-brand-700 dark:text-brand-400",
                                diedit && "p-0",
                              )}
                            >
                              {diedit ? (
                                <input
                                  ref={inputRef}
                                  value={nilaiEdit}
                                  onChange={(e) => setNilaiEdit(e.target.value)}
                                  onBlur={() => void simpanEdit()}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      void simpanEdit();
                                    } else if (e.key === "Escape") {
                                      e.preventDefault();
                                      setSedangEdit(null);
                                    }
                                  }}
                                  className="w-full min-w-32 border-2 border-brand-500 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none dark:bg-slate-900 dark:text-slate-100"
                                />
                              ) : (
                                // Sel kosong ditulis "-", sama dengan Ekspor Excel, supaya
                                // terbaca sengaja kosong. Warnanya tetap lolos kontras AA
                                // (4,76:1 terang, 7:1 gelap) karena "-" juga informasi.
                                isi || <span className="text-slate-500 dark:text-slate-400">-</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <Paginasi
            className="mt-3"
            halaman={halaman}
            jumlahHalaman={jmlHalaman}
            total={total}
            perHalaman={perHalaman}
            satuan="baris"
            menunggu={menunggu}
            jangkar={jangkar}
            onGanti={(h) => terapkan({ hal: h > 1 ? String(h) : "" })}
            onGantiPerHalaman={(n) => {
              const h = halamanUntukBaris(awal, n);
              terapkan({ per: n === PER_HALAMAN_BAKU ? "" : String(n), hal: h > 1 ? String(h) : "" });
            }}
          />
        </>
      )}
    </>
  );
}
