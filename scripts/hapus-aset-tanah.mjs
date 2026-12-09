#!/usr/bin/env node
/**
 * Menghapus seluruh aset tanah (golongan 02) dari DATABASE.
 *
 * Penilaian IKSI tidak menilai tanah sama sekali, jadi atas keputusan Dinas
 * (disampaikan user, 9 Desember 2026) aset tanah tidak perlu ada di aplikasi.
 * Yang dihapus:
 *
 *   - tabel `aset`: 8 jenis golongan 02 (BAB IV Buku Aset), dari Tanah Saluran
 *     sampai Jalan Inspeksi. Ke-7 Jalan Inspeksi ikut karena di buku pun
 *     namanya "Tanah Jalan Inspeksi" dan nomornya bergolongan 02;
 *   - menu Aset Draf: kartu Tanah Saluran, yaitu barisnya di
 *     `aset_draf_berkas` beserta seluruh barisnya di `aset_draf`.
 *
 * Yang TIDAK disentuh: berkas sumbernya (Buku Aset .docx dan
 * data/aset-draf/12,TANAH SALURAN FIXXXX.xlsx), enum `jenis_aset` di database,
 * dan seluruh aset bangunan (golongan 01).
 *
 * Nilai penilaian per bangunan yang menunjuk sebuah aset ikut terhapus lewat
 * `on delete cascade`. Per 9 Desember 2026 tidak satu pun nilai menunjuk aset
 * tanah, karena aset tanah memang tidak pernah dinilai per unit (lihat
 * KELOMPOK_PER_JENIS di src/lib/iksi/per-bangunan.ts). Skrip ini tetap
 * menghitungnya dan BERHENTI bila ternyata ada, supaya tidak ada nilai yang
 * hilang diam-diam.
 *
 * Baris yang akan dihapus dikunci dan dicadangkan ke data/cadangan/ di dalam
 * transaksi yang sama dengan penghapusannya, jadi isi cadangan persis sama
 * dengan yang terhapus. Aman diulang: jalan kedua tidak menemukan apa-apa lagi.
 *
 * Pemakaian:
 *   npm run hapus-aset-tanah -- --periksa   # rencana saja, tanpa menulis
 *   npm run hapus-aset-tanah                # jalankan (dengan cadangan)
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

import pg from "pg";

for (const baris of readFileSync(resolve(process.cwd(), ".env.local"), "utf8").split("\n")) {
  const cocok = baris.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
  if (cocok && !process.env[cocok[1]]) process.env[cocok[1]] = cocok[2].replace(/^["']|["']$/g, "");
}
if (!process.env.DIRECT_URL) {
  console.error("DIRECT_URL belum diisi di .env.local.");
  process.exit(1);
}

const periksa = process.argv.includes("--periksa");

/** Golongan 02 pada nomor aset (lihat migrasi 0014). */
const JENIS_TANAH = [
  "tanah_saluran",
  "tanah_bangunan_saluran",
  "tanah_saluran_ma",
  "tanah_lambiran_sungai",
  "tanah_lambiran_saluran",
  "tanah_rumah",
  "tanah_tidak_tersedia_kib",
  "jalan_inspeksi",
];

const angka = (n) => n.toLocaleString("id-ID");

const db = new pg.Client({ connectionString: process.env.DIRECT_URL, ssl: { rejectUnauthorized: false } });
await db.connect();
if (periksa) await db.query("set default_transaction_read_only = on");

