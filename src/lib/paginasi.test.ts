import { describe, expect, it } from "vitest";

import { bacaPerHalaman, deretHalaman, halamanUntukBaris } from "./paginasi";

/** Deret sebagai teks supaya kasusnya terbaca seperti yang tampil di layar. */
const teks = (h: number, n: number, tetangga?: number) =>
  deretHalaman(h, n, tetangga)
    .map((k) => (typeof k === "number" ? String(k) : "…"))
    .join(" ");

describe("deretHalaman", () => {
  it("menampilkan semua nomor bila muat tanpa celah", () => {
    expect(teks(1, 1)).toBe("1");
    expect(teks(3, 7)).toBe("1 2 3 4 5 6 7");
    expect(deretHalaman(1, 0)).toEqual([]);
  });

  it("memberi celah di kanan saat dekat halaman pertama", () => {
    expect(teks(1, 24)).toBe("1 2 3 4 5 … 24");
    expect(teks(4, 24)).toBe("1 2 3 4 5 … 24");
  });

  it("memberi celah di kedua sisi saat di tengah", () => {
    expect(teks(5, 24)).toBe("1 … 4 5 6 … 24");
    expect(teks(12, 24)).toBe("1 … 11 12 13 … 24");
    expect(teks(20, 24)).toBe("1 … 19 20 21 … 24");
  });

  it("memberi celah di kiri saat dekat halaman terakhir", () => {
    expect(teks(21, 24)).toBe("1 … 20 21 22 23 24");
    expect(teks(24, 24)).toBe("1 … 20 21 22 23 24");
  });

  it("tidak pernah menyembunyikan satu halaman saja di balik celah", () => {
    for (let n = 1; n <= 40; n++) {
      for (let h = 1; h <= n; h++) {
        const d = deretHalaman(h, n);
        d.forEach((k, i) => {
          if (typeof k === "number") return;
          const kiri = d[i - 1] as number;
          const kanan = d[i + 1] as number;
          expect(kanan - kiri, `h=${h} n=${n}`).toBeGreaterThan(2);
        });
      }
    }
  });

  it("panjang deret tetap supaya tombol tidak bergeser saat diklik", () => {
    for (const tetangga of [0, 1, 2]) {
      const slot = 2 * tetangga + 5;
      for (let n = slot + 1; n <= 60; n++) {
        for (let h = 1; h <= n; h++) {
          expect(deretHalaman(h, n, tetangga), `h=${h} n=${n}`).toHaveLength(slot);
        }
      }
    }
  });

  it("halaman aktif dan tetangganya selalu terlihat", () => {
    for (let n = 1; n <= 40; n++) {
      for (let h = 1; h <= n; h++) {
        const d = deretHalaman(h, n);
        expect(d).toContain(h);
        if (h > 1) expect(d).toContain(h - 1);
        if (h < n) expect(d).toContain(h + 1);
        expect(d[0]).toBe(1);
        expect(d[d.length - 1]).toBe(n);
      }
    }
  });

  it("versi ringkas tanpa tetangga", () => {
    expect(teks(1, 24, 0)).toBe("1 2 3 … 24");
    expect(teks(10, 24, 0)).toBe("1 … 10 … 24");
    expect(teks(24, 24, 0)).toBe("1 … 22 23 24");
  });

  it("menjinakkan halaman di luar rentang", () => {
    expect(teks(0, 24)).toBe("1 2 3 4 5 … 24");
    expect(teks(99, 24)).toBe("1 … 20 21 22 23 24");
    expect(teks(Number.NaN, 24)).toBe("1 2 3 4 5 … 24");
  });
});

describe("bacaPerHalaman", () => {
  it("hanya menerima pilihan yang disediakan", () => {
    expect(bacaPerHalaman("25")).toBe(25);
    expect(bacaPerHalaman("100")).toBe(100);
    expect(bacaPerHalaman(undefined)).toBe(50);
    expect(bacaPerHalaman("100000")).toBe(50);
    expect(bacaPerHalaman("abc")).toBe(50);
  });
});

describe("halamanUntukBaris", () => {
  it("menjaga baris yang sedang dibaca tetap terlihat saat ukuran halaman diganti", () => {
    expect(halamanUntukBaris(1, 50)).toBe(1);
    expect(halamanUntukBaris(50, 50)).toBe(1);
    expect(halamanUntukBaris(51, 50)).toBe(2);
    expect(halamanUntukBaris(101, 25)).toBe(5);
    expect(halamanUntukBaris(0, 25)).toBe(1);
  });
});
