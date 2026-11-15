#!/usr/bin/env node
/**
 * Menjadikan berkas GIS terbaru sumber register aset untuk tujuh jenis
 * bangunan yang dinilai per bangunan: bendung, saluran, sadap, saluran
 * pelimpah, terjunan, talang, dan gorong-gorong.
 *
 * Sumbernya tujuh berkas di `data/aset-draf-baru/` (salinan folder "DATA Aset
 * Draf IKSI 2026 baru fix" dari Dinas). Dinas memakai berkas itu sebagai data
 * bangunan yang sesungguhnya, jadi daftar bangunan di form penilaian harus sama
 * dengan isinya, bukan dengan Buku Aset .docx yang lebih tua.
 *
 * Rantai pemasangannya:
 *
 *   baris berkas terbaru  --(kolom "No." = aset_draf.urutan)-->  baris draf
 *   baris draf            --(nomenklatur lama, mis. SAL.00006)-->  aset register
 *
 * Mata rantai pertama dibuat `padukan-draf-baru` (koordinat 6 desimal, atau
 * panjang ruas untuk saluran). Berkas terbaru sendiri tidak memuat nomenklatur
 * maupun nomor aset, jadi baris draf adalah satu-satunya jembatan ke register.
 *
 * Yang dikerjakan:
 *   - Aset yang berpasangan DIPERBARUI di tempat, `aset.id` tidak berubah.
 *     Nilai penilaian per bangunan menunjuk id itu dengan `on delete cascade`;
 *     menghapus lalu menyisipkan ulang akan ikut menghapus nilai yang sudah
 *     diisi petugas. Yang diganti: Nama Bang, D.I. (dari Nomor DI berkas),
 *     ukuran & bahan, dan untuk saluran panjang serta awal/akhir ruasnya.
 *     Nomenklatur, nomor aset buku, desa, dan kecamatan dipertahankan.
 *   - Bangunan yang hanya ada di berkas terbaru DISISIPKAN tanpa nomor aset.
 *     Sistem TIDAK membentuk nomor sendiri: pengenalnya Nama Bang dari Dinas.
 *   - 26 bendung yang dulu diberi nomor urut buatan sistem (lihat
 *     `ganti-aset-bendung`) dikosongkan nomornya karena alasan yang sama.
 *   - Aset register yang tidak ada di berkas terbaru: dipertahankan dan
 *     ditandai `perlu_tinjau`, atau dihapus dengan `--hapus-sisa`.
 *   - D.I. yang UPT Regional-nya di berkas terbaru berbeda dari master
 *     dipindahkan, bersama penilaiannya, supaya muncul di akun UPT yang benar.
 *
 * Seluruh perubahan berjalan dalam SATU transaksi: gagal di tengah berarti
 * tidak ada yang berubah. Sebelumnya seluruh baris yang tersentuh disalin ke
 * `data/cadangan/`.
 *
 * Pemakaian:
 *   node scripts/ganti-aset-gis.mjs --periksa      # rencana saja, tanpa menulis
 *   node scripts/ganti-aset-gis.mjs                # jalankan, aset yang tak ada di GIS ditandai
 *   node scripts/ganti-aset-gis.mjs --hapus-sisa   # jalankan, aset yang tak ada di GIS dihapus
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
const HAPUS_SISA = process.argv.includes("--hapus-sisa");

const DIR = resolve(process.cwd(), "data/aset-draf-baru");
const DIR_CADANGAN = "data/cadangan";

/**
 * Berkas terbaru per jenis register.
 *
 * `draf`: jenis di tabel `aset_draf` yang memuat baris jembatannya.
 * `nomenk`: kolom draf yang isinya sama dengan `aset.nomenklatur`. Tiap jenis
 *   berbeda, diperiksa ke register: SAL.00006, SdpBg.S.003, PLmhBng.01,
 *   TRJ. 00503, TlnG.1, GR. 00001, BNDG.0002.
 * `nama`: isi kolom `aset.nama` (wajib) untuk bangunan yang hanya ada di
 *   berkas terbaru. Berkasnya tidak punya kolom nama jenis bangunan.
 */
