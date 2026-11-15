#!/usr/bin/env node
/**
 * Menghapus kolom tautan foto dan sketsa dari Data Aset Draf IKSI, di
 * DATABASE saja.
 *
 * Berkas draf GIS lama membawa kolom `Link_foto1`, `Link_foto2`, `Link_skets`,
 * `link_fotoe`, `Lnk_skt_s1`, dan sejenisnya. Isinya alamat berkas di komputer
 * pembuat data GIS dulu, mis.
 * `C:\Database_irigasi_Temanggung\Foto\...\IMG_20180802_113207.jpg`, yang tidak
 * bisa dibuka dari mana pun. Atas permintaan user (12 November 2026) kolom itu
 * dihapus dari `aset_draf.data` dan dari daftar kolom `aset_draf_berkas.kolom`,
 * sehingga hilang dari tabel menu Aset Draf dan dari Ekspor Excel-nya.
 *
 * Yang TIDAK disentuh: berkas Excel asli (data/aset-draf/, folder Dinas),
 * register Aset Irigasi (tabel `aset`, tidak punya kolom tautan), dan penanda
 * `diedit_manual`. Penanda itu untuk suntingan admin per sel; menandai seluruh
 * 10 ribu baris karena pembersihan ini justru menghapus artinya.
 *
 * Seluruh isi yang dihapus dicadangkan dulu ke data/cadangan/, lalu semua
 * perubahan dikerjakan dalam satu transaksi. Aman diulang: jalan kedua tidak
 * menemukan apa-apa lagi.
 *
 * Pemakaian:
 *   npm run hapus-tautan-foto -- --periksa   # rencana saja, tanpa menulis
 *   npm run hapus-tautan-foto                # jalankan (dengan cadangan)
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

/** Nama kolom tautan: Link_foto1, link_fotoe, Lnk_skt_s1, Link_sket2, ... */
const POLA_KOLOM = /^l(?:i)?nk_/i;
/** Isi yang memang alamat berkas (atau sisa potongannya, mis. ".jpg"). */
const POLA_ALAMAT = /[A-Za-z]:\\|\\|\.(?:jpe?g|png|bmp|gif|tiff?|pdf)$/i;

const db = new pg.Client({ connectionString: process.env.DIRECT_URL, ssl: { rejectUnauthorized: false } });
await db.connect();
if (periksa) await db.query("set default_transaction_read_only = on");

