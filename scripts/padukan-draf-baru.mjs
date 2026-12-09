#!/usr/bin/env node
/**
 * Memadukan berkas GIS terbaru (data/aset-draf-baru/) ke Data Aset Draf.
 *
 * Dinas mengirim versi baru tujuh berkas draf (November 2026). Titiknya sama
 * dengan draf lama, tetapi kolomnya dirampingkan jadi 10-11 dan D.I.-nya sudah
 * dibetulkan: dulu D.I. dibaca dari nomor aset yang sering salah, sekarang ada
 * kolom nomor D.I. sendiri. Atas permintaan Dinas, isi draf lama TIDAK diganti.
 * Tiap baris lama dipasangkan dengan barisnya di berkas terbaru, lalu diberi
 * empat kolom baru di depan:
 *
 *   Nomor DI   nomor D.I. hasil koreksi
 *   Nama DI    nama D.I. menurut berkas terbaru
 *   UPT        "Regional 1" .. "Regional 6"
 *   Nama Bang  penamaan baru, mis. "Sd.Smg.07" (sadap ke-7 D.I. Simonggang)
 *
 * Baris yang hanya ada di berkas terbaru ikut ditambahkan. Kolom lama yang
 * tidak punya isi untuk baris itu dibiarkan kosong, dan tampil "-".
 *
 * Pasangan dicari lewat:
 *   - koordinat X/Y sampai 6 desimal untuk bangunan titik. Setiap titik
 *     berkoordinat di berkas terbaru ketemu pasangannya di draf lama;
 *   - panjang ruas sampai 6 desimal untuk saluran. Berkas terbarunya tidak
 *     berkoordinat, tetapi panjangnya hasil hitungan GIS bersepuluh desimal,
 *     jadi praktis unik;
 *   - khusus bendung tanpa koordinat: nama bendung yang sama persis, lalu
 *     nomor D.I. yang sama bila di D.I. itu hanya tersisa satu bendung di
 *     kedua sisi (bendung yang namanya diubah, mis. "PMA GEMPOL (MA)" menjadi
 *     "PMA GEMPOL").
 *
 * Kunci yang sama dipakai beberapa baris lama (titik/panjang kembar) dipilih
 * menurut kemiripan isi kolom lainnya, lalu menurut urutan baris.
 *
 * Kolom yang digantikan, bukan ditambah:
 *   - Bendung Baru: `Nomer DI` dan `UPT` lama (UPT lama masih pembagian lama
 *     di 387 baris) digantikan Nomor DI dan UPT hasil koreksi;
 *   - Tanah Saluran (dulu): tidak ada di berkas terbaru. `Nomer DI`-nya
 *     sendiri dipindah ke Nomor DI, lalu Nama DI dan UPT dicocokkan dari
 *     nomor itu. Drafnya dihapus 9 Desember 2026 (lihat TANPA_BERKAS).
 *
 * Nomor aset (`kode`) ikut menyesuaikan segmen wilayahnya (2 digit UPT +
 * 3 digit nomor D.I.) dengan D.I. hasil koreksi, persis seperti
 * `ganti-aset-bendung` dulu. Nomor asli berkas (`kode_draf`) tidak disentuh
 * dan tetap bisa dicari.
 *
 * Baris yang pernah disunting manual (`diedit_manual`) dijaga: nomor asetnya
 * hanya disesuaikan digit UPT-nya bila D.I. di nomor itu sudah sama dengan
 * Nomor DI, dan pada jalan ulang keempat kolom barunya tidak ditimpa.
 *
 * Aman diulang. Baris sisipan jalan sebelumnya dikenali lewat
 * `dari_berkas_baru` + `urutan`, jadi tidak tersisip dua kali. Sebelum apa pun
 * ditulis, seluruh baris draf disalin ke data/cadangan/, dan semua perubahan
 * ditulis dalam satu transaksi: gagal di tengah berarti tidak ada yang berubah.
 *
 * Pemakaian:
 *   node scripts/padukan-draf-baru.mjs --periksa   # rencana saja, tanpa menulis
 *   node scripts/padukan-draf-baru.mjs             # jalankan
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

import ExcelJS from "exceljs";
import pg from "pg";

function muatEnv(berkas) {
  try {
    for (const baris of readFileSync(resolve(process.cwd(), berkas), "utf8").split("\n")) {
      const cocok = baris.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (!cocok) continue;
      const [, k, v] = cocok;
      if (!process.env[k]) process.env[k] = v.replace(/^["']|["']$/g, "");
    }
  } catch {
    /* boleh tidak ada */
  }
}
muatEnv(".env.local");

const HANYA_PERIKSA = process.argv.includes("--periksa");
const DIR = "data/aset-draf-baru";
const DIR_CADANGAN = "data/cadangan";

/** Kolom baru, dipasang paling depan di setiap jenis draf dengan urutan ini. */
const KOLOM_BARU = ["Nomor DI", "Nama DI", "UPT", "Nama Bang"];

