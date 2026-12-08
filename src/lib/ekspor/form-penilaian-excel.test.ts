import { readFileSync } from "node:fs";

import ExcelJS from "exceljs";
import JSZip from "jszip";
import { beforeAll, describe, expect, it } from "vitest";

import fixture from "@/lib/iksi/__fixtures__/master-excel.json";
import { KATALOG_INDIKATOR } from "@/lib/iksi/catalog";
import { INDIKATOR_INPUT, hitungSkor, isRelevan, kategoriKondisi } from "@/lib/iksi/scoring";
import type { KategoriKondisi, NilaiInput } from "@/lib/iksi/types";

import {
  BERKAS_TEMPLAT,
  bangunFormPenilaianExcel,
  namaBerkasFormPenilaian,
  petakanTemplat,
  teksKeteranganStatus,
  type IsiFormPenilaian,
  type PetaTemplat,
} from "./form-penilaian-excel";

/**
 * Acuan kebenaran: sheet "Form Penilaian" file master Dinas, yang disimpan
 * apa adanya sebagai templat. Nilai yang tersimpan di rumus kolom H-nya
 * dihitung Excel sendiri dari isian contoh di file itu (yang juga menjadi
 * fixture `master-excel.json`), jadi bisa dipakai untuk memeriksa bahwa tiap
 * indikator mendarat di baris yang benar.
 */
const TEMPLAT = readFileSync(BERKAS_TEMPLAT);
const DIEKSPOR = new Date("2026-12-07T07:05:00Z"); // 14.05 WIB

let asli: ExcelJS.Worksheet;
let peta: PetaTemplat;

async function bukaBuku(buf: ExcelJS.Buffer | Buffer): Promise<ExcelJS.Workbook> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf as unknown as ArrayBuffer);
  return wb;
}

function isiContoh(ubah: Partial<IsiFormPenilaian> = {}): IsiFormPenilaian {
  return {
    di: {
      kode: "33230029",
      nama: "D.I. Cepoko",
      kecamatan: "Kedu",
      desa: "Kutoanyar",
      luasBaku: 123.45,
      luasPotensial: 120,
      luasFungsional: null,
    },
    uptNama: "Regional I - Temanggung",
    tahun: 2026,
    triwulan: "Triwulan IV",
    kantongLumpur: "ada",
    status: "draft",
    nilai: {},
    keterangan: {},
    jumlahP3a: 3,
    jumlahGp3a: null,
    ...ubah,
  };
}

async function ekspor(isi: IsiFormPenilaian): Promise<ExcelJS.Worksheet> {
  const buf = await bangunFormPenilaianExcel(isi, { templat: TEMPLAT, diekspor: DIEKSPOR });
  const wb = await bukaBuku(buf);
  return wb.getWorksheet("Form Penilaian")!;
}

function hasilRumus(sel: ExcelJS.Cell): number | null {
  const v = sel.value;
  if (!v || typeof v !== "object" || !("formula" in v)) {
    throw new Error(`${sel.address} bukan sel rumus`);
  }
  const r = v.result;
  return r === undefined || r === null || r === "" ? null : Number(r);
}

function rumus(sel: ExcelJS.Cell): string | null {
  const v = sel.value;
  return v && typeof v === "object" && "formula" in v ? (v.formula ?? null) : null;
}

interface FormatBersyarat {
  ref: string;
  rules: { type: string; priority: number; formulae?: string[]; style?: Partial<ExcelJS.Style> }[];
}

/** Tipe ExcelJS belum memuat daftar format bersyarat yang terbaca dari berkas. */
function formatBersyarat(ws: ExcelJS.Worksheet): FormatBersyarat[] {
  return (ws as unknown as { conditionalFormattings: FormatBersyarat[] }).conditionalFormattings;
}

/**
 * Menilai rumus sorotan kondisi untuk satu angka di sel kuning, seperti
 * Excel: sel kosong dibaca 0 oleh perbandingan, tetapi bukan angka bagi
 * ISNUMBER. Hanya mengenal bentuk yang dipakai ekspor; bentuk lain ditolak.
 */
