/**
 * Pencocokan teks untuk pencarian di sisi browser.
 */

/**
 * Menyeragamkan teks sebelum dicocokkan: huruf kecil, tanpa tanda diakritik,
 * dan titik/kurung/strip jadi spasi. Dengan begitu "aji", "D.I. Aji", maupun
 * "di aji" sama-sama menemukan "D.I. Aji Bangkong", dan "(MA)" tidak
 * menghalangi pencarian nama depannya.
 */
export function seragam(teks: string): string {
  return teks
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[.()\-_,/·]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Kata kunci dipecah per kata; teks cocok bila memuat SEMUA katanya, urutan bebas. */
export function pecahKata(kataKunci: string): string[] {
  return seragam(kataKunci).split(" ").filter(Boolean);
}

/** `teksSeragam` harus sudah melewati `seragam()`. */
export function cocokSemua(teksSeragam: string, kata: string[]): boolean {
  return kata.every((k) => teksSeragam.includes(k));
}