/**
 * Berkas terbaru per jenis draf.
 *
 * `padanan`: kolom berkas terbaru yang namanya berbeda dari kolom lama padahal
 * isinya sama. Dipakai mengisi baris yang hanya ada di berkas terbaru. Tiap
 * padanan diperiksa pada pasangan yang cocok koordinat/panjang:
 *   Bahan Konstruksi (bendung) = mtrial_B      558 dari 558 sama
 *   Awal Saluran               = R_sal_bng    4.521 dari 4.522 sama
 *   Akhir Saluran              = R_sal_bng2   4.521 dari 4.522 sama
 *   bhn bngnan (gorong)        = bhn_bngnan     546 dari 546 sama
 * Nama Bang bendung berisi nama bendung, sama dengan `Keterangan` lama
 * ("BD AJI PLUMBON"). `ganti-aset-bendung` mengenali bendung sisipannya lewat
 * `Keterangan`, jadi kolom itu wajib terisi untuk bendung yang baru.
 *
 * `tambahan`: kolom berkas terbaru yang tidak punya padanan sama sekali.
 * Bahan Konstruksi saluran hanya 2.380 dari 4.522 yang sama dengan kolom lama
 * terdekatnya (`tipe_prof`), jadi dianggap kolom baru dan disisipkan setelah
 * kolom ukuran terakhirnya.
 */
const SUMBER = [
  {
    jenis: "bendung_baru",
    berkas: "1.SDY_bendung_Kab_fix.xlsx",
    kunci: "titik",
    diganti: ["Nomer DI", "UPT"],
    padanan: { "Bahan Konstruksi": "mtrial_B", "Nama Bang": "Keterangan" },
    cadanganNama: "Keterangan",
    cadanganDi: true,
  },
  {
    jenis: "saluran",
    berkas: "2.Sdy_Saluran_Irigasi_Kab_fix.xlsx",
    kunci: "panjang",
    padanan: { "Awal Saluran": "R_sal_bng", "Akhir Saluran": "R_sal_bng2" },
    tambahan: [{ kolom: "Bahan Konstruksi", setelah: "Lebar rata" }],
  },
  { jenis: "sadap", berkas: "3.bangunan_irigasi_sadapabagi_UTM_fix.xlsx", kunci: "titik" },
  {
    jenis: "saluran_pelimpah",
    berkas: "4._bangunan_pelimpah_buang_UTM_fix.xlsx",
    kunci: "titik",
  },
  { jenis: "terjunan", berkas: "5.bangunan_terjunan_UTM_fix.xlsx", kunci: "titik" },
  { jenis: "talang", berkas: "6.bangunan_talang_UTM_fix.xlsx", kunci: "titik" },
  {
    jenis: "gorong_gorong",
    berkas: "7.bangunan_gorong_fix.xlsx",
    kunci: "titik",
    padanan: { "bhn bngnan": "bhn_bngnan" },
  },
];

/**
 * Jenis draf yang tidak ada di berkas terbaru; nomor D.I.-nya dari kolomnya
 * sendiri, mis. `{ jenis, kolomDi: "Nomer DI", diganti: ["Nomer DI"] }`.
 *
 * Kini kosong. Satu-satunya isinya dulu Tanah Saluran, yang dihapus bersama
 * seluruh aset tanah atas keputusan Dinas (9 Desember 2026). Membiarkannya di
 * sini membuat skrip berhenti di awal karena drafnya tidak ada lagi.
 */
const TANPA_BERKAS = [];

const SEMUA_JENIS = [...SUMBER.map((s) => s.jenis), ...TANPA_BERKAS.map((s) => s.jenis)];

/* ================================================================ bantu */

const teks = (v) => (v === null || v === undefined ? "" : String(v).trim());

/** Nilai sel ExcelJS jadi nilai biasa: teks yang terlihat, bukan bungkusnya. */
function nilaiSel(v) {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object") {
    if (Array.isArray(v.richText)) return v.richText.map((t) => t.text).join("");
    if (v.text !== undefined) return String(v.text);
    if (v.result !== undefined) return v.result;
    if (v.error !== undefined) return String(v.error);
    return null;
  }
  return v;
}

/** Teks dirapikan tepinya; sel kosong jadi null. Angka dibiarkan angka. */
function rapikan(v) {
  if (typeof v === "string") {
    const s = v.trim();
    return s === "" ? null : s;
  }
  return v ?? null;
}

/** Bilangan bulat non-negatif dari sel, atau null. */
function angkaBulat(v) {
  const s = teks(v);
  return /^\d+$/.test(s) ? Number(s) : null;
}

/** "regional  3" -> "Regional 3". Isi lain dibiarkan apa adanya. */
function uptBaku(v) {
  const s = teks(v).replace(/\s+/g, " ");
  const m = s.match(/^regional ?([1-6])$/i);
  return m ? `Regional ${m[1]}` : s || null;
}

const nomorUpt = (v) => {
  const m = teks(v).match(/^Regional ([1-6])$/);
  return m ? Number(m[1]) : null;
};

/** Nama Bang "0" di bawah tabel berkas terbaru adalah isian kosong, bukan nama. */
function namaBangBaku(v) {
  const s = teks(v);
  return s === "" || s === "0" ? null : s;
}

const normNama = (s) =>
  teks(s)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();

function samaNilai(a, b) {
  const ta = teks(a);
  const tb = teks(b);
  if (ta === "" || tb === "") return ta === tb;
  const na = Number(ta);
  const nb = Number(tb);
  if (Number.isFinite(na) && Number.isFinite(nb)) return Math.abs(na - nb) < 1e-9;
  return normNama(ta) === normNama(tb);
}

