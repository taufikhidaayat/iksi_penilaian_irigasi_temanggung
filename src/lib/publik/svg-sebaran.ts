import type { KelompokTitik, TitikSebaran } from "@/lib/data/beranda";

/**
 * Gambar peta sebaran bangunan irigasi sebagai SVG.
 *
 * Disajikan sebagai berkas terpisah (`/sebaran.svg`), bukan disisipkan
 * ke HTML: lima ribuan titik akan terkirim dua kali bila disisipkan (sekali di
 * HTML, sekali lagi di muatan RSC), sedangkan berkas terpisah cukup diunduh
 * sekali, disimpan peramban, dan baru dimuat saat bagian petanya terlihat.
 *
 * Warna kelompok sudah diuji dengan validator palet visualisasi data terhadap
 * latar jt-malam (#0a1f5c), mode semua pasangan karena di peta titik warna
 * mana pun bisa bersebelahan: pita kecerahan, kroma, beda warna buta warna
 * terburuk 9,4 (target 8 ke atas), beda warna normal 20,9 (batas 15), dan
 * kontras 3 : 1 terhadap latar semuanya lolos. Palet biru dan kuning khas
 * jagaTeman sendiri gagal di uji kecerahan, karena terlalu terang untuk latar
 * gelap.
 */

export const LATAR_PETA = "#0a1f5c";

/** Urutan slot warna, sekaligus urutan keterangan peta. */
export const KELOMPOK_PETA: { kunci: KelompokTitik; label: string; warna: string; isi: string }[] = [
  { kunci: "sadap", label: "Sadap & bagi", warna: "#3987e5", isi: "Bangunan sadap dan bagi" },
  { kunci: "bendung", label: "Bendung", warna: "#d95926", isi: "Bendung" },
  {
    kunci: "pelengkap",
    label: "Bangunan pelengkap",
    warna: "#199e70",
    isi: "Pelimpah, terjunan, talang, dan gorong-gorong",
  },
];

/** Urutan gambar: bendung paling atas karena paling sedikit dan paling penting. */
const URUTAN_GAMBAR: KelompokTitik[] = ["sadap", "pelengkap", "bendung"];

/**
 * Diameter titik dalam satuan viewBox (lebar 1000). Sengaja sama untuk semua
 * kelompok: dengan titik bendung yang lebih besar, 558 bendung tampak lebih
 * dominan daripada hampir 3.000 bangunan sadap, padahal luas warna di peta
 * mestinya sebanding dengan jumlahnya.
 */
const DIAMETER: Record<KelompokTitik, number> = { sadap: 8, pelengkap: 8, bendung: 8 };
/** Cincin warna latar di sekeliling titik, pemisah antar-titik yang bertumpuk. */
const CINCIN = 3;

const LEBAR = 1000;
const TEPI = 44;
/** Kilometer per derajat, cukup teliti untuk batang skala di lintang Temanggung. */
const KM_PER_DERAJAT = 111;

/**
 * Proyeksi ekuirektangular dari kotak batas titik ke viewBox selebar 1000.
 * Bujur dipersempit cos(lintang tengah) supaya bentuk wilayahnya tidak melebar.
 */
function proyeksi(titik: TitikSebaran[]) {
  let bujurMin = Infinity;
  let bujurMaks = -Infinity;
  let lintangMin = Infinity;
  let lintangMaks = -Infinity;
  for (const t of titik) {
    bujurMin = Math.min(bujurMin, t.bujur);
    bujurMaks = Math.max(bujurMaks, t.bujur);
    lintangMin = Math.min(lintangMin, t.lintang);
    lintangMaks = Math.max(lintangMaks, t.lintang);
  }
  const kx = Math.cos((((lintangMin + lintangMaks) / 2) * Math.PI) / 180);
  const skala = (LEBAR - TEPI * 2) / ((bujurMaks - bujurMin) * kx);
  return {
    bujurMin,
    bujurMaks,
    lintangMin,
    lintangMaks,
    skala,
    tinggi: Math.round((lintangMaks - lintangMin) * skala + TEPI * 2),
    x: (bujur: number) => TEPI + (bujur - bujurMin) * kx * skala,
    y: (lintang: number) => TEPI + (lintangMaks - lintang) * skala,
  };
}

