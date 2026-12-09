import { existsSync } from "node:fs";
import { resolve } from "node:path";

import ExcelJS from "exceljs";
import { beforeAll, describe, expect, it } from "vitest";

import type { BarisRekap, RekapPeriode } from "@/lib/data/rekap";

import { bangunRekapExcel, namaBerkasRekap } from "./rekap-excel";

/** Template sumber, dipakai sebagai acuan kebenaran tata letak. */
const TEMPLATE = resolve(import.meta.dirname, "../../../../IKSI 2026 FINAL.xlsx");
const NAMA_SHEET = "9 - Areal Terdampak dan IKSI";

/**
 * Memetakan alamat sel template ke alamat sel keluaran kita.
 *
 * Tiga kolom disisipkan atas permintaan Dinas, semuanya di luar template:
 *   - C "No. DI": nomor D.I. (sama dengan "Nomor DI" berkas GIS), supaya
 *     ekspor per UPT tetap menunjuk D.I. mana di tiap baris. Kolom "No."
 *     tetap nomor urut.
 *   - F "UPT Regional", setelah nama D.I.: UPT pengelola tiap D.I., supaya
 *     pembaca berkas tidak perlu menebak.
 *   - "Kondisi Prasarana Fisik" sebelum Total: nilai Prasarana Fisik pada
 *     skalanya sendiri (0..100), bukan sumbangannya ke total yang maksimumnya
 *     45. Informasi saja, tidak ikut dijumlahkan.
 *
 * Akibatnya kolom template C..D bergeser satu huruf, E..L dua huruf, dan M..S
 * tiga huruf. Paritas karena itu dibandingkan lewat pemetaan ini, bukan pada
 * alamat yang sama. Membandingkan alamat yang sama akan lolos secara palsu,
 * karena kolom kita di alamat itu kini berisi kolom yang sama sekali berbeda.
 */
function geser(selTemplate: string): string {
  const cocok = selTemplate.match(/^([A-Z])(\d+)$/);
  if (!cocok) throw new Error(`alamat sel tak terduga: ${selTemplate}`);
  const [, kol, baris] = cocok;
  if (kol < "C") return selTemplate;
  const langkah = kol < "E" ? 1 : kol < "M" ? 2 : 3;
  return String.fromCharCode(kol.charCodeAt(0) + langkah) + baris;
}

function barisContoh(no: number, nama: string, dinilai: boolean): BarisRekap {
  return {
    no,
    nomorDi: no,
    diId: no,
    kode: `3323${String(no).padStart(4, "0")}`,
    nama,
    kecamatan: "Wonoboyo",
    uptNama: "Regional III - Ngadirejo",
    luasBaku: 65,
    // Nilai komponen Prasarana Fisik, berjumlah prasaranaFisik (18,55). Isi
    // kolom 4-9 Excel (I..N) sejak 9 Desember 2026, menggantikan areal.
    prasarana: dinilai
      ? { "I.1": 5.1, "I.2": 4.2, "I.3": 3.3, "I.4": 1.9, "I.5": 1.85, "I.6": 2.2 }
      : { "I.1": null, "I.2": null, "I.3": null, "I.4": null, "I.5": null, "I.6": null },
    skor: dinilai
      ? {
          prasaranaFisik: 18.55,
          produktivitas: 10.24,
          saranaPenunjang: 7.32,
          organisasi: 11.2,
          dokumentasi: 4.25,
          p3a: 8.5,
        }
      : {
          prasaranaFisik: null,
          produktivitas: null,
          saranaPenunjang: null,
          organisasi: null,
          dokumentasi: null,
          p3a: null,
        },
    total: dinilai ? 60.06 : null,
    kategori: dinilai ? "KURANG" : null,
    status: dinilai ? "disetujui" : null,
    penilaianId: dinilai ? `id-${no}` : null,
  };
}

const REKAP: RekapPeriode = {
  tahun: 2026,
  triwulan: "Triwulan III",
  baris: [
    barisContoh(1, "D.I. Aji Bangkong", true),
    barisContoh(2, "D.I. Aji Barang", true),
    barisContoh(3, "D.I. Aji Bulu", false),
  ],
  total: {
    luasBaku: 195,
    prasarana: { "I.1": 5.1, "I.2": 4.2, "I.3": 3.3, "I.4": 1.9, "I.5": 1.85, "I.6": 2.2 },
    skor: {
      prasaranaFisik: 18.55,
      produktivitas: 10.24,
      saranaPenunjang: 7.32,
      organisasi: 11.2,
      dokumentasi: 4.25,
      p3a: 8.5,
    },
    total: 60.06,
  },
  jumlahDinilai: 2,
  distribusi: { SANGAT_BAIK: 0, BAIK: 0, KURANG: 2, JELEK: 0 },
};