function syaratTerpenuhi(rumusSorot: string, v: number | null): boolean {
  const isi = /^AND\((.*)\)$/.exec(rumusSorot)?.[1] ?? rumusSorot;
  return isi.split(",").every((s) => {
    if (/^ISNUMBER\(\$I\d+\)$/.test(s)) return v !== null;
    const m = /^\$I\d+(>=|<)(\d+)$/.exec(s);
    if (!m) throw new Error(`Syarat tidak dikenal: ${s}`);
    const angka = v ?? 0;
    return m[1] === ">=" ? angka >= Number(m[2]) : angka < Number(m[2]);
  });
}

beforeAll(async () => {
  const wb = await bukaBuku(TEMPLAT);
  asli = wb.getWorksheet("Form Penilaian")!;
  peta = petakanTemplat(asli);
});

describe("pemetaan templat", () => {
  it("menautkan seluruh 270 node katalog ke barisnya", () => {
    expect(peta.baris.size).toBe(KATALOG_INDIKATOR.length);
    expect(peta.baris.get("I")).toBe(10);
    expect(peta.baris.get("I.1.1-1.a.i")).toBe(14);
    expect(peta.baris.get("VI")).toBe(412);
    expect(peta.baris.get("VI.7.i")).toBe(438);
    expect(peta.barisP3a).toBe(413);
    expect(peta.barisGp3a).toBe(414);
    expect(peta.barisAkhir).toBe(439);
  });

  it("tiap indikator input punya sel kuning tepat di bawahnya", () => {
    for (const n of INDIKATOR_INPUT) {
      const sel = asli.getCell(peta.baris.get(n.kode)! + 1, 9);
      const isi = sel.fill?.type === "pattern" ? sel.fill.fgColor?.argb : undefined;
      expect(isi, n.kode).toBe("FFFFFF99");
    }
  });

  it("menolak templat yang urutannya tidak lagi cocok dengan katalog", async () => {
    const wb = await bukaBuku(TEMPLAT);
    const ws = wb.getWorksheet("Form Penilaian")!;
    ws.getCell("F16").value = "Bukan Bocoran";
    expect(() => petakanTemplat(ws)).toThrow(/baris 16/);
  });
});

