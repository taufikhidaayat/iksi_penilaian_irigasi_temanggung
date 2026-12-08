import { readFile } from "node:fs/promises";
import { join } from "node:path";

import ExcelJS from "exceljs";

import { KATALOG_INDIKATOR } from "@/lib/iksi/catalog";
import {
  INDIKATOR_INPUT,
  INFO_KATEGORI_KONDISI,
  hitungSkor,
  nilaiBerlaku,
} from "@/lib/iksi/scoring";
import type { KantongLumpur, KategoriKondisi, NilaiInput } from "@/lib/iksi/types";
import type { PeriodeTriwulan, StatusPenilaian } from "@/lib/supabase/types";
import { INFO_STATUS } from "@/lib/tampilan";

/**
 * Ekspor hasil penilaian SATU D.I. ke format sheet "Form Penilaian" milik
 * file master Dinas (`PENILAIAN IKSI (MASTER Angger).xlsx`).
 *
 * Berbeda dengan rekap (`rekap-excel.ts`) yang menyusun ulang tata letaknya,
 * berkas ini MENGISI templat aslinya. Jumlah barisnya tetap (270 node, sama
 * dengan katalog), sedangkan gayanya penuh kekhasan tangan: tinggi baris
 * berbeda-beda, 1.682 sel gabungan, bingkai yang tidak seragam, dan teks
 * contoh di kolom Keterangan. Menyusunnya ulang dari kode hanya akan
 * menghasilkan tiruan yang "hampir sama"; mengisi templatnya menjamin
 * tampilannya persis seperti yang biasa dipegang petugas.
 *
 * Yang diisi:
 *   - identitas D.I. (F3..F5), luas (I3..I5), UPT, triwulan, tahun (K3..K5)
 *   - pilihan kantong lumpur (N10)
 *   - sel kuning tiap indikator (baris kedua tiap indikator, I:L digabung)
 *   - jumlah P3A dan GP3A (H413, H414 pada templat)
 *   - keterangan yang ditulis penilai, di kolom Keterangan indikatornya
 *   - sorotan kolom kondisi (I..L) yang sesuai nilai tiap indikator, seperti
 *     di halaman Hasil; berupa format bersyarat, lihat `pasangSorotKondisi`
 *
 * Rumus kolom H ("Nilai Bobot Realisasi") dibiarkan apa adanya, jadi berkasnya
 * tetap hidup: angka yang diubah di Excel langsung menghitung ulang total.
 * Hasil yang tersimpan di tiap rumus diisi dari mesin skoring, yang terbukti
 * identik dengan rumus-rumus itu (lihat `scoring.test.ts`), supaya penampil
 * yang tidak menghitung ulang rumus pun menampilkan angka yang benar. Excel
 * sendiri tetap diminta menghitung ulang saat berkas dibuka.
 */

/** Templat: salinan byte-demi-byte file master dari Dinas. */
export const BERKAS_TEMPLAT = join(
  process.cwd(),
  "src",
  "lib",
  "ekspor",
  "templat",
  "form-penilaian-master.xlsx",
);

const NAMA_SHEET = "Form Penilaian";

/** Kolom-kolom form (1 = A). */
const KOLOM = {
  uraian: 6, // F
  realisasi: 8, // H, "Nilai Bobot Realisasi"
  isian: 9, // I, sel kuning (I:L digabung) pada baris kedua tiap indikator
  keterangan: 13, // M, digabung dengan N
} as const;

/**
 * Empat kolom deskriptor kondisi pada baris pertama tiap indikator, urut dari
 * Jelek ke Baik Sekali, beserta judulnya di baris 7. Judulnya ikut diperiksa
 * karena rentang nilainya tertulis di sana: sorotan memakai rentang mesin
 * skoring, jadi rentang di templat yang diubah harus ketahuan.
 */