/** Kunci titik: X/Y 6 desimal (sekitar 10 cm). Nol dan isian rusak tidak dipakai. */
function kunciTitik(d) {
  const x = Number(d.X);
  const y = Number(d.Y);
  if (teks(d.X) === "" || teks(d.Y) === "") return null;
  if (!Number.isFinite(x) || !Number.isFinite(y) || x === 0 || y === 0) return null;
  return `${x.toFixed(6)},${y.toFixed(6)}`;
}

/** Kunci ruas saluran: panjang 6 desimal. */
function kunciPanjang(d) {
  if (teks(d.panjang) === "") return null;
  const p = Number(d.panjang);
  if (!Number.isFinite(p) || p === 0) return null;
  return p.toFixed(6);
}

/**
 * Penanda luapan angka dBase ("*******************").
 *
 * Muncul di berkas .dbf Bendung Baru ketika angka tidak muat di lebar kolomnya
 * saat disimpan GIS. Itu bukan nilai, dan berkas terbaru pun mengosongkan sel
 * yang sama, jadi dikosongkan.
 */
const LUAPAN_DBASE = /^\*+$/;

function bersihkanLuapan(data) {
  let n = 0;
  for (const [k, v] of Object.entries(data)) {
    if (typeof v === "string" && LUAPAN_DBASE.test(v.trim())) {
      data[k] = null;
      n += 1;
    }
  }
  return n;
}

/**
 * Nomor aset baris editan manual.
 *
 * Admin pernah membetulkan nomor D.I. beberapa bendung Sidodadi langsung di
 * tabel, termasuk nomor asetnya, dan kelimanya sama persis dengan berkas
 * terbaru. Jadi nomor aset editan hanya disesuaikan bila D.I. di dalam nomor
 * itu sudah sama dengan Nomor DI, sehingga yang berubah cuma digit UPT-nya.
 * Bila D.I.-nya berbeda, suntingan admin yang dipakai.
 */
function kodeAkhir(l, kodeOtomatis, nomorDi) {
  if (!l.diedit_manual) return kodeOtomatis;
  const diDiKode = Number((l.kode ?? "").split(".")[3]?.slice(-3));
  return nomorDi && diDiKode === nomorDi ? kodeOtomatis : l.kode;
}

/** Segmen ke-4 nomor aset: 2 digit UPT + 3 digit nomor D.I. Lihat migrasi 0016. */
function gantiWilayah(kode, nomorDi, upt) {
  if (!kode || !nomorDi || !upt) return kode;
  const bagian = kode.split(".");
  // Segmen ke-4 lebih dari 5 digit berarti segmen ke-4 dan ke-5 tertulis
  // menyatu di berkas draf; menimpanya akan merusak segmen ke-5.
  if (bagian.length !== 6 || bagian[3].length > 5) return kode;
  bagian[3] = String(upt).padStart(2, "0") + String(nomorDi).padStart(3, "0");
  return bagian.join(".");
}

/** Sama dengan teks pencarian yang dibentuk skrip impor draf. */
function teksCari(data, kode, kodeDraf) {
  const nilai = Object.values(data)
    .map((v) => (v === null || v === undefined ? "" : String(v)))
    .filter(Boolean);
  if (kode && kode !== kodeDraf) nilai.push(kode);
  return nilai.join(" ").slice(0, 20000);
}

/** Urutan kolom akhir: empat kolom baru di depan, kolom lama, lalu kolom tambahan. */
function susunKolom(kolomLama, cfg) {
  const buang = new Set([...KOLOM_BARU, ...(cfg.diganti ?? [])]);
  let hasil = kolomLama.filter((k) => !buang.has(k));
  for (const t of cfg.tambahan ?? []) {
    hasil = hasil.filter((k) => k !== t.kolom);
    const i = hasil.indexOf(t.setelah);
    hasil.splice(i >= 0 ? i + 1 : hasil.length, 0, t.kolom);
  }
  return [...KOLOM_BARU, ...hasil];
}

function kelompokkan(daftar, ambilKunci) {
  const m = new Map();
  for (const x of daftar) {
    const k = ambilKunci(x);
    if (k === null || k === undefined) continue;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(x);
  }
  return m;
}

/* ====================================================== berkas terbaru */

