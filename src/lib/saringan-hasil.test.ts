import { describe, expect, it } from "vitest";

import type { KartuPenilaian } from "@/lib/data/penilaian";
import type { StatusPenilaian } from "@/lib/supabase/types";

import { tentukanPilihan } from "./saringan-hasil";

function kartu(
  kode: string,
  nama: string,
  status: StatusPenilaian | null,
  diperbarui: string | null = null,
  diajukanPada: string | null = null,
): KartuPenilaian {
  return {
    diId: Number(kode.slice(-3)),
    kode,
    nama,
    kecamatan: null,
    luasBaku: null,
    uptNama: "Regional III - Ngadirejo",
    penilaianId: status ? `p-${kode}` : null,
    status,
    total: null,
    jmlTerisi: null,
    jmlIndikator: null,
    diperbarui: status ? diperbarui : null,
    diajukanPada,
  };
}

// Urut nama, seperti keluaran ambilPapanPenilaian().
const DAFTAR = [
  kartu("33230001", "D.I. Aji Bangkong", "draft", "2026-12-06T09:00:00Z"),
  kartu("33230002", "D.I. Aji Barang", "diajukan", "2026-12-05T08:00:00Z", "2026-12-05T08:00:00Z"),
  kartu("33230003", "D.I. Aji Bulu", null),
  kartu("33230004", "D.I. Aji Gambasan", "diajukan", "2026-12-07T01:00:00Z", "2026-12-04T10:00:00Z"),
  kartu("33230005", "D.I. Aji Jaya", "disetujui", "2026-12-03T08:00:00Z", "2026-12-02T08:00:00Z"),
  kartu("33230006", "D.I. Aji Kawah", null),
];

describe("tentukanPilihan", () => {
  it("bawaannya Diajukan dan membuka yang paling akhir DIAJUKAN, bukan yang paling akhir diperbarui", () => {
    const p = tentukanPilihan(DAFTAR, { di: "", status: "" });
    expect(p.saringan).toBe("diajukan");
    expect(p.tersaring.map((k) => k.kode)).toEqual(["33230002", "33230004"]);
    // Gambasan diperbarui paling akhir, tetapi Aji Barang yang paling akhir diajukan.
    expect(p.terpilih?.kode).toBe("33230002");
    expect(p.bawaan).toBe(true);
    expect(p.jatuhKeSemua).toBe(false);
  });

  it("tanpa yang diajukan, jatuh ke semua yang dinilai dan membuka yang paling akhir diperbarui", () => {
    const tanpaDiajukan = DAFTAR.filter((k) => k.status !== "diajukan");
    const p = tentukanPilihan(tanpaDiajukan, { di: "", status: "" });
    expect(p.saringan).toBe("dinilai");
    expect(p.terpilih?.kode).toBe("33230001");
    expect(p.jatuhKeSemua).toBe(true);
  });

  it("periode yang belum dinilai sama sekali: tidak ada yang dibuka", () => {
    const p = tentukanPilihan(
      DAFTAR.filter((k) => k.status === null),
      { di: "", status: "" },
    );
    expect(p.saringan).toBe("dinilai");
    expect(p.terpilih).toBeNull();
    expect(p.jatuhKeSemua).toBe(false);
    expect(p.jumlah.belum).toBe(2);
  });

  it("D.I. dari tombol Lihat Hasil (tanpa status) dibuka di saringan semua yang dinilai", () => {
    const p = tentukanPilihan(DAFTAR, { di: "33230001", status: "" });
    expect(p.saringan).toBe("dinilai");
    expect(p.terpilih?.kode).toBe("33230001");
    expect(p.bawaan).toBe(false);
  });

  it("D.I. yang tidak cocok dengan status di URL tetap dibuka, saringannya menyesuaikan", () => {
    const p = tentukanPilihan(DAFTAR, { di: "33230005", status: "diajukan" });
    expect(p.terpilih?.kode).toBe("33230005");
    expect(p.saringan).toBe("dinilai");
    expect(tentukanPilihan(DAFTAR, { di: "33230003", status: "diajukan" }).saringan).toBe("belum");
  });

  it("status dan D.I. yang cocok dipertahankan apa adanya", () => {
    const p = tentukanPilihan(DAFTAR, { di: "33230004", status: "diajukan" });
    expect(p.saringan).toBe("diajukan");
    expect(p.terpilih?.kode).toBe("33230004");
  });

  it("kode D.I. yang tidak ada di daftar ditandai, tidak diganti D.I. lain diam-diam", () => {
    const p = tentukanPilihan(DAFTAR, { di: "33239999", status: "" });
    expect(p.diTidakDitemukan).toBe(true);
    expect(p.terpilih).toBeNull();
  });

  it("Belum Dinilai membuka yang pertama menurut abjad", () => {
    const p = tentukanPilihan(DAFTAR, { di: "", status: "belum" });
    expect(p.tersaring.map((k) => k.kode)).toEqual(["33230003", "33230006"]);
    expect(p.terpilih?.kode).toBe("33230003");
  });

  it("status yang kosong di periode ini tidak membuka apa pun", () => {
    const p = tentukanPilihan(DAFTAR, { di: "", status: "revisi" });
    expect(p.saringan).toBe("revisi");
    expect(p.tersaring).toEqual([]);
    expect(p.terpilih).toBeNull();
  });

  it("status tak dikenal di URL diperlakukan seperti tanpa status", () => {
    expect(tentukanPilihan(DAFTAR, { di: "", status: "ngawur" }).saringan).toBe("diajukan");
  });

  it("menghitung jumlah tiap saringan", () => {
    expect(tentukanPilihan(DAFTAR, { di: "", status: "" }).jumlah).toEqual({
      dinilai: 4,
      draft: 1,
      diajukan: 2,
      revisi: 0,
      disetujui: 1,
      belum: 2,
    });
  });
});
