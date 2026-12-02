"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import type { MapSourceDataEvent, Map as PetaMaplibre, PointLike, VectorTileSource } from "maplibre-gl";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { Loader2, RotateCw, X } from "lucide-react";

import { INFO_DATA, KUNCI_TITIK, type KunciLapisan, lapisanDariParameter, SEMUA_LAPISAN } from "@/lib/publik/lapisan-peta";
import { cn } from "@/lib/utils";

import { useKurangiGerak } from "../gerak";
import { cari, type EntriPeta, entriPeta } from "./cari-peta";
import { muatIkonPeta } from "./ikon-peta";
import type { Dasar, FiturPeta, RincianFitur, Tema } from "./jenis-peta";
import {
  ATRIBUSI_DATA,
  LAPISAN_KLIK,
  LOKAL,
  muatGaya,
  pasangLapisan,
  SUMBER,
  terapkanDasar,
  terapkanLapisan,
  terapkanPilihan,
} from "./mesin-peta";
import {
  CatatanSumber,
  DaftarLapisan,
  DaftarLapisanRingkas,
  HasilCari,
  IsiPanelMelayang,
  judulFitur,
  KartuPanel,
  KartuRincian,
  KartuSingkat,
  KepalaPanelMelayang,
  KotakCari,
  Legenda,
  subjudulFitur,
  TombolBukaPanel,
  TombolBukaPanelTegak,
  TombolDasar,
  TombolLayarPenuh,
  TombolSembunyikanPanel,
  TombolSemuaBangunan,
} from "./panel-peta";

const BATAS_HASIL = 40;

/**
 * Rincian fitur (properti lengkap, titik wakil, kotak batas) untuk kotak cari
 * dan kartu rincian; peta sendiri digambar dari ubin vektor. Tiga berkas,
 * diurai satu per satu, supaya tidak ada satu tugas panjang yang membekukan
 * halaman.
 */
const BERKAS_RINCIAN = ["rincian-bangunan.json", "rincian-jaringan.json", "rincian-daerah-irigasi.json"];
/**
 * Banyak fitur yang diindeks sebelum memberi giliran ke browser (lihat
 * muatRincian): ±30 ms per giliran di HP kelas menengah.
 */