let ws: ExcelJS.Worksheet;

beforeAll(async () => {
  const buffer = await bangunRekapExcel(REKAP);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer as ArrayBuffer);
  ws = wb.getWorksheet(NAMA_SHEET)!;
});

describe("struktur berkas", () => {
  it("memakai nama sheet yang sama dengan template", () => {
    expect(ws).toBeDefined();
  });

  it("membekukan panel sampai kolom Tahun seperti template", () => {
    // Template membeku di F10 (sesudah E "Tahun"); dengan sisipan No. DI dan
    // UPT Regional, kolom Tahun kini di G, jadi bekuannya di H10.
    const view = ws.views?.[0] as ExcelJS.WorksheetViewFrozen;
    expect(view.state).toBe("frozen");
    expect(view.xSplit).toBe(7);
    expect(view.ySplit).toBe(9);
  });

  it("menulis judul dan identitas wilayah", () => {
    expect(ws.getCell("B2").value).toBe("INDEKS KINERJA SISTEM IRIGASI");
    expect(ws.getCell("B3").value).toBe("KAB./KOTA  : TEMANGGUNG");
    expect(ws.getCell("B4").value).toBe("PROVINSI    : JAWA TENGAH");
  });
});

describe("header tabel", () => {
  it("menulis seluruh judul kolom komponen", () => {
    expect(ws.getCell("B6").value).toBe("No.");
    expect(ws.getCell("H6").value).toBe("Luas Daerah Irigasi Sesuai Permen 14/2015 (Ha)");
    expect(ws.getCell("I6").value).toBe("Prasarana Fisik");
    expect(ws.getCell("Q6").value).toBe("Indeks Kondisi Sistem Irigasi (%)");
    expect(ws.getCell("P7").value).toBe("Total Prasarana Fisik");
    expect(ws.getCell("V7").value).toBe("Jumlah");
  });

  it("menyisipkan kolom UPT Regional tepat setelah nama D.I.", () => {
    expect(ws.getCell("F6").value).toBe("UPT Regional");
    expect(ws.getCell("F8").master.address).toBe("F6");
    // Kolom Tahun template bergeser ke kanannya.
    expect(ws.getCell("G7").value).toBe("Tahun");
  });

  it("menyisipkan kolom No. DI tepat setelah No.", () => {
    expect(ws.getCell("C6").value).toBe("No. DI");
    // Tergabung tegak tiga baris seperti kolom No. di sebelahnya.
    expect(ws.getCell("C8").master.address).toBe("C6");
    // Nama D.I. tetap di dua kolom tergabung, kini D:E.
    expect(ws.getCell("D6").value).toBe("Nomeklatur/\nNama Daerah Irigasi");
    expect(ws.getCell("E8").master.address).toBe("D6");
  });

  it("menyisipkan kolom Kondisi Prasarana Fisik tepat sebelum Total", () => {
    expect(ws.getCell("O7").value).toBe("Kondisi Prasarana Fisik");
    expect(ws.getCell("O8").value).toBe("Skala 100% (informasi)");
    // Ikut kelompok "Prasarana Fisik" di baris 6, bukan berdiri sendiri:
    // sel O6 harus tergabung ke dalam merge yang berpangkal di I6.
    expect(ws.getCell("O6").master.address).toBe("I6");
    // Dan kelompok kanan mulai satu kolom setelah Total.
    expect(ws.getCell("V6").master.address).toBe("Q6");
  });

  it("menulis nilai maksimum tiap komponen sesuai Permen", () => {
    expect(ws.getCell("P8").value).toBe("Nilai Maks 45%");
    expect(ws.getCell("Q8").value).toBe("Nilai Maks 15%");
    expect(ws.getCell("R8").value).toBe("Nilai Maks 10%");
    expect(ws.getCell("S8").value).toBe("Nilai Maks 15%");
    expect(ws.getCell("T8").value).toBe("Nilai Maks 5%");
    expect(ws.getCell("U8").value).toBe("Nilai Maks 10%");
    expect(ws.getCell("V8").value).toBe("Nilai Maks 100%");
  });

  it("menulis nilai maksimum komponen Prasarana Fisik di bawah judulnya", () => {
    // Kolom 4-9 berisi nilai komponen, jadi bertanda maksimum seperti kolom
    // skor lain. Di template keduanya digabung tegak (areal tanpa baris 8).
    expect(ws.getCell("I7").value).toBe("Bangunan Utama");
    expect(ws.getCell("I8").value).toBe("Nilai Maks 13%");
    expect(ws.getCell("J8").value).toBe("Nilai Maks 10%");
    expect(ws.getCell("K8").value).toBe("Nilai Maks 9%");
    expect(ws.getCell("L8").value).toBe("Nilai Maks 4%");
    expect(ws.getCell("M8").value).toBe("Nilai Maks 4%");
    expect(ws.getCell("N8").value).toBe("Nilai Maks 5%");
    expect(ws.getCell("I8").master.address).toBe("I8");
  });

  it("mempertahankan penomoran kolom template (kolom 10 memang dilewati)", () => {
    expect(ws.getCell("B9").value).toBe(1);
    expect(ws.getCell("D9").value).toBe(2);
    expect(ws.getCell("H9").value).toBe(3);
    expect(ws.getCell("N9").value).toBe(9);
    expect(ws.getCell("P9").value).toBe(11);
    expect(ws.getCell("V9").value).toBe(17);
  });

  it("tidak memberi nomor pada ketiga kolom sisipan", () => {
    // Nomor baris 9 dirujuk teks catatan ("Kolom 2-3", "Kolom 9-15"). Memberi
    // nomor pada sisipan akan menggeser rujukan itu dan membuat catatannya salah.
    expect(ws.getCell("C9").value).toBeNull();
    expect(ws.getCell("F9").value).toBeNull();
    expect(ws.getCell("O9").value).toBeNull();
  });
});

