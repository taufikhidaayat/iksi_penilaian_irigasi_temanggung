/**
 * Membuat contoh penilaian berstatus "Diajukan", untuk melihat tampilan
 * verifikasi Administrator tanpa harus mengisi 157 indikator lewat form.
 *
 * Tiap contoh adalah penilaian LENGKAP dari UPT yang berbeda di periode
 * berjalan: seluruh indikator terisi, termasuk tiap bangunan di tab Per
 * Bangunan, persis keadaan setelah petugas menekan "Ajukan Penilaian".
 *
 * Skor dihitung dengan fungsi yang sama seperti `simpanPenilaian`
 * (`gabungNilai` lalu `hitungSkor`), jadi angka di form, dasbor, dan rekap
 * identik dengan hasil pengisian sungguhan. Nilainya acak tetapi tetap
 * (benihnya id D.I.): menjalankan ulang menghasilkan angka yang sama.
 *
 * Memakai koneksi Postgres langsung (DIRECT_URL) dan MELEWATI RLS. Ini skrip
 * lokal, bukan bagian dari aplikasi. Tulisan satu D.I. dibungkus satu
 * transaksi, jadi tidak ada contoh yang tertinggal setengah jadi.
 *
 * Contoh dikenali dari awalan kolom `catatan` (tidak tampil di layar).
 * D.I. yang sudah punya penilaian di periode itu tidak pernah disentuh, dan
 * `--hapus` hanya menghapus penilaian yang berawalan penanda itu.
 *
 * Pemakaian:
 *   npm run contoh-pengajuan -- --periksa # rencana saja, tanpa menulis
 *   npm run contoh-pengajuan              # 2 contoh di periode berjalan
 *   npm run contoh-pengajuan -- 3         # 3 contoh (paling banyak 6, satu per UPT)
 *   npm run contoh-pengajuan -- --hapus   # hapus seluruh contoh
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import pg from "pg";

import {
  INDIKATOR_PER_UNIT,
  JENIS_UNTUK_KELOMPOK,
  dinilaiPerUnit,
  gabungNilai,
  indikatorUntukAset,
  type BarisNilaiAset,
} from "@/lib/iksi/per-bangunan";
import {
  INDIKATOR_INPUT,
  INFO_KATEGORI_IKSI,
  NODE_BY_KODE,
  hitungSkor,
  isRelevan,
  kategoriIksi,
  skorKomponenTersimpan,
} from "@/lib/iksi/scoring";
import type { KantongLumpur, KategoriKondisi, NilaiInput } from "@/lib/iksi/types";
import { tahunBerjalan, triwulanBerjalan } from "@/lib/periode";
import type { JenisAset } from "@/lib/supabase/types";

for (const baris of readFileSync(resolve(process.cwd(), ".env.local"), "utf8").split("\n")) {
  const cocok = baris.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
  if (cocok && !process.env[cocok[1]]) {
    process.env[cocok[1]] = cocok[2].replace(/^["']|["']$/g, "");
  }
}

if (!process.env.DIRECT_URL) {
  console.error("DIRECT_URL belum diisi di .env.local.");
  process.exit(1);
}

const PENANDA = "[CONTOH PENGAJUAN]";
const KL: KantongLumpur = "ada";
const ALAMAT = "http://localhost:3000";

const argumen = process.argv.slice(2);
const modeHapus = argumen.includes("--hapus");
const modePeriksa = argumen.includes("--periksa");
const jumlah = Math.min(6, Math.max(1, Number(argumen.find((a) => /^\d+$/.test(a)) ?? 2)));
const tahun = tahunBerjalan();
const triwulan = triwulanBerjalan();

const db = new pg.Client({
  connectionString: process.env.DIRECT_URL,
  ssl: { rejectUnauthorized: false },
});

/* ------------------------------------------------------------------ */
/* Hapus                                                               */
/* ------------------------------------------------------------------ */

async function hapus() {
  // Nilai indikator, nilai per bangunan, dan areal ikut terhapus lewat
  // `on delete cascade`.
  const { rows } = await db.query(
    `delete from penilaian p
       using daerah_irigasi d
      where d.id = p.di_id and starts_with(p.catatan, $1)
      returning d.nama, p.tahun, p.triwulan, p.status`,
    [PENANDA],
  );

  if (rows.length === 0) {
    console.log("Tidak ada contoh pengajuan yang perlu dihapus.");
    return;
  }
  console.log(`${rows.length} contoh pengajuan dihapus:`);
  for (const r of rows) console.log(`  - ${r.nama} · ${r.triwulan} ${r.tahun} (status ${r.status})`);
}

