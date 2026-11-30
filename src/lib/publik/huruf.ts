/**
 * Aturan huruf kapital situs publik jagaTeman (permintaan user, 30 November
 * 2026: "pakai huruf besar aja semua di awal kata kecuali kayak singkatan dan
 * kata sambung, pokoknya sesuai penulisan yang benar").
 *
 * Judul, label, nama, dan tombol memakai huruf kapital di awal setiap kata
 * (seperti judul menurut PUEBI), kecuali kata tugas di tengah judul (di, ke,
 * dari, dan, yang, untuk, per, dalam, sampai, seputar, ...). Singkatan dan
 * kode tetap apa adanya (IKSI, UPT, D.I., Sl.Sgr.02). Kata ulang bertanda
 * hubung berhuruf kapital di kedua bagiannya (Gorong-Gorong, Rata-Rata).
 * Deskripsi dan kalimat biasa tetap huruf kecil seperti kalimat; satuan
 * sesudah angka juga (585 bangunan, 4.613 ruas).
 *
 * Teks tetap di kode ditulis langsung dalam bentuk itu. Fungsi ini untuk teks
 * dari data yang tidak bisa diubah di sumbernya, mis. label rincian dan
 * subjenis bangunan dari berkas GIS Dinas.
 */

/** Kata tugas yang tetap huruf kecil bila tidak di awal judul. */
const KATA_TUGAS = new Set([
  "di",
  "ke",
  "dari",
  "dan",
  "yang",
  "untuk",
  "pada",
  "dengan",
  "atau",
  "oleh",
  "per",
  "dalam",
  "sampai",
  "seputar",
  "tentang",
  "bagi",
  "terhadap",
  "sebagai",
  "serta",
  "agar",
  "karena",
  "kepada",
]);

const kapitalAwal = (s: string) => (s ? s.charAt(0).toLocaleUpperCase("id-ID") + s.slice(1) : s);

/** "Lebar rata-rata" -> "Lebar Rata-Rata", "Bendung tetap" -> "Bendung Tetap", "Tipe USBR IV" tetap. */
export function judulKata(teks: string): string {
  return teks
    .split(" ")
    .map((kata, i) => {
      // Tanda baca di depan kata, mis. "(dari", diperiksa terpisah.
      const [, depan = "", inti = ""] = /^([^\p{L}\d]*)(.*)$/u.exec(kata) ?? [];
      if (!inti) return kata;
      if (i > 0 && KATA_TUGAS.has(inti.toLocaleLowerCase("id-ID"))) return depan + inti.toLocaleLowerCase("id-ID");
      // Singkatan atau kode: ada huruf kapital sesudah huruf pertama, atau angka.
      if (/\p{Lu}/u.test(inti.slice(1)) || /\d/.test(inti)) return kata;
      return depan + inti.split("-").map(kapitalAwal).join("-");
    })
    .join(" ");
}