describe("baris data", () => {
  it("menulis nomor urut di No. dan nomor D.I. di No. DI", () => {
    expect(ws.getCell("B10").value).toBe(1);
    expect(ws.getCell("C10").value).toBe(1);
    expect(ws.getCell("C12").value).toBe(3);
    expect(ws.getCell("C10").numFmt).toBe("0");
  });

  it("memisahkan awalan D.I. dari nama, seperti template", () => {
    expect(ws.getCell("D10").value).toBe("D.I.");
    expect(ws.getCell("E10").value).toBe("Aji Bangkong");
    expect(ws.getCell("E12").value).toBe("Aji Bulu");
  });

  it("menulis UPT Regional tiap D.I. lengkap dengan namanya", () => {
    expect(ws.getCell("F10").value).toBe("Regional III - Ngadirejo");
    expect(ws.getCell("F12").value).toBe("Regional III - Ngadirejo");
    expect(ws.getCell("F10").alignment?.horizontal).toBe("left");
  });

  it("menulis nilai komponen Prasarana Fisik dan skor komponen pada kolom yang benar", () => {
    expect(ws.getCell("H10").value).toBe(65);
    // Kolom 4-9: nilai I.1..I.6, sama dengan tabel Rekapitulasi di web.
    expect(ws.getCell("I10").value).toBe(5.1);
    expect(ws.getCell("K10").value).toBe(3.3);
    expect(ws.getCell("N10").value).toBe(2.2);
    expect(ws.getCell("P10").value).toBe(18.55);
    expect(ws.getCell("U10").value).toBe(8.5);
  });

  it("menghitung Kondisi Prasarana Fisik dari kolom Total, sebagai formula", () => {
    // Formula, bukan angka mati, supaya ikut berubah bila Total diedit tangan
    // di Excel dan supaya jelas ini angka turunan.
    expect(ws.getCell("O10").value).toMatchObject({
      formula: 'IF(P10="","",P10/45*100)',
    });
    // 18,55 dari maksimum 45 setara 41,2%.
    expect((18.55 / 45) * 100).toBeCloseTo(41.222, 3);
  });

  it("menulis Jumlah sebagai formula, dan TIDAK menghitung kolom sisipan", () => {
    // Rentangnya mulai P, bukan O: kolom Kondisi hanya tampilan.
    expect(ws.getCell("V10").value).toMatchObject({ formula: "SUM(P10:U10)" });
    expect(ws.getCell("V11").value).toMatchObject({ formula: "SUM(P11:U11)" });
  });

  it("membiarkan sel kosong untuk D.I. yang belum dinilai", () => {
    expect(ws.getCell("P12").value).toBeNull();
    expect(ws.getCell("I12").value).toBeNull();
    // Kolom turunan ikut kosong, bukan menampilkan 0%.
    expect(ws.getCell("O12").value).toBeNull();
  });

  it("memakai format akuntansi pada kolom nilai & skor", () => {
    expect(ws.getCell("I10").numFmt).toBe('_-* #,##0.00_-;-* #,##0.00_-;_-* "-"_-;_-@_-');
    expect(ws.getCell("H10").numFmt).toBe("0.00");
  });
});