try {
  const { rows: berkas } = await db.query("select jenis, kolom from aset_draf_berkas order by jenis");

  // Kunci yang benar-benar ada di data, bukan hanya di daftar kolom: baris
  // tambahan atau suntingan bisa saja membawa kunci yang tidak terdaftar.
  const { rows: kunciData } = await db.query(
    `select jenis, array_agg(distinct key) as kunci
       from aset_draf, jsonb_object_keys(data) as key
      where key ~* '^l(i)?nk_'
      group by jenis`,
  );
  const kunciPerJenis = new Map(kunciData.map((r) => [r.jenis, r.kunci]));

  const rencana = [];
  for (const b of berkas) {
    const kolomLama = b.kolom;
    const buang = [...new Set([...kolomLama.filter((k) => POLA_KOLOM.test(k)), ...(kunciPerJenis.get(b.jenis) ?? [])])];
    if (buang.length === 0) continue;
    rencana.push({ jenis: b.jenis, kolomLama, buang, kolomBaru: kolomLama.filter((k) => !buang.includes(k)) });
  }

  if (rencana.length === 0) {
    console.log("Tidak ada kolom tautan lagi di Data Aset Draf. Tidak ada yang perlu dihapus.");
    process.exit(0);
  }

  console.log(periksa ? "RENCANA (belum ditulis)\n" : "Menghapus kolom tautan dari Data Aset Draf\n");
  let totalSel = 0;
  let bukanAlamat = 0;
  for (const r of rencana) {
    const { rows } = await db.query(
      `select key, value #>> '{}' as isi
         from aset_draf, jsonb_each(data)
        where jenis = $1 and key = any($2::text[])`,
      [r.jenis, r.buang],
    );
    const berisi = rows.filter((x) => x.isi !== null && x.isi !== "" && x.isi !== "-");
    const aneh = berisi.filter((x) => !POLA_ALAMAT.test(x.isi));
    totalSel += berisi.length;
    bukanAlamat += aneh.length;
    console.log(
      `  ${r.jenis.padEnd(17)} ${r.kolomLama.length} → ${r.kolomBaru.length} kolom  ` +
        `(${r.buang.join(", ")})  ${berisi.length} sel berisi`,
    );
    for (const x of aneh.slice(0, 5)) console.log(`      bukan alamat berkas: [${x.key}] ${JSON.stringify(x.isi)}`);
  }
  console.log(`\n  Total ${totalSel} sel berisi; ${bukanAlamat} di antaranya tidak berbentuk alamat berkas.`);

  if (periksa) {
    console.log("\nJalankan tanpa --periksa untuk benar-benar menghapus.");
    process.exit(0);
  }

  /* ---------------------------------------------------------- cadangan */
  const semuaKunci = [...new Set(rencana.flatMap((r) => r.buang))];
  const { rows: cadanganBaris } = await db.query(
    `select id, jenis, (select jsonb_object_agg(key, value) from jsonb_each(data) where key = any($1::text[])) as tautan
       from aset_draf
      where data ?| $1::text[]
      order by id`,
    [semuaKunci],
  );
  mkdirSync(resolve(process.cwd(), "data/cadangan"), { recursive: true });
  const berkasCadangan = resolve(
    process.cwd(),
    `data/cadangan/hapus-tautan-foto-${new Date().toISOString().replace(/[:.]/g, "-")}.json`,
  );
  writeFileSync(
    berkasCadangan,
    JSON.stringify(
      {
        keterangan:
          "Isi kolom tautan foto/sketsa Data Aset Draf sebelum dihapus scripts/hapus-tautan-foto.mjs. " +
          "Untuk mengembalikan: gabungkan `tautan` ke aset_draf.data per id, dan pulihkan `kolom` per jenis.",
        kolom: Object.fromEntries(rencana.map((r) => [r.jenis, r.kolomLama])),
        baris: cadanganBaris,
      },
      null,
      0,
    ),
  );
  console.log(`\nCadangan: ${berkasCadangan} (${cadanganBaris.length} baris)`);

  /* ---------------------------------------------------------- tulis */
  await db.query("begin");
  try {
    for (const r of rencana) {
      // `teks_cari` disusun ulang dengan aturan yang sama seperti
      // padukan-draf-baru: seluruh nilai yang tidak kosong, sesuai urutan
      // kuncinya, ditambah nomor aset bila berbeda dari nomor berkas aslinya.
      const { rowCount } = await db.query(
        `update aset_draf
            set data = data - $2::text[],
                teks_cari = left(
                  coalesce((
                    select string_agg(e.value #>> '{}', ' ' order by e.urut)
                      from jsonb_each(data - $2::text[]) with ordinality as e(key, value, urut)
                     where coalesce(e.value #>> '{}', '') <> ''
                  ), '')
                  || case when kode is not null and kode is distinct from kode_draf then ' ' || kode else '' end,
                  20000)
          where jenis = $1 and data ?| $2::text[]`,
        [r.jenis, r.buang],
      );
      await db.query("update aset_draf_berkas set kolom = $2::jsonb where jenis = $1", [
        r.jenis,
        JSON.stringify(r.kolomBaru),
      ]);
      console.log(`  ${r.jenis.padEnd(17)} ${rowCount} baris diperbarui`);
    }
    await db.query("commit");
  } catch (e) {
    await db.query("rollback");
    throw e;
  }

  /* ---------------------------------------------------------- periksa ulang */
  const { rows: [sisa] } = await db.query(
    `select count(*) as n from aset_draf, jsonb_object_keys(data) as key where key ~* '^l(i)?nk_'`,
  );
  const { rows: sisaKolom } = await db.query(
    `select jenis from aset_draf_berkas, jsonb_array_elements_text(kolom) as k where k ~* '^l(i)?nk_'`,
  );
  console.log(
    `\nSelesai. Sisa kunci tautan di data: ${sisa.n}; sisa judul kolom tautan: ${sisaKolom.length}.`,
  );
} finally {
  await db.end();
}