const KOLOM_KONDISI: readonly { kategori: KategoriKondisi; kolom: number; judul: string }[] = [
  { kategori: "JELEK", kolom: 9, judul: "Kondisi Jelek (< 60)%" }, // I
  { kategori: "SEDANG", kolom: 10, judul: "Kondisi Sedang (60 - 79)%" }, // J
  { kategori: "BAIK", kolom: 11, judul: "Kondisi Baik (80 - 89)%" }, // K
  { kategori: "BAIK_SEKALI", kolom: 12, judul: "Kondisi Baik Sekali (90 - 100)%" }, // L
];

const BARIS_JUDUL_KOLOM = 7;

/**
 * Warna sorotan kondisi, sama dengan kolom kondisi di halaman Hasil
 * (`SOROT_KONDISI` di components/hasil/rincian-hasil.tsx): latar muda,
 * tulisan tua, bingkai sewarna. Latarnya setingkat lebih pekat daripada di
 * layar (100, bukan 50), karena di Excel dan di kertas warna 50 nyaris putih.
 */
const SOROT_KONDISI: Record<KategoriKondisi, { latar: string; teks: string; bingkai: string }> = {
  JELEK: { latar: "FFFFE4E6", teks: "FF9F1239", bingkai: "FFF43F5E" }, // rose 100, 800, 500
  SEDANG: { latar: "FFFEF3C7", teks: "FF92400E", bingkai: "FFF59E0B" }, // amber
  BAIK: { latar: "FFE0F2FE", teks: "FF075985", bingkai: "FF0EA5E9" }, // sky
  BAIK_SEKALI: { latar: "FFD1FAE5", teks: "FF065F46", bingkai: "FF10B981" }, // emerald
};

/**
 * Tulisan tiga deskriptor lain pada indikator yang sudah dinilai. Halaman
 * Hasil memakai slate 400; di sini slate 500 supaya tetap terbaca saat dicetak.
 */
const TEKS_REDUP = "FF64748B";

/** Lebar gabungan kolom Keterangan (M + N) pada templat, dalam satuan lebar kolom Excel. */
const LEBAR_KETERANGAN = 18.89 + 9.44;

/** Tinggi satu baris teks Arial 11 pada templat; baris dua lapis 27,6, tiga lapis 41,4. */
const TINGGI_SATU_BARIS = 13.8;

const BARIS_TOTAL = 9;
const BARIS_AWAL = 10;
const BARIS_KETERANGAN_STATUS = 2;
const SEL_KANTONG_LUMPUR = "N10";

/**
 * Label yang wajib ada di templat beserta sel isiannya. Diperiksa setiap kali
 * ekspor: bila suatu saat templatnya diganti dan letaknya bergeser, ekspor
 * gagal dengan pesan jelas, bukan diam-diam menulis ke sel yang salah.
 */
const IDENTITAS = {
  namaKode: { label: "A3", teks: "Nama D.I. / Kode", isi: "F3" },
  kecamatan: { label: "A4", teks: "Kecamatan", isi: "F4" },
  desa: { label: "A5", teks: "Desa/Kelurahan", isi: "F5" },
  luasBaku: { label: "G3", teks: "Luas Baku (Ha)", isi: "I3" },
  luasPotensial: { label: "G4", teks: "Luas Potensial (Ha)", isi: "I4" },
  luasFungsional: { label: "G5", teks: "Luas Fungsional (Ha)", isi: "I5" },
  upt: { label: "J3", teks: "UPT", isi: "K3" },
  triwulan: { label: "J4", teks: "Triwulan", isi: "K4" },
  tahun: { label: "J5", teks: "Tahun", isi: "K5" },
  kantongLumpur: { label: "M10", teks: "Ada kantong lumpur?", isi: SEL_KANTONG_LUMPUR },
  total: { label: `F${BARIS_TOTAL}`, teks: "TOTAL", isi: `H${BARIS_TOTAL}` },
} as const;

/** Dua baris isian di bawah judul Komponen VI yang tidak termasuk 270 node katalog. */
const LABEL_P3A = "Jumlah P3A (buah)";
const LABEL_GP3A = "Jumlah GP3A (buah)";

/* ------------------------------------------------------------------ */
/* Data masukan                                                        */
/* ------------------------------------------------------------------ */

