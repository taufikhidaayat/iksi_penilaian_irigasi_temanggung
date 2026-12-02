/**
 * Membuang latar putih polos dari ilustrasi RGB tanpa alfa (gambar tokoh
 * buatan user, 2 Desember 2026). Dipakai scripts/gambar-masuk.mjs dan
 * scripts/ilustrasi-iksi.mjs.
 *
 * Isi banjir (flood fill) dari keempat tepi gambar ke piksel yang hampir
 * putih, jadi kemeja dan kertas putih di dalam garis tepi tokoh tidak ikut
 * bolong karena banjirnya tertahan garis gelap itu. Piksel peralihan selebar
 * `pita` px di sisi latar diberi alfa sebanding keputihannya, dan warnanya
 * dikembalikan seolah tanpa campuran putih, supaya tidak ada pinggiran
 * keputihan di atas latar berwarna.
 */
import sharp from "sharp";

/**
 * @param {string} sumber berkas gambar
 * @param {{ ambang?: number, pita?: number, kanalDepan?: number }} [atur]
 *   ambang: kanal terkecil >= ambang dianggap putih latar;
 *   pita: lebar pita peralihan (px);
 *   kanalDepan: kanal terkecil warna depan di tepi (garis tepi tokoh hampir hitam).
 * @returns {Promise<import("sharp").Sharp>} gambar RGBA yang sudah dipotong rapat
 */
export async function buangLatarPutih(sumber, { ambang = 242, pita = 2, kanalDepan = 25 } = {}) {
  const { data, info } = await sharp(sumber).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: L, height: T } = info;
  const N = L * T;

  const kanalMin = new Uint8Array(N);
  for (let i = 0; i < N; i++) kanalMin[i] = Math.min(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);

  const latar = new Uint8Array(N);
  const antrean = new Int32Array(N);
  let kepala = 0;
  let ekor = 0;
  const coba = (i) => {
    if (!latar[i] && kanalMin[i] >= ambang) {
      latar[i] = 1;
      antrean[ekor++] = i;
    }
  };
  for (let x = 0; x < L; x++) {
    coba(x);
    coba((T - 1) * L + x);
  }
  for (let y = 0; y < T; y++) {
    coba(y * L);
    coba(y * L + L - 1);
  }
  while (kepala < ekor) {
    const i = antrean[kepala++];
    const x = i % L;
    if (x > 0) coba(i - 1);
    if (x < L - 1) coba(i + 1);
    if (i >= L) coba(i - L);
    if (i < N - L) coba(i + L);
  }

  const keluar = Buffer.alloc(N * 4);
  for (let y = 0; y < T; y++) {
    for (let x = 0; x < L; x++) {
      const i = y * L + x;
      let r = data[i * 3];
      let g = data[i * 3 + 1];
      let b = data[i * 3 + 2];
      let a = 255;

      if (latar[i]) {
        a = 0;
      } else {
        let dekat = false;
        for (let dy = -pita; dy <= pita && !dekat; dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= T) continue;
          for (let dx = -pita; dx <= pita; dx++) {
            const xx = x + dx;
            if (xx >= 0 && xx < L && latar[yy * L + xx]) {
              dekat = true;
              break;
            }
          }
        }
        if (dekat) {
          const alfa = Math.min(1, Math.max(0, (255 - kanalMin[i]) / (255 - kanalDepan)));
          if (alfa < 0.02) {
            a = 0;
          } else {
            const murni = (c) => Math.min(255, Math.max(0, Math.round((c - (1 - alfa) * 255) / alfa)));
            r = murni(r);
            g = murni(g);
            b = murni(b);
            a = Math.round(alfa * 255);
          }
        }
      }
      keluar[i * 4] = r;
      keluar[i * 4 + 1] = g;
      keluar[i * 4 + 2] = b;
      keluar[i * 4 + 3] = a;
    }
  }

  // Dibuat ulang dari buffer supaya trim bekerja pada hasil akhir, bukan sumber.
  const terpotong = await sharp(keluar, { raw: { width: L, height: T, channels: 4 } })
    .trim({ threshold: 1 })
    .png()
    .toBuffer();
  return sharp(terpotong);
}
