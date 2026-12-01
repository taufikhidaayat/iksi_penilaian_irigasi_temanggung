#!/usr/bin/env node
/**
 * Mengubah berkas peta GIS dari Dinas (shapefile) menjadi data halaman /peta.
 *
 * Masukan: folder berisi shapefile per lapisan, mis. "PETA DATA Bangunan
 * Irigasi baru" (1.SDY bendung Kab.shp, 2.sdy Saluran Irigasi Kab .shp,
 * 3.bangunan_irigasi_sadapabagi UTM.shp, ...). Berkas dikenali dari kata di
 * namanya (lihat `pola` di LAPISAN), bukan dari nomor urutnya, jadi nomor yang
 * bergeser antarversi tidak masalah.
 * Keluaran:
 *   public/data/peta/ubin/{z}/{x}/{y}.pbf    ubin vektor zoom 8-14 (lapisan daerah-irigasi,
 *                                            jaringan, bangunan) yang digambar peta
 *   public/data/peta/rincian-*.json          properti lengkap + titik wakil, kotak batas,
 *                                            panjang (kotak cari dan kartu rincian peta)
 *   public/data/peta/cari.json               indeks ringkas kotak cari navbar (tanpa geometri)
 *   src/lib/publik/peta-indeks.json          jumlah per lapisan, versi, sidik data, batas peta
 * Sampai November 2026 peta membaca tiga berkas GeoJSON utuh (bangunan,
 * jaringan, daerah-irigasi); berkas itu kini dihapus saat impor (lihat
 * "Ubin vektor" di bawah).
 *
 * Hal yang ditangani:
 *   - Sistem koordinat TIDAK dibaca dari .prj, karena dua berkas Dinas
 *     berlabel salah (saluran berlabel derajat padahal isinya UTM, gorong-gorong
 *     sebaliknya) dan batas D.I. tanpa .prj. Sistemnya ditebak dari angkanya:
 *     nilai di atas 180 berarti UTM zona 49S (Temanggung), selain itu derajat.
 *   - Atribut dirapikan untuk tampilan: kolom tautan foto (jalur C:\ di
 *     komputer Dinas) dibuang, nilai kosong/"-"/0 tidak ditampilkan, huruf
 *     kapital semua dijadikan huruf judul. Kode (Nama Bang, nomenklatur, kode
 *     aset) disalin APA ADANYA, termasuk salah ketiknya; skrip ini tidak
 *     pernah membentuk kode sendiri.
 *   - Garis dan batas wilayah disederhanakan (toleransi beberapa meter) supaya
 *     berkasnya ringan; titik bangunan tidak diubah.
 *   - Kolom yang dibaca tiap lapisan diperiksa dulu (`wajib`). Kalau Dinas
 *     mengganti susunan kolom, skrip berhenti dengan pesan, bukan diam-diam
 *     menghasilkan lapisan tanpa nama dan D.I. (November 2026 berkas saluran
 *     berganti dari 3 kolom menjadi 31 kolom).
 *
 * Pemakaian:
 *   npm run peta:impor -- "../PETA DATA Bangunan Irigasi baru"
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { GeoJSONVT } from "@maplibre/geojson-vt";
import { fromGeojsonVt } from "@maplibre/vt-pbf";
import mapshaper from "mapshaper";

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FOLDER = path.resolve(process.argv[2] ?? path.join(AKAR, "..", "PETA DATA Bangunan Irigasi baru"));
const KELUAR_DATA = path.join(AKAR, "public", "data", "peta");
const KELUAR_INDEKS = path.join(AKAR, "src", "lib", "publik", "peta-indeks.json");

const UTM_49S = "+proj=utm +zone=49 +south +datum=WGS84 +units=m +no_defs";

/* ------------------------------------------------------------------ */
/* Perapi nilai                                                        */
/* ------------------------------------------------------------------ */

const KOSONG = /^(|-|0|null|undefined|tidak ada|tdak ada|tidak ada data)$/i;
const ROMAWI = /^(I|II|III|IV|V|VI|VII|VIII|IX|X)$/;

/** Teks bersih, atau null kalau kosong / "-" / "0" / "Tidak ada". */
function teks(v) {
  if (v === null || v === undefined) return null;
  const s = String(v).replace(/\s+/g, " ").trim();
  return KOSONG.test(s) ? null : s;
}

/** Kata berhuruf kapital semua (3 huruf lebih) dijadikan huruf judul: "BD SIRANDU" -> "BD Sirandu". */
function hurufJudul(s) {
  if (!s) return s;
  return s
    .split(" ")
    .map((k) => (/^[A-Z]{3,}$/.test(k) && !ROMAWI.test(k) ? k[0] + k.slice(1).toLowerCase() : k))
    .join(" ");
}