export interface IsiFormPenilaian {
  di: {
    kode: string;
    nama: string;
    kecamatan: string | null;
    desa: string | null;
    luasBaku: number | null;
    luasPotensial: number | null;
    luasFungsional: number | null;
  };
  /** Nama UPT, mis. "Regional III - Ngadirejo". */
  uptNama: string | null;
  tahun: number;
  triwulan: PeriodeTriwulan;
  kantongLumpur: KantongLumpur;
  status: StatusPenilaian;
  /**
   * Nilai 0..100 per indikator input, persis isi `penilaian_nilai`. Untuk
   * indikator yang dinilai per bangunan, isinya rata-rata seluruh bangunan.
   */
  nilai: NilaiInput;
  /** Keterangan yang ditulis penilai per indikator. */
  keterangan: Record<string, string>;
  jumlahP3a: number | null;
  jumlahGp3a: number | null;
}

export interface OpsiFormPenilaian {
  /** Waktu yang dicetak di baris keterangan status. Bawaannya saat ini. */
  diekspor?: Date;
  /** Isi berkas templat. Bawaannya dibaca dari `BERKAS_TEMPLAT`; diganti di test. */
  templat?: Buffer;
}

/* ------------------------------------------------------------------ */
/* Pemetaan templat                                                    */
/* ------------------------------------------------------------------ */

export interface PetaTemplat {
  /** Kode indikator -> nomor baris pertamanya di sheet. */
  baris: ReadonlyMap<string, number>;
  barisP3a: number;
  barisGp3a: number;
  /** Baris terakhir tabel (baris kuning indikator terakhir). */
  barisAkhir: number;
}

function teksSel(nilai: ExcelJS.CellValue): string {
  if (nilai === null || nilai === undefined) return "";
  if (typeof nilai === "object") {
    if ("richText" in nilai) return nilai.richText.map((t) => t.text).join("");
    if ("formula" in nilai || "sharedFormula" in nilai) return "";
    if (nilai instanceof Date) return nilai.toISOString();
    return "";
  }
  return String(nilai);
}

/** Spasi ganda dan huruf besar-kecil tidak dianggap perbedaan. */
function samakan(teks: string): string {
  return teks.replace(/\s+/g, " ").trim().toLowerCase();
}

/**
 * Menautkan tiap node katalog ke barisnya di templat, dengan mencocokkan
 * teks kolom Uraian satu per satu sesuai urutan.
 *
 * Indikator input memakan dua baris (deskriptor, lalu sel kuning), node
 * lainnya satu baris. Sel Uraian indikator digabung dua baris dan ExcelJS
 * mengembalikan isi sel induk untuk baris keduanya, jadi baris kedua itu
 * wajib dilompati, bukan dibaca ulang sebagai node berikutnya.
 *
 * Katalog sendiri diekstrak dari sheet yang sama, jadi seluruh 270 label
 * harus cocok. Satu saja yang tidak cocok berarti templatnya berubah, dan
 * menulis ke sana sama dengan menebak.
 */
export function petakanTemplat(ws: ExcelJS.Worksheet): PetaTemplat {
  const baris = new Map<string, number>();
  let barisP3a = 0;
  let barisGp3a = 0;
  let barisAkhir = 0;
  let i = 0;

  for (let r = BARIS_AWAL; r <= ws.rowCount && i < KATALOG_INDIKATOR.length; r++) {
    const label = teksSel(ws.getCell(r, KOLOM.uraian).value);
    if (!label.trim()) continue;

    if (samakan(label) === samakan(LABEL_P3A)) {
      barisP3a = r;
      continue;
    }
    if (samakan(label) === samakan(LABEL_GP3A)) {
      barisGp3a = r;
      continue;
    }

    const node = KATALOG_INDIKATOR[i];
    if (samakan(label) !== samakan(node.label)) {
      throw new Error(
        `Templat Form Penilaian tidak cocok dengan katalog indikator pada baris ${r}: ` +
          `tertulis "${label.trim()}", seharusnya "${node.label}" (${node.kode}).`,
      );
    }

    baris.set(node.kode, r);
    barisAkhir = r;
    i += 1;
    if (node.agregasi === "leaf") {
      r += 1; // baris kuning
      barisAkhir = r;
    }
  }

  if (i < KATALOG_INDIKATOR.length) {
    throw new Error(
      `Templat Form Penilaian hanya memuat ${i} dari ${KATALOG_INDIKATOR.length} indikator.`,
    );
  }
  if (!barisP3a || !barisGp3a) {
    throw new Error(`Templat Form Penilaian tidak memuat baris "${LABEL_P3A}" dan "${LABEL_GP3A}".`);
  }

  return { baris, barisP3a, barisGp3a, barisAkhir };
}