/* ------------------------------------------------------------------ */
/* Buat                                                                */
/* ------------------------------------------------------------------ */

interface CalonDi {
  id: number;
  kode: string;
  nama: string;
  uptId: number;
  upt: string;
  aset: { id: number; jenis: JenisAset }[];
}

async function buat() {
  const { rows: lama } = await db.query(
    `select p.id, d.nama, p.tahun, p.triwulan, p.status
       from penilaian p join daerah_irigasi d on d.id = p.di_id
      where starts_with(p.catatan, $1)`,
    [PENANDA],
  );
  if (lama.length > 0) {
    console.log(`Sudah ada ${lama.length} contoh pengajuan:`);
    for (const r of lama) {
      console.log(`  - ${r.nama} · ${r.triwulan} ${r.tahun} (${r.status})  ${ALAMAT}/penilaian/${r.id}`);
    }
    console.log("\nHapus dulu bila ingin membuat ulang: npm run contoh-pengajuan -- --hapus");
    return;
  }

  const calon = await pilihDi();
  if (calon.length === 0) {
    console.log(`Tidak ada D.I. yang bisa dijadikan contoh di ${triwulan} ${tahun}.`);
    return;
  }

  const { rows: akun } = await db.query(
    `select distinct on (upt_id) id, upt_id, username
       from profil where peran = 'upt' and aktif
      order by upt_id, created_at`,
  );
  const akunUpt = new Map<number, { id: string; username: string | null }>(
    akun.map((a) => [a.upt_id, { id: a.id, username: a.username }]),
  );

  console.log(
    modePeriksa
      ? `RENCANA (belum ditulis): ${calon.length} contoh pengajuan di ${triwulan} ${tahun}\n`
      : `Membuat ${calon.length} contoh pengajuan di ${triwulan} ${tahun}...\n`,
  );

  for (const [i, di] of calon.entries()) {
    const hasil = await simpanContoh(di, i, akunUpt.get(di.uptId) ?? null, !modePeriksa);
    const kat = INFO_KATEGORI_IKSI[kategoriIksi(hasil.total)];
    console.log(`  ${di.nama} (${di.kode})`);
    console.log(`    ${di.upt}, diajukan oleh ${hasil.pengaju}`);
    console.log(
      `    IKSI ${hasil.total.toFixed(2)} (${kat.label}) · ${hasil.terisi}/${hasil.dari} indikator · ${hasil.bangunan} bangunan dinilai`,
    );
    console.log(hasil.id ? `    ${ALAMAT}/penilaian/${hasil.id}\n` : "");
  }

  if (modePeriksa) {
    console.log("Jalankan tanpa --periksa untuk benar-benar membuatnya.");
    return;
  }
  console.log("Masuk sebagai admin, buka menu Penilaian: contohnya ada di grup");
  console.log(`"Menunggu verifikasi" paling atas (periode ${triwulan} ${tahun}).`);
  console.log("Selesai melihat, hapus dengan: npm run contoh-pengajuan -- --hapus");
}

/**
 * Satu D.I. per UPT yang SANGGUP lengkap dan belum dinilai di periode ini.
 *
 * Sanggup lengkap artinya register asetnya punya bangunan untuk setiap
 * kelompok indikator per bangunan. Tanpa itu kelompoknya tidak bisa diisi
 * sama sekali dan penilaiannya tidak akan pernah bisa diajukan.
 *
 * Dipilih yang jumlah bangunannya paling dekat ke 30, supaya tab Per
 * Bangunan cukup berisi tetapi masih nyaman ditelusuri.
 */