/**
 * Nilai deskriptif dijadikan huruf kalimat: "PASANGAN BATU" dan "Pasangan Batu"
 * sama-sama menjadi "Pasangan batu". Singkatan kapital di tengah kalimat
 * ("Tipe USBR IV") dibiarkan.
 */
function hurufKalimat(s) {
  if (!s) return s;
  const huruf = s.replace(/[^A-Za-z]/g, "");
  if (huruf.length >= 3 && huruf === huruf.toUpperCase()) return s[0] + s.slice(1).toLowerCase();
  const kata = s.split(" ").map((k, i) => (i > 0 && /^[A-Z][a-z]+$/.test(k) ? k.toLowerCase() : k));
  const hasil = kata.join(" ");
  return hasil[0].toUpperCase() + hasil.slice(1);
}

const ANGKA = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });
/** Angka positif terformat ("11,5"), atau null. */
function angka(v) {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? ANGKA.format(n) : null;
}
/** Angka positif dengan satuan ("11,5 m"), atau null. */
const ukuran = (v, satuan = "m") => (angka(v) ? `${angka(v)} ${satuan}` : null);

/** Nama D.I. dari kolom LAYER/Nama DI: "DI BELIK BOJONGORO TEMANGGUNG" -> "DI Belik Bojongoro Temanggung". */
function namaDI(v) {
  const s = teks(v);
  if (!s || /^bangunan /i.test(s)) return null;
  return hurufJudul(s.replace(/^D\.?\s?I\.?\s+/i, "DI "));
}

/** Pasangan [label, nilai] yang nilainya kosong dibuang. */
function rincian(...pasangan) {
  return pasangan.filter(([, nilai]) => nilai);
}

/** Kata pertama keterangan, mis. "SADAP SdpBg.S.242" -> "SADAP". */
const kataPertama = (v) => (teks(v) ?? "").split(/[\s/]+/)[0].toUpperCase();

/** Nama Bang, atau null kalau kosong/"0". Disalin apa adanya. */
const namaBang = (p) => teks(p["Nama Bang"]);

/**
 * Tiap kata huruf judul: "CORONG kiri" -> "Corong Kiri", "GORONG-GORONG" ->
 * "Gorong-Gorong". Untuk ujung ruas saluran, yang isinya jenis bangunan dan
 * kadang nama ("Bendung Pringapus"); huruf kalimat akan mengecilkan nama itu.
 */
function judulKata(s) {
  if (!s) return s;
  return s.replace(/[A-Za-z]+/g, (k) => (ROMAWI.test(k) ? k : k[0].toUpperCase() + k.slice(1).toLowerCase()));
}

/** Ruas saluran "Sadap → Terjunan" dari bangunan di ujung hulu dan hilirnya, seperti `ruasAset()` di register. */
function ruasSaluran(hulu, hilir) {
  const [a, b] = [judulKata(teks(hulu)), judulKata(teks(hilir))];
  return a || b ? `${a ?? "?"} → ${b ?? "?"}` : null;
}

/** "SAL. IRIGASI SEKUNDER", "Sekunder", "SAL. IRIGASI Tersier" -> "sekunder" / "tersier"; selain itu "lainnya". */
function fungsiSaluran(v) {
  const m = /primer|sekunder|tersier/i.exec(teks(v) ?? "");
  return m ? m[0].toLowerCase() : "lainnya";
}

/* ------------------------------------------------------------------ */
/* Lapisan                                                             */
/* ------------------------------------------------------------------ */

const SUBTIPE_SADAP = {
  SADAP: "Sadap",
  BAGI: "Bagi",
  SUPLESI: "Suplesi",
  CORONG: "Corongan",
  CORONGAN: "Corongan",
  AKHIR: "Akhiran",
  AKHIRAN: "Akhiran",
};
const SUBTIPE_PELIMPAH = { PELIMPAH: "Pelimpah", PEMBUANG: "Pembuang", BUANG: "Pembuang", PENGURAS: "Penguras" };

/**
 * Tiap lapisan: pola nama berkas, jenis geometri, kolom yang wajib ada, dan
 * cara membaca atributnya. `baca` mengembalikan { n: nama, s: subjenis,
 * di: D.I., d: [[label, nilai]] }.
 */
