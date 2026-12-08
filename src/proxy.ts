import type { NextRequest } from "next/server";

import { perbaruiSesi } from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  return perbaruiSesi(request);
}

export const config = {
  matcher: [
    // Semua rute kecuali aset statis, berkas gambar, data peta publik
    // (public/data/: ubin vektor .pbf dan rincian-*.json untuk peta, cari.json
    // untuk kotak cari navbar, dibaca tanpa login; tidak ada rute aplikasi
    // bernama /data), dan halaman publik jagaTeman.
    //
    // Halaman publik (beranda `/`, /peta, /galeri, /iksi) dilewati sejak
    // 1 Desember 2026: proxy Next 16 berjalan di runtime Node, jadi di Vercel
    // tiap kunjungan dan tiap perpindahan halaman memanggil satu fungsi server
    // dulu sebelum halaman statisnya dikirim dari CDN. Halaman itu tidak
    // membaca sesi sama sekali. Beranda dicocokkan persis (`$`, dan `index`
    // karena Next memperlakukan `/` sebagai `/index`); /peta, /galeri, /iksi
    // dicocokkan beserta subrutenya, bukan sebagai awalan kata. Akhiran `.`
    // ikut dilewati: muatan RSC navigasi klien bisa berbentuk /peta.rsc atau
    // /peta.segments/....segment.rsc (lihat regex hasil kompilasi di
    // .next/server/functions-config-manifest.json).
    // `\\.` sengaja ganda: dalam string TS itu menghasilkan `\.` di regex,
    // yakni titik literal. Satu backslash saja akan tereskap jadi `.` (karakter apa pun).
    //
    // /api/kunjungan (pencatat statistik pengunjung, 8 Desember 2026) juga
    // dilewati, dicocokkan persis: pemanggilnya pengunjung yang tidak pernah
    // masuk, jadi proxy hanya akan mengalihkannya ke /masuk.
    "/((?!_next/static|_next/image|data/|api/kunjungan$|favicon\\.ico|$|index(?:$|\\.)|peta(?:/|$|\\.)|galeri(?:/|$|\\.)|iksi(?:/|$|\\.)|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|geojson|pbf)$).*)",
  ],
};