describe("ekspor per UPT", () => {
  it("menyimpan nomor D.I. aslinya walau nomor urutnya mulai dari 1", async () => {
    // D.I. Sigorok bernomor 191 dan sejak berkas GIS terbaru masuk Regional II.
    // Di ekspor Regional II ia baris pertama, tetapi No. DI-nya tetap 191.
    const sigorok = {
      ...barisContoh(1, "D.I. Sigorok", true),
      nomorDi: 191,
      kode: "33230191",
      uptNama: "Regional II - Parakan",
    };
    const buffer = await bangunRekapExcel(
      { ...REKAP, baris: [sigorok], jumlahDinilai: 1 },
      { labelUpt: "Regional II - Parakan" },
    );
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as ArrayBuffer);
    const per = wb.getWorksheet(NAMA_SHEET)!;
    expect(per.getCell("B5").value).toBe("UPT             : Regional II - Parakan");
    expect(per.getCell("B10").value).toBe(1);
    expect(per.getCell("C10").value).toBe(191);
    expect(per.getCell("E10").value).toBe("Sigorok");
    expect(per.getCell("F10").value).toBe("Regional II - Parakan");
  });
});

describe("baris total", () => {
  const BARIS = 13; // 10 + 3 baris data

  it("menjumlahkan luas", () => {
    expect(ws.getCell(`H${BARIS}`).value).toMatchObject({ formula: "SUM(H10:H12)" });
  });

  it("merata-ratakan nilai komponen Prasarana Fisik, seperti baris Total di web", () => {
    expect(ws.getCell(`I${BARIS}`).value).toMatchObject({
      formula: "IF(COUNT(I10:I12)=0,0,AVERAGE(I10:I12))",
    });
    expect(ws.getCell(`N${BARIS}`).value).toMatchObject({
      formula: "IF(COUNT(N10:N12)=0,0,AVERAGE(N10:N12))",
    });
  });

  it("MERATA-RATAKAN skor komponen, bukan menjumlahkan", () => {
    // Ini pembeda penting dari kolom luas — template memakai AVERAGE di M..R
    // template, yang di sini jadi P..U karena tiga kolom sisipan.
    expect(ws.getCell(`P${BARIS}`).value).toMatchObject({
      formula: "IF(COUNT(P10:P12)=0,0,AVERAGE(P10:P12))",
    });
    expect(ws.getCell(`U${BARIS}`).value).toMatchObject({
      formula: "IF(COUNT(U10:U12)=0,0,AVERAGE(U10:U12))",
    });
  });

  it("merata-ratakan kolom sisipan juga, bukan menjumlahkannya", () => {
    expect(ws.getCell(`O${BARIS}`).value).toMatchObject({
      formula: "IF(COUNT(O10:O12)=0,0,AVERAGE(O10:O12))",
    });
  });

  it("menjumlahkan rata-rata komponen untuk kolom Jumlah", () => {
    expect(ws.getCell(`V${BARIS}`).value).toMatchObject({
      formula: `SUM(P${BARIS}:U${BARIS})`,
    });
  });

  it("menggabungkan label Total sampai kolom UPT Regional", () => {
    expect(ws.getCell(`F${BARIS}`).master.address).toBe(`B${BARIS}`);
  });

  it("diberi label Total", () => {
    expect(ws.getCell(`B${BARIS}`).value).toBe("Total");
  });
});