const LAPISAN = [
  {
    kunci: "bendung",
    pola: /bendung/i,
    geometri: "titik",
    wajib: ["LAYER", "Nama Bang", "type_bdgng"],
    baca: (p) => ({
      n: hurufJudul(namaBang(p) ?? teks(p.Keterangan)),
      s: hurufKalimat(teks(p.type_bdgng)) ?? "Bendung",
      di: namaDI(p.LAYER),
      d: rincian(
        ["Mercu", hurufKalimat(teks(p.mercu))],
        ["Lebar mercu", ukuran(p.L_mercu)],
        ["Tinggi bendung", ukuran(p.T_Bend)],
        ["Kolam olak", hurufKalimat(teks(p.kolm_olk))],
        ["Bahan", hurufKalimat(teks(p.mtrial_B))],
        ["Desa", hurufJudul(teks(p.DESA))],
        ["Kecamatan", hurufJudul(teks(p.KECAMATAN))],
        ["UPT", teks(p.UPT) ? `UPT ${teks(p.UPT)}` : null],
        ["Kondisi", hurufKalimat(teks(p.KONDISI) ?? teks(p.Kondisi22))],
        ["Kepemilikan", teks(p.kpemilikan)],
        ["Kode aset", teks(p.kde_aset1)],
      ),
    }),
  },
  {
    kunci: "sadap",
    pola: /sadap/i,
    geometri: "titik",
    wajib: ["LAYER", "Nama Bang", "Keterangan", "nomenk"],
    baca: (p) => ({
      n: namaBang(p),
      s: SUBTIPE_SADAP[kataPertama(p.Keterangan)] ?? "Sadap & bagi",
      di: namaDI(p.LAYER),
      d: rincian(
        ["Nomenklatur", teks(p.nomenk)],
        ["Jumlah pintu", Number(p.jml_pintu) > 0 ? String(p.jml_pintu) : null],
        ["Ukuran pintu", angka(p.L_pintu) && angka(p.T_pintu) ? `${angka(p.L_pintu)} × ${angka(p.T_pintu)} m` : null],
        ["Bahan pintu", hurufKalimat(teks(p.bhn_pintu))],
        ["Penggerak pintu", hurufKalimat(teks(p.dy_angkat))],
        ["Bahan bangunan", hurufKalimat(teks(p.bhn_bngnan))],
        ["Kondisi", hurufKalimat(teks(p.Kndsi_rusk))],
        ["Kepemilikan", teks(p.Kpmlikan)],
        ["Kode aset", teks(p.kode_ast)],
      ),
    }),
  },
  {
    kunci: "pelimpah",
    pola: /pelimpah/i,
    geometri: "titik",
    wajib: ["LAYER", "Nama Bang", "Keterangan", "nomenk"],
    baca: (p) => ({
      n: namaBang(p),
      s: SUBTIPE_PELIMPAH[kataPertama(p.Keterangan)] ?? "Pelimpah & pembuang",
      di: namaDI(p.LAYER),
      d: rincian(
        ["Nomenklatur", teks(p.nomenk)],
        ["Saluran", teks(p.di_saluran)],
        ["Lebar pelimpah", ukuran(p.L_plmph)],
        ["Tinggi jatuh", ukuran(p.T_Jatuh)],
        ["Bahan bangunan", hurufKalimat(teks(p.bhn_bngnan))],
        ["Kondisi", hurufKalimat(teks(p.Kndsi_rusk))],
        ["Kepemilikan", teks(p.Kpmlikan)],
        ["Kode aset", teks(p.kode_ast)],
      ),
    }),
  },
  {
    kunci: "terjunan",
    pola: /terjunan/i,
    geometri: "titik",
    wajib: ["LAYER", "Nama Bang", "Keterangan"],
    baca: (p) => ({
      n: namaBang(p),
      s: "Terjunan",
      di: namaDI(p.LAYER),
      d: rincian(
        ["Nomenklatur", teks(p.Keterangan)?.replace(/^TERJUNAN\s+/i, "") ?? null],
        ["Saluran", teks(p.Saluran)],
        ["Tinggi terjunan", ukuran(p.T_trjun)],
        ["Lebar", ukuran(p.L_bngn)],
        ["Bahan bangunan", hurufKalimat(teks(p.bhn_bngnan))],
        ["Kondisi", hurufKalimat(teks(p.kndisi_rsk))],
        ["Kepemilikan", teks(p.Kepemiikan)],
        ["Kode aset", teks(p.Kode_aset)],
      ),
    }),
  },
  {
    kunci: "talang",
    pola: /talang/i,
    geometri: "titik",
    wajib: ["LAYER", "Nama Bang", "noment"],
    baca: (p) => ({
      n: namaBang(p),
      s: "Talang",
      di: namaDI(p.LAYER),
      d: rincian(
        ["Nomenklatur", teks(p.noment)],
        ["Melintasi", hurufKalimat(teks(p.yg_dsbrgi))],
        ["Panjang", ukuran(p.P_tlng)],
        ["Lebar", ukuran(p.L_tlng)],
        ["Tinggi", ukuran(p.T_tlng)],
        ["Bahan bangunan", hurufKalimat(teks(p.Bhn_bngnan))],
        ["Kepemilikan", teks(p.Kepmilikan)],
        ["Kode aset", teks(p.kode_ast)],
      ),
    }),
  },
  {
    kunci: "gorong-gorong",
    pola: /gorong/i,
    geometri: "titik",
    wajib: ["LAYER", "Nama Bang", "Keterangan"],
    baca: (p) => ({
      n: namaBang(p),
      s: "Gorong-gorong",
      di: namaDI(p.LAYER),
      // Kolom tinggi (T_grng) tidak ditampilkan: satuannya bercampur
      // (mis. 90 di samping 2,1), jadi tidak bisa dibaca dengan aman.
      d: rincian(
        ["Nomenklatur", teks(p.Keterangan)?.replace(/^GORONG-GORONG\s+/i, "") ?? null],
        ["Saluran", teks(p.Saluran)],
        ["Panjang", ukuran(p.P_grng)],
        ["Lebar", ukuran(p.Lebr_grng)],
        ["Bahan bangunan", hurufKalimat(teks(p.bhn_bngnan))],
        ["Kepemilikan", teks(p.Kepemiikan)],
        ["Kode aset", teks(p.Kode_aset)],
      ),
    }),
  },
  {
    kunci: "ukur",
    pola: /ukur/i,
    geometri: "titik",
    wajib: ["LAYER", "Nama Bang"],
    baca: (p) => ({
      n: namaBang(p),
      s: "Bangunan ukur",
      di: namaDI(p.LAYER),
      d: rincian(["Keterangan", hurufKalimat(teks(p.Keterangan))], ["Bahan bangunan", hurufKalimat(teks(p.Bhn_bngnan))]),
    }),
  },
  {
    // Berkas ruas per ruas (November 2026, "2.sdy Saluran Irigasi Kab"): satu
    // baris = satu ruas di antara dua bangunan, seperti register aset. Berkas
    // lama ("3.Saluran Irigasi SDY", 505 garis panjang) hanya punya kolom
    // `Fungsi Sal` dan `Nama DI`.
    kunci: "saluran",
    pola: /saluran irigasi/i,
    geometri: "garis",
    sederhana: 2,
    wajib: ["NAME", "Nama Bang", "Idt_salur", "NUM", "panjang", "R_sal_bng", "R_sal_bng2"],
    baca: (p) => ({
      n: namaBang(p),
      f: fungsiSaluran(p.Idt_salur),
      di: namaDI(p.NAME),
      // Panjang dari kolom `panjang` (meter, hitungan GIS Dinas). Kartu peta
      // baru menghitung sendiri dari garisnya bila kolom ini kosong.
      d: rincian(
        ["Nomenklatur", teks(p.NUM)],
        ["Panjang", ukuran(p.panjang)],
        ["Ruas", ruasSaluran(p.R_sal_bng, p.R_sal_bng2)],
        ["Lebar tanah", ukuran(p["Lebar tnh"])],
        ["Lebar rata-rata", ukuran(p["Lebar rata"])],
        ["Tipe profil", hurufKalimat(teks(p.tipe_prof))],
        ["Tipe lining", hurufKalimat(teks(p.tipe_linin))],
        ["Kondisi", hurufKalimat(teks(p.ketr_rusak))],
        ["Kepemilikan", teks(p.kpmlikan)],
        ["Kode aset", teks(p.kode_ast)],
      ),
    }),
  },
  {
    kunci: "jembatan",
    pola: /jembatan/i,
    geometri: "garis",
    wajib: ["Nama DI", "Nama Bang"],
    baca: (p) => ({ n: namaBang(p), s: "Jembatan", di: namaDI(p["Nama DI"]) }),
  },
  {
    kunci: "pengaman",
    pola: /pengaman/i,
    geometri: "garis",
    wajib: ["Nama DI", "Nama Bang", "Nama Bangn"],
    baca: (p) => ({
      n: namaBang(p),
      s: hurufKalimat(teks(p["Nama Bangn"])?.toLowerCase()) ?? "Pengaman saluran",
      di: namaDI(p["Nama DI"]),
    }),
  },
  {
    kunci: "daerah-irigasi",
    pola: /daerah irigasi/i,
    geometri: "area",
    // 8 m: dari 174 ribu titik sudut menjadi sekitar 69 ribu (363 KB gzip),
    // bentuknya masih tepat sampai tingkat jalan desa.
    sederhana: 8,
    wajib: ["Nama DI", "L permen14"],
    baca: (p) => ({
      n: teks(p["Nama DI"]),
      luas: Number(p["L permen14"]) > 0 ? Number(p["L permen14"]) : null,
      kode: teks(p["KODE DI"]),
      kepmen: teks(p["No kepmen"]),
    }),
  },
];

