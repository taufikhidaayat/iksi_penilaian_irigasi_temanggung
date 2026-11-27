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
 *   public/data/peta/bangunan.geojson        semua bangunan titik (7 jenis)
 *   public/data/peta/jaringan.geojson        saluran, jembatan, pengaman saluran
 *   public/data/peta/daerah-irigasi.geojson  batas daerah irigasi
 *   public/data/peta/cari.json               indeks ringkas kotak cari navbar (tanpa geometri)
 *   src/lib/publik/peta-indeks.json          jumlah per lapisan, versi, batas peta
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
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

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
const tulis = (nama, fitur) => {
  const isi = JSON.stringify({ type: "FeatureCollection", features: fitur });
  writeFileSync(path.join(KELUAR_DATA, nama), isi);
  console.log(`  -> public/data/peta/${nama}  ${(isi.length / 1024).toFixed(0)} KB`);
  return isi;
};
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
const isiSemua = [
  tulis("bangunan.geojson", keluaran.titik),
  tulis("jaringan.geojson", keluaran.garis),
  tulis("daerah-irigasi.geojson", keluaran.area),
  (() => {
    const isi = JSON.stringify({ di: daftarDi, f: barisCari });
    writeFileSync(path.join(KELUAR_DATA, "cari.json"), isi);
    console.log(`  -> public/data/peta/cari.json  ${(isi.length / 1024).toFixed(0)} KB (${barisCari.length} fitur)`);
    return isi;
  })(),
].join("");

indeks.versi = createHash("sha256").update(isiSemua).digest("hex").slice(0, 10);
indeks.diimpor = new Date().toISOString().slice(0, 10);
indeks.sumber = path.basename(FOLDER);
indeks.batas = batas([...keluaran.titik, ...keluaran.garis, ...keluaran.area]);
writeFileSync(KELUAR_INDEKS, `${JSON.stringify(indeks, null, 2)}\n`);
console.log(`  -> src/lib/publik/peta-indeks.json  versi ${indeks.versi}`);
