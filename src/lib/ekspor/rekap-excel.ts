import ExcelJS from "exceljs";

import type { RekapPeriode } from "@/lib/data/rekap";
import { KOMPONEN_PRASARANA } from "@/lib/iksi/scoring";
import { BOBOT_PRASARANA_FISIK } from "@/lib/tampilan";

/**
 * Membangun berkas Excel rekapitulasi yang mereplikasi template
 * "9 - Areal Terdampak dan IKSI" dari IKSI 2026 FINAL.xlsx.
 *
 * Tata letak disusun ulang (bukan menimpa berkas template) supaya jumlah baris
 * bisa mengikuti hasil penyaringan UPT tanpa merusak merge di bawah tabel.
 * Lebar kolom, format angka, merge, dan teks catatan diambil persis dari sumber.
 *
 * Satu penyimpangan isi: di template, kolom 4-9 (Bangunan Utama sampai Kantor
 * Perumahan dan Gudang) adalah areal terdampak dalam hektar. Areal itu tidak
 * diisi lagi sejak tab Areal Terdampak dihapus dari form (7 Desember 2026),
 * jadi kolomnya selalu kosong dan berkas langsung melompat ke Total. Sejak
 * 9 Desember 2026 (permintaan user) kolom itu berisi NILAI komponen Prasarana
 * Fisik I.1..I.6, sama dengan tabel Rekapitulasi di web: nilai maksimumnya di
 * baris 8, dirata-ratakan di baris Total, dan catatan nomor 2 disesuaikan.
 */

const NAMA_SHEET = "9 - Areal Terdampak dan IKSI";

/** Kolom nilai komponen Prasarana Fisik I.1..I.6 (kolom 4-9 template). */
const KOLOM_KOMPONEN = ["I", "J", "K", "L", "M", "N"] as const;

/**
 * Format akuntansi kolom nilai & skor, disalin dari template.
 *
 * Tanpa escape `\-` pada bagian negatif: Excel menyimpannya dengan escape,
 * tetapi ExcelJS menormalkan ke bentuk ini baik saat membaca maupun menulis.
 * Memakai bentuk ternormalisasi membuat keluaran identik dengan template
 * (diverifikasi di rekap-excel.test.ts).
 */
const FMT_AKUNTANSI = '_-* #,##0.00_-;-* #,##0.00_-;_-* "-"_-;_-@_-';
const FMT_LUAS = "0.00";
const FMT_NO = "0";

/**
 * Lebar kolom.
 *
 * Diambil dari template, dengan tiga sisipan di luar template:
 *   - C "No. DI": nomor D.I. (191 untuk D.I. Sigorok), sama dengan kolom
 *     "Nomor DI" berkas GIS Dinas. Kolom "No." di B tetap nomor urut baris.
 *     Pada rekap seluruh kabupaten keduanya kebetulan sama; pada rekap per UPT
 *     tanpa kolom ini tidak ada lagi yang menunjuk D.I. mana di baris itu.
 *   - F "UPT Regional": UPT pengelola tiap D.I., supaya pembaca berkas tidak
 *     perlu menebak dari judul atau nama berkasnya.
 *   - O "Kondisi Prasarana Fisik": Prasarana Fisik pada skalanya sendiri.
 * Akibatnya kolom template C..D bergeser satu huruf (D..E), E..L dua huruf
 * (G..N), dan M..S tiga huruf (P..V). Lihat `geser()` di rekap-excel.test.ts.
 */
const LEBAR: Record<string, number> = {
  A: 2.89, B: 4.55,
  C: 6.5, // sisipan: No. DI
  D: 4.44, E: 25.11,
  F: 22, // sisipan: UPT Regional
  G: 14.66, H: 17, I: 13.33,
  J: 11.89, K: 12.33, L: 12.33, M: 12.33, N: 12.33,
  O: 13.5, // sisipan: Prasarana Fisik setara 100%
  P: 18.44, Q: 14.89, R: 12.33, S: 13, T: 14.89, U: 17.66, V: 12.55, W: 4.33,
};