describe("isi berkas", () => {
  let ws: ExcelJS.Worksheet;
  let wb: ExcelJS.Workbook;
  let workbookXml: string;
  const NILAI: NilaiInput = {
    "I.1.1-1.a.i": 85,
    "I.1.1-1.a.ii": 70.417, // rata-rata per bangunan, pecahan
    "II.1": 60,
    "VI.7.i": 95,
  };
  const KETERANGAN: Record<string, string> = {
    "I.1.1-1.a.ii": "Rembesan kecil di sisi kiri",
    "III.1.1-1.i": "Dua cangkul rusak",
  };

  beforeAll(async () => {
    const buf = await bangunFormPenilaianExcel(
      isiContoh({ nilai: NILAI, keterangan: KETERANGAN }),
      { templat: TEMPLAT, diekspor: DIEKSPOR },
    );
    wb = await bukaBuku(buf);
    ws = wb.getWorksheet("Form Penilaian")!;
    // ExcelJS menulis fullCalcOnLoad tetapi tidak membacanya kembali.
    const zip = await JSZip.loadAsync(Buffer.from(buf as ArrayBuffer));
    workbookXml = await zip.file("xl/workbook.xml")!.async("string");
  });

  it("hanya memuat sheet Form Penilaian", () => {
    expect(wb.worksheets.map((w) => w.name)).toEqual(["Form Penilaian"]);
  });

  it("mengisi identitas D.I., dan luas yang tidak tercatat dibiarkan kosong", () => {
    expect(ws.getCell("F3").value).toBe("D.I. Cepoko / 33230029");
    expect(ws.getCell("F4").value).toBe("Kedu");
    expect(ws.getCell("F5").value).toBe("Kutoanyar");
    expect(ws.getCell("I3").value).toBe(123.45);
    expect(ws.getCell("I4").value).toBe(120);
    expect(ws.getCell("I5").value).toBeNull();
    expect(ws.getCell("K3").value).toBe("Regional I - Temanggung");
    expect(ws.getCell("K4").value).toBe("Triwulan IV");
    expect(ws.getCell("K5").value).toBe(2026);
    expect(ws.getCell("N10").value).toBe("ada");
  });

  it("mengisi sel kuning; yang belum dinilai kosong, bukan 0", () => {
    for (const n of INDIKATOR_INPUT) {
      const v = ws.getCell(peta.baris.get(n.kode)! + 1, 9).value;
      expect(v, n.kode).toBe(NILAI[n.kode] ?? null);
    }
  });

  it("mengisi jumlah P3A dan GP3A", () => {
    expect(ws.getCell(`H${peta.barisP3a}`).value).toBe(3);
    expect(ws.getCell(`H${peta.barisGp3a}`).value).toBeNull();
  });

  it("membiarkan seluruh rumus kolom H persis seperti templat", () => {
    expect(rumus(ws.getCell("H9"))).toBe(rumus(asli.getCell("H9")));
    for (const [kode, r] of peta.baris) {
      expect(rumus(ws.getCell(r, 8)), kode).toBe(rumus(asli.getCell(r, 8)));
      expect(rumus(ws.getCell(r, 8)), kode).not.toBeNull();
    }
  });

  it("menyimpan hasil rumus sesuai mesin skoring, kosong untuk yang belum dinilai", () => {
    const skor = hitungSkor(NILAI, "ada");
    for (const [kode, r] of peta.baris) {
      const harap = skor.nilai.get(kode) ?? null;
      const dapat = hasilRumus(ws.getCell(r, 8));
      if (harap === null) expect(dapat, kode).toBeNull();
      else expect(dapat, kode).toBeCloseTo(harap, 9);
    }
    expect(hasilRumus(ws.getCell("H9"))).toBeCloseTo(skor.total, 9);
  });

  it("menulis keterangan penilai di sel Keterangan indikatornya sendiri", () => {
    const rBocoran = peta.baris.get("I.1.1-1.a.ii")!;
    expect(ws.getCell(rBocoran, 13).master.address).toBe(`M${rBocoran}`);
    expect(ws.getCell(rBocoran, 13).value).toBe("Rembesan kecil di sisi kiri");
  });

  it("di blok Keterangan bersama, teks bawaan tetap ada dan catatan diberi nomor indikator", () => {
    // M307:N311 dipakai bersama judul 1.1 dan kedua indikatornya.
    const rCangkul = peta.baris.get("III.1.1-1.i")!;
    expect(asli.getCell(rCangkul, 13).master.address).toBe("M307");
    expect(ws.getCell("M307").value).toBe(
      "Cangkul, sabit, garuk, mesin potong rumput, dll\nCatatan i: Dua cangkul rusak",
    );
  });

  it("membuang fungsi AI Google Sheets yang tidak dikenal Excel", () => {
    ws.eachRow((row) =>
      row.eachCell((sel) => {
        expect(String(rumus(sel) ?? ""), sel.address).not.toMatch(/__xludf/i);
      }),
    );
  });

  it("mempertahankan sel gabungan, lebar kolom, dan tinggi baris templat", () => {
    const gabungAsli = Object.keys((asli as unknown as { _merges: object })._merges);
    const gabungBaru = Object.keys((ws as unknown as { _merges: object })._merges);
    // Satu-satunya gabungan baru: baris keterangan status di bawah judul.
    expect(gabungBaru.sort()).toEqual([...gabungAsli, "A2"].sort());

    for (let c = 1; c <= 14; c++) {
      expect(ws.getColumn(c).width, `kolom ${c}`).toBe(asli.getColumn(c).width);
    }
    // Kedua keterangan contoh muat di bloknya, jadi tidak ada baris yang ditinggikan.
    for (let r = 1; r <= peta.barisAkhir; r++) {
      expect(ws.getRow(r).height, `baris ${r}`).toBe(asli.getRow(r).height);
    }
  });

  it("mencetak keterangan status di bawah judul", () => {
    expect(ws.getCell("A2").value).toBe(
      "Status penilaian: Draft  ·  4 dari 157 indikator terisi (nilai sementara)  ·  " +
        "Diunduh 7 Desember 2026 pukul 14.05 WIB",
    );
  });

  it("dibuka dari atas, dicetak selebar satu halaman, dan dihitung ulang saat dibuka", () => {
    expect(ws.views[0]).toMatchObject({ state: "frozen", ySplit: 8, topLeftCell: "A9" });
    expect(ws.pageSetup).toMatchObject({
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      printArea: "A1:N439",
    });
    expect(workbookXml).toMatch(/<calcPr[^>]*fullCalcOnLoad="1"/);
    // Rentang cetak mutlak seperti tulisan Excel sendiri, bukan "$A1:$N439".
    expect(workbookXml).toContain("&apos;Form Penilaian&apos;!$A$1:$N$439");
  });
});