/* ------------------------------------------------------------------ */
/* Pembacaan shapefile                                                 */
/* ------------------------------------------------------------------ */

/** Kotak batas dari header .shp (byte 36 sampai 68). */
function kotakShp(berkas) {
  const b = readFileSync(berkas);
  return [b.readDoubleLE(36), b.readDoubleLE(44), b.readDoubleLE(52), b.readDoubleLE(60)];
}

/**
 * Shapefile -> FeatureCollection WGS84. .prj sengaja tidak ikut dibaca
 * (lihat catatan di atas berkas). `sederhana` = toleransi penyederhanaan
 * dalam meter, dikerjakan selagi masih UTM.
 */
async function bacaShapefile(berkasShp, sederhana) {
  const dasar = berkasShp.slice(0, -4);
  const kotak = kotakShp(berkasShp);
  const utm = kotak.some((v) => Math.abs(v) > 180);
  const masukan = {};
  for (const ext of ["shp", "shx", "dbf"]) masukan[`lapis.${ext}`] = readFileSync(`${dasar}.${ext}`);
  masukan["lapis.cpg"] = "UTF-8";

  const langkah = ["-i lapis.shp"];
  if (utm) {
    langkah.push(`-proj init='${UTM_49S}' '${UTM_49S}'`);
    if (sederhana) langkah.push(`-simplify interval=${sederhana} planar keep-shapes`);
    langkah.push("-proj wgs84");
  } else {
    langkah.push("-proj init=wgs84 wgs84");
    if (sederhana) langkah.push(`-simplify interval=${sederhana} keep-shapes`);
  }
  langkah.push("-o keluar.json format=geojson precision=0.000001");
  const hasil = await mapshaper.applyCommands(langkah.join(" "), masukan);
  return { gj: JSON.parse(hasil["keluar.json"]), utm };
}