/**
 * Kolom terakhir yang dipakai tabel. Template berakhir di 19 (S); tiga sisipan
 * menjadikannya 22 (V). Dipakai seluruh perulangan pembingkaian supaya tidak
 * ada yang terlewat.
 */
const KOLOM_AKHIR = 22;

const GARIS_TIPIS: Partial<ExcelJS.Borders> = {
  top: { style: "thin" },
  left: { style: "thin" },
  bottom: { style: "thin" },
  right: { style: "thin" },
};

const GARIS_DATA: Partial<ExcelJS.Borders> = {
  left: { style: "thin" },
  right: { style: "thin" },
  bottom: { style: "hair" },
};

export interface OpsiEkspor {
  /** Judul wilayah, mis. "TEMANGGUNG". */
  kabupaten?: string;
  provinsi?: string;
  /** Blok tanda tangan. */
  tandaTangan?: {
    tempatTanggal: string;
    jabatan: string[];
    nama: string;
    nip: string;
  };
  /** Label UPT bila ekspor disaring per UPT. */
  labelUpt?: string | null;
}

const TTD_BAWAAN: NonNullable<OpsiEkspor["tandaTangan"]> = {
  tempatTanggal: "Temanggung,",
  jabatan: ["KEPALA DINAS PEKERJAAN UMUM", "DAN PENATAAN RUANG", "KABUPATEN TEMANGGUNG"],
  nama: "",
  nip: "NIP.",
};