describe("paritas dengan perhitungan Excel", () => {
  it("hasil 270 rumus sama dengan yang dihitung Excel di file master", async () => {
    const ws = await ekspor(isiContoh({ nilai: fixture.inputs as NilaiInput }));

    let dibandingkan = 0;
    for (const [kode, r] of peta.baris) {
      const excel = hasilRumus(asli.getCell(r, 8));
      const kita = hasilRumus(ws.getCell(r, 8));
      if (excel === null) {
        // Satu-satunya: Fasilitas penguras, berbobot 0 saat kantong lumpur ada.
        expect(kita, kode).toBeNull();
        continue;
      }
      expect(kita, kode).toBeCloseTo(excel, 9);
      dibandingkan += 1;
    }
    expect(dibandingkan).toBeGreaterThanOrEqual(269);
    expect(hasilRumus(ws.getCell("H9"))).toBeCloseTo(fixture.totalExcel, 9);
  });
});

describe("sorotan kolom kondisi", () => {
  const URUTAN: KategoriKondisi[] = ["JELEK", "SEDANG", "BAIK", "BAIK_SEKALI"];
  const HURUF = ["I", "J", "K", "L"];
  let ws: ExcelJS.Worksheet;
  let cf: FormatBersyarat[];
  let sheetXml: string;
  let barisDeskriptor: number[];

  beforeAll(async () => {
    const buf = await bangunFormPenilaianExcel(
      isiContoh({ nilai: { "I.1.1-1.a.i": 85, "I.1.1-1.a.ii": 79.5, "VI.7.i": 95 } }),
      { templat: TEMPLAT, diekspor: DIEKSPOR },
    );
    ws = (await bukaBuku(buf)).getWorksheet("Form Penilaian")!;
    cf = formatBersyarat(ws);
    const zip = await JSZip.loadAsync(Buffer.from(buf as ArrayBuffer));
    // Nama berkasnya mengikuti nomor sheet di templat; hanya satu sheet yang tersisa.
    const [berkasSheet] = zip.file(/^xl\/worksheets\/sheet\d+\.xml$/);
    sheetXml = await berkasSheet.async("string");
    barisDeskriptor = INDIKATOR_INPUT.map((n) => peta.baris.get(n.kode)!).sort((a, b) => a - b);
  });

  it("templat aslinya belum punya format bersyarat", () => {
    expect(formatBersyarat(asli)).toEqual([]);
  });

  it("satu aturan per kolom kondisi untuk deskriptor seluruh indikator, plus satu peredup", () => {
    expect(cf.map((c) => c.ref)).toEqual([
      ...HURUF.map((h) => barisDeskriptor.map((r) => `${h}${r}`).join(" ")),
      barisDeskriptor.map((r) => `I${r}:L${r}`).join(" "),
    ]);
    expect(cf.every((c) => c.rules.length === 1 && c.rules[0].type === "expression")).toBe(true);
  });

  it("rumusnya menunjuk sel kuning di bawah deskriptor teratas, relatif per baris", () => {
    const kuning = `$I${barisDeskriptor[0] + 1}`;
    for (const c of cf) expect(c.rules[0].formulae![0], c.ref.slice(0, 3)).toContain(`ISNUMBER(${kuning})`);

    const bagianCf = sheetXml.match(/<conditionalFormatting[\s\S]*?<\/conditionalFormatting>/g) ?? [];
    expect(bagianCf).toHaveLength(5);
    expect(bagianCf[0]).toContain(`<conditionalFormatting sqref="I${barisDeskriptor[0]} I${barisDeskriptor[1]} `);
    expect(bagianCf[0]).toContain(`<formula>AND(ISNUMBER(${kuning}),${kuning}&lt;60)</formula>`);
    // Kolomnya mutlak (tiap kolom kondisi membaca sel kuning di kolom I), barisnya tidak.
    expect(bagianCf.join("")).not.toMatch(/\$I\$\d+/);
  });

  it("batas tiap kondisi sama dengan mesin skoring, sel kosong tidak disorot", () => {
    const rumusKategori = cf.slice(0, 4).map((c) => c.rules[0].formulae![0]);
    for (const v of [0, 30, 59, 59.99, 60, 70.417, 79.5, 79.99, 80, 85, 89.99, 90, 95, 100]) {
      const kena = URUTAN.filter((_, i) => syaratTerpenuhi(rumusKategori[i], v));
      expect(kena, String(v)).toEqual([kategoriKondisi(v)]);
    }
    for (const r of rumusKategori) expect(syaratTerpenuhi(r, null), r).toBe(false);
    expect(syaratTerpenuhi(cf[4].rules[0].formulae![0], null)).toBe(false);
    expect(syaratTerpenuhi(cf[4].rules[0].formulae![0], 0)).toBe(true);
  });

  it("yang terpilih berlatar, bertulisan, dan berbingkai warna kondisinya", () => {
    const latar = cf.slice(0, 4).map((c) => {
      const isi = c.rules[0].style!.fill as ExcelJS.FillPattern;
      expect(isi.pattern).toBe("solid");
      // Excel membaca bgColor, aplikasi lain fgColor: keduanya harus sama.
      expect(isi.bgColor?.argb).toBe(isi.fgColor?.argb);
      expect(c.rules[0].style!.font?.color?.argb).toBeTruthy();
      for (const sisi of ["top", "left", "bottom", "right"] as const) {
        expect(c.rules[0].style!.border?.[sisi]?.style, sisi).toBe("thin");
      }
      return isi.bgColor?.argb;
    });
    expect(new Set(latar).size).toBe(4);
  });

  it("tiga deskriptor lain cukup diredupkan, kalah prioritas dari warna kondisinya", () => {
    const redup = cf[4].rules[0];
    // ExcelJS membaca bagian yang tidak ada sebagai null.
    expect(redup.style?.fill).toBeFalsy();
    expect(redup.style?.border).toBeFalsy();
    expect(redup.style?.font?.color?.argb).toBeTruthy();
    for (const c of cf.slice(0, 4)) expect(c.rules[0].priority).toBeLessThan(redup.priority);
  });

  it("gaya tetap sel deskriptor tidak diubah, jadi tidak ada warna yang tertinggal bila angkanya diganti di Excel", () => {
    for (const r of barisDeskriptor) {
      for (let c = 9; c <= 12; c++) {
        const baru = ws.getCell(r, c);
        const lama = asli.getCell(r, c);
        expect({ fill: baru.fill, font: baru.font, border: baru.border }, baru.address).toEqual({
          fill: lama.fill,
          font: lama.font,
          border: lama.border,
        });
      }
    }
  });

  it("menolak templat yang rentang kondisinya diubah", async () => {
    const wb = await bukaBuku(TEMPLAT);
    wb.getWorksheet("Form Penilaian")!.getCell("K7").value = "Kondisi Baik\n (75 - 89)%";
    const ubahan = Buffer.from((await wb.xlsx.writeBuffer()) as ArrayBuffer);
    await expect(
      bangunFormPenilaianExcel(isiContoh(), { templat: ubahan, diekspor: DIEKSPOR }),
    ).rejects.toThrow(/K7.*Kondisi Baik \(80 - 89\)%/);
  });
});