const PER_GILIRAN = 800;
const beriGiliran = () => new Promise<void>((r) => setTimeout(r, 0));
/** Jalankan saat browser senggang (Safari belum punya requestIdleCallback). */
function saatSenggang(fungsi: () => void) {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(fungsi, { timeout: 2000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(fungsi, 300);
  return () => window.clearTimeout(id);
}

const MEDIA_LEBAR = "(min-width: 1024px)";
function langgananLebar(cb: () => void) {
  const mq = window.matchMedia(MEDIA_LEBAR);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

type Status = "memuat" | "siap" | "gagal";

/**
 * Peta interaktif jaringan irigasi, bergaya halaman "Peta Wilayah Sungai"
 * yang dirujuk user (30 November 2026): kartu peta membulat dengan kotak cari
 * di kiri atas dan pilihan "Peta | Satelit" di kanan atas, lalu kartu
 * Lapisan dan Legenda di sampingnya (di bawahnya pada layar sempit).
 *
 * Dua varian:
 *   - "halaman" (/peta): sebelas lapisan, rincian fitur terpilih (panel di
 *     atas peta di layar lebar, lembar bawah di ponsel), alamat halaman ikut
 *     pilihan (?lapisan=, ?pilih=) supaya bisa dibagikan, dan peta menempel
 *     (sticky) saat kolom kanan digulir;
 *   - "beranda": tiga kelompok lapisan (user: tombol di bagian peta beranda
 *     "terlalu banyak"), kartu singkat bertautan ke /peta saat fitur diklik,
 *     dan gestur kooperatif (Ctrl + gulir untuk zoom, dua jari di ponsel)
 *     supaya pengunjung yang sekadar menggulir beranda tidak terjebak di
 *     peta. Peta beranda baru dibuat saat bagiannya mendekati layar, jadi
 *     MapLibre, ubin, dan berkas GeoJSON tidak memberati pembukaan beranda.
 */
export function PetaInteraktif({
  varian = "halaman",
  lapisanAwal = null,
  pilihAwal = null,
  cariAwal = null,
}: {
  varian?: "halaman" | "beranda";
  lapisanAwal?: string | null;
  pilihAwal?: string | null;
  /** Kueri dari ?cari= (mis. dari kotak cari navbar): kotak cari peta langsung terisi. */
  cariAwal?: string | null;
}) {
  const beranda = varian === "beranda";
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

  // Beranda: buat peta saat kartunya kurang dari 600 px dari layar.
  const [mulai, setMulai] = useState(!beranda);
  useEffect(() => {
    if (mulai || !wadahLuar.current) return;
    const io = new IntersectionObserver(
      (entri) => {
        if (entri.some((e) => e.isIntersecting)) setMulai(true);
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(wadahLuar.current);
    return () => io.disconnect();
  }, [mulai]);

  const [siapPeta, setSiapPeta] = useState(false);
  /** Gaya cadangan (OpenFreeMap tak terjangkau): hanya ada citra satelit. */
  const [cadangan, setCadangan] = useState(false);
  const [status, setStatus] = useState<Status>("memuat");
  const [aktif, setAktif] = useState<Set<KunciLapisan>>(() => lapisanDariParameter(lapisanAwal));
  const [dasar, setDasar] = useState<Dasar>("peta");
  const [terpilih, setTerpilih] = useState<FiturPeta | null>(null);
  const [kueri, setKueri] = useState(cariAwal ?? "");
  const [daftarCari, setDaftarCari] = useState<EntriPeta[]>([]);
  const [pengumuman, setPengumuman] = useState("");
  const tema: Tema = dasar === "satelit" || cadangan ? "gelap" : "terang";

  /*
   * Layar penuh (user, 30 November 2026): tombol bertulisan "Layar Penuh"
   * pengganti ikon bawaan MapLibre, tombol Tutup di kanan atas supaya tidak
   * harus menekan Esc, dan panel Lapisan & Legenda yang melayang di atas peta,
   * bawaannya diringkas jadi kapsul (bisa dibuka-tutup kalau menghalangi).
   * Fullscreen API dipakai bila ada; Safari iPhone tidak mendukungnya untuk
   * elemen biasa, jadi di sana kartu peta dibuat memenuhi layar dengan CSS
   * (`penuhSemu`).
   */
  const [layarPenuh, setLayarPenuh] = useState(false);
  const [penuhSemu, setPenuhSemu] = useState(false);
  const penuh = layarPenuh || penuhSemu;
  const [panelBuka, setPanelBuka] = useState(false);
  const [tabPanel, setTabPanel] = useState<"lapisan" | "legenda">("lapisan");
  const penuhRef = useRef(false);
  useEffect(() => {
    penuhRef.current = penuh;
  }, [penuh]);
  useEffect(() => {
    const ubah = () => {
      const kini = document.fullscreenElement === wadahLuar.current;
      setLayarPenuh(kini);
      if (!kini) setPanelBuka(false);
    };
    document.addEventListener("fullscreenchange", ubah);
    return () => document.removeEventListener("fullscreenchange", ubah);
  }, []);
  // Layar penuh semu: Esc menutup, gulir halaman dikunci, dan animasi muncul
  // leluhur dimatikan (transform pada leluhur membuat `fixed` ikut terkurung).
  useEffect(() => {
    if (!penuhSemu) return;
    const tombol = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPenuhSemu(false);
        setPanelBuka(false);
      }
    };
    document.addEventListener("keydown", tombol);
    document.documentElement.classList.add("jt-peta-penuh");
    return () => {
      document.removeEventListener("keydown", tombol);
      document.documentElement.classList.remove("jt-peta-penuh");
    };
  }, [penuhSemu]);
  const alihLayarPenuh = async () => {
    const el = wadahLuar.current;
    if (!el) return;
    if (penuh) {
      setPanelBuka(false);
      setPenuhSemu(false);
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => undefined);
      return;
    }
    if (document.fullscreenEnabled && el.requestFullscreen) {
      try {
        await el.requestFullscreen();
        return;
      } catch {
        /* Ditolak peramban: pakai layar penuh semu. */
      }
    }
    setPenuhSemu(true);
  };

  // ?cari= baru saat sudah di /peta (kotak cari navbar dipakai lagi): isi ulang kotak cari.
  const [cariTerakhir, setCariTerakhir] = useState(cariAwal);
  if (cariAwal !== cariTerakhir) {
    setCariTerakhir(cariAwal);
    if (cariAwal) setKueri(cariAwal);
  }

  // ?lapisan= berganti (mis. menu navbar "Bendung" saat sudah di /peta): ikuti.
  // Alamat yang ditulis peta sendiri (lihat efek alamat di bawah) selalu sama
  // dengan pilihan lapisan saat itu, jadi tidak mengubah apa pun.
  const [lapisanTerakhir, setLapisanTerakhir] = useState(lapisanAwal);
  if (lapisanAwal !== lapisanTerakhir) {
    setLapisanTerakhir(lapisanAwal);
    const baru = lapisanDariParameter(lapisanAwal);
    if (baru.size !== aktif.size || [...baru].some((k) => !aktif.has(k))) setAktif(baru);
  }

  /* Pilih fitur (dari klik peta, hasil cari, atau tautan ?pilih=). */
  const pilih = useCallback(
    (i: number | null, { terbang = false }: { terbang?: boolean } = {}) => {
      const peta = petaRef.current;
      const fitur = i === null ? null : (indeksFitur.current.get(i) ?? null);
      setTerpilih(fitur);
      if (peta?.getSource(SUMBER)) terapkanPilihan(peta, fitur ? fitur.properti : null);
      if (fitur) setPengumuman(`Dipilih: ${judulFitur(fitur.properti)}, ${subjudulFitur(fitur.properti)}.`);
      if (!peta || !fitur || !terbang) return;

      const tinggi = wadah.current?.clientHeight ?? 500;
      let padding = { top: 80, bottom: 170, left: 40, right: 40 }; // beranda: kartu singkat di bawah
      if (penuhRef.current) {
        // Layar penuh: rincian di panel kiri (layar lebar) atau lembar bawah (ponsel).
        padding = lebarRef.current
          ? { top: 90, bottom: 60, left: 410, right: 70 }
          : { top: 140, bottom: Math.round(tinggi * 0.55), left: 30, right: 30 };
      } else if (!beranda && lebarRef.current) padding = { top: 90, bottom: 60, left: 410, right: 70 }; // panel rincian di kiri
      else if (!beranda && !lebarRef.current) {
        // Ponsel: lembar rincian menutup bagian bawah layar. Kartu peta
        // digulir ke puncak layar, fitur diletakkan di bagian atasnya.
        wadahLuar.current?.scrollIntoView({ block: "start", behavior: gerakRef.current ? "auto" : "smooth" });
        padding = { top: 120, bottom: Math.round(tinggi * 0.5), left: 30, right: 30 };
      }
      const k = fitur.properti.k;
      if (!k) {
        const opsi = { center: fitur.properti.t, zoom: Math.max(peta.getZoom(), 16.2), padding };
        if (gerakRef.current) peta.jumpTo(opsi);
        else peta.flyTo({ ...opsi, speed: 1.6 });
      } else {
        peta.fitBounds(
          [
            [k[0], k[1]],
            [k[2], k[3]],
          ],
          { padding, maxZoom: 16, animate: !gerakRef.current, duration: 900 },
        );
      }
    },
    [beranda],
  );
  useEffect(() => {
    pilihRef.current = pilih;
  }, [pilih]);

  /*
   * Rincian fitur (rincian-*.json) dimuat sekali per kunjungan: di /peta saat
   * browser senggang setelah ubin pertama tampil, di beranda baru saat
   * pengunjung menyentuh kartu peta atau kotak carinya (pengunjung yang
   * sekadar menggulir beranda tidak mengunduhnya). Tiap berkas diurai lalu
   * memberi giliran ke browser, supaya halaman tetap bisa digulir dan peta
   * tetap bisa digeser.
   */
  const rincianRef = useRef<Promise<void> | null>(null);
  const muatRincian = useCallback(() => {
    rincianRef.current ??= (async () => {
      for (const berkas of BERKAS_RINCIAN) {
        const r = await fetch(`/data/peta/${berkas}?v=${INFO_DATA.versi}`);
        if (!r.ok) throw new Error(`${berkas}: ${r.status}`);
        const daftar = (await r.json()) as RincianFitur[];
        for (const p of daftar) indeksFitur.current.set(p.i, { properti: p });
        await beriGiliran();
      }
    })().catch((e: unknown) => {
      // Boleh dicoba lagi (tombol "Coba Lagi" atau sentuhan berikutnya).
      rincianRef.current = null;
      throw e;
    });
    return rincianRef.current;
  }, []);

  /*
   * Bahan cari (nama dinormalkan, awalan kata, dst. untuk ±10 ribu fitur,
   * ±200 ms di HP kelas menengah) baru dibuat saat kotak cari peta difokus
   * atau diisi, jadi pengunjung yang tidak mencari tidak membayarnya. Dibuat
   * bertahap, PER_GILIRAN fitur lalu memberi giliran ke browser.
   */
  const cariRef = useRef<Promise<void> | null>(null);
  const siapkanCari = useCallback(() => {
    cariRef.current ??= (async () => {
      await muatRincian();
      const semua = [...indeksFitur.current.values()];
      const entri: EntriPeta[] = [];
      for (let a = 0; a < semua.length; a += PER_GILIRAN) {
        await beriGiliran();
        for (const f of semua.slice(a, a + PER_GILIRAN)) entri.push(entriPeta(f.properti));
      }
      setDaftarCari(entri);
    })().catch((e: unknown) => {
      cariRef.current = null;
      throw e;
    });
    return cariRef.current;
  }, [muatRincian]);
  useEffect(() => {
    if (kueri.trim()) siapkanCari().catch(() => undefined);
  }, [kueri, siapkanCari]);

  /**
   * Status "siap" begitu ubin data di layar selesai dimuat (sekali; dipasang
   * lagi oleh tombol "Coba Lagi").
   */
  const tungguUbin = useCallback((peta: PetaMaplibre) => {
    const cek = (e: MapSourceDataEvent) => {
      if (e.sourceId !== SUMBER || !e.isSourceLoaded) return;
      peta.off("sourcedata", cek);
      setStatus("siap");
    };
    peta.on("sourcedata", cek);
  }, []);

  /* Buat peta sekali (beranda: begitu kartunya mendekati layar). */
  useEffect(() => {
    if (!mulai) return;
    let batal = false;
    let peta: PetaMaplibre | null = null;
    let bingkaiKursor = 0;
    (async () => {
      const [{ default: maplibregl }, gaya] = await Promise.all([import("maplibre-gl"), muatGaya()]);
      if (batal || !wadah.current) return;
      const lapang = lebarRef.current;
      peta = new maplibregl.Map({
        container: wadah.current,
        style: gaya,
        bounds: INFO_DATA.batas,
        // Atas lebih lega: kotak cari dan pilihan peta dasar menumpang di sana.
        fitBoundsOptions: { padding: lapang ? { top: 80, bottom: 30, left: 30, right: 30 } : { top: 120, bottom: 20, left: 16, right: 16 } },
        minZoom: 8,
        maxZoom: 19,
        // Peta boleh diputar (user, 29 November 2026: "kok mapnya gabisa
        // diputar putar"): dua jari di layar sentuh, klik kanan atau Ctrl +
        // seret dengan tetikus. Kemiringan 3D tetap mati supaya peta tidak
        // miring tanpa sengaja; tombol kompas mengembalikan arah utara.
        pitchWithRotate: false,
        touchPitch: false,
        cooperativeGestures: beranda,
        attributionControl: { compact: true, customAttribution: ATRIBUSI_DATA },
        locale: LOKAL,
        // Gaya peta dasar dan lapisan data tetap (tidak dari masukan
        // pengunjung), jadi validasi gaya MapLibre (±100 ms di HP kelas
        // menengah, tiap kali peta dibuat) dilewati.
        validateStyle: false,
      });
      petaRef.current = peta;
      peta.addControl(new maplibregl.NavigationControl({ showCompass: true, visualizePitch: false }), "bottom-right");
      if (!beranda) peta.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true } }), "bottom-right");
      // Layar penuh bukan lagi kontrol MapLibre, tetapi tombol bertulisan sendiri (TombolLayarPenuh).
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
      if (!lapang) {
        const atribusi = wadah.current.querySelector(".maplibregl-ctrl-attrib");
        atribusi?.classList.remove("maplibregl-compact-show");
        atribusi?.removeAttribute("open");
      }
      // Ubin data gagal dimuat sebelum peta pernah siap: tampilkan pesan dan tombol "Coba Lagi".
      peta.on("error", (e) => {
        if ((e as { sourceId?: string }).sourceId === SUMBER) setStatus((s) => (s === "siap" ? s : "gagal"));
      });

      peta.on("load", async () => {
        if (!peta) return;
        const labelPertama = peta.getStyle().layers.find((l) => l.type === "symbol")?.id;
        tungguUbin(peta);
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
          // Nomor fitur = id fitur di ubin vektor.
          const i = Number(calon[0].id);
          if (!Number.isInteger(i)) return;
          // Rincian belum termuat (klik pertama di beranda): tunggu dulu, baru buka kartunya.
          if (indeksFitur.current.has(i)) pilihRef.current(i);
          else muatRincian().then(() => !batal && pilihRef.current(i), () => undefined);
        });
        // Kursor tangan di atas fitur. Dicek paling banyak sekali per bingkai,
        // dan tidak sama sekali selama peta bergerak (diseret, diperbesar):
        // dulu queryRenderedFeatures berjalan di tiap mousemove, termasuk
        // sepanjang penyeretan, dan ikut memperlambat gambar peta.
        let titikKursor: { x: number; y: number } | null = null;
        peta.on("mousemove", (e) => {
          titikKursor = e.point;
          if (bingkaiKursor) return;
          bingkaiKursor = requestAnimationFrame(() => {
            bingkaiKursor = 0;
            if (batal || !peta || !titikKursor || peta.isMoving()) return;
            peta.getCanvas().style.cursor = kena(titikKursor, 5).length ? "pointer" : "";
          });
        });
        setCadangan(Boolean(peta.getLayer("latar")));
        setSiapPeta(true);
      });
    })().catch(() => {
      if (!batal) setStatus("gagal");
    });
    return () => {
      batal = true;
      cancelAnimationFrame(bingkaiKursor);
      peta?.remove();
      petaRef.current = null;
    };
  }, [mulai, beranda, muatRincian, tungguUbin]);

  /*
   * /peta: rincian dimuat saat browser senggang setelah ubin pertama tampil,
   * lalu fitur dari ?pilih= dibuka dan peta terbang ke sana. ?pilih= yang
   * sama dengan fitur yang sedang terpilih diabaikan: itu alamat yang ditulis
   * peta sendiri setelah pengunjung mengklik fitur.
   */
  const terpilihRef = useRef<FiturPeta | null>(null);
  useEffect(() => {
    terpilihRef.current = terpilih;
  }, [terpilih]);
  useEffect(() => {
    if (beranda || status !== "siap") return;
    const id = pilihAwal && /^\d+$/.test(pilihAwal) ? Number(pilihAwal) : null;
    return saatSenggang(() => {
      muatRincian().then(
        () => {
          if (id !== null && id !== terpilihRef.current?.properti.i) pilihRef.current(id, { terbang: true });
        },
        () => setStatus("gagal"),
      );
    });
  }, [beranda, status, muatRincian, pilihAwal]);

  /** Beranda: rincian baru diunduh saat kartu peta disentuh atau kotak carinya difokus. */
  const mintaRincian = () => {
    if (beranda) muatRincian().catch(() => setStatus("gagal"));
  };

  useEffect(() => {
    if (siapPeta && petaRef.current) terapkanLapisan(petaRef.current, aktif);
  }, [siapPeta, aktif]);
  useEffect(() => {
    if (siapPeta && petaRef.current) terapkanDasar(petaRef.current, dasar);
  }, [siapPeta, dasar]);

  /* Halaman /peta: alamat halaman mengikuti pilihan, supaya bisa dibagikan. */
  useEffect(() => {
    if (beranda || status !== "siap") return;
    const url = new URL(window.location.href);
    if (aktif.size === SEMUA_LAPISAN.length) url.searchParams.delete("lapisan");
    else url.searchParams.set("lapisan", [...aktif].join(","));
    if (terpilih) url.searchParams.set("pilih", String(terpilih.properti.i));
    else url.searchParams.delete("pilih");
    // ?cari= hanya pengisi awal kotak cari; selanjutnya kueri hidup di state.
    url.searchParams.delete("cari");
    window.history.replaceState(window.history.state, "", url);
  }, [beranda, aktif, terpilih, status]);

  // Selama data belum dimuat, kueri dari ?cari= belum menampilkan "tidak ada yang cocok".
  const hasilCari = useMemo(() => (daftarCari.length ? cari(daftarCari, kueri, BATAS_HASIL) : null), [kueri, daftarCari]);

  const ubahBanyak = (kunci: KunciLapisan[], nyala: boolean) =>
    setAktif((lama) => {
      const baru = new Set(lama);
      for (const k of kunci) {
        if (nyala) baru.add(k);
        else baru.delete(k);
      }
      return baru;
    });
  const ubahLapisan = (kunci: KunciLapisan, nyala: boolean) => ubahBanyak([kunci], nyala);
  const pilihHasil = (i: number) => {
    setKueri("");
    pilih(i, { terbang: true });
  };
  const kirimCari = () => {
    if (hasilCari?.hasil[0]) pilihHasil(hasilCari.hasil[0].properti.i);
  };

  const idPanel = `panel-melayang-${varian}`;
  const isiPanel = (
    <IsiPanelMelayang
      tab={tabPanel}
      onTab={setTabPanel}
      aktif={aktif}
      onUbah={ubahLapisan}
      onSemuaBangunan={(nyala) => ubahBanyak(KUNCI_TITIK, nyala)}
      tema={tema}
    />
  );

  const tombolTutup = (label: string) => (
    <button
      type="button"
      onClick={() => pilih(null)}
      aria-label={label}
      className="grid size-9 shrink-0 place-items-center rounded-full text-jt-kabut transition-colors hover:bg-jt-salju hover:text-jt-tinta"
    >
      <X className="size-5" aria-hidden />
    </button>
  );

  return (
    <>
      <div className={cn("grid gap-5 lg:grid-cols-[minmax(0,1fr)_21rem] xl:grid-cols-[minmax(0,1fr)_23rem]", !beranda && "lg:items-start")}>
        {/* Kartu peta. Beranda, layar lebar: tingginya mengikuti kolom Lapisan
            dan Legenda di sampingnya (sel grid meregang, kartu flex-1), jadi
            tepi atas dan bawah keduanya rata (permintaan user 30 November 2026). */}
        <div className={cn(beranda ? "lg:flex lg:flex-col" : "lg:sticky lg:top-24")}>
          <div
            ref={wadahLuar}
            onPointerDownCapture={mintaRincian}
            onFocusCapture={mintaRincian}
            className={cn(
              "peta-jt relative isolate w-full scroll-mt-20 overflow-hidden rounded-[1.75rem] bg-[#e8edf5] ring-1 ring-jt-malam/10",
              beranda
                ? "h-[30rem] sm:h-[34rem] lg:h-auto lg:min-h-[34rem] lg:flex-1"
                : "h-[68svh] min-h-[26rem] lg:h-[calc(100dvh-8.5rem)] lg:min-h-[34rem]",
              penuh && "rounded-none ring-0",
              penuhSemu && "fixed inset-0 z-90 h-dvh min-h-0 lg:h-dvh lg:min-h-0",
            )}
          >
            {/* size-full, bukan absolute inset-0: CSS MapLibre memberi wadah peta position: relative. */}
            <div ref={wadah} className="size-full" />

            {/* Kotak cari dan hasilnya. Ponsel: selebar peta (layar penuh: sisakan
                tempat tombol Tutup), baris tombol di bawahnya. */}
            <div
              // Bahan cari disiapkan begitu kotak cari difokus, sebelum mulai mengetik.
              onFocusCapture={() => siapkanCari().catch(() => undefined)}
              className={cn(
                "absolute left-3 top-3 z-20 sm:left-4 sm:right-auto sm:top-4",
                // Lebarnya disamakan dengan panel di bawahnya (25rem) supaya tepi kanannya segaris.
                penuh
                  ? "right-17 sm:w-[min(25rem,calc(100%-23rem))]"
                  : "right-3 sm:w-[min(22rem,calc(100%-25rem))] xl:w-[min(25rem,calc(100%-25rem))]",
              )}
            >
              <KotakCari kueri={kueri} onUbah={setKueri} onKirim={kirimCari} idHasil="hasil-cari-peta" latar="putih" />
              {hasilCari && (
                <div className="jt-gulir absolute inset-x-0 top-full mt-2 max-h-[min(24rem,55svh)] overflow-y-auto rounded-3xl bg-white p-2 shadow-[0_24px_60px_-24px_rgba(10,31,92,0.5)] ring-1 ring-jt-garis">
                  <HasilCari id="hasil-cari-peta" hasil={hasilCari.hasil} total={hasilCari.total} onPilih={pilihHasil} />
                </div>
              )}
            </div>

            {/* Kanan atas: Layar Penuh (layar sm ke atas) dan Peta | Satelit. */}
            <div className={cn("absolute top-17 z-10 flex items-center gap-2 sm:top-4", penuh ? "right-3 sm:right-33" : "right-3 sm:right-4")}>
              {!penuh && <TombolLayarPenuh onClick={alihLayarPenuh} className="hidden sm:inline-flex" />}
              <TombolDasar dasar={dasar} onUbah={setDasar} />
            </div>
            {/* Ponsel: tombol Layar Penuh di kiri baris kedua. */}
            {!penuh && <TombolLayarPenuh onClick={alihLayarPenuh} className="absolute left-3 top-17 z-10 sm:hidden" />}

            {penuh && (
              <>
                {/* Tombol keluar layar penuh di pojok kanan atas (user: "jadi ga harus pakai Esc"). */}
                <button
                  type="button"
                  onClick={alihLayarPenuh}
                  aria-label="Tutup layar penuh"
                  className="absolute right-3 top-3 z-30 inline-flex h-12 min-w-12 items-center justify-center gap-2 rounded-full bg-jt-malam px-3.5 text-sm font-bold text-white shadow-[0_12px_30px_-12px_rgba(6,19,59,0.7)] ring-1 ring-white/20 transition-colors hover:bg-jt-malam-tua focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-jt-emas/60 sm:right-4 sm:top-4 sm:pr-5"
                >
                  <X className="size-5" aria-hidden />
                  <span className="hidden sm:inline">Tutup</span>
                </button>
                {/* Panel Lapisan & Legenda, bawaannya diringkas jadi kapsul. */}
                {/* Layar lebar: tab tegak di tepi kiri, panel meluncur ke kanan.
                    Ponsel dan tablet: kapsul yang membuka lembar bawah. */}
                {!panelBuka && !terpilih && lebar && (
                  <TombolBukaPanelTegak
                    onClick={() => setPanelBuka(true)}
                    idPanel={idPanel}
                    className="absolute left-0 top-1/2 z-10 -translate-y-1/2"
                  />
                )}
                {!panelBuka && !terpilih && !lebar && (
                  <TombolBukaPanel
                    onClick={() => setPanelBuka(true)}
                    idPanel={idPanel}
                    className="absolute left-3 top-17 z-10 sm:left-4 sm:top-20"
                  />
                )}
                {/* Pembungkus luar = ruang yang boleh dipakai panel (top-20 sampai
                    bottom-11, sama dengan max-h lama calc(100% - 7.75rem)) dan
                    tembus klik. Pembungkus dalam setinggi panel (flex meregangkan
                    aside, dibatasi max-h-full), jadi pegangan Sembunyikan tepat
                    di tengah tepi kanan panel dan ikut meluncur bersamanya. Panel
                    w-100 (dulu w-88, user 2 Desember 2026: "kurang lebar"). */}
                {lebar && panelBuka && !terpilih && !hasilCari && (
                  <div className="pointer-events-none absolute top-20 bottom-11 left-4 z-10 flex items-start">
                    <div className="pointer-events-auto relative flex max-h-full motion-safe:animate-[jt-geser-panel_320ms_cubic-bezier(0.2,0.7,0.2,1)_both]">
                      <aside
                        id={idPanel}
                        aria-label="Lapisan dan keterangan"
                        className="flex w-100 flex-col overflow-clip rounded-3xl bg-white shadow-[0_30px_70px_-30px_rgba(10,31,92,0.55)] ring-1 ring-jt-garis"
                      >
                        <KepalaPanelMelayang />
                        <div className="jt-gulir relative min-h-0 flex-1 overflow-y-auto p-4">{isiPanel}</div>
                      </aside>
                      <TombolSembunyikanPanel
                        onClick={() => setPanelBuka(false)}
                        idPanel={idPanel}
                        className="absolute top-1/2 left-[calc(100%-1px)] -translate-y-1/2"
                      />
                    </div>
                  </div>
                )}
                {/* Ponsel dan tablet: lembar bawah di dalam kartu peta (di luar
                    elemen layar penuh tidak ada yang tampil). */}
                {!lebar && !hasilCari && (terpilih || panelBuka) && (
                  <section
                    id={terpilih ? undefined : idPanel}
                    aria-label={terpilih ? "Rincian" : "Lapisan dan keterangan"}
                    className="jt-pudar-masuk absolute inset-x-0 bottom-0 z-30 flex max-h-[72%] flex-col rounded-t-[1.75rem] bg-white shadow-[0_-24px_60px_-24px_rgba(10,31,92,0.5)]"
                  >
                    <div className="relative flex items-center justify-between px-5 pb-1 pt-4">
                      <span aria-hidden className="absolute left-1/2 top-2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-jt-garis" />
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-jt-kabut">
                        {terpilih ? "Rincian" : "Pilih Layer"}
                      </p>
                      {terpilih ? (
                        tombolTutup("Tutup rincian")
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPanelBuka(false)}
                          aria-label="Sembunyikan panel lapisan dan keterangan"
                          className="grid size-9 shrink-0 place-items-center rounded-full text-jt-kabut transition-colors hover:text-jt-tinta"
                        >
                          <X className="size-5" aria-hidden />
                        </button>
                      )}
                    </div>
                    <div className="jt-gulir relative min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-2">
                      {terpilih ? <KartuRincian fitur={terpilih} idJudul="judul-rincian" /> : isiPanel}
                    </div>
                  </section>
                )}
              </>
            )}

            {/* Rincian sebagai panel di atas peta (layar lebar): halaman /peta, dan
                beranda saat layar penuh. Berhenti di atas baris atribusi.
                overflow-clip, bukan overflow-hidden: kotak overflow-hidden masih
                bisa digulir browser (mis. saat elemen di dalamnya difokus). */}
            {(!beranda || penuh) && lebar && terpilih && !hasilCari && (
              <aside
                aria-label="Rincian"
                className={cn(
                  "jt-turun absolute left-4 top-20 z-10 flex max-h-[calc(100%-7.75rem)] flex-col overflow-clip rounded-3xl bg-white shadow-[0_30px_70px_-30px_rgba(10,31,92,0.55)] ring-1 ring-jt-garis",
                  // Selebar panel melayang (w-100). Halaman /peta di luar layar
                  // penuh pada 1024 sampai 1279 px tetap w-88: kartu petanya
                  // cuma ±600 px, jangan sampai dua pertiganya tertutup.
                  penuh ? "w-100" : "w-88 xl:w-100",
                )}
              >
                <div className="flex items-center justify-between border-b border-jt-garis py-2 pl-5 pr-2">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-jt-kabut">Rincian</p>
                  {tombolTutup("Tutup rincian")}
                </div>
                <div className="jt-gulir relative min-h-0 flex-1 overflow-y-auto px-5 py-4">
                  <KartuRincian fitur={terpilih} idJudul="judul-rincian" />
                </div>
              </aside>
            )}

            {/* Beranda: kartu singkat fitur terpilih, menjauhi tombol peta di kanan
                bawah dan (layar sm ke atas) di atas baris atribusi, yang wajib tampil. */}
            {beranda && !penuh && terpilih && !hasilCari && (
              <KartuSingkat
                fitur={terpilih}
                onTutup={() => pilih(null)}
                className="absolute bottom-3 left-3 right-14 z-10 sm:bottom-11 sm:left-4 sm:right-auto sm:w-88"
              />
            )}

            {status !== "siap" && (
              <div
                role={status === "gagal" ? "alert" : "status"}
                className="absolute bottom-6 left-1/2 z-20 flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-3 rounded-full bg-white px-5 py-3 text-sm font-semibold text-jt-tinta shadow-[0_16px_40px_-16px_rgba(10,31,92,0.55)] ring-1 ring-jt-garis"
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
                        // Peta dasarnya sendiri belum jadi: muat ulang halaman. Kalau hanya datanya,
                        // minta ulang ubin data; rincian ikut dimuat ulang begitu ubin siap.
                        const peta = petaRef.current;
                        if (!siapPeta || !peta) return window.location.reload();
                        setStatus("memuat");
                        tungguUbin(peta);
                        const sumber = peta.getSource<VectorTileSource>(SUMBER);
                        if (sumber) sumber.setTiles(sumber.tiles);
                        if (beranda) mintaRincian();
                      }}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-jt-kobalt px-3.5 py-1.5 text-white hover:bg-jt-kobalt-tua"
                    >
                      <RotateCw className="size-3.5" aria-hidden />
                      Coba Lagi
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Kartu Lapisan dan Keterangan. Judulnya "Keterangan", bukan
            "Legenda" (user, 2 Desember 2026: pakai istilah yang umum di web). */}
        <div className={cn("flex flex-col gap-5", beranda && "sm:grid sm:grid-cols-2 sm:items-start lg:flex lg:items-stretch")}>
          <KartuPanel
            judul="Lapisan"
            idJudul={`judul-lapisan-${varian}`}
            tingkat={beranda ? "h3" : "h2"}
            aksi={beranda ? undefined : <TombolSemuaBangunan aktif={aktif} onSemuaBangunan={(nyala) => ubahBanyak(KUNCI_TITIK, nyala)} />}
          >
            {beranda ? (
              <DaftarLapisanRingkas aktif={aktif} onUbahBanyak={ubahBanyak} />
            ) : (
              <DaftarLapisan aktif={aktif} onUbah={ubahLapisan} />
            )}
          </KartuPanel>
          <KartuPanel judul="Keterangan" idJudul={`judul-legenda-${varian}`} tingkat={beranda ? "h3" : "h2"}>
            <Legenda tema={tema} />
          </KartuPanel>
          {!beranda && <CatatanSumber />}
        </div>
      </div>

      {/* Halaman, ponsel (bukan layar penuh): rincian sebagai lembar di bawah layar. */}
      {!beranda && !lebar && !penuh && terpilih && !hasilCari && (
        <section
          aria-label="Rincian bangunan"
          className="fixed inset-x-0 bottom-0 z-45 flex max-h-[62dvh] flex-col rounded-t-[1.75rem] bg-white shadow-[0_-24px_60px_-24px_rgba(10,31,92,0.5)]"
        >
          <div className="relative flex items-center justify-between px-5 pb-1 pt-4">
            <span aria-hidden className="absolute left-1/2 top-2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-jt-garis" />
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-jt-kabut">Rincian</p>
            {tombolTutup("Tutup rincian")}
          </div>
          <div className="jt-gulir relative flex-1 overflow-y-auto px-5 pb-6">
            <KartuRincian fitur={terpilih} idJudul="judul-rincian" />
          </div>
        </section>
      )}

      <p className="sr-only" aria-live="polite">
        {pengumuman}
      </p>
    </>
  );
}