const SUMBER = [
  { jenis: "bendung", draf: "bendung_baru", berkas: "1.SDY_bendung_Kab_fix.xlsx", nomenk: "NUM", nama: "Bendung" },
  { jenis: "saluran", draf: "saluran", berkas: "2.Sdy_Saluran_Irigasi_Kab_fix.xlsx", nomenk: "NUM", nama: "Saluran" },
  { jenis: "sadap", draf: "sadap", berkas: "3.bangunan_irigasi_sadapabagi_UTM_fix.xlsx", nomenk: "nomenk", nama: "Sadap" },
  {
    jenis: "saluran_pelimpah",
    draf: "saluran_pelimpah",
    berkas: "4._bangunan_pelimpah_buang_UTM_fix.xlsx",
    nomenk: "nomenk",
    nama: "Pelimpah",
  },
  { jenis: "terjunan", draf: "terjunan", berkas: "5.bangunan_terjunan_UTM_fix.xlsx", nomenk: "NUM", nama: "Terjunan" },
  { jenis: "talang", draf: "talang", berkas: "6.bangunan_talang_UTM_fix.xlsx", nomenk: "noment", nama: "Talang" },
  {
    jenis: "gorong_gorong",
    draf: "gorong_gorong",
    berkas: "7.bangunan_gorong_fix.xlsx",
    nomenk: "NUM",
    nama: "Gorong-gorong",
  },
];

/** Kolom identitas; sisanya (ukuran, bahan, koordinat) masuk `aset.atribut`. */
const KOLOM_IDENTITAS = new Set(["No.", "Nama Bang", "Nomor DI", "Nama DI", "UPT"]);

/**
 * Alasan `perlu_tinjau` yang gugur begitu D.I. diambil dari Nomor DI berkas
 * GIS. Semuanya soal tautan D.I. yang dulu ditebak dari kode pada nomor aset
 * buku, atau soal nomor urut yang dulu dibentuk sistem.
 */
const ALASAN_GUGUR = [
  /^nama D\.I\. di buku berbeda/i,
  // Baik versi `ganti-aset-bendung` ("... dari D.I. tautannya") maupun versi
  // awal skrip ini ("... dari master"). Lihat `alasanGis()`.
  /^nama D\.I\. di berkas GIS berbeda/i,
  /^kode D\.I\. \S+ tidak ada di master/i,
  /^kode D\.I\. tidak terbaca/i,
  // Alasan `ganti-aset-bendung` ini mengandung titik koma, jadi terbelah dua
  // oleh `susunAlasan()`: "bendung baru dari berkas GIS" dan "nomor urut
  // dibentuk sistem, belum ada di Buku Aset". Keduanya harus gugur.
  /^bendung baru dari berkas GIS$/i,
  /^nomor urut dibentuk sistem/i,
];

const ALASAN_TAK_ADA_DI_GIS = "tidak ada di berkas GIS terbaru (November 2026)";

/* ================================================================ bantu */

const teks = (v) => (v === null || v === undefined ? "" : String(v).trim());
const kosongJadiNull = (v) => (teks(v) === "" || teks(v) === "-" ? null : teks(v));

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

function rapikan(v) {
  if (typeof v === "string") {
    const s = v.trim();
    return s === "" ? null : s;
  }
  return v ?? null;
}

function angkaBulat(v) {
  const s = teks(v);
  return /^\d+$/.test(s) ? Number(s) : null;
}

