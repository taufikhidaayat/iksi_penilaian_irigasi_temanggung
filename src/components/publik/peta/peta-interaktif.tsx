"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import type {
  ExpressionSpecification,
  FilterSpecification,
  GeoJSONSource,
  Map as PetaMaplibre,
  PointLike,
  StyleSpecification,
} from "maplibre-gl";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { Layers, Loader2, RotateCw, X } from "lucide-react";

import {
  INFO_DATA,
  KUNCI_TITIK,
  type KunciLapisan,
  lapisanDariParameter,
  SEMUA_LAPISAN,
  WARNA_KELOMPOK,
} from "@/lib/publik/lapisan-peta";
import { cn } from "@/lib/utils";

import { useKurangiGerak } from "../gerak";
import { cari, type EntriPeta, entriPeta } from "./cari-peta";
import { muatIkonPeta } from "./ikon-peta";
import type { Dasar, FiturPeta, PropertiFitur, Tema } from "./jenis-peta";
import { DaftarLapisan, HasilCari, judulFitur, KartuRincian, kotakBatas, KotakCari, subjudulFitur } from "./panel-peta";

/*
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
const ATRIBUSI_DATA = "Data irigasi &copy; Bidang SDA DPUPR Kab. Temanggung";
/**
 * Zoom terdalam ubin citra satelit yang diminta. Di sebagian besar pedesaan
 * Temanggung, Esri belum punya citra zoom 19 dan mengirim ubin abu-abu
 * "Map data not yet available" (user, 29 November 2026: "kalo kebesaran malah
 * not found"; 8 dari 12 titik bendung contoh kosong di zoom 19, 0 dari 60 di
 * zoom 18). Lewat zoom 18 peta cukup memperbesar ubin zoom 18.
 */
const ZOOM_MAKS_SATELIT = 18;

const KOSONG: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };
const BATAS_HASIL = 40;
/** Urutan prioritas saat klik mengenai beberapa fitur sekaligus. */
const LAPISAN_KLIK = ["bangunan-ikon", "bangunan-titik", "jembatan", "pengaman", "saluran", "saluran-label", "di-isi"];

