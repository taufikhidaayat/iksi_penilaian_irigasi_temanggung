"use client";

import { useMemo, useRef, useState } from "react";

import { KotakCari, Lencana, Pilihan } from "@/components/ui";
import type { BarisRekap } from "@/lib/data/rekap";
import { INFO_KATEGORI_IKSI, KOMPONEN_PRASARANA } from "@/lib/iksi/scoring";
import type { StatusPenilaian } from "@/lib/supabase/types";
import { BOBOT_PRASARANA_FISIK, INFO_STATUS, nadaKategori, setaraPersen } from "@/lib/tampilan";
import { cocokSemua, pecahKata, seragam } from "@/lib/teks";
import { hitungTotalRekap } from "@/lib/total-rekap";
import { cn, formatAngka } from "@/lib/utils";

/**
 * Urutan tampilan. Bawaannya urutan template (kode D.I.), sama dengan berkas
 * ekspor. Urutan lain hanya mengubah layar, tidak pernah berkas Excel-nya:
 * ekspor selalu mengikuti template (lihat gotcha 9 di PROGRESS.md).
 */
const URUTAN = {
  kode: "Urutan kode D.I.",
  nama: "Nama D.I. (A–Z)",
  tertinggi: "Nilai IKSI tertinggi",
  terendah: "Nilai IKSI terendah",
} as const;

type KunciUrutan = keyof typeof URUTAN;

/**
 * Saringan status, dengan nama yang sama persis dengan lencana status di
 * seluruh aplikasi (`INFO_STATUS`). Urut dari yang paling tuntas, sama dengan
 * bilah Status Penilaian di Dashboard.
 */
type KunciSaring = StatusPenilaian | "belum";
const URUTAN_SARING: KunciSaring[] = ["disetujui", "diajukan", "revisi", "draft", "belum"];

function labelSaring(k: KunciSaring): string {
  return k === "belum" ? "Belum Dinilai" : INFO_STATUS[k].label;
}

/** Angka bergaya template: kosong ditampilkan sebagai "-". */
function sel(v: number | null | undefined, desimal = 2): string {
  return v === null || v === undefined ? "-" : formatAngka(v, desimal);
}

/** Label pendek keenam kolom di bawah "Prasarana Fisik", urut I.1..I.6. */
const LABEL_PRASARANA = [
  "Bangunan Utama",
  "Saluran Pembawa",
  "Bangunan pd Sal. Pembawa",
  "Saluran Pembuang",
  "Jalan Inspeksi",
  "Kantor/Perumahan",
];

const KOLOM_PRASARANA = KOMPONEN_PRASARANA.map((n, i) => ({
  kode: n.kode,
  label: LABEL_PRASARANA[i] ?? n.label,
  maks: n.bobotAda,
}));

const KOLOM_SKOR_LAIN: [string, number][] = [
  ["Produktivitas", 15],
  ["Sarana Penunjang", 10],
  ["Organisasi", 15],
  ["Dokumentasi", 5],
  ["P3A/GP3A", 10],
];

/** Kolom paling kiri sampai sebelum Luas: No., No. DI, Nama, UPT Regional, Status. */
const KOLOM_IDENTITAS = 5;
/**
 * Seluruh kolom: identitas, Luas, 7 Prasarana Fisik (enam komponen dan
 * Kondisi), 7 Indeks Kondisi Sistem Irigasi (enam aspek dan Jumlah), Kategori.
 */
const JUMLAH_KOLOM = KOLOM_IDENTITAS + 1 + 7 + 7 + 1;