export async function bangunRekapExcel(
  rekap: RekapPeriode,
  opsi: OpsiEkspor = {},
): Promise<ExcelJS.Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Penilaian IKSI, Dinas PUPR Kabupaten Temanggung";
  wb.created = new Date();

  const ws = wb.addWorksheet(NAMA_SHEET, {
    // Membeku sampai kolom "Tahun" seperti template, yang kini di G karena
    // sisipan No. DI dan UPT Regional.
    views: [{ state: "frozen", xSplit: 7, ySplit: 9 }],
    pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  for (const [kolom, lebar] of Object.entries(LEBAR)) {
    ws.getColumn(kolom).width = lebar;
  }

  /* ------------------------------------------------------------ judul */

  ws.getCell("B2").value = "INDEKS KINERJA SISTEM IRIGASI";
  ws.getCell("B2").font = { bold: true, size: 14 };
  ws.getRow(2).height = 24.6;

  ws.getCell("B3").value = `KAB./KOTA  : ${opsi.kabupaten ?? "TEMANGGUNG"}`;
  ws.getCell("B4").value = `PROVINSI    : ${opsi.provinsi ?? "JAWA TENGAH"}`;
  for (const c of ["B3", "B4"]) ws.getCell(c).font = { bold: true, size: 11 };

  ws.getCell("B5").value = opsi.labelUpt
    ? `UPT             : ${opsi.labelUpt}`
    : null;
  ws.getCell("B5").font = { bold: true, size: 11 };

  /* ----------------------------------------------------------- header */

  ws.mergeCells("B6:B8");
  ws.mergeCells("C6:C8");
  ws.mergeCells("D6:E8");
  ws.mergeCells("F6:F8");
  ws.mergeCells("H6:H8");
  // Sisipan kolom O ikut masuk kelompok "Prasarana Fisik", jadi merge-nya
  // melebar satu kolom; kelompok kanan bergeser penuh satu kolom.
  ws.mergeCells("I6:P6");
  ws.mergeCells("Q6:V6");
  // Kolom 4-9 TIDAK digabung tegak seperti di template: baris 8-nya kini
  // memuat nilai maksimum tiap komponen, sama seperti kolom Total dan
  // seterusnya. Baris 7 dipertinggi supaya judulnya tetap muat.

  ws.getCell("B6").value = "No.";
  ws.getCell("C6").value = "No. DI";
  ws.getCell("D6").value = "Nomeklatur/\nNama Daerah Irigasi";
  ws.getCell("F6").value = "UPT Regional";
  ws.getCell("G7").value = "Tahun";
  ws.getCell("H6").value = "Luas Daerah Irigasi Sesuai Permen 14/2015 (Ha)";
  ws.getCell("I6").value = "Prasarana Fisik";
  ws.getCell("Q6").value = "Indeks Kondisi Sistem Irigasi (%)";

  const SUB: [string, string][] = [
    ["I7", "Bangunan Utama"],
    ["J7", "Saluran Pembawa"],
    ["K7", "Bangunan pada Saluran Pembawa"],
    ["L7", "Saluran Pembuang dan Bangunannya"],
    ["M7", "Jalan Masuk/Inspeksi"],
    ["N7", "Kantor Perumahan dan Gudang"],
    ["O7", "Kondisi Prasarana Fisik"],
    ["P7", "Total Prasarana Fisik"],
    ["Q7", "Produktivitas"],
    ["R7", "Sarana Penujang"],
    ["S7", "Organisasi Personalia"],
    ["T7", "Dokumentasi"],
    ["U7", "P3A/GP3A/IP3A"],
    ["V7", "Jumlah"],
  ];
  for (const [sel, teks] of SUB) ws.getCell(sel).value = teks;

  const MAKS: [string, string][] = [
    // 13, 10, 9, 4, 4, dan 5 persen, berjumlah 45 (Total Prasarana Fisik).
    ...KOMPONEN_PRASARANA.map((n, i): [string, string] => [
      `${KOLOM_KOMPONEN[i]}8`,
      `Nilai Maks ${n.bobotAda}%`,
    ]),
    ["O8", "Skala 100% (informasi)"],
    ["P8", "Nilai Maks 45%"],
    ["Q8", "Nilai Maks 15%"],
    ["R8", "Nilai Maks 10%"],
    ["S8", "Nilai Maks 15%"],
    ["T8", "Nilai Maks 5%"],
    ["U8", "Nilai Maks 10%"],
    ["V8", "Nilai Maks 100%"],
  ];
  for (const [sel, teks] of MAKS) ws.getCell(sel).value = teks;

  ws.getRow(6).height = 20.25;
  // Empat baris teks: "Saluran Pembuang dan Bangunannya" di kolom selebar 12,33.
  ws.getRow(7).height = 63;
  ws.getRow(8).height = 33.6;

  for (const baris of [6, 7, 8]) {
    for (let c = 2; c <= KOLOM_AKHIR; c++) {
      const sel = ws.getRow(baris).getCell(c);
      sel.font = { bold: true, size: 11 };
      sel.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      sel.border = GARIS_TIPIS;
    }
  }

  /* ------------------------------------------- baris 9: nomor kolom */

  // Penomoran mengikuti template apa adanya — kolom 10 memang dilewati di sumber.
  //
  // Ketiga kolom sisipan (3 = C "No. DI", 6 = F "UPT Regional", 15 = O
  // "Kondisi") sengaja TIDAK diberi nomor: nomor-nomor ini dirujuk teks
  // catatan di bawah tabel ("Kolom 2-3", "Kolom 4-8", "Kolom 9-15"). Memberi
  // nomor pada sisipan akan menggeser seluruh rujukan itu dan membuat
  // catatannya salah. Sel-nya tetap dibingkai supaya tabelnya tidak bolong.
  const NOMOR: [number, number][] = [
    [2, 1], [4, 2], [8, 3], [9, 4], [10, 5], [11, 6], [12, 7], [13, 8],
    [14, 9], [16, 11], [17, 12], [18, 13], [19, 14], [20, 15], [21, 16], [22, 17],
  ];
  ws.mergeCells("D9:E9");
  for (const [kol, nomor] of NOMOR) {
    const sel = ws.getRow(9).getCell(kol);
    sel.value = nomor;
    sel.font = { bold: true, size: 11 };
    sel.alignment = { horizontal: "center", vertical: "middle" };
    sel.numFmt = FMT_NO;
    sel.border = GARIS_TIPIS;
  }
  for (const kol of [3, 5, 6, 7, 15]) {
    ws.getRow(9).getCell(kol).border = GARIS_TIPIS;
  }
  ws.getRow(9).height = 15;

  /* ------------------------------------------------------------ data */

  const BARIS_AWAL = 10;

  rekap.baris.forEach((b, i) => {
    const r = ws.getRow(BARIS_AWAL + i);
    r.height = 18.75;

    r.getCell(2).value = b.no;
    r.getCell(3).value = b.nomorDi;
    r.getCell(4).value = "D.I.";
    // Template memisahkan awalan "D.I." dari nama, kini di kolom D dan E.
    r.getCell(5).value = b.nama.replace(/^D\.I\.\s*/i, "");
    r.getCell(6).value = b.uptNama;
    r.getCell(8).value = b.luasBaku;

    // Kolom 4-9 (I..N): nilai komponen Prasarana Fisik I.1..I.6, sama dengan
    // tabel Rekapitulasi di web. Kosong bila komponennya belum punya isian.
    KOMPONEN_PRASARANA.forEach((n, k) => {
      r.getCell(9 + k).value = b.prasarana[n.kode] ?? null; // 9 = kolom I
    });

    const nomorBaris = BARIS_AWAL + i;

    // Kolom sisipan: Prasarana Fisik pada skalanya sendiri (0..100), bukan
    // sumbangannya ke total. Ditulis sebagai formula supaya tetap ikut berubah
    // bila kolom P diedit tangan, dan supaya terlihat jelas bahwa ini angka
    // turunan, bukan data baru.
    r.getCell(15).value =
      b.skor.prasaranaFisik === null
        ? null
        : { formula: `IF(P${nomorBaris}="","",P${nomorBaris}/${BOBOT_PRASARANA_FISIK}*100)` };

    r.getCell(16).value = b.skor.prasaranaFisik;
    r.getCell(17).value = b.skor.produktivitas;
    r.getCell(18).value = b.skor.saranaPenunjang;
    r.getCell(19).value = b.skor.organisasi;
    r.getCell(20).value = b.skor.dokumentasi;
    r.getCell(21).value = b.skor.p3a;

    // Jumlah ditulis sebagai formula agar berkas tetap "hidup" saat diedit.
    // Kolom O sengaja DI LUAR rentang: angkanya cuma tampilan, tidak dijumlahkan.
    r.getCell(22).value = { formula: `SUM(P${nomorBaris}:U${nomorBaris})` };

    for (let c = 2; c <= KOLOM_AKHIR; c++) {
      const sel = r.getCell(c);
      sel.border = GARIS_DATA;
      sel.font = { size: 11 };
      sel.alignment =
        c >= 4 && c <= 6
          ? { horizontal: "left", vertical: "middle" }
          : { horizontal: "center", vertical: "middle" };
      if (c === 2 || c === 3) sel.numFmt = FMT_NO;
      else if (c === 8) sel.numFmt = FMT_LUAS;
      else if (c >= 9) sel.numFmt = FMT_AKUNTANSI;
    }
  });

  /* ------------------------------------------------------ baris total */

  const barisTotal = BARIS_AWAL + rekap.baris.length;
  const akhirData = barisTotal - 1;
  const rT = ws.getRow(barisTotal);

  ws.mergeCells(`B${barisTotal}:F${barisTotal}`);
  rT.getCell(2).value = "Total";

  if (rekap.baris.length > 0) {
    // Luas dijumlahkan; nilai dan skor komponen dirata-ratakan, sesuai
    // template. Kolom 4-9 kini nilai (bukan areal), jadi ikut dirata-ratakan,
    // sama dengan baris Total di web.
    ws.getCell(`H${barisTotal}`).value = {
      formula: `SUM(H${BARIS_AWAL}:H${akhirData})`,
    };
    for (const kol of [...KOLOM_KOMPONEN, "O", "P", "Q", "R", "S", "T", "U"]) {
      ws.getCell(`${kol}${barisTotal}`).value = {
        formula: `IF(COUNT(${kol}${BARIS_AWAL}:${kol}${akhirData})=0,0,AVERAGE(${kol}${BARIS_AWAL}:${kol}${akhirData}))`,
      };
    }
    ws.getCell(`V${barisTotal}`).value = {
      formula: `SUM(P${barisTotal}:U${barisTotal})`,
    };
  }

  for (let c = 2; c <= KOLOM_AKHIR; c++) {
    const sel = rT.getCell(c);
    sel.font = { bold: true, size: 11 };
    sel.alignment = { horizontal: "center", vertical: "middle" };
    sel.border = GARIS_TIPIS;
    if (c === 8) sel.numFmt = FMT_LUAS;
    else if (c >= 9) sel.numFmt = FMT_AKUNTANSI;
  }

  /* ---------------------------------------------------------- catatan */

  const CATATAN: [string | null, string][] = [
    [null, "CATATAN :"],
    [
      "1",
      "Kolom 2-3:  Semua daerah irigasi kewenangan berdasarkan Permen PUPR No. 14/PRT/M/2015. Apabila ada daerah irigasi baru di luar Permen PUPR No. 14/PRT/M/2015 agar ditambahkan di baris yang paling bawah.",
    ],
    // Template: "Kolom 4-8 : Diisi areal terdampak ..." beserta batas luasnya.
    // Diganti karena kolom 4-9 kini nilai komponen (lihat catatan di atas berkas).
    [
      "2",
      "Kolom 4-9 : Nilai komponen Prasarana Fisik hasil penilaian; nilai maksimumnya tertulis di bawah judul tiap kolom. Jumlah keenamnya adalah Total Prasarana Fisik.",
    ],
    [
      "3",
      "Penilaian indeks kinerja sistem irigasi(Kolom 9-15) mengacu pada Permen PUPR No. 12/PRT/M/2015 dengan kriteria sebagai berikut:",
    ],
    ["", "a. Nilai IKSI 80%-100%: Kinerja Sangat Baik (SB)."],
    ["", "b. Nilai IKSI 70%-79%: Baik (B)."],
    ["", "c. Nilai IKSI 55%-69%: Kinerja Kurang (K) dan perlu perhatian."],
    ["", "d. Nilai IKSI <55%: Kinerja Jelek (J) dan perlu segera penanganan."],
    [
      "",
      "Nilai maksimum Kolom 9: 45%, Kolom 10: 15%, Kolom 11: 10%, Kolom 12: 15%, Kolom 13: 5%, Kolom 14: 10% dan Kolom 15: 100%.",
    ],
    [
      "4",
      "*Dapat dihapus bila memang berdasarkan Permen PUPR No. 14/PRT/M/2015 tidak memiliki kewenangan jenis daerah irigasi tersebut.",
    ],
  ];

  const awalCatatan = barisTotal + 2;
  CATATAN.forEach(([nomor, teks], i) => {
    const r = ws.getRow(awalCatatan + i);
    if (nomor) r.getCell(2).value = Number.isNaN(Number(nomor)) ? nomor : Number(nomor);
    r.getCell(3).value = teks;
    r.getCell(2).font = { size: 11 };
    r.getCell(3).font = { size: 11, bold: i === 0 };
    r.getCell(3).alignment = { vertical: "top" };
  });

  /* ---------------------------------------------------- tanda tangan */

  const ttd = { ...TTD_BAWAAN, ...(opsi.tandaTangan ?? {}) };
  const awalTtd = awalCatatan + CATATAN.length + 2;

  const barisTtd: (string | null)[] = [
    ttd.tempatTanggal,
    ...ttd.jabatan,
    null,
    null,
    null,
    null,
    ttd.nama,
    ttd.nip,
  ];

  barisTtd.forEach((teks, i) => {
    const nomorBaris = awalTtd + i;
    ws.mergeCells(`T${nomorBaris}:V${nomorBaris}`);
    if (teks === null) return;
    const sel = ws.getCell(`T${nomorBaris}`);
    sel.value = teks;
    sel.alignment = { horizontal: "center", vertical: "middle" };
    // Nama penanda tangan digarisbawahi seperti pada template.
    sel.font = { size: 11, bold: teks === ttd.nama && teks !== "", underline: teks === ttd.nama && teks !== "" };
  });

  return wb.xlsx.writeBuffer();
}

/** Nama berkas unduhan. */
export function namaBerkasRekap(
  tahun: number,
  triwulan: string,
  labelUpt?: string | null,
): string {
  const periode = triwulan.trim().replace(/\s+/g, "-");
  const upt = labelUpt ? `_${labelUpt.replace(/[^\w]+/g, "-")}` : "";
  return `IKSI_${tahun}_${periode}${upt}.xlsx`;
}
