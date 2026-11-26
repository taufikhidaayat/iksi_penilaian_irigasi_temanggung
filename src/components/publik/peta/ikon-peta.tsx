import type { Map as PetaMaplibre } from "maplibre-gl";

import { type KelompokWarna, type KunciTitik, LAPISAN_BANGUNAN, WARNA_KELOMPOK } from "@/lib/publik/lapisan-peta";

import type { Tema } from "./jenis-peta";

/**
 * Glif tiap jenis bangunan (kanvas 24 x 24, garis putih). Dipakai di penanda
 * peta saat diperbesar dan di daftar lapisan, supaya jenis bangunan tidak
 * hanya dibedakan lewat warna.
 */
export const GLIF: Record<KunciTitik, string> = {
  bendung: "M3.5 16.5c3 0 3.6-6.5 8.5-6.5s5.5 6.5 8.5 6.5M3.5 20.2h17",
  sadap: "M6.5 20V6.5h11V20M9.5 11h5v5.5h-5zM12 3.5v3",
  ukur: "M9 3.5h6v17H9zM9 7.5h3M9 11.5h4.2M9 15.5h3",
  talang: "M3 8h18v4.5H3zM7 12.5v8M17 12.5v8",
  terjunan: "M3.5 6h5v5.5h5V17h7",
  "gorong-gorong": "M4.5 19v-5a7.5 7.5 0 0 1 15 0v5M2.5 19.5h19",
  pelimpah: "M3 7.5h9a5.5 5.5 0 0 1 5.5 5.5v7M14.3 17.6l3.2 3.2 3.2-3.2",
};

const kelompokDari = (kunci: KunciTitik): KelompokWarna =>
  LAPISAN_BANGUNAN.find((l) => l.kunci === kunci)?.kelompok ?? "pelengkap";

export const warnaTitik = (kunci: KunciTitik, tema: Tema) => WARNA_KELOMPOK[kelompokDari(kunci)][tema];

/**
 * Penanda bulat: cincin gelap tipis di luar, cincin putih, isi warna kelompok,
 * glif putih. Cincin ganda menjaga penanda tetap terbaca di peta terang
 * maupun citra satelit (warna titiknya sendiri di bawah 3 : 1 terhadap
 * kedua latar).
 */
function svgPenanda(kunci: KunciTitik, tema: Tema) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">` +
    `<circle cx="20" cy="20" r="19.2" fill="#0c1a3d" fill-opacity="0.55"/>` +
    `<circle cx="20" cy="20" r="17.4" fill="#ffffff"/>` +
    `<circle cx="20" cy="20" r="14.8" fill="${warnaTitik(kunci, tema)}"/>` +
    `<g transform="translate(9.5 9.5) scale(0.875)" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${GLIF[kunci]}"/></g>` +
    `</svg>`
  );
}

/** Daftarkan penanda semua jenis, untuk tema terang dan gelap, sebagai gambar peta. */
export async function muatIkonPeta(peta: PetaMaplibre) {
  const tugas: Promise<void>[] = [];
  for (const { kunci } of LAPISAN_BANGUNAN) {
    for (const tema of ["terang", "gelap"] as const) {
      const id = `ikon-${kunci}-${tema}`;
      if (peta.hasImage(id)) continue;
      const img = new Image(40, 40);
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgPenanda(kunci as KunciTitik, tema))}`;
      tugas.push(
        img.decode().then(() => {
          if (!peta.hasImage(id)) peta.addImage(id, img, { pixelRatio: 2 });
        }),
      );
    }
  }
  await Promise.all(tugas);
}

/** Penanda yang sama, sebagai SVG React untuk daftar lapisan dan kartu rincian. */
export function PenandaTitik({ kunci, className }: { kunci: KunciTitik; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <circle cx="20" cy="20" r="19.2" fill="#0c1a3d" fillOpacity="0.35" />
      <circle cx="20" cy="20" r="17.4" fill="#ffffff" />
      <circle cx="20" cy="20" r="14.8" fill={warnaTitik(kunci, "terang")} />
      <g
        transform="translate(9.5 9.5) scale(0.875)"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={GLIF[kunci]} />
      </g>
    </svg>
  );
}

/** Contoh garis/area untuk lapisan jaringan dan daerah irigasi. */
export function ContohLapisan({ kunci, className }: { kunci: "saluran" | "jembatan" | "pengaman" | "daerah-irigasi"; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      {kunci === "saluran" && (
        <>
          <path d="M5 27c8-12 18 4 30-10" fill="none" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" />
          <path d="M5 27c8-12 18 4 30-10" fill="none" stroke="#1e50e6" strokeWidth="4" strokeLinecap="round" />
        </>
      )}
      {kunci === "jembatan" && (
        <>
          <path d="M7 30 33 10" stroke="#ffffff" strokeWidth="9" strokeLinecap="round" />
          <path d="M7 30 33 10" stroke="#0a1f5c" strokeWidth="5" strokeLinecap="round" />
        </>
      )}
      {kunci === "pengaman" && (
        <path d="M5 27c8-12 18 4 30-10" fill="none" stroke="#6250d6" strokeWidth="4.5" strokeLinecap="round" strokeDasharray="6 5" />
      )}
      {kunci === "daerah-irigasi" && (
        <path
          d="M8 12 20 6l13 7-3 16-14 5-9-9z"
          fill="#22b573"
          fillOpacity="0.22"
          stroke="#12915a"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