async function pilihDi(): Promise<CalonDi[]> {
  const { rows: diRows } = await db.query(
    `select d.id, d.kode, d.nama, d.upt_id, u.nama as upt
       from daerah_irigasi d join upt u on u.id = d.upt_id
      where d.aktif
        and not exists (
          select 1 from penilaian p
           where p.di_id = d.id and p.tahun = $1 and p.triwulan = $2
        )
      order by u.urutan, d.kode`,
    [tahun, triwulan],
  );

  const { rows: asetRows } = await db.query(
    `select id, jenis, di_id from aset where di_id = any($1::bigint[]) order by id`,
    [diRows.map((d) => d.id)],
  );
  const asetPerDi = new Map<number, { id: number; jenis: JenisAset }[]>();
  for (const a of asetRows) {
    const daftar = asetPerDi.get(Number(a.di_id)) ?? [];
    daftar.push({ id: Number(a.id), jenis: a.jenis });
    asetPerDi.set(Number(a.di_id), daftar);
  }

  const kelompokWajib = [...JENIS_UNTUK_KELOMPOK].filter(([kode]) =>
    isRelevan(NODE_BY_KODE.get(kode)!, KL),
  );

  const terbaikPerUpt = new Map<number, { di: CalonDi; jarak: number }>();
  for (const d of diRows) {
    const aset = asetPerDi.get(Number(d.id)) ?? [];
    const jenisAda = new Set(aset.map((a) => a.jenis));
    if (!kelompokWajib.every(([, jenis]) => jenis.some((j) => jenisAda.has(j)))) continue;

    const jarak = Math.abs(aset.filter((a) => dinilaiPerUnit(a.jenis)).length - 30);
    const kini = terbaikPerUpt.get(d.upt_id);
    if (kini && kini.jarak <= jarak) continue;

    terbaikPerUpt.set(d.upt_id, {
      di: { id: Number(d.id), kode: d.kode, nama: d.nama, uptId: d.upt_id, upt: d.upt, aset },
      jarak,
    });
  }

  return [...terbaikPerUpt.values()].slice(0, jumlah).map((t) => t.di);
}

/* ------------------------------------------------------------------ */
/* Nilai acak yang tetap                                               */
/* ------------------------------------------------------------------ */

