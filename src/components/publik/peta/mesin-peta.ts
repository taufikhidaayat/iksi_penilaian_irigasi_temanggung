import type {
  ExpressionSpecification,
  FilterSpecification,
  Map as PetaMaplibre,
  StyleSpecification,
  VectorSourceSpecification,
} from "maplibre-gl";

import { INFO_DATA, infoLapisan, KUNCI_TITIK, type KunciLapisan, WARNA_KELOMPOK } from "@/lib/publik/lapisan-peta";

import type { Dasar, Tema } from "./jenis-peta";

/*
 * Mesin peta bersama untuk PetaInteraktif (halaman /peta dan bagian peta di
 * beranda): gaya peta dasar, sumber dan lapisan data, serta penerapan pilihan
 * lapisan dan peta dasar.
 *
 * Peta dasar gratis tanpa kunci API:
 *   - peta jalan: gaya "Liberty" OpenFreeMap (ubin vektor OpenStreetMap);
 *   - citra satelit: ubin World Imagery Esri (wajib mencantumkan atribusi).
 * Citra satelit disisipkan ke gaya yang sama sebagai lapisan raster yang
 * disembunyikan, di bawah label jalan dan nama tempat, sehingga berganti
 * peta dasar cukup menyalakan/mematikan satu lapisan (data tidak dimuat ulang).
 */
const GAYA_DASAR = "https://tiles.openfreemap.org/styles/liberty";
const UBIN_SATELIT = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const ATRIBUSI_SATELIT = 'Citra &copy; <a href="https://www.esri.com/" target="_blank" rel="noopener">Esri</a>, Maxar, Earthstar Geographics';
export const ATRIBUSI_DATA = "Data irigasi &copy; Bidang SDA DPUPR Kab. Temanggung";
/**
 * Zoom terdalam ubin citra satelit yang diminta. Di sebagian besar pedesaan
 * Temanggung, Esri belum punya citra zoom 19 dan mengirim ubin abu-abu
 * "Map data not yet available" (user, 29 November 2026: "kalo kebesaran malah
 * not found"; 8 dari 12 titik bendung contoh kosong di zoom 19, 0 dari 60 di
 * zoom 18). Lewat zoom 18 peta cukup memperbesar ubin zoom 18.
 */
const ZOOM_MAKS_SATELIT = 18;

/**
 * Data irigasi digambar dari ubin vektor buatan `npm run peta:impor`
 * (public/data/peta/ubin/, lapisan daerah-irigasi, jaringan, bangunan),
 * bukan dari GeoJSON utuh. Sejak 1 Desember 2026: MapLibre 5 menyalin GeoJSON
 * besar dari dan ke utas utama, dan di HP kelas menengah itu membekukan
 * halaman sampai 1,7 detik. Ubin dibaca langsung oleh worker MapLibre.
 *
 * SUMBER_PILIHAN memakai ubin yang sama (diambil dari cache browser) khusus
 * untuk lapisan sorotan fitur terpilih: saringannya diganti tiap kali fitur
 * dipilih, dan penggantian saringan membuat MapLibre mengolah ulang semua
 * ubin sumbernya. Dengan sumber terpisah yang diolah ulang hanya lapisan
 * sorotan (satu fitur), bukan seluruh data. Selama tidak ada yang dipilih,
 * lapisan sorotan disembunyikan sehingga ubinnya tidak dimuat sama sekali.
 */
export const SUMBER = "irigasi";
const SUMBER_PILIHAN = "irigasi-pilihan";

function sumberUbin(): VectorSourceSpecification {
  return {
    type: "vector",
    // Alamat mutlak: worker MapLibre berjalan dari blob:, alamat relatif tidak terbaca di sana.
    tiles: [`${window.location.origin}/data/peta/ubin/{z}/{x}/{y}.pbf?v=${INFO_DATA.versi}`],
    minzoom: INFO_DATA.ubin.minzoom,
    maxzoom: INFO_DATA.ubin.maxzoom,
    // Ubin di luar batas data tidak pernah diminta.
    bounds: INFO_DATA.ubin.batas,
  };
}