/** Ukuran viewBox SVG, supaya halaman bisa memesan tempat sebelum gambarnya dimuat. */
export function ukuranSvgSebaran(titik: TitikSebaran[]): { lebar: number; tinggi: number } {
  return { lebar: LEBAR, tinggi: titik.length === 0 ? 800 : proyeksi(titik).tinggi };
}

export function buatSvgSebaran(titik: TitikSebaran[]): string {
  if (titik.length === 0) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LEBAR} 800"></svg>`;
  }

  const { bujurMin, bujurMaks, lintangMin, lintangMaks, skala, tinggi: TINGGI, x, y } = proyeksi(titik);

  // Satu jalur per kelompok: "M x y h0" dengan ujung bulat menggambar satu
  // titik. Titik yang jatuh di koordinat bulat yang sama cukup digambar sekali.
  const jalur: Record<KelompokTitik, string> = { sadap: "", bendung: "", pelengkap: "" };
  const sudah: Record<KelompokTitik, Set<number>> = { sadap: new Set(), bendung: new Set(), pelengkap: new Set() };
  const urut = [...titik].sort((a, b) => b.lintang - a.lintang || a.bujur - b.bujur);
  for (const t of urut) {
    const px = Math.round(x(t.bujur));
    const py = Math.round(y(t.lintang));
    const kunci = py * 10000 + px;
    if (sudah[t.kelompok].has(kunci)) continue;
    sudah[t.kelompok].add(kunci);
    jalur[t.kelompok] += `M${px} ${py}h0`;
  }

  // Garis lintang/bujur tiap 0,05 derajat sebagai tekstur peta.
  const grid: string[] = [];
  const langkah = 0.05;
  for (let b = Math.ceil(bujurMin / langkah) * langkah; b <= bujurMaks; b += langkah) {
    const gx = x(b).toFixed(1);
    grid.push(`M${gx} 0V${TINGGI}`);
  }
  for (let l = Math.ceil(lintangMin / langkah) * langkah; l <= lintangMaks; l += langkah) {
    const gy = y(l).toFixed(1);
    grid.push(`M0 ${gy}H${LEBAR}`);
  }

  // Batang skala 10 km dan penunjuk utara di pojok kiri bawah.
  const panjang10km = (10 / KM_PER_DERAJAT) * skala;
  const sx = TEPI;
  const sy = TINGGI - 22;

  const warna = Object.fromEntries(KELOMPOK_PETA.map((k) => [k.kunci, k.warna])) as Record<KelompokTitik, string>;
  const lapisan = URUTAN_GAMBAR.map(
    (k) =>
      `<use href="#k-${k}" stroke="${LATAR_PETA}" stroke-width="${DIAMETER[k] + CINCIN}"/>` +
      `<use href="#k-${k}" stroke="${warna[k]}" stroke-width="${DIAMETER[k]}"/>`,
  ).join("");

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LEBAR} ${TINGGI}" role="img">` +
    `<title>Sebaran bangunan irigasi Kabupaten Temanggung</title>` +
    `<defs>${URUTAN_GAMBAR.map((k) => `<path id="k-${k}" d="${jalur[k]}"/>`).join("")}</defs>` +
    `<path d="${grid.join("")}" stroke="#ffffff" stroke-opacity="0.07" stroke-width="1" fill="none"/>` +
    `<g fill="none" stroke-linecap="round">${lapisan}</g>` +
    `<g font-family="Arial, Helvetica, sans-serif" fill="#ffffff" fill-opacity="0.75" font-size="15">` +
    `<path d="M${sx} ${sy}h${panjang10km.toFixed(1)}" stroke="#ffffff" stroke-opacity="0.75" stroke-width="3"/>` +
    `<path d="M${sx} ${sy - 7}v14M${(sx + panjang10km).toFixed(1)} ${sy - 7}v14" stroke="#ffffff" stroke-opacity="0.75" stroke-width="2"/>` +
    `<text x="${sx}" y="${sy - 14}">10 km</text>` +
    `<path d="M${LEBAR - TEPI} ${TEPI + 6}l-9 24h18z" fill-opacity="0.85"/>` +
    `<text x="${LEBAR - TEPI}" y="${TEPI + 50}" text-anchor="middle" font-weight="bold">U</text>` +
    `</g></svg>`
  );
}