async function bacaBerkasBaru(cfg) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(resolve(DIR, cfg.berkas));
  const ws = wb.worksheets[0];

  // Judul dua baris dengan sel gabungan: baris 1 induk ("Koordinat",
  // "Dimensi", "Pintu"), baris 2 anak ("X", "Y", "T_Bend"). Kolom tanpa anak
  // digabung tegak sehingga kedua barisnya sama, atau baris 2-nya kosong
  // (berkas sadap).
  const kolom = [];
  for (let c = 1; c <= ws.columnCount; c++) {
    const induk = teks(nilaiSel(ws.getRow(1).getCell(c).value));
    const anak = teks(nilaiSel(ws.getRow(2).getCell(c).value));
    let nama = anak && anak !== induk ? anak : induk;
    // Dua berkas menulis "Nomer DI", lima lainnya "Nomor DI".
    if (nama === "Nomer DI") nama = "Nomor DI";
    kolom.push(nama || `(kolom ${c})`);
  }

  const wajib = ["No.", "Nama Bang", "Nomor DI", "Nama DI", "UPT"];
  wajib.push(...(cfg.kunci === "titik" ? ["X", "Y"] : ["panjang"]));
  for (const k of wajib) {
    if (!kolom.includes(k)) {
      console.error(`${cfg.berkas}: kolom "${k}" tidak ada. Kolom: ${kolom.join(", ")}`);
      process.exit(1);
    }
  }

  const baris = [];
  let barisJumlah = 0;
  for (let r = 3; r <= ws.rowCount; r++) {
    const isi = {};
    for (let c = 1; c <= kolom.length; c++) {
      isi[kolom[c - 1]] = rapikan(nilaiSel(ws.getRow(r).getCell(c).value));
    }
    // Baris jumlah di bawah tabel (SUM panjang saluran, SUM jumlah pintu)
    // tidak punya nama, nomor D.I., maupun koordinat.
    const beridentitas =
      teks(isi["Nama Bang"]) !== "" || teks(isi["Nomor DI"]) !== "" || teks(isi.X) !== "";
    if (!beridentitas) {
      if (Object.values(isi).some((v) => teks(v) !== "")) barisJumlah += 1;
      continue;
    }

    const nomorDi = angkaBulat(isi["Nomor DI"]) || null;
    baris.push({
      r,
      isi,
      no: angkaBulat(isi["No."]),
      nomorDi,
      namaDi: nomorDi ? teks(isi["Nama DI"]) || null : null,
      upt: nomorDi ? uptBaku(isi.UPT) : null,
      namaBang: namaBangBaku(isi["Nama Bang"]),
    });
  }
  return { kolom, baris, barisJumlah };
}

/* ================================================================ jalan */

const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!url) {
  console.error("DIRECT_URL atau DATABASE_URL belum diset di .env.local.");
  process.exit(1);
}
const client = new pg.Client({
  connectionString: url,
  ssl: { rejectUnauthorized: false },
  statement_timeout: 300_000,
});
await client.connect();

const { rows: kolomTabel } = await client.query(
  `select column_name from information_schema.columns
    where table_schema = 'public' and table_name = 'aset_draf'
      and column_name in ('nomor_di', 'urutan', 'dari_berkas_baru')`,
);
if (kolomTabel.length < 3) {
  console.error("Kolom nomor_di/urutan/dari_berkas_baru belum ada. Jalankan `npm run db:migrasi` dulu.");
  await client.end();
  process.exit(1);
}

const { rows: daftarDi } = await client.query("select id, kode, nama, upt_id from daerah_irigasi");
/** Nomor D.I. (angka 4 digit terakhir kode) -> baris master. */
const petaDi = new Map(daftarDi.map((d) => [Number(String(d.kode).slice(-4)), d]));

const { rows: barisDb } = await client.query(
  `select id, jenis::text as jenis, baris_ke, kode, kode_draf, di_id, data,
          diedit_manual, dari_berkas_baru, urutan
     from aset_draf
    where jenis = any($1::jenis_aset[])
    order by jenis, baris_ke`,
  [SEMUA_JENIS],
);
const { rows: barisBerkas } = await client.query(
  `select jenis::text as jenis, kolom from aset_draf_berkas where jenis = any($1::jenis_aset[])`,
  [SEMUA_JENIS],
);
const kolomPerJenis = new Map(barisBerkas.map((b) => [b.jenis, b.kolom]));
const dbPerJenis = kelompokkan(barisDb, (b) => b.jenis);

for (const j of SEMUA_JENIS) {
  if (!kolomPerJenis.has(j) || !dbPerJenis.has(j)) {
    console.error(`Draf ${j} belum diimpor. Jalankan impor draf lama dulu.`);
    await client.end();
    process.exit(1);
  }
}

// Seluruh berkas terbaru dibaca dulu: peta D.I. -> nama & UPT dibentuk dari
// gabungan ketujuhnya, untuk baris yang D.I.-nya tidak datang dari berkas.
const berkasBaru = new Map();
for (const cfg of SUMBER) berkasBaru.set(cfg.jenis, await bacaBerkasBaru(cfg));

const hitungNama = new Map();
const hitungNamaBendung = new Map();
const hitungUpt = new Map();
function tambahHitung(peta, kunci, nilai) {
  if (!nilai) return;
  if (!peta.has(kunci)) peta.set(kunci, new Map());
  const m = peta.get(kunci);
  m.set(nilai, (m.get(nilai) ?? 0) + 1);
}
function terbanyak(peta, kunci) {
  const m = peta.get(kunci);
  if (!m) return null;
  return [...m].sort((a, b) => b[1] - a[1])[0][0];
}
for (const cfg of SUMBER) {
  for (const b of berkasBaru.get(cfg.jenis).baris) {
    if (!b.nomorDi) continue;
    // Nama D.I. di berkas bendung khusus untuk bendung suplesi kadang berbeda
    // ("DI Kuwelan 2"), jadi berkas lain didahulukan.
    tambahHitung(cfg.jenis === "bendung_baru" ? hitungNamaBendung : hitungNama, b.nomorDi, b.namaDi);
    tambahHitung(hitungUpt, b.nomorDi, b.upt);
  }
}

