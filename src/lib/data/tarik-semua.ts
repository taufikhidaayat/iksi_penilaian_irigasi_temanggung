/** Ukuran halaman PostgREST. Batas `max-rows` Supabase juga 1000. */
export const PER_TARIKAN = 1000;

interface HasilHalaman<T, E> {
  data: T[] | null;
  error: E | null;
  count?: number | null;
}

/**
 * Menarik seluruh baris sebuah query, halaman demi halaman.
 *
 * `max-rows` PostgREST bernilai 1000 dan permintaan yang melebihinya dipenuhi
 * sebagian saja, tanpa galat. Menaikkan `limit` tidak menolong, jadi baris
 * yang lebih dari itu harus ditarik per halaman sampai habis.
 *
 * Halaman pertama sekaligus menanyakan jumlah barisnya (`hitung` bernilai
 * true: pasang `{ count: "exact" }` pada select), lalu sisa halamannya ditarik
 * BERSAMAAN, bukan satu per satu. Tiap permintaan ke Supabase makan 100-200 ms
 * pulang-pergi, jadi D.I. terberat dengan 5.197 nilai per bangunan dulu
 * menunggu enam permintaan berurutan; sekarang cukup dua gelombang.
 *
 * Kalau halaman terakhir ternyata penuh (ada baris yang masuk di sela
 * hitungan dan penarikan), penarikan dilanjutkan berurutan seperti cara lama
 * sampai ketemu halaman yang tidak penuh, supaya tidak ada baris yang hilang.
 *
 * Galat tidak dilempar. Baris yang sudah terkumpul sebelum galat dikembalikan
 * bersama galatnya, dan pemanggil yang memutuskan.
 */
export async function tarikSemua<T, E = unknown>(
  halaman: (dari: number, sampai: number, hitung: boolean) => PromiseLike<HasilHalaman<T, E>>,
): Promise<{ data: T[]; error: E | null }> {
  const pertama = await halaman(0, PER_TARIKAN - 1, true);
  if (pertama.error || !pertama.data) return { data: [], error: pertama.error ?? null };

  const hasil = [...pertama.data];
  if (pertama.data.length < PER_TARIKAN) return { data: hasil, error: null };

  let dari = PER_TARIKAN;
  let terakhirPenuh = true;

  const total = pertama.count ?? null;
  if (total !== null && total > PER_TARIKAN) {
    const antrean: PromiseLike<HasilHalaman<T, E>>[] = [];
    for (; dari < total; dari += PER_TARIKAN) {
      antrean.push(halaman(dari, dari + PER_TARIKAN - 1, false));
    }
    for (const h of await Promise.all(antrean)) {
      if (h.error || !h.data) return { data: hasil, error: h.error ?? null };
      hasil.push(...h.data);
      terakhirPenuh = h.data.length === PER_TARIKAN;
    }
  }

  // Jumlah baris tidak diketahui, atau halaman terakhir penuh: lanjut berurutan.
  while (terakhirPenuh) {
    const { data, error } = await halaman(dari, dari + PER_TARIKAN - 1, false);
    if (error || !data) return { data: hasil, error: error ?? null };
    hasil.push(...data);
    terakhirPenuh = data.length === PER_TARIKAN;
    dari += PER_TARIKAN;
  }

  return { data: hasil, error: null };
}
