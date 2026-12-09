import type { BarisRekap, RekapPeriode } from "@/lib/data/rekap";
import { KOMPONEN_PRASARANA } from "@/lib/iksi/scoring";

/**
 * Baris "Total" rekapitulasi, terpisah dari `ambilRekap()` supaya tabel
 * Rekapitulasi di peramban bisa memakai rumus yang sama persis. Tabel itu
 * menghitung ulang Total untuk baris yang sedang tampil setelah dicari atau
 * disaring, jadi satu-satunya baris Total di bawahnya selalu sesuai dengan
 * baris di atasnya.
 */

/** Rata-rata yang mengabaikan nilai kosong, seperti AVERAGE di Excel. */
function rerata(nilai: (number | null)[]): number {
  const ada = nilai.filter((v): v is number => v !== null);
  return ada.length ? ada.reduce((a, b) => a + b, 0) / ada.length : 0;
}

function jumlah(nilai: (number | null)[]): number {
  return nilai.reduce<number>((a, b) => a + (b ?? 0), 0);
}

/** Baris Total mengikuti template: luas & areal dijumlahkan, nilai dirata-ratakan. */
export function hitungTotalRekap(baris: BarisRekap[]): RekapPeriode["total"] {
  const skor = {
    prasaranaFisik: rerata(baris.map((b) => b.skor.prasaranaFisik)),
    produktivitas: rerata(baris.map((b) => b.skor.produktivitas)),
    saranaPenunjang: rerata(baris.map((b) => b.skor.saranaPenunjang)),
    organisasi: rerata(baris.map((b) => b.skor.organisasi)),
    dokumentasi: rerata(baris.map((b) => b.skor.dokumentasi)),
    p3a: rerata(baris.map((b) => b.skor.p3a)),
  };

  return {
    luasBaku: jumlah(baris.map((b) => b.luasBaku)),
    areal: {
      bangunanUtama: jumlah(baris.map((b) => b.areal.bangunanUtama)),
      saluranPembawa: jumlah(baris.map((b) => b.areal.saluranPembawa)),
      bangunanSaluranPembawa: jumlah(baris.map((b) => b.areal.bangunanSaluranPembawa)),
      saluranPembuang: jumlah(baris.map((b) => b.areal.saluranPembuang)),
      jalanInspeksi: jumlah(baris.map((b) => b.areal.jalanInspeksi)),
      kantorPerumahanGudang: jumlah(baris.map((b) => b.areal.kantorPerumahanGudang)),
    },
    // Nilai, jadi dirata-ratakan seperti kolom skor lain, bukan dijumlahkan.
    prasarana: Object.fromEntries(
      KOMPONEN_PRASARANA.map((n) => [n.kode, rerata(baris.map((b) => b.prasarana[n.kode] ?? null))]),
    ),
    skor,
    // Template: S587 = SUM(M587:R587), yakni jumlah dari rata-rata tiap komponen.
    total: Object.values(skor).reduce((a, b) => a + b, 0),
  };
}