try {
  const { rows: perJenis } = await db.query(
    `select jenis::text as jenis, count(*)::int as n, count(*) filter (where perlu_tinjau)::int as tinjau
       from aset
      where jenis::text = any($1)
      group by jenis
      order by jenis`,
    [JENIS_TANAH],
  );
  const {
    rows: [draf],
  } = await db.query(
    `select (select count(*)::int from aset_draf        where jenis::text = any($1)) as baris,
            (select count(*)::int from aset_draf_berkas where jenis::text = any($1)) as berkas`,
    [JENIS_TANAH],
  );
  const {
    rows: [nilai],
  } = await db.query(
    `select count(*)::int as n
       from penilaian_aset_nilai p
       join aset a on a.id = p.aset_id
      where a.jenis::text = any($1)`,
    [JENIS_TANAH],
  );

  const totalAset = perJenis.reduce((s, r) => s + r.n, 0);
  const totalTinjau = perJenis.reduce((s, r) => s + r.tinjau, 0);
  if (totalAset === 0 && draf.baris === 0 && draf.berkas === 0) {
    console.log("Tidak ada aset tanah lagi di database. Tidak ada yang perlu dihapus.");
    process.exit(0);
  }

  console.log(periksa ? "RENCANA (belum ditulis)\n" : "Menghapus aset tanah\n");
  console.log("Menu Aset (tabel aset):");
  for (const r of perJenis) {
    console.log(`  ${r.jenis.padEnd(26)} ${angka(r.n).padStart(6)} aset  (${angka(r.tinjau)} bertanda perlu ditinjau)`);
  }
  console.log(`  ${"jumlah".padEnd(26)} ${angka(totalAset).padStart(6)} aset  (${angka(totalTinjau)} bertanda perlu ditinjau)`);
  console.log(`\nMenu Aset Draf: ${angka(draf.berkas)} kartu, ${angka(draf.baris)} baris`);
  console.log(`Nilai penilaian yang menunjuk aset tanah: ${angka(nilai.n)}`);

  if (nilai.n > 0) {
    console.error(
      `\n✗ Ada ${angka(nilai.n)} nilai penilaian per bangunan yang menunjuk aset tanah. ` +
        "Menghapus asetnya akan ikut menghapus nilai itu, jadi skrip berhenti. Periksa dulu asal nilainya.",
    );
    process.exit(1);
  }

  if (periksa) {
    console.log("\nJalankan tanpa --periksa untuk benar-benar menghapus.");
    process.exit(0);
  }

  await db.query("begin");
  try {
    /* -------------------------------------------- kunci + cadangan */
    // `for update` mengunci barisnya sampai commit, jadi yang dicadangkan
    // tidak bisa berubah lagi sebelum dihapus.
    const { rows: aset } = await db.query(
      "select * from aset where jenis::text = any($1) order by id for update",
      [JENIS_TANAH],
    );
    const { rows: asetDraf } = await db.query(
      "select * from aset_draf where jenis::text = any($1) order by id for update",
      [JENIS_TANAH],
    );
    const { rows: berkasDraf } = await db.query(
      "select * from aset_draf_berkas where jenis::text = any($1) order by jenis for update",
      [JENIS_TANAH],
    );

    mkdirSync(resolve(process.cwd(), "data/cadangan"), { recursive: true });
    const berkasCadangan = resolve(
      process.cwd(),
      `data/cadangan/hapus-aset-tanah-${new Date().toISOString().replace(/[:.]/g, "-")}.json`,
    );
    writeFileSync(
      berkasCadangan,
      JSON.stringify({
        keterangan:
          "Aset tanah (golongan 02) dan kartu draf Tanah Saluran sebelum dihapus scripts/hapus-aset-tanah.mjs. " +
          "Untuk mengembalikan: insert lagi apa adanya dengan `overriding system value` supaya id-nya sama; " +
          "aset_draf_berkas lebih dulu daripada aset_draf karena aset_draf.jenis menunjuknya.",
        jenis: JENIS_TANAH,
        aset,
        aset_draf_berkas: berkasDraf,
        aset_draf: asetDraf,
      }),
    );
    console.log(
      `\nCadangan: ${berkasCadangan}\n  ${angka(aset.length)} aset, ${angka(berkasDraf.length)} kartu draf, ${angka(asetDraf.length)} baris draf`,
    );

    /* -------------------------------------------- hapus */
    const hapusAset = await db.query("delete from aset where jenis::text = any($1)", [JENIS_TANAH]);
    const hapusDraf = await db.query("delete from aset_draf where jenis::text = any($1)", [JENIS_TANAH]);
    const hapusBerkas = await db.query("delete from aset_draf_berkas where jenis::text = any($1)", [JENIS_TANAH]);

    // Pengaman terakhir: yang terhapus harus persis yang tercadang.
    if (
      hapusAset.rowCount !== aset.length ||
      hapusDraf.rowCount !== asetDraf.length ||
      hapusBerkas.rowCount !== berkasDraf.length
    ) {
      throw new Error(
        `Jumlah terhapus (${hapusAset.rowCount}/${hapusBerkas.rowCount}/${hapusDraf.rowCount}) ` +
          `tidak sama dengan cadangan (${aset.length}/${berkasDraf.length}/${asetDraf.length}).`,
      );
    }
    await db.query("commit");
    console.log(
      `\nTerhapus: ${angka(hapusAset.rowCount)} aset, ${angka(hapusBerkas.rowCount)} kartu draf, ` +
        `${angka(hapusDraf.rowCount)} baris draf.`,
    );
  } catch (e) {
    await db.query("rollback");
    throw e;
  }

  /* -------------------------------------------- periksa ulang */
  const {
    rows: [sisa],
  } = await db.query(
    `select (select count(*)::int from aset             where jenis::text = any($1)) as aset,
            (select count(*)::int from aset_draf        where jenis::text = any($1)) as draf,
            (select count(*)::int from aset_draf_berkas where jenis::text = any($1)) as berkas,
            (select count(*)::int from aset)                                         as aset_semua,
            (select count(*)::int from aset where perlu_tinjau)                      as tinjau_semua`,
    [JENIS_TANAH],
  );
  console.log(
    `\nSelesai. Sisa aset tanah: ${sisa.aset}; sisa draf tanah: ${sisa.berkas} kartu, ${sisa.draf} baris.` +
      `\nMenu Aset kini berisi ${angka(sisa.aset_semua)} aset, ${angka(sisa.tinjau_semua)} di antaranya bertanda perlu ditinjau.`,
  );
} finally {
  await db.end();
}