function periksaLabelIdentitas(ws: ExcelJS.Worksheet): void {
  for (const { label, teks } of Object.values(IDENTITAS)) {
    const tertulis = teksSel(ws.getCell(label).value);
    if (samakan(tertulis) !== samakan(teks)) {
      throw new Error(
        `Templat Form Penilaian berubah: sel ${label} seharusnya "${teks}", tertulis "${tertulis}".`,
      );
    }
  }
}

function periksaJudulKondisi(ws: ExcelJS.Worksheet): void {
  for (const { kolom, judul } of KOLOM_KONDISI) {
    const sel = ws.getCell(BARIS_JUDUL_KOLOM, kolom);
    const tertulis = teksSel(sel.value);
    if (samakan(tertulis) !== samakan(judul)) {
      throw new Error(
        `Templat Form Penilaian berubah: sel ${sel.address} seharusnya "${judul}", ` +
          `tertulis "${tertulis.replace(/\s+/g, " ").trim()}".`,
      );
    }
  }
}

/* ------------------------------------------------------------------ */
/* Penulisan                                                           */
/* ------------------------------------------------------------------ */

let templatTerbaca: Promise<Buffer> | null = null;

/** Dibaca sekali per proses server; kegagalan tidak ikut disimpan. */
function bacaTemplat(): Promise<Buffer> {
  templatTerbaca ??= readFile(BERKAS_TEMPLAT).catch((e: unknown) => {
    templatTerbaca = null;
    throw e;
  });
  return templatTerbaca;
}

/**
 * Mengganti hasil tersimpan sebuah sel rumus tanpa menyentuh rumusnya.
 * `null` berarti rumusnya menghasilkan "" di Excel (belum ada isian).
 */
function isiHasilRumus(sel: ExcelJS.Cell, hasil: number | null): void {
  const v = sel.value;
  if (!v || typeof v !== "object") return;
  if ("formula" in v && typeof v.formula === "string") {
    sel.value = { formula: v.formula, result: hasil ?? "" };
  } else if ("sharedFormula" in v) {
    sel.value = { sharedFormula: v.sharedFormula, result: hasil ?? "" };
  }
}

/**
 * Templat mewarisi dua sel berisi fungsi AI Google Sheets
 * (`__xludf.DUMMYFUNCTION`) di kolom Keterangan. Fungsi itu tidak dikenal
 * Excel, jadi dikosongkan.
 */
function buangRumusAsing(ws: ExcelJS.Worksheet): void {
  ws.eachRow({ includeEmpty: false }, (row) => {
    row.eachCell({ includeEmpty: false }, (sel) => {
      if (sel.isMerged && sel.master !== sel) return;
      const v = sel.value;
      if (v && typeof v === "object" && "formula" in v && /__xludf/i.test(String(v.formula))) {
        sel.value = null;
      }
    });
  });
}

/** Perkiraan jumlah baris teks di kolom Keterangan, untuk meninggikan baris bila perlu. */
function jumlahBarisTeks(teks: string): number {
  const perBaris = Math.max(10, Math.floor(LEBAR_KETERANGAN * 1.1));
  return teks
    .split("\n")
    .reduce((n, potong) => n + Math.max(1, Math.ceil(potong.trim().length / perBaris)), 0);
}