/** Nama D.I. dan UPT menurut berkas terbaru; master sebagai cadangan. */
function diMenurutGis(nomor) {
  const m = petaDi.get(nomor);
  return {
    namaDi: terbanyak(hitungNama, nomor) ?? terbanyak(hitungNamaBendung, nomor) ?? m?.nama ?? null,
    upt: terbanyak(hitungUpt, nomor) ?? (m ? `Regional ${m.upt_id}` : null),
  };
}

/**
 * Baris yang sudah pernah dipadukan lalu disunting admin.
 *
 * Kolom barunya tidak ditimpa saat skrip dijalankan ulang, karena tidak ada
 * catatan sel mana yang disunting. Baris editan yang BELUM pernah dipadukan
 * (belum punya kunci "Nama Bang") tetap diisi penuh: kunci `UPT` lama Bendung
 * Baru masih berisi pembagian lama dan memang harus diganti.
 */
const lindungi = (l) => l.diedit_manual && Object.hasOwn(l.data, "Nama Bang");

/** Memasang empat kolom baru pada `data`; kolom yang dilindungi dibiarkan. */
function pasangKolomBaru(data, nilai, terlindung) {
  for (const k of KOLOM_BARU) {
    if (terlindung && Object.hasOwn(data, k)) continue;
    data[k] = nilai[k] ?? null;
  }
}

const rencana = [];
let jumlahLuapan = 0;