function angka(v) {
  if (teks(v) === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

const nomorUpt = (v) => {
  const m = teks(v).replace(/\s+/g, " ").match(/^regional ?([1-6])$/i);
  return m ? Number(m[1]) : null;
};

/** Nama Bang "0" di bawah tabel berkas terbaru adalah isian kosong, bukan nama. */
function namaBangBaku(v) {
  const s = teks(v);
  return s === "" || s === "0" ? null : s;
}

/**
 * Nomenklatur dibakukan untuk dicocokkan: huruf kecil, tanpa spasi, tanpa nol
 * di depan angka. Draf menulis "SdpBg.S.003" sementara register mungkin
 * "SdpBg.S.3"; "TRJ. 00190" dan "TRJ.00190" juga sama.
 */
function normNomenk(v) {
  const t = teks(v).toLowerCase().replace(/\s+/g, "");
  if (!t || t === "-") return null;
  return t.replace(/(\D)0+(\d)/g, "$1$2");
}

/** Sama dengan `nama_di_baku()` di database dan `namaDiBaku()` di aplikasi. */
function namaDiBaku(nama) {
  return (nama ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .replace(/^DI/, "");
}

/** Sama dengan `namaDiBerbeda()` di src/lib/aset.ts. */
function namaDiBerbeda(a, b) {
  if (!a || !b) return false;
  const x = namaDiBaku(a);
  const y = namaDiBaku(b);
  if (!x || !y || x === y) return false;
  return !x.includes(y) && !y.includes(x);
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

/** Pecah `alasan_tinjau` lama, buang yang gugur, tambah yang baru. */
function susunAlasan(lama, tambahan) {
  const tetap = teks(lama)
    .split(/;\s*/)
    .map((s) => s.trim())
    .filter(Boolean)
    .filter((s) => !ALASAN_GUGUR.some((r) => r.test(s)) && s !== ALASAN_TAK_ADA_DI_GIS);
  const semua = [...new Set([...tetap, ...tambahan])];
  return semua.length ? semua.join("; ") : null;
}

/* ====================================================== berkas terbaru */

async function bacaBerkas(cfg) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(resolve(DIR, cfg.berkas));
  const ws = wb.worksheets[0];

  // Judul dua baris dengan sel gabungan, sama seperti `padukan-draf-baru`:
  // baris 1 induk ("Koordinat"), baris 2 anak ("X"). Kolom tanpa anak
  // digabung tegak sehingga kedua barisnya sama, atau baris 2-nya kosong.
  const kolom = [];
  for (let c = 1; c <= ws.columnCount; c++) {
    const induk = teks(nilaiSel(ws.getRow(1).getCell(c).value));
    const anak = teks(nilaiSel(ws.getRow(2).getCell(c).value));
    let nama = anak && anak !== induk ? anak : induk;
    if (nama === "Nomer DI") nama = "Nomor DI";
    kolom.push(nama || `(kolom ${c})`);
  }
  for (const k of ["No.", "Nama Bang", "Nomor DI", "UPT"]) {
    if (!kolom.includes(k)) {
      console.error(`${cfg.berkas}: kolom "${k}" tidak ada. Kolom: ${kolom.join(", ")}`);
      process.exit(1);
    }
  }

  const baris = [];
  let tanpaNomor = 0;
  for (let r = 3; r <= ws.rowCount; r++) {
    const isi = {};
    for (let c = 1; c <= kolom.length; c++) isi[kolom[c - 1]] = rapikan(nilaiSel(ws.getRow(r).getCell(c).value));
    if (!Object.values(isi).some((v) => teks(v) !== "")) continue;

    const no = angkaBulat(isi["No."]);
    const namaBang = namaBangBaku(isi["Nama Bang"]);
    // Baris tanpa "No." di bawah tabel (SUM panjang, bangunan ber-Nomor DI 0)
    // bukan bangunan yang terdaftar; `padukan-draf-baru` pun tidak
    // menyisipkannya, jadi tidak punya baris jembatan.
    if (no === null || namaBang === null) {
      tanpaNomor += 1;
      continue;
    }

    const atribut = {};
    for (const k of kolom) {
      if (KOLOM_IDENTITAS.has(k) || k.startsWith("(kolom")) continue;
      if (isi[k] !== null && isi[k] !== undefined) atribut[k] = isi[k];
    }

    baris.push({
      r,
      no,
      namaBang,
      nomorDi: angkaBulat(isi["Nomor DI"]) || null,
      namaDi: kosongJadiNull(isi["Nama DI"]),
      upt: nomorUpt(isi.UPT),
      isi,
      atribut,
    });
  }
  // "No." menjadi `aset.no_gis`, yang unik per jenis. Nomor kembar berarti
  // berkasnya berubah susunan dan pemasangan lewat `aset_draf.urutan` tidak
  // bisa dipercaya lagi; lebih baik berhenti di sini daripada di tengah tulis.
  const kembar = [...kelompokkan(baris, (b) => b.no).entries()].filter(([, v]) => v.length > 1);
  if (kembar.length) {
    console.error(`${cfg.berkas}: kolom "No." kembar: ${kembar.map(([k]) => k).slice(0, 10).join(", ")}`);
    process.exit(1);
  }
  return { kolom, baris, tanpaNomor };
}

/* ================================================================ jalan */

const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!url) {
  console.error("DIRECT_URL atau DATABASE_URL belum diset di .env.local.");
  process.exit(1);
}
const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false }, statement_timeout: 300_000 });
await client.connect();