const LOKAL = {
  "AttributionControl.ToggleAttribution": "Tampilkan atribusi",
  "AttributionControl.MapFeedback": "Masukan untuk peta",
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

async function muatGaya(): Promise<StyleSpecification> {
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

const jenisGeometri = (...jenis: string[]): FilterSpecification => ["in", ["geometry-type"], ["literal", jenis]];

/**
 * Sumber dan lapisan data. Daerah irigasi dan jaringan diletakkan di bawah
 * label peta dasar (`sebelum`), titik bangunan di atas semuanya supaya
 * mudah diklik.
 */
function pasangLapisan(peta: PetaMaplibre, sebelum?: string) {
  for (const id of ["daerah-irigasi", "jaringan", "bangunan"]) peta.addSource(id, { type: "geojson", data: KOSONG, promoteId: "i" });
  peta.addSource("pilihan", { type: "geojson", data: KOSONG });

  peta.addLayer(
    {
      id: "di-isi",
      type: "fill",
      source: "daerah-irigasi",
      paint: { "fill-color": "#22b573", "fill-opacity": ["interpolate", ["linear"], ["zoom"], 9, 0.16, 15, 0.08] },
    },
    sebelum,
  );
  peta.addLayer(
    {
      id: "di-garis",
      type: "line",
      source: "daerah-irigasi",
      paint: { "line-color": "#12915a", "line-opacity": 0.8, "line-width": ["interpolate", ["linear"], ["zoom"], 9, 0.5, 14, 1.6] },
    },
    sebelum,
  );
  peta.addLayer(
    {
      id: "pilihan-area-isi",
      type: "fill",
      source: "pilihan",
      filter: jenisGeometri("Polygon", "MultiPolygon"),
      paint: { "fill-color": "#ffb524", "fill-opacity": 0.16 },
    },
    sebelum,
  );
  const garis = { "line-cap": "round" as const, "line-join": "round" as const };
  const lapisanJaringan = (id: string, kunci: string) => ({ id, type: "line" as const, source: "jaringan", filter: ["==", ["get", "l"], kunci] as FilterSpecification, layout: garis });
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
    source: "bangunan",
    maxzoom: 14,
    paint: { "circle-color": "#0c1a3d", "circle-opacity": 0.5, "circle-radius": jariTitik(2.4) },
  });
  peta.addLayer({
    id: "bangunan-titik",
    type: "circle",
    source: "bangunan",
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
    source: "bangunan",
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
    source: "jaringan",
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
    source: "daerah-irigasi",
    minzoom: 12.5,
    layout: { "text-field": ["get", "n"], "text-font": ["Noto Sans Italic"], "text-size": 12, "text-max-width": 8 },
    paint: { "text-color": "#0d6e43", "text-halo-color": "#ffffff", "text-halo-width": 1.5 },
  });
  peta.addLayer({
    id: "bangunan-label",
    type: "symbol",
    source: "bangunan",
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
  peta.addLayer({ id: "pilihan-area", type: "line", source: "pilihan", filter: jenisGeometri("Polygon", "MultiPolygon"), paint: { "line-color": "#ffb524", "line-width": 3.5 } });
  peta.addLayer({ id: "pilihan-garis-tepi", type: "line", source: "pilihan", filter: jenisGeometri("LineString", "MultiLineString"), layout: garis, paint: { "line-color": "#ffffff", "line-width": 12 } });
  peta.addLayer({ id: "pilihan-garis", type: "line", source: "pilihan", filter: jenisGeometri("LineString", "MultiLineString"), layout: garis, paint: { "line-color": "#ffb524", "line-width": 6 } });
  peta.addLayer({
    id: "pilihan-titik",
    type: "circle",
    source: "pilihan",
    filter: jenisGeometri("Point"),
    paint: { "circle-radius": 18, "circle-color": "rgba(255,181,36,0.16)", "circle-stroke-color": "#ffb524", "circle-stroke-width": 3.5 },
  });
}

function terapkanLapisan(peta: PetaMaplibre, aktif: Set<KunciLapisan>) {
  const titik = KUNCI_TITIK.filter((k) => aktif.has(k));
  const saring: FilterSpecification = ["in", ["get", "l"], ["literal", titik]];
  for (const id of ["bangunan-bayang", "bangunan-titik", "bangunan-ikon", "bangunan-label"]) peta.setFilter(id, saring);
  const tampil = (id: string, nyala: boolean) => peta.setLayoutProperty(id, "visibility", nyala ? "visible" : "none");
  for (const id of ["saluran-tepi", "saluran", "saluran-label"]) tampil(id, aktif.has("saluran"));
  for (const id of ["jembatan-tepi", "jembatan"]) tampil(id, aktif.has("jembatan"));
  tampil("pengaman", aktif.has("pengaman"));
  for (const id of ["di-isi", "di-garis", "di-label"]) tampil(id, aktif.has("daerah-irigasi"));
}

/** Warna data menyesuaikan peta dasar: langkah palet terang di peta jalan, langkah gelap di citra satelit. */
function terapkanDasar(peta: PetaMaplibre, dasar: Dasar) {
  // Gaya cadangan (OpenFreeMap tak terjangkau) hanya punya citra satelit.
  const cadangan = Boolean(peta.getLayer("latar"));
  const gelap = dasar === "satelit" || cadangan;
  const tema: Tema = gelap ? "gelap" : "terang";
  if (peta.getLayer("satelit")) peta.setLayoutProperty("satelit", "visibility", gelap ? "visible" : "none");
  // Gedung gaya Liberty (building, building-3d) terletak di atas lapisan
  // satelit, jadi di citra satelit kotak putihnya menutupi atap asli saat
  // diperbesar. Di citra satelit gedung disembunyikan; jembatan dan batas
  // wilayah yang juga di atasnya tetap tampil.
  for (const id of ["building", "building-3d"]) {
    if (peta.getLayer(id)) peta.setLayoutProperty(id, "visibility", gelap ? "none" : "visible");
  }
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


/* ------------------------------------------------------------------ */
/* Komponen                                                            */
/* ------------------------------------------------------------------ */

const MEDIA_LEBAR = "(min-width: 1024px)";
function langgananLebar(cb: () => void) {
  const mq = window.matchMedia(MEDIA_LEBAR);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

type Status = "memuat" | "siap" | "gagal";

export function PetaInteraktif({
  lapisanAwal,
  pilihAwal,
  cariAwal,
}: {
  lapisanAwal: string | null;
  pilihAwal: string | null;
  /** Kueri dari ?cari= (mis. dari kotak cari navbar): kotak cari peta langsung terisi. */
  cariAwal: string | null;
}) {
  const wadahLuar = useRef<HTMLDivElement>(null);
  const wadah = useRef<HTMLDivElement>(null);
  const petaRef = useRef<PetaMaplibre | null>(null);
  const indeksFitur = useRef(new Map<number, FiturPeta>());
  const pilihRef = useRef<(i: number | null, opsi?: { terbang?: boolean }) => void>(() => {});

  const lebar = useSyncExternalStore(langgananLebar, () => window.matchMedia(MEDIA_LEBAR).matches, () => true);
  const kurangiGerak = useKurangiGerak();
  const gerakRef = useRef(kurangiGerak);
  const lebarRef = useRef(lebar);
  useEffect(() => {
    gerakRef.current = kurangiGerak;
    lebarRef.current = lebar;
  }, [kurangiGerak, lebar]);

  const [siapPeta, setSiapPeta] = useState(false);
  const [status, setStatus] = useState<Status>("memuat");
  const [percobaan, setPercobaan] = useState(0);
  const [aktif, setAktif] = useState<Set<KunciLapisan>>(() => lapisanDariParameter(lapisanAwal));
  const [dasar, setDasar] = useState<Dasar>("peta");
  const [terpilih, setTerpilih] = useState<FiturPeta | null>(null);
  const [kueri, setKueri] = useState(cariAwal ?? "");
  const [daftarCari, setDaftarCari] = useState<EntriPeta[]>([]);
  const [lembar, setLembar] = useState<"lapisan" | "rincian" | null>(null);
  const [pengumuman, setPengumuman] = useState("");

  // ?cari= baru saat sudah di /peta (kotak cari navbar dipakai lagi): isi ulang kotak cari.
  const [cariTerakhir, setCariTerakhir] = useState(cariAwal);
  if (cariAwal !== cariTerakhir) {
    setCariTerakhir(cariAwal);
    if (cariAwal) setKueri(cariAwal);
  }

  /* Pilih fitur (dari klik peta, hasil cari, atau tautan ?pilih=). */
  const pilih = useCallback((i: number | null, { terbang = false }: { terbang?: boolean } = {}) => {
    const peta = petaRef.current;
    const fitur = i === null ? null : (indeksFitur.current.get(i) ?? null);
    setTerpilih(fitur);
    setLembar(fitur ? "rincian" : null);
    peta
      ?.getSource<GeoJSONSource>("pilihan")
      ?.setData(fitur ? { type: "Feature", properties: {}, geometry: fitur.geometri } : KOSONG);
    if (fitur) setPengumuman(`Dipilih: ${judulFitur(fitur.properti)}, ${subjudulFitur(fitur.properti)}.`);
    if (!peta || !fitur || !terbang) return;
    const padding = lebarRef.current
      ? { top: 60, bottom: 60, left: 440, right: 70 }
      : { top: 90, bottom: Math.round(window.innerHeight * 0.5), left: 30, right: 30 };
    if (fitur.geometri.type === "Point") {
      const opsi = { center: fitur.geometri.coordinates as [number, number], zoom: Math.max(peta.getZoom(), 16.2), padding };
      if (gerakRef.current) peta.jumpTo(opsi);
      else peta.flyTo({ ...opsi, speed: 1.6 });
    } else {
      const k = kotakBatas(fitur.geometri);
      peta.fitBounds([[k[0], k[1]], [k[2], k[3]]], { padding, maxZoom: 16, animate: !gerakRef.current, duration: 900 });
    }
  }, []);
  useEffect(() => {
    pilihRef.current = pilih;
  }, [pilih]);

  /* Buat peta sekali. */
  useEffect(() => {
    let batal = false;
    let peta: PetaMaplibre | null = null;
    (async () => {
      const [{ default: maplibregl }, gaya] = await Promise.all([import("maplibre-gl"), muatGaya()]);
      if (batal || !wadah.current) return;
      peta = new maplibregl.Map({
        container: wadah.current,
        style: gaya,
        bounds: INFO_DATA.batas,
        fitBoundsOptions: { padding: { top: 40, bottom: 40, left: lebarRef.current ? 420 : 20, right: 40 } },
        minZoom: 8,
        maxZoom: 19,
        // Peta boleh diputar (user, 29 November 2026: "kok mapnya gabisa
        // diputar putar"): dua jari di layar sentuh, klik kanan atau Ctrl +
        // seret dengan tetikus. Kemiringan 3D tetap mati supaya peta tidak
        // miring tanpa sengaja; tombol kompas mengembalikan arah utara.
        pitchWithRotate: false,
        touchPitch: false,
        attributionControl: { compact: true, customAttribution: ATRIBUSI_DATA },
        locale: LOKAL,
      });
      petaRef.current = peta;
      peta.addControl(new maplibregl.NavigationControl({ showCompass: true, visualizePitch: false }), "top-right");
      peta.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true } }), "top-right");
      peta.addControl(new maplibregl.FullscreenControl({ container: wadahLuar.current ?? undefined }), "top-right");
      peta.addControl(new maplibregl.ScaleControl({ unit: "metric", maxWidth: 110 }), "bottom-left");
      peta
        .getCanvas()
        .setAttribute(
          "aria-label",
          "Peta interaktif jaringan irigasi Kabupaten Temanggung. Geser dengan tombol panah, perbesar dan perkecil dengan tombol tambah dan kurang.",
        );
      // Ikon POI yang tidak ada di sprite OpenFreeMap diganti gambar kosong
      // (tanpa ini MapLibre memperingatkan tiap ikon). Ikon bangunan kita
      // ("ikon-...") dimuat sendiri, jadi tidak boleh diisi di sini.
      peta.on("styleimagemissing", (e) => {
        if (peta && !e.id.startsWith("ikon-") && !peta.hasImage(e.id)) {
          peta.addImage(e.id, { width: 1, height: 1, data: new Uint8Array(4) });
        }
      });
      // Ponsel: keterangan atribusi diciutkan menjadi tombol (i) supaya tidak menutupi peta.
      if (!lebarRef.current) {
        const atribusi = wadah.current.querySelector(".maplibregl-ctrl-attrib");
        atribusi?.classList.remove("maplibregl-compact-show");
        atribusi?.removeAttribute("open");
      }

      peta.on("load", async () => {
        if (!peta) return;
        const labelPertama = peta.getStyle().layers.find((l) => l.type === "symbol")?.id;
        pasangLapisan(peta, labelPertama);
        await muatIkonPeta(peta).catch(() => undefined);
        if (batal) return;

        // Klik: fitur terdekat dari lapisan berprioritas tertinggi.
        const kena = (titik: { x: number; y: number }, r: number) => {
          const kotak: [PointLike, PointLike] = [
            [titik.x - r, titik.y - r],
            [titik.x + r, titik.y + r],
          ];
          const lapisan = LAPISAN_KLIK.filter((id) => peta?.getLayer(id) && peta.getLayoutProperty(id, "visibility") !== "none");
          return peta?.queryRenderedFeatures(kotak, { layers: lapisan }) ?? [];
        };
        peta.on("click", (e) => {
          const semua = kena(e.point, 8);
          if (!semua.length) return pilihRef.current(null);
          const urutan = Math.min(...semua.map((f) => LAPISAN_KLIK.indexOf(f.layer.id)));
          const calon = semua.filter((f) => LAPISAN_KLIK.indexOf(f.layer.id) === urutan);
          const jarak = (f: (typeof calon)[number]) => {
            if (f.geometry.type !== "Point") return 0;
            const p = peta!.project(f.geometry.coordinates as [number, number]);
            return Math.hypot(p.x - e.point.x, p.y - e.point.y);
          };
          calon.sort((a, b) => jarak(a) - jarak(b));
          pilihRef.current(Number(calon[0].properties.i));
        });
        peta.on("mousemove", (e) => {
          if (peta) peta.getCanvas().style.cursor = kena(e.point, 5).length ? "pointer" : "";
        });
        setSiapPeta(true);
      });
    })().catch(() => {
      if (!batal) setStatus("gagal");
    });
    return () => {
      batal = true;
      peta?.remove();
      petaRef.current = null;
    };
  }, []);

  /* Muat data (dan muat ulang saat "Coba lagi"). */
  useEffect(() => {
    const peta = petaRef.current;
    if (!siapPeta || !peta) return;
    let batal = false;
    const ambil = async (berkas: string) => {
      const r = await fetch(`/data/peta/${berkas}?v=${INFO_DATA.versi}`);
      if (!r.ok) throw new Error(`${berkas}: ${r.status}`);
      return (await r.json()) as GeoJSON.FeatureCollection;
    };
    const catat = (fc: GeoJSON.FeatureCollection) => {
      const item: EntriPeta[] = [];
      for (const f of fc.features) {
        const fitur = { properti: f.properties as PropertiFitur, geometri: f.geometry };
        indeksFitur.current.set(fitur.properti.i, fitur);
        item.push(entriPeta(fitur.properti));
      }
      return item;
    };
    (async () => {
      const [bangunan, jaringan] = await Promise.all([ambil("bangunan.geojson"), ambil("jaringan.geojson")]);
      if (batal) return;
      peta.getSource<GeoJSONSource>("bangunan")?.setData(bangunan);
      peta.getSource<GeoJSONSource>("jaringan")?.setData(jaringan);
      const item = [...catat(bangunan), ...catat(jaringan)];
      setDaftarCari(item);
      setStatus("siap");
      // Batas daerah irigasi paling berat, dimuat terakhir supaya titik tampil lebih dulu.
      const di = await ambil("daerah-irigasi.geojson");
      if (batal) return;
      peta.getSource<GeoJSONSource>("daerah-irigasi")?.setData(di);
      setDaftarCari([...item, ...catat(di)]);
      if (pilihAwal && /^\d+$/.test(pilihAwal)) pilihRef.current(Number(pilihAwal), { terbang: true });
    })().catch(() => {
      if (!batal) setStatus("gagal");
    });
    return () => {
      batal = true;
    };
  }, [siapPeta, percobaan, pilihAwal]);

  useEffect(() => {
    if (siapPeta && petaRef.current) terapkanLapisan(petaRef.current, aktif);
  }, [siapPeta, aktif]);
  useEffect(() => {
    if (siapPeta && petaRef.current) terapkanDasar(petaRef.current, dasar);
  }, [siapPeta, dasar]);

  /* Alamat halaman mengikuti pilihan, supaya bisa dibagikan. */
  useEffect(() => {
    if (status !== "siap") return;
    const url = new URL(window.location.href);
    if (aktif.size === SEMUA_LAPISAN.length) url.searchParams.delete("lapisan");
    else url.searchParams.set("lapisan", [...aktif].join(","));
    if (terpilih) url.searchParams.set("pilih", String(terpilih.properti.i));
    else url.searchParams.delete("pilih");
    // ?cari= hanya pengisi awal kotak cari; selanjutnya kueri hidup di state.
    url.searchParams.delete("cari");
    window.history.replaceState(window.history.state, "", url);
  }, [aktif, terpilih, status]);

  // Selama data belum dimuat, kueri dari ?cari= belum menampilkan "tidak ada yang cocok".
  const hasilCari = useMemo(() => (daftarCari.length ? cari(daftarCari, kueri, BATAS_HASIL) : null), [kueri, daftarCari]);

  const ubahLapisan = (kunci: KunciLapisan, nyala: boolean) =>
    setAktif((lama) => {
      const baru = new Set(lama);
      if (nyala) baru.add(kunci);
      else baru.delete(kunci);
      return baru;
    });
  const semuaBangunan = (nyala: boolean) =>
    setAktif((lama) => {
      const baru = new Set(lama);
      for (const k of KUNCI_TITIK) {
        if (nyala) baru.add(k);
        else baru.delete(k);
      }
      return baru;
    });
  const pilihHasil = (i: number) => {
    setKueri("");
    pilih(i, { terbang: true });
  };
  const kirimCari = () => {
    if (hasilCari?.hasil[0]) pilihHasil(hasilCari.hasil[0].properti.i);
  };
  const kembaliKeLapisan = () => {
    pilih(null);
    if (!lebar) setLembar("lapisan");
  };

  const daftarLapisan = (
    <DaftarLapisan aktif={aktif} onUbah={ubahLapisan} onSemuaBangunan={semuaBangunan} dasar={dasar} onUbahDasar={setDasar} />
  );
  const kotakCari = (latar: "abu" | "putih") => (
    <KotakCari kueri={kueri} onUbah={setKueri} onKirim={kirimCari} idHasil="hasil-cari-peta" latar={latar} />
  );

  return (
    <div ref={wadahLuar} className="peta-jt relative h-full w-full overflow-hidden bg-[#eef2f9]">
      {/* size-full, bukan absolute inset-0: CSS MapLibre memberi wadah peta position: relative. */}
      <div ref={wadah} className="size-full" />

      {lebar ? (
        // overflow-clip, bukan overflow-hidden: kotak overflow-hidden masih bisa
        // digulir oleh browser (mis. saat elemen di dalamnya difokus), yang
        // membuat isi panel naik dan menyisakan area putih. Clip tidak bisa digulir.
        <aside
          aria-label="Panel peta"
          className="absolute bottom-24 left-4 top-4 z-10 flex w-95 flex-col overflow-clip rounded-3xl bg-white shadow-[0_30px_70px_-30px_rgba(10,31,92,0.55)] ring-1 ring-jt-garis"
        >
          <div className="border-b border-jt-garis px-5 pb-4 pt-5">
            <h1 className="text-xl font-extrabold tracking-[-0.01em] text-jt-tinta">Peta Irigasi</h1>
            <p className="mt-0.5 text-sm text-jt-kabut">Kabupaten Temanggung</p>
            <div className="mt-4">{kotakCari("abu")}</div>
          </div>
          <div className="jt-gulir relative flex-1 overflow-y-auto px-3 py-4">
            {hasilCari ? (
              <HasilCari id="hasil-cari-peta" hasil={hasilCari.hasil} total={hasilCari.total} onPilih={pilihHasil} />
            ) : terpilih ? (
              <KartuRincian fitur={terpilih} onKembali={kembaliKeLapisan} idJudul="judul-rincian" />
            ) : (
              daftarLapisan
            )}
          </div>
        </aside>
      ) : (
        <>
          <div className="absolute inset-x-3 top-3 z-10 flex items-center gap-2">
            <h1 className="sr-only">Peta Irigasi Kabupaten Temanggung</h1>
            <div className="min-w-0 flex-1">{kotakCari("putih")}</div>
            <button
              type="button"
              onClick={() => setLembar(lembar === "lapisan" ? null : "lapisan")}
              aria-label="Lapisan dan peta dasar"
              aria-expanded={lembar === "lapisan"}
              className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-jt-tinta shadow-[0_12px_30px_-12px_rgba(10,31,92,0.5)] ring-1 ring-jt-garis"
            >
              <Layers className="size-5" aria-hidden />
            </button>
          </div>
          {hasilCari && (
            <div className="jt-gulir absolute inset-x-3 top-17 z-10 max-h-[55dvh] overflow-y-auto rounded-3xl bg-white p-2 shadow-[0_24px_60px_-24px_rgba(10,31,92,0.5)] ring-1 ring-jt-garis">
              <HasilCari id="hasil-cari-peta" hasil={hasilCari.hasil} total={hasilCari.total} onPilih={pilihHasil} />
            </div>
          )}
          {lembar && !hasilCari && (
            <section
              aria-label={lembar === "lapisan" ? "Lapisan peta" : "Rincian bangunan"}
              className="fixed inset-x-0 bottom-0 z-45 flex max-h-[72dvh] flex-col rounded-t-[1.75rem] bg-white shadow-[0_-24px_60px_-24px_rgba(10,31,92,0.5)]"
            >
              <div className="relative flex items-center justify-between px-5 pb-1 pt-4">
                <span aria-hidden className="absolute left-1/2 top-2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-jt-garis" />
                <p className="text-base font-bold text-jt-tinta">{lembar === "lapisan" ? "Lapisan peta" : ""}</p>
                <button
                  type="button"
                  onClick={() => (lembar === "rincian" ? pilih(null) : setLembar(null))}
                  aria-label={lembar === "lapisan" ? "Tutup lapisan peta" : "Tutup rincian"}
                  className="grid size-10 place-items-center rounded-full text-jt-kabut hover:bg-jt-salju"
                >
                  <X className="size-5" aria-hidden />
                </button>
              </div>
              <div className="jt-gulir relative flex-1 overflow-y-auto px-4 pb-6">
                {lembar === "rincian" && terpilih ? (
                  <KartuRincian fitur={terpilih} onKembali={kembaliKeLapisan} idJudul="judul-rincian" />
                ) : (
                  daftarLapisan
                )}
              </div>
            </section>
          )}
        </>
      )}

      {status !== "siap" && (
        <div
          role={status === "gagal" ? "alert" : "status"}
          className={cn(
            "absolute left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-full bg-white px-5 py-3 text-sm font-semibold text-jt-tinta shadow-[0_16px_40px_-16px_rgba(10,31,92,0.55)] ring-1 ring-jt-garis",
            lebar ? "bottom-8 ml-48" : "bottom-24",
          )}
        >
          {status === "memuat" ? (
            <>
              <Loader2 className="size-4 animate-spin text-jt-kobalt" aria-hidden />
              Memuat data peta
            </>
          ) : (
            <>
              Peta belum bisa dimuat. Periksa koneksi internet.
              <button
                type="button"
                onClick={() => {
                  // Peta dasarnya sendiri belum jadi: muat ulang halaman. Kalau hanya datanya, ambil ulang data.
                  if (!siapPeta) return window.location.reload();
                  setStatus("memuat");
                  setPercobaan((n) => n + 1);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-jt-kobalt px-3.5 py-1.5 text-white hover:bg-jt-kobalt-tua"
              >
                <RotateCw className="size-3.5" aria-hidden />
                Coba lagi
              </button>
            </>
          )}
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        {pengumuman}
      </p>
    </div>
  );
}