describe("kasus tepi", () => {
  it("penilaian tanpa isian: seluruh sel kuning dan hasil rumus kosong", async () => {
    const ws = await ekspor(isiContoh());
    for (const n of INDIKATOR_INPUT) {
      expect(ws.getCell(peta.baris.get(n.kode)! + 1, 9).value, n.kode).toBeNull();
    }
    for (const [kode, r] of peta.baris) expect(hasilRumus(ws.getCell(r, 8)), kode).toBeNull();
    expect(hasilRumus(ws.getCell("H9"))).toBeNull();
    expect(String(ws.getCell("A2").value)).toContain("0 dari 157 indikator terisi (nilai sementara)");
  });

  it("tanpa kantong lumpur: isian sub-pohon kantong lumpur tidak ikut, bobot memakai skenario 'tidak'", async () => {
    const nilai: NilaiInput = {
      "I.1.1-3.a.i": 80, // tidak berlaku tanpa kantong lumpur
      "I.3.3-3.a.a-1.i": 50, // Bocoran, bobot 30/20*
      "I.3.3-3.a.a-1.ii": 90, // Fasilitas penguras, bobot 0/10*
    };
    const ws = await ekspor(isiContoh({ kantongLumpur: "tidak", nilai }));
    expect(ws.getCell("N10").value).toBe("tidak");
    expect(ws.getCell(peta.baris.get("I.1.1-3.a.i")! + 1, 9).value).toBeNull();
    expect(hasilRumus(ws.getCell(peta.baris.get("I.3.3-3.a.a-1.i")!, 8))).toBeCloseTo(10, 9);
    expect(hasilRumus(ws.getCell(peta.baris.get("I.3.3-3.a.a-1.ii")!, 8))).toBeCloseTo(9, 9);

    const berlaku = Object.fromEntries(
      Object.entries(nilai).filter(([k]) =>
        isRelevan(KATALOG_INDIKATOR.find((n) => n.kode === k)!, "tidak"),
      ),
    );
    expect(hasilRumus(ws.getCell("H9"))).toBeCloseTo(hitungSkor(berlaku, "tidak").total, 9);
  });

  it("penilaian lengkap tidak lagi ditandai nilai sementara", () => {
    expect(teksKeteranganStatus("disetujui", 157, 157, DIEKSPOR)).toBe(
      "Status penilaian: Disetujui  ·  157 dari 157 indikator terisi  ·  " +
        "Diunduh 7 Desember 2026 pukul 14.05 WIB",
    );
  });

  it("keterangan panjang meninggikan barisnya supaya tidak terpotong", async () => {
    const panjang = "Pintu macet karena berkarat, perlu dilumasi dan diganti karetnya. ".repeat(4);
    const ws = await ekspor(isiContoh({ keterangan: { "I.1.1-1.a.i": panjang } }));
    const r = peta.baris.get("I.1.1-1.a.i")!;
    expect(ws.getRow(r).height! + ws.getRow(r + 1).height!).toBeGreaterThan(
      asli.getRow(r).height! + asli.getRow(r + 1).height!,
    );
    // Baris kuning isiannya tetap setinggi semula.
    expect(ws.getRow(r + 1).height).toBe(asli.getRow(r + 1).height);
  });

  it("dua indikator di satu blok Keterangan: kedua catatan tercatat, tidak saling menimpa", async () => {
    const ws = await ekspor(
      isiContoh({
        keterangan: { "III.1.1-1.i": "Kurang 3 sabit", "III.1.1-1.ii": "Mesin potong rusak" },
      }),
    );
    expect(ws.getCell("M307").value).toBe(
      "Cangkul, sabit, garuk, mesin potong rumput, dll\n" +
        "Catatan i: Kurang 3 sabit\nCatatan ii: Mesin potong rusak",
    );
  });

  it("indikator bersel Keterangan sendiri yang sudah berisi teks bawaan", async () => {
    const r = peta.baris.get("VI.2.i")!;
    expect(asli.getCell(r, 13).master.address).toBe(`M${r}`);
    const ws = await ekspor(isiContoh({ keterangan: { "VI.2.i": "Baru terbentuk 2025" } }));
    expect(ws.getCell(r, 13).value).toBe(
      "Kelembagaan, teknis irigasi, teknis pertanian, pembiayaan\nCatatan: Baru terbentuk 2025",
    );
  });
});

describe("nama berkas", () => {
  it("mengikuti pola penamaan file master, tanpa karakter terlarang", () => {
    expect(
      namaBerkasFormPenilaian({
        nama: "D.I. Cepoko",
        kode: "33230029",
        triwulan: "Triwulan IV",
        tahun: 2026,
      }),
    ).toBe("PENILAIAN IKSI D.I. Cepoko (33230029) Triwulan IV 2026.xlsx");
    expect(
      namaBerkasFormPenilaian({ nama: 'D.I. A/B "C"', kode: "1", triwulan: "Triwulan I", tahun: 2027 }),
    ).toBe("PENILAIAN IKSI D.I. A-B -C- (1) Triwulan I 2027.xlsx");
  });
});