const { rows: kolomAset } = await client.query(
  `select column_name from information_schema.columns
    where table_schema = 'public' and table_name = 'aset' and column_name in ('nama_bang', 'no_gis', 'atribut')`,
);
const siapTulis = kolomAset.length === 3;
if (!siapTulis && !HANYA_PERIKSA) {
  console.error("Kolom nama_bang/no_gis/atribut belum ada. Jalankan `npm run db:migrasi` dulu (migrasi 0025).");
  await client.end();
  process.exit(1);
}

const { rows: daftarDi } = await client.query("select id, kode, nama, upt_id from daerah_irigasi");
const petaDi = new Map(daftarDi.map((d) => [Number(String(d.kode).slice(-4)), d]));
const diPerId = new Map(daftarDi.map((d) => [Number(d.id), d]));
const { rows: daftarUpt } = await client.query("select id, kode, nama from upt order by urutan");

const jenisRegister = SUMBER.map((s) => s.jenis);
const { rows: asetLama } = await client.query(
  `select a.*, a.id::int as id, a.di_id::int as di_id from aset a where a.jenis = any($1::jenis_aset[]) order by a.id`,
  [jenisRegister],
);
const { rows: drafRows } = await client.query(
  `select id::int as id, jenis::text as jenis, urutan, kode_draf, data
     from aset_draf where jenis = any($1::jenis_aset[]) and urutan is not null`,
  [SUMBER.map((s) => s.draf)],
);
const { rows: nilaiRows } = await client.query(
  `select aset_id::int as aset_id, count(*)::int as n, count(distinct penilaian_id)::int as penilaian
     from penilaian_aset_nilai group by aset_id`,
);
const nilaiPerAset = new Map(nilaiRows.map((r) => [r.aset_id, r]));

const rencana = [];
/** Nomor D.I. -> hitungan UPT di seluruh berkas, untuk memindahkan UPT master. */
const uptGis = new Map();