/** Koordinat dibulatkan; titik Z (ketinggian) dibuang. */
function bulatkan(koordinat, desimal) {
  if (typeof koordinat[0] === "number") return [Number(koordinat[0].toFixed(desimal)), Number(koordinat[1].toFixed(desimal))];
  return koordinat.map((k) => bulatkan(k, desimal));
}

function batas(fitur) {
  const k = [Infinity, Infinity, -Infinity, -Infinity];
  const kunjungi = (c) => {
    if (typeof c[0] === "number") {
      k[0] = Math.min(k[0], c[0]);
      k[1] = Math.min(k[1], c[1]);
      k[2] = Math.max(k[2], c[0]);
      k[3] = Math.max(k[3], c[1]);
    } else c.forEach(kunjungi);
  };
  for (const f of fitur) kunjungi(f.geometry.coordinates);
  return k.map((v) => Number(v.toFixed(4)));
}

/* ------------------------------------------------------------------ */
/* Jalankan                                                            */
/* ------------------------------------------------------------------ */

const berkasShp = readdirSync(FOLDER).filter((f) => f.toLowerCase().endsWith(".shp"));
const keluaran = { titik: [], garis: [], area: [] };
const indeks = { lapisan: {} };
let id = 0;

for (const lap of LAPISAN) {
  const cocok = berkasShp.filter((f) => lap.pola.test(f));
  if (cocok.length !== 1) {
    throw new Error(`Lapisan "${lap.kunci}": ${cocok.length} berkas cocok (${cocok.join(", ") || "tidak ada"}). Periksa nama berkas.`);
  }
  const { gj, utm } = await bacaShapefile(path.join(FOLDER, cocok[0]), lap.sederhana);
  const adaKolom = new Set(gj.features.flatMap((f) => Object.keys(f.properties ?? {})));
  const hilang = lap.wajib.filter((k) => !adaKolom.has(k));
  if (hilang.length) {
    throw new Error(
      `Lapisan "${lap.kunci}" (${cocok[0]}): kolom ${hilang.map((k) => `"${k}"`).join(", ")} tidak ada. ` +
        `Kolom berkas: ${[...adaKolom].join(", ")}. Susunan kolom Dinas berubah; sesuaikan \`baca\` lapisan ini.`,
    );
  }
  const desimal = lap.geometri === "titik" ? 6 : 5;
  const fitur = gj.features
    .filter((f) => f.geometry)
    .map((f) => {
      const p = lap.baca(f.properties ?? {});
      const properti = { i: id++, l: lap.kunci };
      for (const [k, v] of Object.entries(p)) if (v !== null && v !== undefined && !(Array.isArray(v) && !v.length)) properti[k] = v;
      return { type: "Feature", properties: properti, geometry: { type: f.geometry.type, coordinates: bulatkan(f.geometry.coordinates, desimal) } };
    });
  keluaran[lap.geometri].push(...fitur);

  const subjenis = {};
  for (const f of fitur) if (f.properties.s ?? f.properties.f) subjenis[f.properties.s ?? f.properties.f] = (subjenis[f.properties.s ?? f.properties.f] ?? 0) + 1;
  indeks.lapisan[lap.kunci] = {
    jumlah: fitur.length,
    ...(lap.kunci === "daerah-irigasi"
      ? { luasHa: Math.round(fitur.reduce((a, f) => a + (f.properties.luas ?? 0), 0)) }
      : { subjenis }),
  };
  console.log(`${lap.kunci.padEnd(15)} ${String(fitur.length).padStart(5)} fitur  (${cocok[0]}, ${utm ? "UTM 49S" : "derajat"})`);
}