/** mulberry32: acak semu kecil yang hasilnya selalu sama untuk benih yang sama. */
function acak(benih: number): () => number {
  let a = benih >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Dua watak jaringan, dipakai bergantian, supaya contoh-contohnya tidak
 * berakhir di kategori yang sama: yang pertama cenderung "Sangat Baik",
 * yang kedua cenderung "Baik".
 */
const WATAK: Record<KategoriKondisi, number>[] = [
  { BAIK_SEKALI: 0.35, BAIK: 0.45, SEDANG: 0.15, JELEK: 0.05 },
  { BAIK_SEKALI: 0.1, BAIK: 0.3, SEDANG: 0.45, JELEK: 0.15 },
];

/** Sama dengan `NILAI_AWAL` di kartu-indikator.tsx: angka saat deskriptor diklik. */
const NILAI_AWAL: Record<KategoriKondisi, number> = {
  JELEK: 50,
  SEDANG: 70,
  BAIK: 85,
  BAIK_SEKALI: 95,
};

const RENTANG: Record<KategoriKondisi, [number, number]> = {
  JELEK: [40, 59],
  SEDANG: [60, 79],
  BAIK: [80, 89],
  BAIK_SEKALI: [90, 100],
};

/**
 * Meniru cara petugas mengisi: kebanyakan cukup mengklik deskriptor, sisanya
 * menggeser slider ke angka lain di dalam rentang yang sama.
 */
function nilaiKondisi(r: () => number, watak: Record<KategoriKondisi, number>): number {
  let x = r();
  let kategori: KategoriKondisi = "JELEK";
  for (const [k, peluang] of Object.entries(watak) as [KategoriKondisi, number][]) {
    if (x < peluang) {
      kategori = k;
      break;
    }
    x -= peluang;
  }
  if (r() < 0.6) return NILAI_AWAL[kategori];
  const [bawah, atas] = RENTANG[kategori];
  return bawah + Math.floor(r() * (atas - bawah + 1));
}

/* ------------------------------------------------------------------ */
/* Simpan satu contoh                                                  */
/* ------------------------------------------------------------------ */

async function simpanContoh(
  di: CalonDi,
  urutan: number,
  pengaju: { id: string; username: string | null } | null,
  tulis: boolean,
) {
  const r = acak(di.id);
  const watak = WATAK[urutan % WATAK.length];

  const agregat: NilaiInput = {};
  for (const n of INDIKATOR_INPUT) {
    if (!isRelevan(n, KL) || INDIKATOR_PER_UNIT.has(n.kode)) continue;
    agregat[n.kode] = nilaiKondisi(r, watak);
  }

  const barisAset: BarisNilaiAset[] = [];
  for (const a of di.aset) {
    if (!dinilaiPerUnit(a.jenis)) continue;
    for (const kode of indikatorUntukAset(a.jenis, KL)) {
      barisAset.push({ asetId: a.id, indikatorKode: kode, nilai: nilaiKondisi(r, watak), massal: false });
    }
  }

  // Persis jalur simpanPenilaian: gabungan agregat + rata-rata per bangunan.
  const gabungan = gabungNilai(agregat, barisAset);
  const skor = hitungSkor(gabungan, KL);
  if (skor.belumTerisi.length > 0) {
    throw new Error(`${di.nama} masih menyisakan ${skor.belumTerisi.length} indikator kosong.`);
  }
  // Bentuknya sama persis dengan yang ditulis simpanPenilaian.
  const skorKomponen = skorKomponenTersimpan(skor);

  const nilaiBaris = Object.entries(gabungan).filter(([, v]) => v !== null && v !== undefined) as [
    string,
    number,
  ][];

  const ringkasan = {
    total: skor.total,
    terisi: skor.terisi,
    dari: skor.totalIndikator,
    bangunan: new Set(barisAset.map((b) => b.asetId)).size,
    pengaju: pengaju?.username ?? "akun UPT (tidak ditemukan)",
  };
  if (!tulis) return { id: null, ...ringkasan };

  const catatan =
    `${PENANDA} Dibuat scripts/contoh-pengajuan.mts untuk melihat tampilan verifikasi. ` +
    "Hapus: npm run contoh-pengajuan -- --hapus";

  await db.query("begin");
  try {
    const {
      rows: [p],
    } = await db.query(
      `insert into penilaian (
         di_id, upt_id, tahun, triwulan, kantong_lumpur, status,
         jumlah_p3a, jumlah_gp3a, total, skor_komponen, jml_terisi, jml_indikator,
         catatan, dibuat_oleh, diajukan_pada
       ) values ($1, $2, $3, $4, $5, 'diajukan', $6, $7, $8, $9, $10, $11, $12, $13, now())
       returning id`,
      [
        di.id,
        di.uptId,
        tahun,
        triwulan,
        KL,
        2 + Math.floor(r() * 7),
        Math.floor(r() * 2),
        Number(skor.total.toFixed(3)),
        JSON.stringify(skorKomponen),
        skor.terisi,
        skor.totalIndikator,
        catatan,
        pengaju?.id ?? null,
      ],
    );

    await db.query(
      `insert into penilaian_nilai (penilaian_id, indikator_kode, nilai)
       select $1, k, v from unnest($2::text[], $3::numeric[]) as t(k, v)`,
      [p.id, nilaiBaris.map(([k]) => k), nilaiBaris.map(([, v]) => Number(v.toFixed(3)))],
    );

    await db.query(
      `insert into penilaian_aset_nilai (penilaian_id, aset_id, indikator_kode, nilai, massal)
       select $1, a, k, v, false from unnest($2::bigint[], $3::text[], $4::smallint[]) as t(a, k, v)`,
      [
        p.id,
        barisAset.map((b) => b.asetId),
        barisAset.map((b) => b.indikatorKode),
        barisAset.map((b) => b.nilai),
      ],
    );

    const ha = (maks: number) => Number((r() * maks).toFixed(2));
    await db.query(
      `insert into areal_terdampak (
         penilaian_id, bangunan_utama, saluran_pembawa, bangunan_saluran_pembawa,
         saluran_pembuang, jalan_inspeksi, kantor_perumahan_gudang
       ) values ($1, $2, $3, $4, $5, $6, 0)`,
      [p.id, ha(1), ha(4), ha(2), ha(1), ha(1.5)],
    );

    await db.query("commit");

    return { id: p.id as string, ...ringkasan };
  } catch (e) {
    await db.query("rollback");
    throw e;
  }
}

/* ------------------------------------------------------------------ */
/* Jalankan                                                            */
/* ------------------------------------------------------------------ */

// Sengaja di akhir berkas: konstanta di atas (WATAK, NILAI_AWAL, RENTANG)
// baru terisi setelah barisnya dieksekusi, jadi pemanggilan lebih awal
// berakhir dengan ReferenceError.
await db.connect();
// Pengaman: mode periksa tidak mungkin menulis, sekalipun ada salah logika.
if (modePeriksa) await db.query("set default_transaction_read_only = on");

try {
  if (modeHapus) await hapus();
  else await buat();
} finally {
  await db.end();
}