for (const cfg of SUMBER) {
  const { baris: baru, tanpaNomor } = await bacaBerkas(cfg);
  const register = asetLama.filter((a) => a.jenis === cfg.jenis);
  const drafPerUrutan = new Map(drafRows.filter((d) => d.jenis === cfg.draf).map((d) => [d.urutan, d]));

  for (const n of baru) {
    if (!n.nomorDi || !n.upt) continue;
    const m = uptGis.get(n.nomorDi) ?? new Map();
    m.set(n.upt, (m.get(n.upt) ?? 0) + 1);
    uptGis.set(n.nomorDi, m);
  }

  const perNoGis = new Map(register.filter((a) => a.no_gis != null).map((a) => [a.no_gis, a]));
  const perNomenk = kelompokkan(register, (a) => normNomenk(a.nomenklatur));
  // Bendung yang dulu disisipkan `ganti-aset-bendung` tidak bernomenklatur;
  // asalnya tercatat di `catatan`: "Dari BD X pada berkas GIS SDY bendung Kab.dbf."
  const perCatatan = kelompokkan(register, (a) => {
    const m = teks(a.catatan).match(/^Dari (.+) pada berkas GIS /);
    return m ? namaDiBaku(m[1]) : null;
  });

  const dipakai = new Set();
  const pasangan = [];
  const pasang = (a, n, cara) => {
    dipakai.add(a.id);
    pasangan.push({ a, n, cara });
  };
  const sisaBaru = [];
  let tanpaJembatan = 0;

  // 1. Jalan sebelumnya: aset yang sudah memegang nomor baris ini.
  const belum = [];
  for (const n of baru) {
    const a = perNoGis.get(n.no);
    if (a && !dipakai.has(a.id) && teks(a.nama_bang) === n.namaBang) pasang(a, n, "nomor baris");
    else belum.push(n);
  }

  // 2. Lewat baris draf: nomenklatur, lalu (khusus bendung sisipan) nama bendung.
  for (const n of belum) {
    const d = drafPerUrutan.get(n.no);
    if (!d || namaBangBaku(d.data["Nama Bang"]) !== n.namaBang) {
      tanpaJembatan += d ? 0 : 1;
      sisaBaru.push(n);
      continue;
    }
    const diTujuan = n.nomorDi ? (petaDi.get(n.nomorDi)?.id ?? null) : null;
    const nilaiCalon = (a) =>
      (teks(a.kode_buku) !== "" && teks(a.kode_buku) === teks(d.kode_draf) ? 2 : 0) +
      (a.di_id === diTujuan ? 1 : 0);

    const kunci = normNomenk(d.data[cfg.nomenk]);
    let calon = kunci ? (perNomenk.get(kunci) ?? []).filter((a) => !dipakai.has(a.id)) : [];
    let cara = "nomenklatur";
    if (calon.length === 0 && cfg.jenis === "bendung") {
      const nama = namaDiBaku(d.data.Keterangan ?? n.namaBang);
      calon = (perCatatan.get(nama) ?? []).filter((a) => !dipakai.has(a.id));
      cara = "nama bendung";
    }
    if (calon.length === 0) {
      sisaBaru.push(n);
      continue;
    }
    calon.sort((x, y) => nilaiCalon(y) - nilaiCalon(x) || x.id - y.id);
    pasang(calon[0], n, cara);
  }

  const sisaLama = register.filter((a) => !dipakai.has(a.id));

  /* ------------------------------------------------ susun muatan tulis */

  // Nama D.I. di berkas yang berbeda dari master hanya DILAPORKAN, tidak
  // ditandai `perlu_tinjau`. Tautannya diambil dari Nomor DI, dan seluruh
  // contoh yang diperiksa ternyata beda ejaan atau sebutan, bukan salah tautan:
  // "SEWUNI TEPUSEN" lawan "Sewuni Tepusan", "PUCUNG 1" lawan "Pucung I",
  // "SIPELUS KANDANGAN (240 dan 241)" untuk bendung yang melayani dua D.I.
  // Menandainya cuma memasang puluhan peringatan kuning yang tidak berarti.
  const contohNamaBeda = [];
  const alasanGis = (n, di) => {
    const t = [];
    if (n.nomorDi && !di) t.push(`Nomor DI ${n.nomorDi} di berkas GIS tidak ada di master`);
    if (!n.nomorDi) t.push("Nomor DI kosong di berkas GIS");
    if (di && namaDiBerbeda(n.namaDi, di.nama) && contohNamaBeda.length < 8) {
      contohNamaBeda.push(`${n.namaBang}: berkas "${n.namaDi}", master "${di.nama}" (No. DI ${n.nomorDi})`);
    }
    return t;
  };

  const perbarui = [];
  let pindahDi = 0;
  let kodeDikosongkan = 0;
  const contohPindah = [];
  for (const { a, n } of pasangan) {
    const di = n.nomorDi ? (petaDi.get(n.nomorDi) ?? null) : null;
    const nomorBuatan = /nomor urut dibentuk sistem/i.test(teks(a.alasan_tinjau));
    const alasan = susunAlasan(a.alasan_tinjau, alasanGis(n, di));
    const muatan = {
      id: a.id,
      nama_bang: n.namaBang,
      no_gis: n.no,
      atribut: n.atribut,
      di_id: di ? Number(di.id) : null,
      kode: nomorBuatan ? null : a.kode,
      panjang: cfg.jenis === "saluran" ? angka(n.isi.panjang) : a.panjang,
      bangunan_hulu: cfg.jenis === "saluran" ? kosongJadiNull(n.isi["Awal Saluran"]) : a.bangunan_hulu,
      bangunan_hilir: cfg.jenis === "saluran" ? kosongJadiNull(n.isi["Akhir Saluran"]) : a.bangunan_hilir,
      perlu_tinjau: alasan !== null,
      alasan_tinjau: alasan,
    };
    if (nomorBuatan) kodeDikosongkan += 1;
    if ((a.di_id ?? null) !== muatan.di_id) {
      pindahDi += 1;
      if (contohPindah.length < 6) {
        const lama = a.di_id ? diPerId.get(a.di_id) : null;
        contohPindah.push(`${n.namaBang} (${teks(a.nomenklatur) || "tanpa nomenklatur"}): ${lama ? lama.nama : "belum tertaut"} -> ${di ? di.nama : "tidak tertaut"}`);
      }
    }
    perbarui.push(muatan);
  }

  const sisip = sisaBaru.map((n) => {
    const di = n.nomorDi ? (petaDi.get(n.nomorDi) ?? null) : null;
    const alasan = susunAlasan(null, alasanGis(n, di));
    return {
      jenis: cfg.jenis,
      nama: cfg.nama,
      nama_bang: n.namaBang,
      no_gis: n.no,
      atribut: n.atribut,
      di_id: di ? Number(di.id) : null,
      panjang: cfg.jenis === "saluran" ? angka(n.isi.panjang) : null,
      bangunan_hulu: cfg.jenis === "saluran" ? kosongJadiNull(n.isi["Awal Saluran"]) : null,
      bangunan_hilir: cfg.jenis === "saluran" ? kosongJadiNull(n.isi["Akhir Saluran"]) : null,
      perlu_tinjau: alasan !== null,
      alasan_tinjau: alasan,
      catatan: `Dari berkas GIS terbaru ${cfg.berkas}, baris No. ${n.no}. Tidak ada di Buku Aset.`,
    };
  });

  const sisa = sisaLama.map((a) => ({
    a,
    nilai: nilaiPerAset.get(a.id)?.n ?? 0,
    alasan: susunAlasan(a.alasan_tinjau, [ALASAN_TAK_ADA_DI_GIS]),
  }));

  const perCara = {};
  for (const p of pasangan) perCara[p.cara] = (perCara[p.cara] ?? 0) + 1;

  rencana.push({
    cfg,
    perbarui,
    sisip,
    sisa,
    laporan: {
      barisGis: baru.length,
      tanpaNomor,
      register: register.length,
      perCara,
      tanpaJembatan,
      pindahDi,
      contohPindah,
      contohNamaBeda,
      kodeDikosongkan,
      tinjauSebelum: register.filter((a) => a.perlu_tinjau).length,
      tinjauSesudah:
        perbarui.filter((p) => p.perlu_tinjau).length +
        sisip.filter((s) => s.perlu_tinjau).length +
        (HAPUS_SISA ? 0 : sisa.length),
      sisaBertaut: sisaLama.filter((a) => a.di_id !== null).length,
      sisaBernilai: sisa.filter((s) => s.nilai > 0).length,
      nilaiHilang: sisa.reduce((t, s) => t + s.nilai, 0),
    },
  });
}