/* ------------------------------------------- jenis yang punya berkas baru */
for (const cfg of SUMBER) {
  const { kolom: kolomBerkas, baris: baru, barisJumlah } = berkasBaru.get(cfg.jenis);
  const lama = dbPerJenis.get(cfg.jenis);
  const kolomAkhir = susunKolom(kolomPerJenis.get(cfg.jenis), cfg);
  const kolomAkhirSet = new Set(kolomAkhir);

  /** Kolom berkas terbaru -> kolom tujuannya di draf; untuk kemiripan & baris baru. */
  const tujuanKolom = (k) => cfg.padanan?.[k] ?? k;
  const kolomBanding = kolomBerkas.filter(
    (k) => k !== "No." && !KOLOM_BARU.includes(k) && kolomAkhirSet.has(tujuanKolom(k)),
  );
  const skor = (l, n) =>
    kolomBanding.reduce((s, k) => s + (samaNilai(l.data[tujuanKolom(k)], n.isi[k]) ? 1 : 0), 0);

  const pasangan = [];
  const dipakaiL = new Set();
  const dipakaiN = new Set();
  const pasang = (l, n, cara) => {
    pasangan.push({ l, n, cara });
    dipakaiL.add(l);
    dipakaiN.add(n);
  };

  // 1. Baris sisipan jalan sebelumnya: dikenali lewat nomor baris berkas
  //    terbaru, dan nama + nomor D.I.-nya harus tetap sama.
  for (const l of lama.filter((x) => x.dari_berkas_baru && x.urutan !== null)) {
    const n = baru.find(
      (x) =>
        !dipakaiN.has(x) &&
        x.no === l.urutan &&
        x.namaBang === namaBangBaku(l.data["Nama Bang"]) &&
        x.nomorDi === (angkaBulat(l.data["Nomor DI"]) || null),
    );
    if (n) pasang(l, n, "sisipan");
  }

  // 2. Kunci koordinat atau panjang.
  const ambilKunci = cfg.kunci === "titik" ? kunciTitik : kunciPanjang;
  const indeks = kelompokkan(
    lama.filter((l) => !dipakaiL.has(l)),
    (l) => ambilKunci(l.data),
  );
  for (const n of baru) {
    if (dipakaiN.has(n)) continue;
    const k = ambilKunci(n.isi);
    const calon = k ? (indeks.get(k) ?? []).filter((l) => !dipakaiL.has(l)) : [];
    if (calon.length === 0) continue;
    calon.sort((a, b) => skor(b, n) - skor(a, n) || a.baris_ke - b.baris_ke);
    pasang(calon[0], n, cfg.kunci === "titik" ? "koordinat" : "panjang");
  }

  // 3. Bendung tanpa koordinat yang berguna: nama yang sama persis, lalu
  //    satu-satunya sisa di D.I. yang sama.
  if (cfg.cadanganNama) {
    const sisaNPerNama = kelompokkan(
      baru.filter((n) => !dipakaiN.has(n)),
      (n) => (n.namaBang ? normNama(n.namaBang) : null),
    );
    for (const [nama, ns] of sisaNPerNama) {
      if (ns.length !== 1) continue;
      const calon = lama.filter((l) => !dipakaiL.has(l) && normNama(l.data[cfg.cadanganNama]) === nama);
      if (calon.length === 1) pasang(calon[0], ns[0], "nama");
    }
  }
  if (cfg.cadanganDi) {
    const sisaL = kelompokkan(
      lama.filter((l) => !dipakaiL.has(l)),
      (l) => angkaBulat(l.data["Nomer DI"] ?? l.data["Nomor DI"]) || null,
    );
    const sisaN = kelompokkan(
      baru.filter((n) => !dipakaiN.has(n)),
      (n) => n.nomorDi,
    );
    for (const [di, ls] of sisaL) {
      const ns = sisaN.get(di);
      if (ls.length === 1 && ns?.length === 1) pasang(ls[0], ns[0], "D.I.");
    }
  }

  const perbarui = [];
  const sisip = [];
  const hapus = [];
  let diBerubah = 0;
  let kodeBerubah = 0;
  let kodeEditanDibiarkan = 0;
  let tanpaDi = 0;
  const contohKode = [];

  const selesaikan = (l, data, urutan) => {
    const nomorDi = angkaBulat(data["Nomor DI"]) || null;
    const di = nomorDi ? (petaDi.get(nomorDi) ?? null) : null;
    const upt = nomorUpt(data.UPT) ?? di?.upt_id ?? null;
    const kodeOtomatis = di ? gantiWilayah(l.kode, nomorDi, upt) : l.kode;
    const kode = kodeAkhir(l, kodeOtomatis, nomorDi);
    if (kode !== kodeOtomatis) kodeEditanDibiarkan += 1;
    if ((l.di_id ?? null) !== (di?.id ?? null)) diBerubah += 1;
    if (kode !== l.kode) {
      kodeBerubah += 1;
      if (contohKode.length < 3) contohKode.push(`${l.kode} -> ${kode}`);
    }
    if (!nomorDi) tanpaDi += 1;
    perbarui.push({
      id: l.id,
      data,
      teks_cari: teksCari(data, kode, l.kode_draf),
      kode,
      di_id: di?.id ?? null,
      urutan,
    });
  };

  for (const { l, n } of pasangan) {
    const data = { ...l.data };
    jumlahLuapan += bersihkanLuapan(data);
    for (const k of cfg.diganti ?? []) if (!KOLOM_BARU.includes(k)) delete data[k];
    pasangKolomBaru(
      data,
      { "Nomor DI": n.nomorDi, "Nama DI": n.namaDi, UPT: n.upt, "Nama Bang": n.namaBang },
      lindungi(l),
    );
    for (const t of cfg.tambahan ?? []) {
      if (!(lindungi(l) && Object.hasOwn(data, t.kolom))) data[t.kolom] = n.isi[t.kolom] ?? null;
    }
    selesaikan(l, data, n.no);
  }

  // Baris lama yang tidak ada di berkas terbaru: dipertahankan, kolom barunya
  // kosong. Bendung punya cadangan nomor D.I. dari kolom `Nomer DI` lamanya,
  // yang memang bersih (diperiksa saat impor dbf).
  const sisaLama = lama.filter((l) => !dipakaiL.has(l));
  let sisaDenganDiLama = 0;
  for (const l of sisaLama) {
    // Sisipan jalan sebelumnya yang sudah tidak ada di berkas terbaru dan
    // tidak pernah disentuh admin: dihapus, bukan dibiarkan jadi baris yatim.
    if (l.dari_berkas_baru && !l.diedit_manual) {
      hapus.push(l.id);
      continue;
    }
    const data = { ...l.data };
    jumlahLuapan += bersihkanLuapan(data);
    const diLama = cfg.cadanganDi ? angkaBulat(l.data["Nomer DI"] ?? l.data["Nomor DI"]) || null : null;
    for (const k of cfg.diganti ?? []) if (!KOLOM_BARU.includes(k)) delete data[k];
    if (diLama) sisaDenganDiLama += 1;
    const gis = diLama ? diMenurutGis(diLama) : null;
    pasangKolomBaru(
      data,
      { "Nomor DI": diLama, "Nama DI": gis?.namaDi, UPT: gis?.upt, "Nama Bang": null },
      lindungi(l),
    );
    for (const t of cfg.tambahan ?? []) if (!Object.hasOwn(data, t.kolom)) data[t.kolom] = null;
    selesaikan(l, data, null);
  }

  // Baris yang hanya ada di berkas terbaru: ditambahkan.
  const sisaBaru = baru.filter((n) => !dipakaiN.has(n));
  let barisKe = Math.max(...lama.map((l) => l.baris_ke));
  let dilewati = 0;
  for (const n of sisaBaru) {
    // Baris tanpa nomor di bawah tabel (bangunan yang belum ber-D.I.) hanya
    // dipakai untuk memasangkan baris lama; tanpa "No." ia tidak bisa
    // dikenali lagi pada jalan berikutnya, jadi tidak disisipkan.
    if (n.no === null) {
      dilewati += 1;
      continue;
    }
    const data = Object.fromEntries(kolomAkhir.map((k) => [k, null]));
    pasangKolomBaru(
      data,
      { "Nomor DI": n.nomorDi, "Nama DI": n.namaDi, UPT: n.upt, "Nama Bang": n.namaBang },
      false,
    );
    for (const k of kolomBerkas) {
      const tujuan = tujuanKolom(k);
      if (k === "No." || KOLOM_BARU.includes(tujuan) || !kolomAkhirSet.has(tujuan)) continue;
      data[tujuan] = k === "Nama Bang" ? n.namaBang : (n.isi[k] ?? null);
    }
    const di = n.nomorDi ? (petaDi.get(n.nomorDi) ?? null) : null;
    sisip.push({
      jenis: cfg.jenis,
      baris_ke: (barisKe += 1),
      kode: null,
      kode_draf: null,
      di_id: di?.id ?? null,
      data,
      teks_cari: teksCari(data, null, null),
      urutan: n.no,
    });
  }

  const perCara = {};
  for (const p of pasangan) perCara[p.cara] = (perCara[p.cara] ?? 0) + 1;

  rencana.push({
    jenis: cfg.jenis,
    kolomAkhir,
    perbarui,
    sisip,
    hapus,
    laporan: {
      lama: lama.length,
      baru: baru.length,
      barisJumlah,
      pasangan: pasangan.length,
      perCara,
      sisaLama: sisaLama.length - hapus.length,
      sisaDenganDiLama,
      sisip: sisip.length,
      dilewati,
      hapus: hapus.length,
      tanpaDi: tanpaDi + sisip.filter((s) => !s.data["Nomor DI"]).length,
      diBerubah,
      kodeBerubah,
      kodeEditanDibiarkan,
      contohKode,
    },
  });
}