/** Urutan prioritas saat klik mengenai beberapa fitur sekaligus. */
export const LAPISAN_KLIK = ["bangunan-ikon", "bangunan-titik", "jembatan", "pengaman", "saluran", "saluran-label", "di-isi"];

export const LOKAL = {
  "AttributionControl.ToggleAttribution": "Tampilkan atribusi",
  "AttributionControl.MapFeedback": "Masukan untuk peta",
  "CooperativeGesturesHandler.WindowsHelpText": "Tekan Ctrl sambil menggulir untuk memperbesar peta",
  "CooperativeGesturesHandler.MacHelpText": "Tekan ⌘ sambil menggulir untuk memperbesar peta",
  "CooperativeGesturesHandler.MobileHelpText": "Geser peta dengan dua jari",
  "FullscreenControl.Enter": "Layar penuh",
  "FullscreenControl.Exit": "Keluar dari layar penuh",
  "GeolocateControl.FindMyLocation": "Tunjukkan lokasi saya",
  "GeolocateControl.LocationNotAvailable": "Lokasi tidak tersedia",
  "NavigationControl.ZoomIn": "Perbesar",
  "NavigationControl.ZoomOut": "Perkecil",
  "NavigationControl.ResetBearing": "Kembalikan arah utara",
  "Map.Title": "Peta",
};

/* ------------------------------------------------------------------ */
/* Gaya peta                                                           */
/* ------------------------------------------------------------------ */

export async function muatGaya(): Promise<StyleSpecification> {
  const satelit = {
    type: "raster" as const,
    tiles: [UBIN_SATELIT],
    tileSize: 256,
    maxzoom: ZOOM_MAKS_SATELIT,
    attribution: ATRIBUSI_SATELIT,
  };
  try {
    const r = await fetch(GAYA_DASAR);
    if (!r.ok) throw new Error(String(r.status));
    // Gaya Liberty memakai rank, admin_level, dan ref_length sebagai angka,
    // padahal tidak semua fitur punya; MapLibre lalu memenuhi konsol dengan
    // peringatan. Nilai kosong dianggap 0: hasil penyaringannya sama (fitur
    // tanpa nilai memang tidak lolos saringan), tanpa peringatan.
    let teks = await r.text();
    for (const kolom of ["rank", "admin_level", "ref_length"]) {
      teks = teks.replaceAll(`["get","${kolom}"]`, `["coalesce",["get","${kolom}"],0]`);
    }
    const gaya = JSON.parse(teks) as StyleSpecification;
    // Gedung 3D (fill-extrusion, mulai zoom 14) dibuang dan gedung datar
    // dipakai di semua zoom. Kemiringan peta dimatikan, jadi dari atas gedung
    // 3D tampak sama saja dengan gedung datar, padahal tiap bingkainya perlu
    // satu lintasan gambar tambahan yang berat di HP.
    // Mulai zoom 14 gedung datar dibuat mirip atap gedung 3D dilihat dari atas:
    // sedikit lebih terang, tembus 0,8 seperti gedung 3D, dan tanpa garis tepi
    // (garis 1 px yang lebih gelap membuat gedung-gedung kecil tampak gelap).
    // Di bawah zoom 14 sama persis dengan gedung datar Liberty.
    gaya.layers = gaya.layers.filter((l) => l.type !== "fill-extrusion");
    const gedung = gaya.layers.find((l) => l.id === "building");
    if (gedung?.type === "fill") {
      delete gedung.maxzoom;
      gedung.paint = {
        ...gedung.paint,
        "fill-color": ["step", ["zoom"], "hsl(35,8%,85%)", 14, "hsl(35,10%,90%)"],
        "fill-opacity": ["step", ["zoom"], 1, 14, 0.8],
        "fill-outline-color": [
          "interpolate",
          ["linear"],
          ["zoom"],
          13,
          "hsla(35,6%,79%,0.32)",
          13.99,
          "hsla(35,6%,79%,1)",
          14,
          "hsla(35,6%,79%,0)",
        ],
      };
    }
    const i = gaya.layers.findIndex((l) => l.type === "symbol");
    gaya.sources = { ...gaya.sources, satelit };
    gaya.layers.splice(i < 0 ? gaya.layers.length : i, 0, {
      id: "satelit",
      type: "raster",
      source: "satelit",
      layout: { visibility: "none" },
    });
    return gaya;
  } catch {
    // OpenFreeMap tidak bisa dihubungi: tetap tampilkan data di atas citra satelit.
    return {
      version: 8,
      glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
      sources: { satelit },
      layers: [
        { id: "latar", type: "background", paint: { "background-color": "#eef2f9" } },
        { id: "satelit", type: "raster", source: "satelit" },
      ],
    };
  }
}