/** Satu blok sel Keterangan (M:N) beserta catatan penilai yang jatuh ke dalamnya. */
interface BlokKeterangan {
  induk: ExcelJS.Cell;
  atas: number;
  bawah: number;
  /** Teks bawaan templat, mis. "Cangkul, sabit, garuk, ...". */
  bawaan: string;
  catatan: { nomor: string; teks: string; baris: number }[];
}

/**
 * Blok Keterangan yang memuat baris `r`.
 *
 * Kolom Keterangan templat TIDAK selalu satu sel per indikator. Kebanyakan
 * memang M:N digabung sepanjang dua baris indikatornya, tetapi sebagian
 * berupa satu blok untuk sekelompok indikator, mis. M307:N311 ("Cangkul,
 * sabit, garuk, ...") yang dipakai bersama judul 1.1 dan kedua indikatornya.
 * Menulis ke sel mana pun di blok itu berarti menulis ke sel induknya.
 */
function blokKeterangan(ws: ExcelJS.Worksheet, r: number): Omit<BlokKeterangan, "catatan"> {
  const sel = ws.getCell(r, KOLOM.keterangan);
  const induk = sel.isMerged ? sel.master : sel;
  const atas = Number(induk.row);
  let bawah = atas;
  while (bawah < ws.rowCount) {
    const berikut = ws.getCell(bawah + 1, KOLOM.keterangan);
    if (!berikut.isMerged || berikut.master !== induk) break;
    bawah += 1;
  }
  return { induk, atas, bawah, bawaan: teksSel(induk.value).trim() };
}

/**
 * Menulis keterangan penilai ke kolom Keterangan. Teks bawaan templat
 * dipertahankan di atasnya. Bila satu blok dipakai beberapa indikator, tiap
 * catatan diberi nomor indikatornya supaya jelas milik yang mana.
 */
function tulisBlokKeterangan(ws: ExcelJS.Worksheet, blok: BlokKeterangan): void {
  const milikSatuIndikator = blok.catatan.every(
    (c) => blok.atas >= c.baris && blok.bawah <= c.baris + 1,
  );
  const baris = blok.catatan.map((c) =>
    milikSatuIndikator ? `Catatan: ${c.teks}` : `Catatan ${c.nomor}: ${c.teks}`,
  );
  const teks =
    !blok.bawaan && milikSatuIndikator
      ? blok.catatan[0].teks
      : [blok.bawaan, ...baris].filter(Boolean).join("\n");

  blok.induk.value = teks;
  blok.induk.alignment = { ...blok.induk.alignment, wrapText: true, vertical: "top" };

  // Excel tidak meninggikan baris bertinggi tetap dengan sendirinya. Tanpa
  // ini teks panjang terpotong di layar maupun cetakan. Tambahannya
  // ditaruh di baris deskriptor indikator terakhir yang bercatatan, bukan di
  // baris kuning isiannya.
  const perlu = jumlahBarisTeks(teks) * TINGGI_SATU_BARIS;
  let ada = 0;
  for (let r = blok.atas; r <= blok.bawah; r++) ada += ws.getRow(r).height ?? TINGGI_SATU_BARIS;
  if (perlu > ada + 0.01) {
    const r = blok.catatan[blok.catatan.length - 1].baris;
    const tinggi = ws.getRow(r).height ?? TINGGI_SATU_BARIS;
    ws.getRow(r).height = Math.round((tinggi + perlu - ada) * 10) / 10;
  }
}

/**
 * Syarat Excel sebuah kategori kondisi untuk angka di sel `isian`, dengan
 * batas yang sama seperti `kategoriKondisi`: batas bawah ikut, batas atas
 * tidak, jadi 79,5 tetap Sedang dan 80 sudah Baik. `ISNUMBER` mencegah sel
 * kosong terbaca 0 (Jelek).
 */
function syaratKondisi(kategori: KategoriKondisi, isian: string): string {
  const i = KOLOM_KONDISI.findIndex((k) => k.kategori === kategori);
  const berikut = KOLOM_KONDISI[i + 1]?.kategori;
  const syarat = [`ISNUMBER(${isian})`];
  if (i > 0) syarat.push(`${isian}>=${INFO_KATEGORI_KONDISI[kategori].min}`);
  if (berikut) syarat.push(`${isian}<${INFO_KATEGORI_KONDISI[berikut].min}`);
  return `AND(${syarat.join(",")})`;
}