/* ------------------------------------------------------- UPT Regional */

const pindahUpt = [];
const uptTakSeragam = [];
for (const [nomorDi, hitung] of [...uptGis.entries()].sort((a, b) => a[0] - b[0])) {
  const di = petaDi.get(nomorDi);
  if (!di) continue;
  const urut = [...hitung.entries()].sort((a, b) => b[1] - a[1]);
  if (urut.length > 1) uptTakSeragam.push({ nomorDi, nama: di.nama, rincian: urut });
  const [uptBaru] = urut[0];
  if (uptBaru !== Number(di.upt_id)) pindahUpt.push({ id: Number(di.id), nomorDi, nama: di.nama, dari: Number(di.upt_id), ke: uptBaru });
}
const { rows: penilaianPindah } = pindahUpt.length
  ? await client.query(
      `select id, di_id::int as di_id, upt_id, tahun, triwulan::text as triwulan, status::text as status
         from penilaian where di_id = any($1::bigint[])`,
      [pindahUpt.map((p) => p.id)],
    )
  : { rows: [] };

/* ============================================================== laporan */

const kodeUpt = (id) => daftarUpt.find((u) => u.id === id)?.nama ?? `UPT ${id}`;

console.log(`\n${HANYA_PERIKSA ? "RENCANA (--periksa, tidak ada yang ditulis)" : "MENJALANKAN"}\n`);
for (const { cfg, perbarui, sisip, sisa, laporan: l } of rencana) {
  console.log(`== ${cfg.jenis}  (${cfg.berkas})`);
  console.log(`  baris berkas terbaru         ${String(l.barisGis).padStart(5)}   (${l.tanpaNomor} baris tanpa No./Nama Bang dilewati)`);
  console.log(`  aset register sebelumnya     ${String(l.register).padStart(5)}`);
  console.log(`  diperbarui di tempat         ${String(perbarui.length).padStart(5)}   ${Object.entries(l.perCara).map(([k, v]) => `${k} ${v}`).join(", ")}`);
  console.log(`  disisipkan (hanya di GIS)    ${String(sisip.length).padStart(5)}${l.tanpaJembatan ? `   (${l.tanpaJembatan} tanpa baris draf)` : ""}`);
  console.log(
    `  tidak ada di GIS terbaru     ${String(sisa.length).padStart(5)}   ${HAPUS_SISA ? "AKAN DIHAPUS" : "dipertahankan + ditandai"}` +
      `; ${l.sisaBertaut} tertaut D.I., ${l.sisaBernilai} punya nilai penilaian (${l.nilaiHilang} nilai)`,
  );
  console.log(`  pindah D.I.                  ${String(l.pindahDi).padStart(5)}`);
  if (l.kodeDikosongkan) console.log(`  nomor buatan dikosongkan     ${String(l.kodeDikosongkan).padStart(5)}`);
  console.log(`  perlu ditinjau               ${String(l.tinjauSebelum).padStart(5)} -> ${l.tinjauSesudah}`);
  console.log(`  jumlah sesudahnya            ${String(perbarui.length + sisip.length + (HAPUS_SISA ? 0 : sisa.length)).padStart(5)}`);
  for (const c of l.contohPindah) console.log(`    contoh pindah: ${c}`);
  for (const c of l.contohNamaBeda) console.log(`    nama D.I. beda ejaan (tidak ditandai): ${c}`);
  console.log();
}