/* ------------------------------------------------ jenis tanpa berkas baru */
for (const cfg of TANPA_BERKAS) {
  const lama = dbPerJenis.get(cfg.jenis);
  const kolomAkhir = susunKolom(kolomPerJenis.get(cfg.jenis), cfg);
  const perbarui = [];
  let diBerubah = 0;
  let kodeBerubah = 0;
  let kodeEditanDibiarkan = 0;
  let tanpaDi = 0;
  const contohKode = [];
  const diLuarMaster = [];

  for (const l of lama) {
    const data = { ...l.data };
    jumlahLuapan += bersihkanLuapan(data);
    const asal = l.data[cfg.kolomDi] ?? l.data["Nomor DI"];
    for (const k of cfg.diganti ?? []) delete data[k];

    // Isi yang bukan angka tetap disalin apa adanya, bukan dibuang; 0 berarti kosong.
    const nomor = angkaBulat(asal);
    const nilaiDi = nomor ? nomor : teks(asal) === "" || teks(asal) === "0" ? null : asal;
    const gis = nomor && petaDi.has(nomor) ? diMenurutGis(nomor) : null;
    if (nomor && !petaDi.has(nomor)) diLuarMaster.push(nomor);

    pasangKolomBaru(
      data,
      { "Nomor DI": nilaiDi, "Nama DI": gis?.namaDi, UPT: gis?.upt, "Nama Bang": null },
      lindungi(l),
    );

    const nomorDi = angkaBulat(data["Nomor DI"]) || null;
    const di = nomorDi ? (petaDi.get(nomorDi) ?? null) : null;
    const upt = nomorUpt(data.UPT) ?? di?.upt_id ?? null;
    const kodeOtomatis = di ? gantiWilayah(l.kode, nomorDi, upt) : l.kode;
    const kode = kodeAkhir(l, kodeOtomatis, nomorDi);
    if (kode !== kodeOtomatis) kodeEditanDibiarkan += 1;
    if ((l.di_id ?? null) !== (di?.id ?? null)) diBerubah += 1;
    if (kode !== l.kode) {
      kodeBerubah += 1;
      if (contohKode.length < 3) contohKode.push(`${l.kode} -> ${kode}`);
    }
    if (!nomorDi) tanpaDi += 1;

    perbarui.push({
      id: l.id,
      data,
      teks_cari: teksCari(data, kode, l.kode_draf),
      kode,
      di_id: di?.id ?? null,
      urutan: null,
    });
  }

  rencana.push({
    jenis: cfg.jenis,
    kolomAkhir,
    perbarui,
    sisip: [],
    hapus: [],
    laporan: {
      lama: lama.length,
      baru: 0,
      pasangan: 0,
      perCara: {},
      sisaLama: 0,
      sisip: 0,
      dilewati: 0,
      hapus: 0,
      tanpaDi,
      diBerubah,
      kodeBerubah,
      kodeEditanDibiarkan,
      contohKode,
      diLuarMaster,
    },
  });
}

/* ================================================================ laporan */

