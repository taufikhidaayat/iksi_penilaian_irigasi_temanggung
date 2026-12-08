/**
 * Bentuk nilai per bangunan di sisi klien.
 *
 * Dipisah dari `panel-per-bangunan.tsx` supaya dialog salin nilai bisa
 * memakainya tanpa impor melingkar dengan panel yang memasangnya. Panel itu
 * tetap mengekspor ulang isinya, jadi pemakai lama tidak perlu diubah.
 */

/** Kunci sel nilai: satu indikator pada satu bangunan. */
export function kunciSel(asetId: number, kode: string): string {
  return `${asetId}:${kode}`;
}

export interface SelNilaiAset {
  nilai: number;
  /** true bila nilainya hasil salinan (pengisian massal), bukan diisi tangan. */
  massal: boolean;
}

export type PetaNilaiAset = Record<string, SelNilaiAset>;