console.log(`== UPT Regional: ${pindahUpt.length} D.I. pindah mengikuti berkas terbaru`);
for (const p of pindahUpt) console.log(`  ${String(p.nomorDi).padStart(3)} ${p.nama.padEnd(26)} ${kodeUpt(p.dari)} -> ${kodeUpt(p.ke)}`);
if (penilaianPindah.length) console.log(`  ikut pindah: ${penilaianPindah.length} penilaian`);
if (uptTakSeragam.length) {
  console.log(`  ⚠ ${uptTakSeragam.length} D.I. punya UPT berbeda antarbaris; yang terbanyak dipakai:`);
  for (const u of uptTakSeragam) console.log(`    ${u.nomorDi} ${u.nama}: ${u.rincian.map(([k, v]) => `R${k}=${v}`).join(", ")}`);
}

if (HANYA_PERIKSA) {
  console.log("\n(--periksa: tidak ada yang ditulis ke database)\n");
  await client.end();
  process.exit(0);
}

/* ================================================================ tulis */

mkdirSync(resolve(process.cwd(), DIR_CADANGAN), { recursive: true });
const stempel = new Date().toISOString().replace(/[:.]/g, "-");
const idSisa = rencana.flatMap((r) => r.sisa.map((s) => s.a.id));
const { rows: nilaiSisa } = idSisa.length
  ? await client.query("select * from penilaian_aset_nilai where aset_id = any($1::bigint[])", [idSisa])
  : { rows: [] };
const berkasCadangan = resolve(process.cwd(), DIR_CADANGAN, `ganti-aset-gis-${stempel}.json`);
writeFileSync(
  berkasCadangan,
  JSON.stringify(
    {
      dibuat: new Date().toISOString(),
      aset: asetLama,
      penilaian_aset_nilai_sisa: nilaiSisa,
      daerah_irigasi_pindah: pindahUpt.map((p) => diPerId.get(p.id)),
      penilaian_pindah: penilaianPindah,
    },
    null,
    1,
  ),
  "utf8",
);
console.log(`\nCadangan: ${berkasCadangan}`);