/**
 * Menyorot deskriptor kondisi yang sesuai nilai tiap indikator, seperti di
 * halaman Hasil (user, 8 Desember 2026: ekspornya "ada warnanya kayak yg di
 * preview"). Deskriptor terpilih berlatar dan berbingkai warna kondisinya,
 * tiga lainnya diredupkan.
 *
 * Sorotannya format bersyarat (conditional formatting), bukan warna tetap.
 * Berkas ini sengaja dibiarkan hidup: angka di sel kuning yang diubah di
 * Excel ikut menghitung ulang kolom H, dan sorotannya ikut pindah. Warna
 * tetap akan tertinggal di kolom lama dan menunjuk kondisi yang salah.
 *
 * Lima aturan cukup untuk seluruh indikator: satu per kolom kondisi, satu
 * untuk meredupkan. Rujukan `$I<baris>` di rumusnya relatif terhadap sel
 * pertama rentangnya (deskriptor teratas), jadi di tiap deskriptor ia
 * menunjuk sel kuning tepat di bawahnya.
 */
function pasangSorotKondisi(ws: ExcelJS.Worksheet, peta: PetaTemplat): void {
  const baris = INDIKATOR_INPUT.map((n) => peta.baris.get(n.kode)!).sort((a, b) => a - b);
  const isian = `$${ws.getColumn(KOLOM.isian).letter}${baris[0] + 1}`;

  KOLOM_KONDISI.forEach(({ kategori, kolom }, i) => {
    const huruf = ws.getColumn(kolom).letter;
    const warna = SOROT_KONDISI[kategori];
    const garis = { style: "thin", color: { argb: warna.bingkai } } as const;
    ws.addConditionalFormatting({
      ref: baris.map((r) => `${huruf}${r}`).join(" "),
      rules: [
        {
          type: "expression",
          priority: i + 1,
          formulae: [syaratKondisi(kategori, isian)],
          style: {
            // Excel mengambil warna latar format bersyarat dari bgColor,
            // sebagian aplikasi lain dari fgColor; keduanya diisi sama.
            fill: {
              type: "pattern",
              pattern: "solid",
              fgColor: { argb: warna.latar },
              bgColor: { argb: warna.latar },
            },
            font: { color: { argb: warna.teks } },
            border: { top: garis, left: garis, bottom: garis, right: garis },
          },
        },
      ],
    });
  });

  // Prioritasnya paling rendah, jadi deskriptor yang terpilih tetap memakai
  // warna tulisan kategorinya sendiri.
  const kiri = ws.getColumn(KOLOM_KONDISI[0].kolom).letter;
  const kanan = ws.getColumn(KOLOM_KONDISI[KOLOM_KONDISI.length - 1].kolom).letter;
  ws.addConditionalFormatting({
    ref: baris.map((r) => `${kiri}${r}:${kanan}${r}`).join(" "),
    rules: [
      {
        type: "expression",
        priority: KOLOM_KONDISI.length + 1,
        formulae: [`ISNUMBER(${isian})`],
        style: { font: { color: { argb: TEKS_REDUP } } },
      },
    ],
  });
}

const FORMAT_TANGGAL = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const FORMAT_JAM = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/**
 * Satu baris keterangan di bawah judul: status penilaian, kelengkapan, dan
 * waktu unduh. Berkas ini boleh diunduh sebelum penilaian lengkap atau
 * disetujui, jadi pembaca cetakannya perlu tahu angka itu final atau belum.
 */
export function teksKeteranganStatus(
  status: StatusPenilaian,
  terisi: number,
  totalIndikator: number,
  diekspor: Date,
): string {
  const lengkap = totalIndikator > 0 && terisi >= totalIndikator;
  const jam = FORMAT_JAM.format(diekspor).replace(":", ".");
  return [
    `Status penilaian: ${INFO_STATUS[status].label}`,
    `${terisi} dari ${totalIndikator} indikator terisi${lengkap ? "" : " (nilai sementara)"}`,
    `Diunduh ${FORMAT_TANGGAL.format(diekspor)} pukul ${jam} WIB`,
  ].join("  ·  ");
}