const warnaKelompok = (tema: Tema): ExpressionSpecification => [
  "match",
  ["get", "l"],
  "bendung",
  WARNA_KELOMPOK.bendung[tema],
  "sadap",
  WARNA_KELOMPOK.sadap[tema],
  WARNA_KELOMPOK.pelengkap[tema],
];

const jariTitik = (tambah = 0): ExpressionSpecification => [
  "interpolate",
  ["linear"],
  ["zoom"],
  9,
  2.4 + tambah,
  11,
  3.2 + tambah,
  13,
  4.6 + tambah,
  14,
  5.4 + tambah,
];

const lebarSaluran = (tambah = 0): ExpressionSpecification => [
  "interpolate",
  ["linear"],
  ["zoom"],
  10,
  ["+", ["match", ["get", "f"], "primer", 2.2, "sekunder", 1.5, "tersier", 1, 1.2], tambah * 0.6],
  16,
  ["+", ["match", ["get", "f"], "primer", 6, "sekunder", 4.2, "tersier", 2.8, 3.2], tambah],
];

/** Saringan lapisan sorotan saat tidak ada fitur terpilih (id fitur selalu >= 0). */
const TANPA_PILIHAN: FilterSpecification = ["==", ["id"], -1];

/**
 * Sumber dan lapisan data. Daerah irigasi dan jaringan diletakkan di bawah
 * label peta dasar (`sebelum`), titik bangunan di atas semuanya supaya
 * mudah diklik.
 */