mkdirSync(KELUAR_DATA, { recursive: true });

// Indeks ringkas untuk kotak cari situs di navbar: tanpa geometri, hanya bahan
// cari (lihat entriPeta di src/components/publik/peta/cari-peta.ts). Tiap baris
// [i, lapisan, nama, subjenis, fungsi, nomor D.I., kode D.I., nomenklatur,
// kode aset]; nama D.I. disimpan sekali di `di`, nilai kosong di ujung dibuang.
const daftarDi = [];
const nomorDi = new Map();
const rujukDi = (nama) => {
  if (!nama) return -1;
  if (!nomorDi.has(nama)) nomorDi.set(nama, daftarDi.push(nama) - 1);
  return nomorDi.get(nama);
};
const nilaiRincian = (p, label) => p.d?.find(([l]) => l === label)?.[1] ?? null;
const barisCari = [...keluaran.titik, ...keluaran.garis, ...keluaran.area].map(({ properties: p }) => {
  const baris = [p.i, p.l, p.n ?? null, p.s ?? null, p.f ?? null, rujukDi(p.di), p.kode ?? null, nilaiRincian(p, "Nomenklatur"), nilaiRincian(p, "Kode aset")];
  while (baris.at(-1) === null || baris.at(-1) === -1) baris.pop();
  return baris;
});
const isiCari = JSON.stringify({ di: daftarDi, f: barisCari });
writeFileSync(path.join(KELUAR_DATA, "cari.json"), isiCari);
console.log(`  -> public/data/peta/cari.json  ${(isiCari.length / 1024).toFixed(0)} KB (${barisCari.length} fitur)`);

/*
 * Sidik data: hash isi fitur (properti + geometri) dan indeks cari, dihitung
 * persis seperti `versi` sebelum Desember 2026 (saat data masih dikirim
 * sebagai tiga berkas GeoJSON). Selama sidiknya sama, isi data Dinas tidak
 * berubah, jadi tanggal `diimpor` (tampil sebagai "diperbarui ..." di /peta)
 * dipertahankan walau skrip dijalankan ulang atau format keluarannya diganti.
 */
const sidik = createHash("sha256")
  .update(
    [keluaran.titik, keluaran.garis, keluaran.area].map((f) => JSON.stringify({ type: "FeatureCollection", features: f })).join("") +
      isiCari,
  )
  .digest("hex")
  .slice(0, 10);

/* ------------------------------------------------------------------ */
/* Ubin vektor untuk peta (sejak 1 Desember 2026)                       */
/* ------------------------------------------------------------------ */

/*
 * Peta tidak lagi menerima tiga berkas GeoJSON (6,6 MB) utuh. MapLibre 5
 * menyalin data GeoJSON dari dan ke utas utama (serialisasi `setData` objek,
 * dan data berbasis URL tetap dikirim balik oleh worker), dan di HP kelas
 * menengah itu membekukan halaman sampai 1,7 detik. Gantinya ubin vektor
 * (Mapbox Vector Tile) per zoom 8 sampai 14, dibuat sekali di sini dengan
 * pustaka yang sama yang dipakai MapLibre di dalam (geojson-vt + vt-pbf), jadi
 * hasil gambarnya sama. Lewat zoom 14 MapLibre memperbesar ubin zoom 14.
 *
 * - Satu set ubin berisi tiga lapisan: daerah-irigasi, jaringan, bangunan.
 * - Properti dipangkas ke yang dipakai gaya peta: l (jenis), f (fungsi
 *   saluran, untuk lebar garis), n (nama, untuk label); nomor fitur ada di
 *   id fitur ubin. Nama hanya
 *   ikut di zoom tempat labelnya tampil (D.I. mulai 12, saluran dan bangunan
 *   di ubin 14), jadi ubin zoom rendah yang memuat seluruh kabupaten tetap
 *   kecil. Rincian lengkap ada di rincian-*.json, dimuat saat dibutuhkan.
 * - Zoom 8-13 disederhanakan dengan toleransi bawaan MapLibre untuk GeoJSON
 *   (0,375 px); zoom 14 nyaris tanpa penyederhanaan (1/8192 ubin, ±0,3 m)
 *   supaya garis tetap halus saat diperbesar sampai zoom 19.
 * - Ubin di dalam batas data yang kosong ditulis sebagai berkas 0 byte, supaya
 *   tidak ada permintaan 404 (MapLibre membacanya sebagai ubin kosong).
 */
/** Kotak batas tepat [barat, selatan, timur, utara] sebuah geometri (tanpa pembulatan). */
const kotakBatasTepat = (g) => {
  const k = [Infinity, Infinity, -Infinity, -Infinity];
  const kunjungi = (c) => {
    if (typeof c[0] === "number") {
      k[0] = Math.min(k[0], c[0]);
      k[1] = Math.min(k[1], c[1]);
      k[2] = Math.max(k[2], c[0]);
      k[3] = Math.max(k[3], c[1]);
    } else c.forEach(kunjungi);
  };
  kunjungi(g.coordinates);
  return k;
};

