import { cn } from "@/lib/utils";

/**
 * Ornamen budaya Temanggung untuk latar bagian berwarna gelap (Galeri di
 * beranda dan kepala halaman /galeri, /iksi): kuda lumping (jaran kepang) dan
 * keris. Permintaan user 28 November 2026: vektor budaya di belakang isi,
 * samar tetapi tetap terlihat.
 *
 * Keris bergaya garis (stroke, tanpa isi), kuda lumping berupa masker gambar;
 * keduanya berwarna `currentColor`, jadi warna dan kesamarannya diatur pemakai
 * lewat kelas teks, mis. `text-white/[0.07]`. Keduanya hiasan murni:
 * aria-hidden dan tidak menangkap klik.
 *
 * Komponen server: jalurnya dihitung sekali di server. Jangan dijadikan
 * komponen klien (alasan yang sama dengan OmbakAir: hasil Math.sin bisa
 * berbeda di digit terakhir antar mesin JavaScript dan memicu ketidakcocokan
 * hidrasi).
 */

type Titik = readonly [number, number];

const r1 = (n: number) => Math.round(n * 10) / 10;
const landai = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/** Kurva mulus yang melewati semua titik (Catmull-Rom diubah ke Bezier kubik). */
function kurva(titik: readonly Titik[], tutup = false): string {
  const n = titik.length;
  const ambil = (i: number) => (tutup ? titik[(i + n) % n] : titik[Math.min(Math.max(i, 0), n - 1)]);
  let d = `M${r1(titik[0][0])} ${r1(titik[0][1])}`;
  for (let i = 0; i < (tutup ? n : n - 1); i++) {
    const [p0, p1, p2, p3] = [ambil(i - 1), ambil(i), ambil(i + 1), ambil(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return tutup ? `${d} Z` : d;
}

/* ------------------------------------------------------------------ */
/* Kuda lumping                                                        */
/* ------------------------------------------------------------------ */

/**
 * Kuda lumping (jaran kepang) menghadap kiri: desain buatan user (29 November
 * 2026) bergaya kertas potong, dengan surai berkibar, badan anyaman berhias
 * deret segitiga, dan ekor berumbai. Menggantikan versi garis buatan sendiri.
 *
 * Bentuknya masker gambar (public/img/jagateman/ornamen/kuda-lumping.webp,
 * dibuat `npm run ornamen:kuda`) dengan tiga tingkat: isi siluet samar, helai
 * surai dan ekor sedang, garis hias penuh. Elemennya diisi `currentColor`
 * (bg-current), jadi warna dan kesamarannya diatur pemakai lewat kelas teks,
 * sama seperti keris. Rasio sisinya mengikuti berkas masker (UKURAN_KUDA).
 */
const UKURAN_KUDA = { lebar: 1000, tinggi: 675 };
const MASKER_KUDA = "url(/img/jagateman/ornamen/kuda-lumping.webp) center / contain no-repeat";

export function OrnamenKudaLumping({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none select-none bg-current", className)}
      style={{ aspectRatio: `${UKURAN_KUDA.lebar} / ${UKURAN_KUDA.tinggi}`, mask: MASKER_KUDA, WebkitMask: MASKER_KUDA }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Keris                                                               */
/* ------------------------------------------------------------------ */

/**
 * Bilah keris luk tujuh (viewBox 240 x 1000, tegak, ujung di bawah). Garis
 * tengahnya gelombang sinus yang mengecil ke ujung; lebarnya menyusut ke ujung
 * yang runcing. `ada-ada` = garis tulang di tengah bilah.
 */
function bilahKeris({ luk = 7, pangkal = 334, ujung = 975, tengah = 120, lebar = 40, amplitudo = 17, n = 44 } = {}) {
  const pusat = (t: number) => tengah + amplitudo * (1 - 0.5 * t) * Math.sin(Math.PI * luk * t);
  const separuh = (t: number) => lebar * Math.pow(1 - t, 0.82) + 7 * (1 - landai(0, 0.16, t));
  const y = (t: number) => pangkal + (ujung - pangkal) * t;
  const kiri: Titik[] = [];
  const kanan: Titik[] = [];
  const tulang: Titik[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    kiri.push([pusat(t) - separuh(t), y(t)]);
    kanan.push([pusat(t) + separuh(t), y(t)]);
    if (i > 0 && t <= 0.86) tulang.push([pusat(t), y(t)]);
  }
  return { garis: `${kurva([...kiri, ...kanan.reverse().slice(1)])} Z`, adaAda: kurva(tulang) };
}

const KERIS = {
  ...bilahKeris(),
  /** Kembang kacang (ikal di pangkal depan) dan greneng (gerigi di pangkal belakang). */
  ricikan: "M80 350 C64 346 58 362 70 368 C78 372 84 364 78 358 M162 342 l8 6 l-6 6 l8 6 l-6 6 l8 6",
  ganja:
    "M44 318 C52 312 62 310 72 314 C90 308 120 306 176 306 C190 306 196 314 194 322 " +
    "C192 330 184 334 174 334 L76 334 C64 334 58 330 56 324 C52 324 47 322 44 318 Z",
  mendak: "M98 306 C98 290 108 280 120 278 C132 280 142 290 142 306",
  /** Gagang (ukiran) yang menunduk ke depan, dengan ukiran pita dan ikal. */
  ukiran:
    "M102 278 C98 250 96 224 98 198 C100 172 104 152 100 132 C96 116 84 110 78 98 C74 86 82 74 96 70 " +
    "C114 64 132 70 140 86 C148 102 146 124 144 146 C142 170 148 196 148 222 C148 246 144 262 140 278 " +
    "M99 256 C112 262 130 262 144 256 M98 236 C112 242 132 242 147 236 " +
    "M100 90 C110 84 122 90 122 102 C122 114 108 116 106 106",
};

export function OrnamenKeris({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 240 1000"
      fill="none"
      stroke="currentColor"
      strokeWidth={6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("pointer-events-none select-none", className)}
    >
      <path d={KERIS.garis} />
      <path d={KERIS.adaAda} />
      <path d={KERIS.ricikan} />
      <path d={KERIS.ganja} />
      <path d={KERIS.mendak} />
      <path d={KERIS.ukiran} />
    </svg>
  );
}