export function pasangLapisan(peta: PetaMaplibre, sebelum?: string) {
  peta.addSource(SUMBER, sumberUbin());
  peta.addSource(SUMBER_PILIHAN, sumberUbin());
  const di = { source: SUMBER, "source-layer": "daerah-irigasi" };
  const jaringan = { source: SUMBER, "source-layer": "jaringan" };
  const bangunan = { source: SUMBER, "source-layer": "bangunan" };
  const sorotan = (lapis: string) => ({
    source: SUMBER_PILIHAN,
    "source-layer": lapis,
    filter: TANPA_PILIHAN,
    layout: { visibility: "none" as const },
  });

  peta.addLayer(
    {
      id: "di-isi",
      type: "fill",
      ...di,
      paint: { "fill-color": "#22b573", "fill-opacity": ["interpolate", ["linear"], ["zoom"], 9, 0.16, 15, 0.08] },
    },
    sebelum,
  );
  peta.addLayer(
    {
      id: "di-garis",
      type: "line",
      ...di,
      paint: { "line-color": "#12915a", "line-opacity": 0.8, "line-width": ["interpolate", ["linear"], ["zoom"], 9, 0.5, 14, 1.6] },
    },
    sebelum,
  );
  peta.addLayer(
    {
      id: "pilihan-area-isi",
      type: "fill",
      ...sorotan("daerah-irigasi"),
      paint: { "fill-color": "#ffb524", "fill-opacity": 0.16 },
    },
    sebelum,
  );
  const garis = { "line-cap": "round" as const, "line-join": "round" as const };
  const lapisanJaringan = (id: string, kunci: string) => ({ id, type: "line" as const, ...jaringan, filter: ["==", ["get", "l"], kunci] as FilterSpecification, layout: garis });
  peta.addLayer({ ...lapisanJaringan("saluran-tepi", "saluran"), paint: { "line-color": "#ffffff", "line-opacity": 0.85, "line-width": lebarSaluran(2) } }, sebelum);
  peta.addLayer({ ...lapisanJaringan("saluran", "saluran"), paint: { "line-color": "#1e50e6", "line-width": lebarSaluran() } }, sebelum);
  peta.addLayer(
    {
      ...lapisanJaringan("pengaman", "pengaman"),
      layout: { "line-join": "round" },
      paint: {
        "line-color": "#6250d6",
        "line-width": ["interpolate", ["linear"], ["zoom"], 11, 2.5, 16, 5],
        "line-dasharray": [1.4, 1],
      },
    },
    sebelum,
  );
  peta.addLayer(
    { ...lapisanJaringan("jembatan-tepi", "jembatan"), paint: { "line-color": "#ffffff", "line-width": ["interpolate", ["linear"], ["zoom"], 11, 6, 16, 12] } },
    sebelum,
  );
  peta.addLayer(
    { ...lapisanJaringan("jembatan", "jembatan"), paint: { "line-color": "#0a1f5c", "line-width": ["interpolate", ["linear"], ["zoom"], 11, 3, 16, 7] } },
    sebelum,
  );

  // Titik bangunan: cincin gelap tipis + titik bercincin putih (perkecil),
  // ikon berglif per jenis (diperbesar), lalu nama bangunan.
  peta.addLayer({
    id: "bangunan-bayang",
    type: "circle",
    ...bangunan,
    maxzoom: 14,
    paint: { "circle-color": "#0c1a3d", "circle-opacity": 0.5, "circle-radius": jariTitik(2.4) },
  });
  peta.addLayer({
    id: "bangunan-titik",
    type: "circle",
    ...bangunan,
    maxzoom: 14,
    paint: {
      "circle-color": warnaKelompok("terang"),
      "circle-radius": jariTitik(),
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 9, 1, 13, 1.6],
    },
  });
  peta.addLayer({
    id: "bangunan-ikon",
    type: "symbol",
    ...bangunan,
    minzoom: 14,
    layout: {
      "icon-image": ["concat", "ikon-", ["get", "l"], "-terang"],
      "icon-size": ["interpolate", ["linear"], ["zoom"], 14, 0.9, 18, 1.3],
      "icon-allow-overlap": true,
      "icon-ignore-placement": true,
    },
  });
  // Kode ruas saluran (Nama Bang, mis. "Sl.Sgr.02") satu kali di tengah tiap
  // ruas, miring biru seperti nama perairan, supaya ruas terbaca tanpa diklik.
  // Ruas yang terlalu pendek atau berkelok untuk tulisannya tidak berlabel
  // (median ruas 79 m: berlabel ±31% di zoom 15, 54% di 16, 74% di 17).
  // Diletakkan di bawah label D.I. dan bangunan, jadi keduanya didahulukan
  // saat tulisan bertabrakan.
  peta.addLayer({
    id: "saluran-label",
    type: "symbol",
    ...jaringan,
    filter: ["==", ["get", "l"], "saluran"],
    minzoom: 15,
    layout: {
      "symbol-placement": "line-center",
      "text-field": ["coalesce", ["get", "n"], ""],
      "text-font": ["Noto Sans Italic"],
      "text-size": 12,
      "text-letter-spacing": 0.02,
      "text-max-angle": 30,
      "text-offset": [0, -0.9],
      "text-padding": 2,
    },
    paint: { "text-color": "#1640b8", "text-halo-color": "#ffffff", "text-halo-width": 1.6 },
  });
  peta.addLayer({
    id: "di-label",
    type: "symbol",
    ...di,
    minzoom: 12.5,
    layout: { "text-field": ["get", "n"], "text-font": ["Noto Sans Italic"], "text-size": 12, "text-max-width": 8 },
    paint: { "text-color": "#0d6e43", "text-halo-color": "#ffffff", "text-halo-width": 1.5 },
  });
  peta.addLayer({
    id: "bangunan-label",
    type: "symbol",
    ...bangunan,
    minzoom: 15.5,
    layout: {
      "text-field": ["coalesce", ["get", "n"], ""],
      "text-font": ["Noto Sans Bold"],
      "text-size": 11.5,
      "text-offset": [0, 1.35],
      "text-anchor": "top",
      "text-optional": true,
      "text-max-width": 10,
    },
    paint: { "text-color": "#0c1a3d", "text-halo-color": "#ffffff", "text-halo-width": 1.6 },
  });

  // Sorotan fitur terpilih: kuning padi, warna yang tidak dipakai data.
  peta.addLayer({ id: "pilihan-area", type: "line", ...sorotan("daerah-irigasi"), paint: { "line-color": "#ffb524", "line-width": 3.5 } });
  peta.addLayer({
    id: "pilihan-garis-tepi",
    type: "line",
    ...sorotan("jaringan"),
    layout: { ...garis, visibility: "none" },
    paint: { "line-color": "#ffffff", "line-width": 12 },
  });
  peta.addLayer({
    id: "pilihan-garis",
    type: "line",
    ...sorotan("jaringan"),
    layout: { ...garis, visibility: "none" },
    paint: { "line-color": "#ffb524", "line-width": 6 },
  });
  peta.addLayer({
    id: "pilihan-titik",
    type: "circle",
    ...sorotan("bangunan"),
    paint: { "circle-radius": 18, "circle-color": "rgba(255,181,36,0.16)", "circle-stroke-color": "#ffb524", "circle-stroke-width": 3.5 },
  });
}