console.log("Rencana memadukan berkas GIS terbaru ke Data Aset Draf\n");
for (const { jenis, laporan: L, kolomAkhir } of rencana) {
  console.log(`${jenis}`);
  if (L.baru) {
    const cara = Object.entries(L.perCara)
      .map(([k, v]) => `${k} ${v}`)
      .join(", ");
    console.log(`  baris lama ${L.lama}, baris berkas terbaru ${L.baru} (+${L.barisJumlah} baris jumlah dibuang)`);
    console.log(`  berpasangan             ${String(L.pasangan).padStart(5)}  (${cara})`);
    console.log(
      `  hanya di draf lama      ${String(L.sisaLama).padStart(5)}  dipertahankan` +
        (L.sisaDenganDiLama ? `, ${L.sisaDenganDiLama} memakai Nomer DI lamanya` : ""),
    );
    console.log(`  hanya di berkas terbaru ${String(L.sisip).padStart(5)}  ditambahkan`);
    if (L.dilewati) console.log(`  tanpa nomor, tak tercocok ${L.dilewati}  dilewati`);
    if (L.hapus) console.log(`  sisipan lama dihapus    ${String(L.hapus).padStart(5)}`);
  } else {
    console.log(`  baris ${L.lama}; tidak ada di berkas terbaru, Nomor DI dari kolom Nomer DI`);
    if (L.diLuarMaster?.length) console.log(`  Nomor DI di luar master: ${L.diLuarMaster.join(", ")}`);
  }
  console.log(`  Nomor DI kosong ("-")   ${String(L.tanpaDi).padStart(5)}`);
  console.log(`  tautan D.I. berubah     ${String(L.diBerubah).padStart(5)}`);
  console.log(`  nomor aset berubah      ${String(L.kodeBerubah).padStart(5)}${L.contohKode.length ? `  mis. ${L.contohKode[0]}` : ""}`);
  if (L.kodeEditanDibiarkan) {
    console.log(`  nomor aset editan manual dibiarkan ${L.kodeEditanDibiarkan} (mestinya ikut berubah)`);
  }
  console.log(`  kolom: ${kolomAkhir.length} (${kolomAkhir.slice(0, 6).join(", ")}, ...)\n`);
}
if (jumlahLuapan) console.log(`Isian luapan dBase ("****") dikosongkan: ${jumlahLuapan} sel\n`);

const total = (k) => rencana.reduce((s, r) => s + r[k].length, 0);
console.log(`Total: ${total("perbarui")} baris diperbarui, ${total("sisip")} ditambahkan, ${total("hapus")} dihapus.`);

if (HANYA_PERIKSA) {
  console.log("\n(--periksa: tidak ada yang ditulis ke database)\n");
  await client.end();
  process.exit(0);
}

/* ================================================================= tulis */

mkdirSync(DIR_CADANGAN, { recursive: true });
const cap = new Date().toISOString().replace(/[:.]/g, "-");
const berkasCadangan = resolve(DIR_CADANGAN, `aset-draf-${cap}.json`);
const { rows: cadanganBaris } = await client.query(
  "select * from aset_draf where jenis = any($1::jenis_aset[]) order by jenis, baris_ke",
  [SEMUA_JENIS],
);
const { rows: cadanganBerkas } = await client.query(
  "select * from aset_draf_berkas where jenis = any($1::jenis_aset[])",
  [SEMUA_JENIS],
);
writeFileSync(berkasCadangan, JSON.stringify({ aset_draf_berkas: cadanganBerkas, aset_draf: cadanganBaris }));
console.log(`\nCadangan: ${berkasCadangan}`);

const UKURAN = 500;
try {
  await client.query("begin");
  for (const r of rencana) {
    if (r.hapus.length) {
      await client.query("delete from aset_draf where id = any($1::bigint[])", [r.hapus]);
    }
    for (let i = 0; i < r.perbarui.length; i += UKURAN) {
      await client.query(
        `update aset_draf a
            set data = x.data, teks_cari = x.teks_cari, kode = x.kode, di_id = x.di_id, urutan = x.urutan
           from jsonb_to_recordset($1::jsonb)
                as x(id bigint, data jsonb, teks_cari text, kode text, di_id bigint, urutan int)
          where a.id = x.id`,
        [JSON.stringify(r.perbarui.slice(i, i + UKURAN))],
      );
    }
    for (let i = 0; i < r.sisip.length; i += UKURAN) {
      await client.query(
        `insert into aset_draf
                (jenis, baris_ke, kode, kode_draf, di_id, data, teks_cari, urutan, dari_berkas_baru)
         select x.jenis::jenis_aset, x.baris_ke, x.kode, x.kode_draf, x.di_id, x.data, x.teks_cari, x.urutan, true
           from jsonb_to_recordset($1::jsonb)
                as x(jenis text, baris_ke int, kode text, kode_draf text, di_id bigint,
                     data jsonb, teks_cari text, urutan int)`,
        [JSON.stringify(r.sisip.slice(i, i + UKURAN))],
      );
    }
    await client.query(
      `update aset_draf_berkas
          set kolom = $2::jsonb,
              jumlah_baris = (select count(*) from aset_draf where jenis = $1::jenis_aset)
        where jenis = $1::jenis_aset`,
      [r.jenis, JSON.stringify(r.kolomAkhir)],
    );
    process.stdout.write(`  ${r.jenis.padEnd(18)} ditulis\n`);
  }
  await client.query("commit");
} catch (e) {
  await client.query("rollback").catch(() => {});
  console.error(`\nGagal, seluruh perubahan dibatalkan (rollback): ${e.message}`);
  await client.end();
  process.exit(1);
}

const { rows: akhir } = await client.query(
  `select jenis::text as jenis, count(*)::int as baris, count(nomor_di)::int as ber_di,
          count(*) filter (where dari_berkas_baru)::int as dari_baru
     from aset_draf where jenis = any($1::jenis_aset[]) group by jenis order by jenis`,
  [SEMUA_JENIS],
);
console.log("\nSesudahnya:");
for (const a of akhir) {
  console.log(`  ${a.jenis.padEnd(18)} ${String(a.baris).padStart(5)} baris, ${String(a.ber_di).padStart(5)} ber-Nomor DI, ${a.dari_baru} dari berkas terbaru`);
}
await client.end();
console.log("\n✓ Selesai.\n");
