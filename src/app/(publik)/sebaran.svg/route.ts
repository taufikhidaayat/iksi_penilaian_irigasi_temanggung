import { ambilTitikSebaran } from "@/lib/data/beranda";
import { buatSvgSebaran } from "@/lib/publik/svg-sebaran";

/**
 * Peta sebaran bangunan irigasi untuk beranda (`/sebaran.svg`).
 *
 * Dibuat ulang paling sering sekali per jam. Bila database gagal dijangkau,
 * yang tersaji SVG kosong, bukan galat, supaya beranda tetap utuh.
 */
export const revalidate = 3600;

export async function GET() {
  const titik = await ambilTitikSebaran();
  return new Response(buatSvgSebaran(titik ?? []), {
    headers: { "Content-Type": "image/svg+xml; charset=utf-8" },
  });
}