const UBIN = { minzoom: 8, maxzoom: 14, extent: 8192 };
const KELUAR_UBIN = path.join(KELUAR_DATA, "ubin");
const pilihKolom = (p, kolom) => Object.fromEntries(kolom.filter((k) => p?.[k] !== undefined).map((k) => [k, p[k]]));
// Nomor fitur `i` menjadi id fitur ubin (promoteId), tidak disimpan lagi
// sebagai properti: di ubin zoom rendah yang memuat ±10 ribu fitur, nilai
// unik per fitur itu memakan puluhan KB. Peta membacanya lewat feature.id.
const SUSUNAN_UBIN = [
  { nama: "daerah-irigasi", fitur: keluaran.area, buffer: 256, kolom: (z) => (z >= 12 ? ["l", "n"] : ["l"]) },
  { nama: "jaringan", fitur: keluaran.garis, buffer: 256, kolom: (z) => (z >= 14 ? ["l", "f", "n"] : ["l", "f"]) },
  // Buffer titik lebih lebar: ikon bangunan di tepi ubin tidak terpotong.
  { nama: "bangunan", fitur: keluaran.titik, buffer: 512, kolom: (z) => (z >= 14 ? ["l", "n"] : ["l"]) },
].map((s) => {
  const fc = {
    type: "FeatureCollection",
    features: s.fitur.map((f) => ({ type: "Feature", properties: pilihKolom(f.properties, ["i", "l", "f", "n"]), geometry: f.geometry })),
  };
  const opsi = { extent: UBIN.extent, buffer: s.buffer, promoteId: "i", indexMaxZoom: 10 };
  return {
    ...s,
    kasar: new GeoJSONVT(fc, { ...opsi, maxZoom: UBIN.maxzoom - 1, tolerance: 6 }),
    halus: new GeoJSONVT(fc, { ...opsi, maxZoom: UBIN.maxzoom, tolerance: 1 }),
  };
});

const lon2x = (lon, z) => Math.floor(((lon + 180) / 360) * 2 ** z);
const lat2y = (lat, z) => {
  const r = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z);
};

const semuaFitur = [...keluaran.titik, ...keluaran.garis, ...keluaran.area];
indeks.batas = batas(semuaFitur);
// Batas sumber ubin di MapLibre: kotak batas tepat yang dibulatkan KE LUAR, supaya
// fitur paling tepi tidak jatuh di ubin yang tidak pernah diminta.
const batasUbin = semuaFitur.map((f) => kotakBatasTepat(f.geometry)).reduce((a, k) => [Math.min(a[0], k[0]), Math.min(a[1], k[1]), Math.max(a[2], k[2]), Math.max(a[3], k[3])]);
const batasUbinBulat = [Math.floor(batasUbin[0] * 1e6) / 1e6, Math.floor(batasUbin[1] * 1e6) / 1e6, Math.ceil(batasUbin[2] * 1e6) / 1e6, Math.ceil(batasUbin[3] * 1e6) / 1e6];
rmSync(KELUAR_UBIN, { recursive: true, force: true });
const hashUbin = createHash("sha256");
let jumlahUbin = 0;
let jumlahKosong = 0;
let besarUbin = 0;
let ubinTerbesar = 0;
for (let z = UBIN.minzoom; z <= UBIN.maxzoom; z++) {
  const [barat, selatan, timur, utara] = batasUbinBulat;
  for (let x = lon2x(barat, z); x <= lon2x(timur, z); x++) {
    mkdirSync(path.join(KELUAR_UBIN, String(z), String(x)), { recursive: true });
    for (let y = lat2y(utara, z); y <= lat2y(selatan, z); y++) {
      const lapis = {};
      for (const s of SUSUNAN_UBIN) {
        const t = (z < UBIN.maxzoom ? s.kasar : s.halus).getTile(z, x, y);
        if (!t?.features.length) continue;
        lapis[s.nama] = { ...t, features: t.features.map((f) => ({ ...f, tags: pilihKolom(f.tags, s.kolom(z)) })) };
      }
      const isi = Object.keys(lapis).length ? Buffer.from(fromGeojsonVt(lapis, { version: 2, extent: UBIN.extent })) : Buffer.alloc(0);
      writeFileSync(path.join(KELUAR_UBIN, String(z), String(x), `${y}.pbf`), isi);
      hashUbin.update(`${z}/${x}/${y}:`).update(isi);
      jumlahUbin++;
      if (!isi.length) jumlahKosong++;
      besarUbin += isi.length;
      ubinTerbesar = Math.max(ubinTerbesar, isi.length);
    }
  }
}
console.log(
  `  -> public/data/peta/ubin/  ${jumlahUbin} ubin zoom ${UBIN.minzoom}-${UBIN.maxzoom} (${jumlahKosong} kosong), ` +
    `total ${(besarUbin / 1024).toFixed(0)} KB, terbesar ${(ubinTerbesar / 1024).toFixed(0)} KB`,
);