export async function bangunFormPenilaianExcel(
  isi: IsiFormPenilaian,
  opsi: OpsiFormPenilaian = {},
): Promise<ExcelJS.Buffer> {
  const wb = new ExcelJS.Workbook();
  // Tipe `Buffer` milik ExcelJS adalah turunan ArrayBuffer, bukan Buffer Node;
  // pada saat jalan keduanya diterima (dibaca lewat JSZip).
  await wb.xlsx.load((opsi.templat ?? (await bacaTemplat())) as unknown as ArrayBuffer);

  const ws = wb.getWorksheet(NAMA_SHEET);
  if (!ws) throw new Error(`Templat tidak memuat sheet "${NAMA_SHEET}".`);

  // Hanya Form Penilaian yang ikut. "WAJIB DIBACA" dan "Database" adalah
  // perangkat kerja file master (petunjuk menyalin file di Google Drive dan
  // daftar pilihan D.I.), bukan bagian dari hasil penilaian.
  for (const lain of wb.worksheets.filter((w) => w.id !== ws.id)) {
    wb.removeWorksheet(lain.id);
  }

  periksaLabelIdentitas(ws);
  periksaJudulKondisi(ws);
  const peta = petakanTemplat(ws);
  buangRumusAsing(ws);

  /* --------------------------------------------------------- identitas */

  const tulis = (alamat: string, nilai: string | number | null) => {
    ws.getCell(alamat).value = nilai === "" ? null : nilai;
  };
  const angka = (v: number | null) => (v === null || v === undefined ? null : Number(v));

  // Bentuknya sama dengan kolom "Nama (Kode)" sheet Database file master.
  tulis(IDENTITAS.namaKode.isi, `${isi.di.nama} / ${isi.di.kode}`);
  tulis(IDENTITAS.kecamatan.isi, isi.di.kecamatan ?? null);
  tulis(IDENTITAS.desa.isi, isi.di.desa ?? null);
  // Luas yang tidak tercatat dibiarkan kosong, bukan ditulis 0.
  tulis(IDENTITAS.luasBaku.isi, angka(isi.di.luasBaku));
  tulis(IDENTITAS.luasPotensial.isi, angka(isi.di.luasPotensial));
  tulis(IDENTITAS.luasFungsional.isi, angka(isi.di.luasFungsional));
  tulis(IDENTITAS.upt.isi, isi.uptNama ?? null);
  tulis(IDENTITAS.triwulan.isi, isi.triwulan);
  tulis(IDENTITAS.tahun.isi, isi.tahun);
  tulis(IDENTITAS.kantongLumpur.isi, isi.kantongLumpur);

  /* ------------------------------------------------------------ isian */

  // Isian dan hasil rumus yang tersimpan sama-sama dihitung dari nilai yang
  // berlaku saja, supaya keduanya tidak pernah berselisih.
  const nilai = nilaiBerlaku(isi.nilai, isi.kantongLumpur);
  const skor = hitungSkor(nilai, isi.kantongLumpur);
  const blokCatatan = new Map<string, BlokKeterangan>();

  for (const node of KATALOG_INDIKATOR) {
    const r = peta.baris.get(node.kode)!;

    if (node.agregasi === "leaf") {
      // Sel kuning yang belum dinilai dikosongkan (bukan 0), persis seperti
      // isian yang belum disentuh di file master.
      ws.getCell(r + 1, KOLOM.isian).value = nilai[node.kode] ?? null;

      const catatan = isi.keterangan[node.kode]?.trim();
      if (catatan) {
        // Dikumpulkan dulu per blok: satu blok bisa dipakai beberapa indikator,
        // dan teks bawaannya harus dibaca sebelum ada yang menimpanya.
        const blok = blokKeterangan(ws, r);
        const kunci = blok.induk.address;
        const ada = blokCatatan.get(kunci) ?? { ...blok, catatan: [] };
        ada.catatan.push({ nomor: node.nomor, teks: catatan, baris: r });
        blokCatatan.set(kunci, ada);
      }
    }

    isiHasilRumus(ws.getCell(r, KOLOM.realisasi), skor.nilai.get(node.kode) ?? null);
  }

  for (const blok of blokCatatan.values()) tulisBlokKeterangan(ws, blok);
  pasangSorotKondisi(ws, peta);

  const adaIsian = skor.komponen.some((k) => skor.nilai.get(k.kode) != null);
  isiHasilRumus(ws.getCell(BARIS_TOTAL, KOLOM.realisasi), adaIsian ? skor.total : null);

  ws.getCell(peta.barisP3a, KOLOM.realisasi).value = angka(isi.jumlahP3a);
  ws.getCell(peta.barisGp3a, KOLOM.realisasi).value = angka(isi.jumlahGp3a);

  /* --------------------------------------------------- baris keterangan */

  ws.mergeCells(BARIS_KETERANGAN_STATUS, 1, BARIS_KETERANGAN_STATUS, 14);
  const selStatus = ws.getCell(BARIS_KETERANGAN_STATUS, 1);
  selStatus.value = teksKeteranganStatus(
    isi.status,
    skor.terisi,
    skor.totalIndikator,
    opsi.diekspor ?? new Date(),
  );
  selStatus.font = { name: "Arial", family: 2, size: 9, italic: true, color: { argb: "FF595959" } };
  selStatus.alignment = { horizontal: "center", vertical: "middle" };

  /* -------------------------------------------------- tampilan & cetak */

  // Templat tersimpan sedang menggulir di baris 228; berkas hasil dibuka dari atas.
  ws.views = [
    {
      state: "frozen",
      xSplit: 0,
      ySplit: 8,
      topLeftCell: "A9",
      activeCell: IDENTITAS.namaKode.isi,
      zoomScale: 85,
      zoomScaleNormal: 85,
    },
  ];
  wb.views = [
    { x: 0, y: 0, width: 28800, height: 17600, firstSheet: 0, activeTab: 0, visibility: "visible" },
  ];

  // Templat tidak punya setelan cetak, sehingga tabel selebar 14 kolom
  // terpecah ke beberapa halaman. Dicetak mendatar selebar satu halaman,
  // dengan judul kolom berulang di tiap halaman.
  ws.pageSetup = {
    ...ws.pageSetup,
    orientation: "landscape",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    horizontalCentered: true,
    // ExcelJS menambahkan "$" di depan tiap ujung rentang, jadi "A$1" menjadi
    // "$A$1": rujukan mutlak seperti yang ditulis Excel sendiri. Tanpa "$"
    // baris, hasilnya "$A1" yang barisnya relatif.
    printArea: `A$1:N$${peta.barisAkhir}`,
    printTitlesRow: "7:8",
  };

  // Hasil rumus di atas sudah benar, tetapi Excel tetap diminta menghitung
  // ulang saat membuka, supaya yang tampil selalu hasil rumusnya sendiri.
  wb.calcProperties = { ...wb.calcProperties, fullCalcOnLoad: true };

  wb.creator = "Penilaian IKSI, Dinas PUPR Kabupaten Temanggung";
  wb.lastModifiedBy = wb.creator;
  wb.modified = opsi.diekspor ?? new Date();
  wb.title = `Penilaian IKSI ${isi.di.nama} ${isi.triwulan} ${isi.tahun}`;

  return wb.xlsx.writeBuffer();
}

/**
 * Nama berkas unduhan, mengikuti pola penamaan file master
 * ("PENILAIAN IKSI D.I. ...") ditambah kode dan periodenya.
 */
export function namaBerkasFormPenilaian(isi: {
  nama: string;
  kode: string;
  triwulan: string;
  tahun: number;
}): string {
  const nama = `PENILAIAN IKSI ${isi.nama} (${isi.kode}) ${isi.triwulan} ${isi.tahun}`
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, " ")
    .trim();
  return `${nama}.xlsx`;
}