/**
 * Tabel Rekapitulasi: SEMUA D.I. tampil sekaligus, tanpa halaman.
 *
 * Permintaan user 9 Desember 2026: dengan halaman, baris Total ikut muncul di
 * bawah tiap halaman sehingga terbaca seperti total halaman itu, dan rekap
 * harus diklik "Berikutnya" berulang kali. Kini tabelnya berada dalam satu
 * kotak gulir setinggi layar: kepala kolom menempel di atas, satu-satunya
 * baris Total menempel di bawah, dan bilah geser mendatarnya selalu terjangkau
 * (pada tabel sepanjang 577 baris tanpa kotak, bilah itu baru muncul di ujung
 * halaman).
 *
 * Kolom Bangunan Utama sampai Kantor/Perumahan berisi NILAI komponen I.1..I.6
 * (maksimal 13, 10, 9, 4, 4, 5 persen, berjumlah Total Prasarana Fisik), bukan
 * areal terdampak seperti di template Dinas. Permintaan user 7 Desember 2026:
 * kolom ini dibaca sebagai hasil penilaian, dan angka areal 0,00 di sana
 * disangka nilainya tidak masuk. Sejak 9 Desember 2026 kolom 4-9 berkas Excel
 * rekap juga memuat nilai yang sama.
 */
