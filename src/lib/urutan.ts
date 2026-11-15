/**
 * Urutan tabel yang disimpan di URL sebagai `?urut=kolom` (naik) atau
 * `?urut=-kolom` (turun).
 */

export interface Urutan<K extends string> {
  kolom: K;
  naik: boolean;
}

/**
 * Membaca `?urut=` dengan daftar kolom yang diizinkan.
 *
 * Kolom di luar daftar jatuh ke urutan bawaan, bukan diteruskan ke
 * database: nama kolom dari URL tidak boleh langsung jadi bagian query.
 */
export function bacaUrutan<K extends string>(
  nilai: string | undefined,
  izin: readonly K[],
  bawaan: Urutan<K>,
): Urutan<K> {
  if (!nilai) return bawaan;
  const turun = nilai.startsWith("-");
  const kolom = (turun ? nilai.slice(1) : nilai) as K;
  return izin.includes(kolom) ? { kolom, naik: !turun } : bawaan;
}

export function tulisUrutan<K extends string>({ kolom, naik }: Urutan<K>): string {
  return naik ? kolom : `-${kolom}`;
}

/**
 * Urutan berikutnya saat judul kolom diklik: kolom yang sama dibalik arahnya,
 * kolom lain dimulai dari arah bawaannya. Kolom angka dimulai dari yang
 * terbesar, karena itulah yang biasanya dicari ("D.I. mana yang paling luas").
 */
export function urutanBerikut<K extends string>(
  kini: Urutan<K>,
  kolom: K,
  mulaiTurun = false,
): Urutan<K> {
  if (kini.kolom === kolom) return { kolom, naik: !kini.naik };
  return { kolom, naik: !mulaiTurun };
}