describe("catatan kaki", () => {
  it("memuat keempat kriteria kategori IKSI Permen 12/2015", () => {
    const teks: string[] = [];
    ws.eachRow((row) => {
      const v = row.getCell(3).value;
      if (typeof v === "string") teks.push(v);
    });
    const gabung = teks.join("\n");
    expect(gabung).toContain("a. Nilai IKSI 80%-100%: Kinerja Sangat Baik (SB).");
    expect(gabung).toContain("b. Nilai IKSI 70%-79%: Baik (B).");
    expect(gabung).toContain("c. Nilai IKSI 55%-69%: Kinerja Kurang (K) dan perlu perhatian.");
    expect(gabung).toContain("d. Nilai IKSI <55%: Kinerja Jelek (J) dan perlu segera penanganan.");
    expect(gabung).toContain("Nilai maksimum Kolom 9: 45%");
  });

  it("menjelaskan kolom 4-9 sebagai nilai komponen, bukan areal terdampak", () => {
    const teks: string[] = [];
    ws.eachRow((row) => {
      const v = row.getCell(3).value;
      if (typeof v === "string") teks.push(v);
    });
    const gabung = teks.join("\n");
    expect(gabung).toContain("Kolom 4-9 : Nilai komponen Prasarana Fisik hasil penilaian");
    expect(gabung).not.toContain("areal terdampak");
  });
});

describe("nama berkas", () => {
  it("menyusun nama yang aman untuk sistem berkas", () => {
    expect(namaBerkasRekap(2026, "Triwulan III")).toBe("IKSI_2026_Triwulan-III.xlsx");
    expect(namaBerkasRekap(2026, "Triwulan I", "Regional III - Ngadirejo")).toBe(
      "IKSI_2026_Triwulan-I_Regional-III-Ngadirejo.xlsx",
    );
  });
});

/* ------------------------------------------------------------------ */
/* Paritas dengan template sumber                                      */
/* ------------------------------------------------------------------ */

describe.runIf(existsSync(TEMPLATE))("paritas dengan IKSI 2026 FINAL.xlsx", () => {
  let asli: ExcelJS.Worksheet;

  beforeAll(async () => {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.readFile(TEMPLATE);
    asli = wb.getWorksheet(NAMA_SHEET)!;
  });

  it("judul kolom identik dengan template", () => {
    const sel = [
      "B6", "F6", "G6", "N6",
      "G7", "H7", "I7", "J7", "K7", "L7", "M7", "N7", "O7", "P7", "Q7", "R7", "S7",
      "M8", "N8", "O8", "P8", "Q8", "R8", "S8",
    ];
    for (const s of sel) {
      expect(String(ws.getCell(geser(s)).value ?? "").trim(), `${s} -> ${geser(s)}`).toBe(
        String(asli.getCell(s).value ?? "").trim(),
      );
    }
  });

  it("penomoran kolom baris 9 identik dengan template", () => {
    for (const s of ["B9", "F9", "G9", "H9", "I9", "J9", "K9", "L9", "M9", "N9", "O9", "P9", "Q9", "R9", "S9"]) {
      expect(ws.getCell(geser(s)).value, `${s} -> ${geser(s)}`).toBe(asli.getCell(s).value);
    }
  });

  it("format angka identik dengan template", () => {
    for (const s of ["B10", "F10", "G10", "M10", "S10"]) {
      expect(ws.getCell(geser(s)).numFmt, `${s} -> ${geser(s)}`).toBe(asli.getCell(s).numFmt);
    }
  });

  it("lebar kolom mengikuti template", () => {
    for (const k of ["B", "C", "D", "E", "F", "G", "H", "I", "M", "N", "O", "P", "Q", "R", "S"]) {
      const kita = ws.getColumn(geser(`${k}1`)[0]).width ?? 0;
      const sumber = asli.getColumn(k).width ?? 0;
      expect(Math.abs(kita - sumber), `kolom ${k} -> ${geser(`${k}1`)[0]}`).toBeLessThan(0.1);
    }
  });

  it("seluruh kolom template masih ada, hanya bergeser", () => {
    // Penjaga terhadap sisipan yang tidak sengaja menimpa kolom template:
    // setiap judul di baris 7 template harus tetap ditemukan di keluaran kita.
    const judulTemplate: string[] = [];
    for (const k of ["G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S"]) {
      const v = asli.getCell(`${k}7`).value;
      if (typeof v === "string" && v.trim()) judulTemplate.push(v.trim());
    }

    const judulKita = new Set<string>();
    for (const k of ["I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V"]) {
      const v = ws.getCell(`${k}7`).value;
      if (typeof v === "string" && v.trim()) judulKita.add(v.trim());
    }

    for (const j of judulTemplate) expect(judulKita, j).toContain(j);
    // Di rentang komponen hanya satu kolom tambahan (Kondisi Prasarana
    // Fisik); kolom No. DI dan UPT Regional berada di luar rentang ini.
    expect(judulKita.size).toBe(judulTemplate.length + 1);
  });
});