try {
  await client.query("begin");

  // Nomor baris dilepas dulu supaya pertukaran antar-aset pada jalan ulang
  // tidak bertabrakan dengan indeks unik (jenis, no_gis) di tengah perintah.
  await client.query("update aset set no_gis = null where jenis = any($1::jenis_aset[]) and no_gis is not null", [jenisRegister]);

  const perbarui = rencana.flatMap((r) => r.perbarui);
  await client.query(
    `update aset a set
        nama_bang = x.nama_bang, no_gis = x.no_gis, atribut = x.atribut, di_id = x.di_id, kode = x.kode,
        panjang = x.panjang, bangunan_hulu = x.bangunan_hulu, bangunan_hilir = x.bangunan_hilir,
        perlu_tinjau = x.perlu_tinjau, alasan_tinjau = x.alasan_tinjau
       from jsonb_to_recordset($1::jsonb) as x(
         id bigint, nama_bang text, no_gis int, atribut jsonb, di_id bigint, kode text, panjang numeric,
         bangunan_hulu text, bangunan_hilir text, perlu_tinjau boolean, alasan_tinjau text)
      where a.id = x.id`,
    [JSON.stringify(perbarui)],
  );
  console.log(`  ${perbarui.length} aset diperbarui`);

  const sisip = rencana.flatMap((r) => r.sisip);
  if (sisip.length) {
    await client.query(
      `insert into aset (jenis, nama, nama_bang, no_gis, atribut, di_id, panjang, bangunan_hulu, bangunan_hilir,
                         perlu_tinjau, alasan_tinjau, catatan)
       select x.jenis::jenis_aset, x.nama, x.nama_bang, x.no_gis, x.atribut, x.di_id, x.panjang, x.bangunan_hulu,
              x.bangunan_hilir, x.perlu_tinjau, x.alasan_tinjau, x.catatan
         from jsonb_to_recordset($1::jsonb) as x(
           jenis text, nama text, nama_bang text, no_gis int, atribut jsonb, di_id bigint, panjang numeric,
           bangunan_hulu text, bangunan_hilir text, perlu_tinjau boolean, alasan_tinjau text, catatan text)`,
      [JSON.stringify(sisip)],
    );
  }
  console.log(`  ${sisip.length} aset disisipkan`);

  const sisa = rencana.flatMap((r) => r.sisa);
  if (sisa.length && HAPUS_SISA) {
    await client.query("delete from aset where id = any($1::bigint[])", [sisa.map((s) => s.a.id)]);
    console.log(`  ${sisa.length} aset yang tidak ada di GIS terbaru dihapus`);
  } else if (sisa.length) {
    await client.query(
      `update aset a set perlu_tinjau = true, alasan_tinjau = x.alasan
         from jsonb_to_recordset($1::jsonb) as x(id bigint, alasan text) where a.id = x.id`,
      [JSON.stringify(sisa.map((s) => ({ id: s.a.id, alasan: s.alasan })))],
    );
    console.log(`  ${sisa.length} aset yang tidak ada di GIS terbaru ditandai perlu ditinjau`);
  }

  if (pindahUpt.length) {
    await client.query(
      `update daerah_irigasi d set upt_id = x.ke from jsonb_to_recordset($1::jsonb) as x(id bigint, ke smallint) where d.id = x.id`,
      [JSON.stringify(pindahUpt)],
    );
    const { rowCount } = await client.query(
      `update penilaian p set upt_id = d.upt_id from daerah_irigasi d
        where p.di_id = d.id and p.upt_id <> d.upt_id and d.id = any($1::bigint[])`,
      [pindahUpt.map((p) => p.id)],
    );
    console.log(`  ${pindahUpt.length} D.I. pindah UPT, ${rowCount} penilaian ikut pindah`);
  }

  await client.query("commit");
} catch (e) {
  await client.query("rollback").catch(() => {});
  console.error(`\n✗ Gagal, seluruh perubahan dibatalkan: ${e.message}`);
  await client.end();
  process.exit(1);
}

const { rows: akhir } = await client.query(
  `select jenis::text as jenis, count(*)::int as n, count(nama_bang)::int as ber_nama_bang
     from aset where jenis = any($1::jenis_aset[]) group by jenis order by jenis`,
  [jenisRegister],
);
console.log("\nRegister sesudahnya:");
for (const r of akhir) console.log(`  ${r.jenis.padEnd(17)} ${String(r.n).padStart(5)} aset, ${r.ber_nama_bang} ber-Nama Bang`);
await client.end();
console.log("\n✓ Selesai.\n");