/** Lapisan sorotan per bentuk fitur. */
const LAPISAN_SOROTAN = {
  area: ["pilihan-area-isi", "pilihan-area"],
  garis: ["pilihan-garis-tepi", "pilihan-garis"],
  titik: ["pilihan-titik"],
} as const;

/**
 * Sorot fitur terpilih (atau hapus sorotan). Hanya lapisan sorotan bentuk
 * fitur itu yang dinyalakan, lainnya disembunyikan; tanpa pilihan semuanya
 * tersembunyi, jadi ubin SUMBER_PILIHAN tidak dimuat.
 */
export function terapkanPilihan(peta: PetaMaplibre, fitur: { i: number; l: KunciLapisan } | null) {
  const bentuk = fitur ? infoLapisan(fitur.l).geometri : null;
  for (const [kunci, lapisan] of Object.entries(LAPISAN_SOROTAN)) {
    for (const id of lapisan) {
      if (!peta.getLayer(id)) continue;
      const nyala = fitur !== null && kunci === bentuk;
      if (nyala) peta.setFilter(id, ["==", ["id"], fitur.i]);
      peta.setLayoutProperty(id, "visibility", nyala ? "visible" : "none");
    }
  }
}

export function terapkanLapisan(peta: PetaMaplibre, aktif: Set<KunciLapisan>) {
  const titik = KUNCI_TITIK.filter((k) => aktif.has(k));
  const saring: FilterSpecification = ["in", ["get", "l"], ["literal", titik]];
  for (const id of ["bangunan-bayang", "bangunan-titik", "bangunan-ikon", "bangunan-label"]) peta.setFilter(id, saring);
  const tampil = (id: string, nyala: boolean) => peta.setLayoutProperty(id, "visibility", nyala ? "visible" : "none");
  for (const id of ["saluran-tepi", "saluran", "saluran-label"]) tampil(id, aktif.has("saluran"));
  for (const id of ["jembatan-tepi", "jembatan"]) tampil(id, aktif.has("jembatan"));
  tampil("pengaman", aktif.has("pengaman"));
  for (const id of ["di-isi", "di-garis", "di-label"]) tampil(id, aktif.has("daerah-irigasi"));
}