export function TabelRekap({ baris }: { baris: BarisRekap[] }) {
  const [cari, setCari] = useState("");
  const [saring, setSaring] = useState<KunciSaring | "semua">("semua");
  const [urut, setUrut] = useState<KunciUrutan>("kode");
  const kotak = useRef<HTMLDivElement>(null);

  const berindeks = useMemo(
    () => baris.map((b) => ({ b, teks: seragam(`${b.nama} ${b.kode} ${b.kecamatan ?? ""}`) })),
    [baris],
  );

  const jumlahPerStatus = useMemo(() => {
    const n: Record<KunciSaring, number> = { disetujui: 0, diajukan: 0, revisi: 0, draft: 0, belum: 0 };
    for (const b of baris) n[b.status ?? "belum"] += 1;
    return n;
  }, [baris]);

  const tersaring = useMemo(() => {
    const kata = pecahKata(cari);
    const hasil = berindeks
      .filter(({ b, teks }) => {
        if (saring !== "semua" && (b.status ?? "belum") !== saring) return false;
        return cocokSemua(teks, kata);
      })
      .map(({ b }) => b);

    // Data dari server sudah berurutan kode, jadi urutan template tidak perlu disusun ulang.
    if (urut === "nama") return hasil.sort((a, b) => a.nama.localeCompare(b.nama, "id"));
    if (urut === "tertinggi" || urut === "terendah") {
      const arah = urut === "tertinggi" ? -1 : 1;
      // D.I. yang belum dinilai selalu di bawah, ke mana pun arah urutannya.
      return hasil.sort((a, b) =>
        a.total === null ? (b.total === null ? 0 : 1) : b.total === null ? -1 : arah * (a.total - b.total),
      );
    }
    return hasil;
  }, [berindeks, cari, saring, urut]);

  // Satu-satunya baris Total, dihitung dari baris yang sedang tampil dengan
  // rumus yang sama dengan berkas Excel. Tanpa pencarian dan saringan hasilnya
  // sama dengan Total seluruh lingkup.
  const total = useMemo(() => hitungTotalRekap(tersaring), [tersaring]);
  const sebagian = tersaring.length < baris.length;
  // Rata-rata atas nol D.I. bernilai bukan 0,00, melainkan memang belum ada.
  const adaNilai = tersaring.some((b) => b.total !== null);
  const selTotal = (v: number | null | undefined) => (adaNilai ? sel(v) : "-");

  /** Setelah pencarian atau saringan berubah, mulai lagi dari baris teratas. */
  function keAtas() {
    kotak.current?.scrollTo({ top: 0 });
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <KotakCari
          value={cari}
          onUbah={(v) => {
            setCari(v);
            keAtas();
          }}
          pintasan
          placeholder="Cari nama, kode, atau kecamatan…"
          aria-label="Cari daerah irigasi"
          className="min-w-52 flex-1"
        />
        <Pilihan
          value={saring}
          onChange={(e) => {
            setSaring(e.target.value as KunciSaring | "semua");
            keAtas();
          }}
          className="h-9 w-48 text-xs"
          aria-label="Saring status penilaian"
        >
          <option value="semua">Semua Status ({baris.length})</option>
          {URUTAN_SARING.map((k) => (
            <option key={k} value={k}>
              {labelSaring(k)} ({jumlahPerStatus[k]})
            </option>
          ))}
        </Pilihan>
        <Pilihan
          value={urut}
          onChange={(e) => setUrut(e.target.value as KunciUrutan)}
          className="h-9 w-48 text-xs"
          aria-label="Urutkan baris"
        >
          {(Object.keys(URUTAN) as KunciUrutan[]).map((k) => (
            <option key={k} value={k}>
              {URUTAN[k]}
            </option>
          ))}
        </Pilihan>
        <span className="text-xs text-slate-500">
          {tersaring.length} dari {baris.length} D.I.
        </span>
      </div>

      <div
        ref={kotak}
        className="scroll-tabel max-h-[calc(100dvh-8rem)] overflow-auto rounded-lg border border-slate-200"
      >
        <table className="w-full min-w-[1360px] border-collapse text-xs">
          <thead className="sticky top-0 z-10 bg-slate-50">
            <tr>
              <th rowSpan={2} className="border border-slate-200 px-2 py-2 font-semibold text-slate-600">
                No.
              </th>
              {/* Nomor D.I. (sama dengan "Nomor DI" berkas GIS), sejajar dengan
                  kolom No. DI di berkas ekspor. Saat disaring per UPT, No.
                  mulai dari 1 lagi dan hanya kolom inilah penunjuk D.I.-nya. */}
              <th rowSpan={2} className="border border-slate-200 px-2 py-2 font-semibold text-slate-600">
                No. DI
              </th>
              <th
                rowSpan={2}
                className="min-w-[13rem] border border-slate-200 px-3 py-2 text-left font-semibold text-slate-600"
              >
                Nomenklatur / Nama Daerah Irigasi
              </th>
              {/* Selalu tampil, juga bagi akun UPT dan saat disaring per UPT:
                  siapa pun yang membaca tabel ini harus bisa tahu UPT Regional
                  tiap D.I. tanpa menebak dari judul halaman. */}
              <th rowSpan={2} className="border border-slate-200 px-2 py-2 font-semibold text-slate-600">
                UPT Regional
              </th>
              {/* Tidak ada di template Excel. Rekap ikut memuat nilai sementara
                  dari Draft dan Perlu Revisi; kolom ini yang membedakannya dari
                  nilai yang sudah final. */}
              <th rowSpan={2} className="border border-slate-200 px-2 py-2 font-semibold text-slate-600">
                Status
              </th>
              <th rowSpan={2} className="border border-slate-200 px-2 py-2 font-semibold text-slate-600">
                Luas
                <span className="block font-normal text-slate-400">(Ha)</span>
              </th>
              <th colSpan={7} className="border border-slate-200 bg-brand-50/60 px-2 py-1.5 font-semibold text-brand-800">
                Prasarana Fisik
              </th>
              <th colSpan={7} className="border border-slate-200 bg-emerald-50/60 px-2 py-1.5 font-semibold text-emerald-800">
                Indeks Kondisi Sistem Irigasi (%)
              </th>
              <th rowSpan={2} className="border border-slate-200 px-2 py-2 font-semibold text-slate-600">
                Kategori
              </th>
            </tr>
            <tr className="text-[10px] text-slate-500">
              {KOLOM_PRASARANA.map((k) => (
                <th key={k.kode} className="border border-slate-200 px-1.5 py-1.5 font-medium">
                  {k.label}
                  {/* Maksimalnya dalam persen nilai IKSI, berjumlah 45%. */}
                  <span className="block font-normal text-slate-400">maks {k.maks}%</span>
                </th>
              ))}
              {/* Kolom informasi: Prasarana Fisik pada skalanya sendiri.
                  Tidak ikut dijumlahkan ke mana pun, hanya supaya kondisi
                  bangunan bisa dibaca tanpa membagi 45 di kepala sendiri. */}
              <th className="border border-slate-200 bg-brand-50/20 px-1.5 py-1.5 font-semibold">
                Kondisi
                <span className="block font-normal text-slate-400">skala 100</span>
              </th>
              {/* Aspek pertama Indeks Kondisi Sistem Irigasi, yaitu jumlah
                  keenam kolom komponen di kirinya. Dulu berjudul "Total" di
                  ujung kelompok Prasarana Fisik; dipindah ke kelompok Indeks
                  atas permintaan user (9 Desember 2026) supaya keenam aspek
                  IKSI (45 + 15 + 10 + 15 + 5 + 10) berjajar dan berjumlah
                  kolom Jumlah. "Total Prasarana" tidak dipatahkan supaya
                  judulnya cukup tiga baris, setinggi judul kolom lain. */}
              <th className="border border-slate-200 px-1.5 py-1.5 font-medium">
                <span className="whitespace-nowrap">Total Prasarana</span> Fisik
                <span className="block font-normal text-slate-400">maks {BOBOT_PRASARANA_FISIK}%</span>
              </th>
              {KOLOM_SKOR_LAIN.map(([h, m]) => (
                <th key={h} className="border border-slate-200 px-1.5 py-1.5 font-medium">
                  {h}
                  <span className="block font-normal text-slate-400">maks {m}%</span>
                </th>
              ))}
              <th className="border border-slate-200 bg-emerald-50/40 px-1.5 py-1.5 font-semibold">
                Jumlah
                <span className="block font-normal text-slate-400">maks 100%</span>
              </th>
            </tr>
          </thead>

          <tbody>
            {tersaring.map((b) => (
              <tr
                key={b.diId}
                className={cn("hover:bg-brand-50/40", b.total === null && "text-slate-400")}
              >
                <td className="border border-slate-200 px-2 py-1.5 text-center tabular-nums">
                  {b.no}
                </td>
                <td className="border border-slate-200 px-2 py-1.5 text-center tabular-nums">
                  {b.nomorDi}
                </td>
                <td className="border border-slate-200 px-3 py-1.5">
                  <span className="font-medium text-slate-800">{b.nama}</span>
                  <span className="ml-1.5 font-mono text-[10px] text-slate-400">{b.kode}</span>
                </td>
                <td className="border border-slate-200 px-2 py-1.5 text-[11px] whitespace-nowrap">
                  {b.uptNama}
                </td>
                <td className="border border-slate-200 px-2 py-1.5 text-center whitespace-nowrap">
                  {b.status ? (
                    <Lencana nada={INFO_STATUS[b.status].nada} title={INFO_STATUS[b.status].keterangan}>
                      {INFO_STATUS[b.status].label}
                    </Lencana>
                  ) : (
                    <span className="text-[11px] text-slate-400">Belum Dinilai</span>
                  )}
                </td>
                <td className="border border-slate-200 px-2 py-1.5 text-right tabular-nums">
                  {sel(b.luasBaku)}
                </td>

                {KOLOM_PRASARANA.map((k) => (
                  <td key={k.kode} className="border border-slate-200 px-1.5 py-1.5 text-right tabular-nums">
                    {sel(b.prasarana[k.kode] ?? null)}
                  </td>
                ))}

                <td className="border border-slate-200 bg-brand-50/15 px-1.5 py-1.5 text-right tabular-nums text-slate-500">
                  {sel(setaraPersen(b.skor.prasaranaFisik, BOBOT_PRASARANA_FISIK))}
                </td>
                <td className="border border-slate-200 px-1.5 py-1.5 text-right tabular-nums">
                  {sel(b.skor.prasaranaFisik)}
                </td>
                {[
                  b.skor.produktivitas,
                  b.skor.saranaPenunjang,
                  b.skor.organisasi,
                  b.skor.dokumentasi,
                  b.skor.p3a,
                ].map((v, i) => (
                  <td key={i} className="border border-slate-200 px-1.5 py-1.5 text-right tabular-nums">
                    {sel(v)}
                  </td>
                ))}
                <td className="border border-slate-200 bg-emerald-50/30 px-1.5 py-1.5 text-right font-semibold tabular-nums">
                  {sel(b.total)}
                </td>

                <td className="border border-slate-200 px-2 py-1.5 text-center whitespace-nowrap">
                  {b.kategori ? (
                    <Lencana nada={nadaKategori(b.kategori)}>
                      {INFO_KATEGORI_IKSI[b.kategori].singkat}
                    </Lencana>
                  ) : (
                    <span className="text-slate-300">–</span>
                  )}
                </td>
              </tr>
            ))}
            {tersaring.length === 0 ? (
              <tr>
                <td
                  colSpan={JUMLAH_KOLOM}
                  className="border border-slate-200 px-3 py-8 text-center text-slate-500"
                >
                  {baris.length === 0
                    ? "Belum ada daerah irigasi pada lingkup ini."
                    : "Tidak ada D.I. yang cocok dengan pencarian atau saringan."}
                </td>
              </tr>
            ) : null}
          </tbody>

          <tfoot className="sticky bottom-0 z-10 bg-slate-100 font-semibold text-slate-800">
            <tr>
              <td colSpan={KOLOM_IDENTITAS} className="border border-slate-300 px-3 py-2 text-center">
                Total
                <span className="ml-1.5 text-[11px] font-normal text-slate-500">
                  {sebagian ? `${tersaring.length} D.I. yang tampil` : `${baris.length} D.I.`}
                </span>
              </td>
              <td className="border border-slate-300 px-2 py-2 text-right tabular-nums">
                {sel(total.luasBaku)}
              </td>
              {KOLOM_PRASARANA.map((k) => (
                <td key={k.kode} className="border border-slate-300 px-1.5 py-2 text-right tabular-nums">
                  {selTotal(total.prasarana[k.kode])}
                </td>
              ))}
              <td className="border border-slate-300 px-1.5 py-2 text-right tabular-nums text-slate-500">
                {selTotal(setaraPersen(total.skor.prasaranaFisik, BOBOT_PRASARANA_FISIK))}
              </td>
              <td className="border border-slate-300 px-1.5 py-2 text-right tabular-nums">
                {selTotal(total.skor.prasaranaFisik)}
              </td>
              {[
                total.skor.produktivitas,
                total.skor.saranaPenunjang,
                total.skor.organisasi,
                total.skor.dokumentasi,
                total.skor.p3a,
              ].map((v, i) => (
                <td key={i} className="border border-slate-300 px-1.5 py-2 text-right tabular-nums">
                  {selTotal(v)}
                </td>
              ))}
              <td className="border border-slate-300 px-1.5 py-2 text-right tabular-nums">
                {selTotal(total.total)}
              </td>
              <td className="border border-slate-300" />
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="mt-2 text-[11px] text-slate-500">
        Kolom Bangunan Utama sampai Kantor/Perumahan adalah <strong>nilai</strong> tiap komponen
        Prasarana Fisik; keenamnya berjumlah kolom <strong>Total Prasarana Fisik</strong> (maks{" "}
        {BOBOT_PRASARANA_FISIK}%) di bagian Indeks Kondisi Sistem Irigasi. Baris{" "}
        <strong>Total</strong> hanya satu, di paling bawah, dan menghitung D.I. yang sedang tampil:
        luas dijumlahkan, kolom nilai <strong>dirata-ratakan</strong> atas D.I. yang sudah ada
        nilainya.
      </p>
      <p className="mt-1 text-[11px] text-slate-500">
        Nilai berstatus <strong>Draft</strong> atau <strong>Perlu Revisi</strong> masih sementara
        dan ikut dihitung. Pilih status <strong>Disetujui</strong> di atas tabel untuk melihat angka
        final saja.
      </p>
      <p className="mt-1 text-[11px] text-slate-500">
        Kolom <strong>Kondisi (skala 100)</strong> adalah nilai Prasarana Fisik pada skalanya
        sendiri, yaitu Total Prasarana Fisik dibagi {BOBOT_PRASARANA_FISIK} lalu dikali 100.
        Gunanya membaca kondisi bangunan tanpa menghitung sendiri. Kolom ini{" "}
        <strong>tidak ikut dijumlahkan</strong> ke nilai IKSI.
      </p>
    </div>
  );
}