/* ------------------------------------------------------------------ */
/* Rincian untuk kotak cari dan kartu rincian peta                     */
/* ------------------------------------------------------------------ */

/** Titik wakil: titiknya sendiri, titik tengah garis, atau tengah kotak batas area. */
function titikWakil(g) {
  if (g.type === "Point") return g.coordinates;
  if (g.type === "LineString") return g.coordinates[Math.floor(g.coordinates.length / 2)];
  if (g.type === "MultiLineString") return g.coordinates[0][Math.floor(g.coordinates[0].length / 2)];
  const k = kotakBatasTepat(g);
  return [(k[0] + k[2]) / 2, (k[1] + k[3]) / 2];
}

/** Panjang garis dalam meter (rumus haversine). */
function panjangGaris(g) {
  const garis = g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : [];
  let m = 0;
  const rad = Math.PI / 180;
  for (const g1 of garis) {
    for (let i = 1; i < g1.length; i++) {
      const [x1, y1] = g1[i - 1];
      const [x2, y2] = g1[i];
      const a = Math.sin(((y2 - y1) * rad) / 2) ** 2 + Math.cos(y1 * rad) * Math.cos(y2 * rad) * Math.sin(((x2 - x1) * rad) / 2) ** 2;
      m += 2 * 6371008 * Math.asin(Math.sqrt(a));
    }
  }
  return m;
}

/*
 * Semua properti fitur tanpa geometri, plus hasil hitung geometri yang
 * dibutuhkan halaman: t = titik wakil [bujur, lintang] (koordinat kartu
 * rincian, petunjuk arah, terbang ke titik), k = kotak batas garis dan area
 * (terbang ke fitur), pj = panjang garis dari peta dalam meter (hanya bila
 * berkas Dinas tidak mencantumkan Panjang). Dipisah per kelompok supaya tiap
 * berkas cepat diurai di browser.
 */
const keRincian = ({ properties: p, geometry: g }) => {
  const r = { ...p, t: titikWakil(g).map((v) => Number(v.toFixed(6))) };
  if (g.type !== "Point") r.k = kotakBatasTepat(g).map((v) => Number(v.toFixed(6)));
  // Panjang tidak dibulatkan: kartu rincian membulatkannya sendiri, dan pembulatan
  // dua kali bisa menggeser 1 m (22,48 -> 22,5 -> 23). Hanya ±58 garis yang memakainya.
  if ((g.type === "LineString" || g.type === "MultiLineString") && !nilaiRincian(p, "Panjang")) r.pj = panjangGaris(g);
  return r;
};
const isiRincian = [];
for (const [nama, fitur] of [
  ["rincian-bangunan.json", keluaran.titik],
  ["rincian-jaringan.json", keluaran.garis],
  ["rincian-daerah-irigasi.json", keluaran.area],
]) {
  const isi = JSON.stringify(fitur.map(keRincian));
  writeFileSync(path.join(KELUAR_DATA, nama), isi);
  isiRincian.push(isi);
  console.log(`  -> public/data/peta/${nama}  ${(isi.length / 1024).toFixed(0)} KB`);
}

// Berkas GeoJSON lama tidak dipakai lagi.
for (const lama of ["bangunan.geojson", "jaringan.geojson", "daerah-irigasi.geojson"]) rmSync(path.join(KELUAR_DATA, lama), { force: true });

let indeksLama = null;
try {
  indeksLama = JSON.parse(readFileSync(KELUAR_INDEKS, "utf8"));
} catch {
  /* Impor pertama. */
}
// Indeks sebelum Desember 2026 belum punya `sidik`; `versi`-nya dihitung dengan cara yang sama.
const sidikLama = indeksLama?.sidik ?? indeksLama?.versi;

indeks.versi = createHash("sha256")
  .update(hashUbin.digest("hex") + isiRincian.join("") + isiCari)
  .digest("hex")
  .slice(0, 10);
indeks.sidik = sidik;
indeks.diimpor = sidikLama === sidik && indeksLama?.diimpor ? indeksLama.diimpor : new Date().toISOString().slice(0, 10);
indeks.sumber = path.basename(FOLDER);
indeks.ubin = { minzoom: UBIN.minzoom, maxzoom: UBIN.maxzoom, batas: batasUbinBulat };
writeFileSync(KELUAR_INDEKS, `${JSON.stringify(indeks, null, 2)}\n`);
console.log(
  `  -> src/lib/publik/peta-indeks.json  versi ${indeks.versi}, sidik data ${sidik}` +
    (sidikLama === sidik ? ` (data tidak berubah, tanggal impor tetap ${indeks.diimpor})` : ""),
);