/** Tema warna data untuk peta dasar tertentu. Gaya cadangan (OpenFreeMap tak terjangkau) hanya punya citra satelit. */
export function temaDasar(peta: PetaMaplibre | null, dasar: Dasar): Tema {
  const cadangan = Boolean(peta?.getLayer("latar"));
  return dasar === "satelit" || cadangan ? "gelap" : "terang";
}

/** Warna data menyesuaikan peta dasar: langkah palet terang di peta jalan, langkah gelap di citra satelit. */
export function terapkanDasar(peta: PetaMaplibre, dasar: Dasar) {
  const tema = temaDasar(peta, dasar);
  const gelap = tema === "gelap";
  if (peta.getLayer("satelit")) peta.setLayoutProperty("satelit", "visibility", gelap ? "visible" : "none");
  // Gedung gaya Liberty terletak di atas lapisan satelit, jadi di citra
  // satelit kotak putihnya menutupi atap asli saat diperbesar. Di citra
  // satelit gedung disembunyikan; jembatan dan batas wilayah yang juga di
  // atasnya tetap tampil. (Gedung 3D sudah dibuang di muatGaya.)
  if (peta.getLayer("building")) peta.setLayoutProperty("building", "visibility", gelap ? "none" : "visible");
  peta.setPaintProperty("bangunan-titik", "circle-color", warnaKelompok(tema));
  peta.setLayoutProperty("bangunan-ikon", "icon-image", ["concat", "ikon-", ["get", "l"], `-${tema}`]);
  peta.setPaintProperty("bangunan-label", "text-color", gelap ? "#ffffff" : "#0c1a3d");
  peta.setPaintProperty("bangunan-label", "text-halo-color", gelap ? "rgba(10,31,92,0.9)" : "#ffffff");
  peta.setPaintProperty("di-label", "text-color", gelap ? "#ffffff" : "#0d6e43");
  peta.setPaintProperty("di-label", "text-halo-color", gelap ? "rgba(10,31,92,0.9)" : "#ffffff");
  peta.setPaintProperty("di-garis", "line-color", gelap ? "#8af0bd" : "#12915a");
  peta.setPaintProperty("saluran", "line-color", gelap ? "#7cc0ff" : "#1e50e6");
  peta.setPaintProperty("saluran-tepi", "line-color", gelap ? "#0a1f5c" : "#ffffff");
  peta.setPaintProperty("saluran-label", "text-color", gelap ? "#d6ecff" : "#1640b8");
  peta.setPaintProperty("saluran-label", "text-halo-color", gelap ? "rgba(10,31,92,0.9)" : "#ffffff");
  peta.setPaintProperty("pengaman", "line-color", gelap ? "#9085e9" : "#6250d6");
  peta.setPaintProperty("jembatan", "line-color", gelap ? "#ffb524" : "#0a1f5c");
  peta.setPaintProperty("jembatan-tepi", "line-color", gelap ? "#0a1f5c" : "#ffffff");
}

/** Warna lapisan garis dan area per tema, untuk kartu Legenda (sama dengan terapkanDasar). */
export const WARNA_GARIS: Record<"saluran" | "jembatan" | "pengaman" | "di", Record<Tema, string>> = {
  saluran: { terang: "#1e50e6", gelap: "#7cc0ff" },
  jembatan: { terang: "#0a1f5c", gelap: "#ffb524" },
  pengaman: { terang: "#6250d6", gelap: "#9085e9" },
  di: { terang: "#12915a", gelap: "#8af0bd" },
};
