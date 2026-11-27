import { cn } from "@/lib/utils";

/**
 * Ornamen budaya Temanggung untuk latar bagian berwarna gelap (Galeri di
 * beranda dan kepala halaman /galeri): kuda lumping (jaran kepang) dan keris.
 * Permintaan user 28 November 2026: vektor budaya di belakang isi, samar
 * tetapi tetap terlihat.
 *
 * Gaya garis (stroke, tanpa isi) berwarna `currentColor`, jadi warna dan
 * kesamarannya diatur pemakai lewat kelas teks, mis. `text-white/[0.07]`.
 * Keduanya hiasan murni: aria-hidden dan tidak menangkap klik.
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
 * Garis luar kuda lumping menghadap kiri (viewBox 1000 x 720), searah jarum
 * jam dari moncong: batang hidung dan dahi, puncak leher sampai gumba,
 * punggung dan pantat, perut dan dada, leher bawah, lalu pipi, rahang, dan
 * dagu. Badannya pipih memanjang seperti anyaman bambu jaran kepang.
 */
const GARIS_KUDA: readonly Titik[] = [
  [104, 238], [110, 216], [124, 198], [150, 168], [184, 136], [216, 114], [244, 102], [268, 102],
  [306, 112], [350, 140], [390, 188], [418, 244], [446, 294],
  [520, 312], [620, 318], [730, 304], [826, 280], [862, 290], [876, 320], [858, 354],
  [800, 382], [690, 402], [560, 410], [440, 402], [394, 380],
  [358, 330], [328, 280], [302, 244], [282, 232],
  [256, 248], [224, 260], [186, 264], [144, 266], [120, 260], [107, 250],
];

const KUDA = {
  garis: kurva(GARIS_KUDA, true),
  telinga: "M240 104 C236 78 242 56 254 36 C266 56 272 80 270 102 M251 94 C250 78 252 64 255 54",
  jambul: "M246 102 C232 88 210 88 194 102 M238 108 C224 102 208 108 200 122",
  /** Surai yang berkibar ke belakang. */
  surai: [
    "M290 104 C340 40 430 32 480 90",
    "M276 102 C312 58 378 54 420 96",
    "M306 112 C350 78 418 86 456 136",
    "M346 136 C392 112 452 128 484 178",
    "M382 176 C426 160 478 182 504 228",
    "M406 222 C446 212 490 236 512 278",
  ],
  wajah: "M132 214 C120 208 114 226 128 232 M108 250 C124 252 140 250 154 244",
  mata: "M196 158 C204 145 222 142 234 150 C226 162 208 166 196 158 Z",
  /** Kekang, tali kendali, dan kalung berklinting. */
  kekang:
    "M154 244 C180 206 214 150 248 106 M142 180 C158 204 166 236 166 262 " +
    "M156 246 C206 330 330 352 444 300 M420 258 C398 290 364 306 330 298",
  bulatan: [
    [196, 186, 10],
    [410, 272, 9],
    [388, 292, 9],
    [362, 302, 9],
  ] as const,
  /** Rumbai yang menggantung di bawah leher. */
  rumbai: [
    "M302 268 L298 300 C284 318 286 342 298 352 C310 342 312 318 298 300",
    "M326 302 L324 338 C310 356 312 380 324 390 C336 380 338 356 324 338",
    "M352 338 L350 372 C336 390 338 414 350 424 C362 414 364 390 350 372",
  ],
  /** Bingkai dan deret wajik, hiasan cat di badan anyaman. */
  bingkai: "M452 322 C560 338 700 330 818 300 C840 296 850 312 846 330 C842 346 830 352 812 358 C700 386 560 394 446 382",
  wajik: Array.from({ length: 9 }, (_, i) => {
    const x = 500 + i * 38;
    const y = 352 - i * 2.2;
    return `M${x} ${r1(y - 16)} L${x + 13} ${r1(y)} L${x} ${r1(y + 16)} L${x - 13} ${r1(y)} Z`;
  }).join(" "),
  ekor:
    "M858 286 C866 296 868 314 862 330 M868 296 C912 282 952 302 970 344 M870 306 C916 310 946 346 950 396 " +
    "M868 318 C906 338 922 380 912 428 M860 330 C886 358 890 400 872 444",
};

export function OrnamenKudaLumping({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 1000 720"
      fill="none"
      stroke="currentColor"
      strokeWidth={7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("pointer-events-none select-none", className)}
    >
      <path d={KUDA.garis} />
      <path d={KUDA.telinga} />
      <path d={KUDA.jambul} />
      {KUDA.surai.map((d) => (
        <path key={d} d={d} />
      ))}
      <path d={KUDA.wajah} />
      <path d={KUDA.mata} fill="currentColor" />
      <path d={KUDA.kekang} />
      {KUDA.bulatan.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
      ))}
      {KUDA.rumbai.map((d) => (
        <path key={d} d={d} />
      ))}
      <path d={KUDA.bingkai} />
      <path d={KUDA.wajik} />
      <path d={KUDA.ekor} />
    </svg>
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
