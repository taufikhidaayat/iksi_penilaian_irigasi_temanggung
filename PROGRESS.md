# SIKSI — Status Pengerjaan

Sistem Penilaian Kinerja Sistem Irigasi (IKSI) — Dinas PUPR Kab. Temanggung.
Dokumen ini catatan lanjut-kerja. Perbarui tiap sesi.

**Status: fitur lengkap · database live & terverifikasi · siap dipakai.**

---

## Cara menjalankan

```bash
cp .env.example .env.local          # isi dari Supabase → Project Settings → API
npm install
npm run dev                          # http://localhost:3000
```

**Migrasi database** — otomatis lewat `DIRECT_URL`:

```bash
npm run db:cek          # uji koneksi + lihat status tabel
npm run db:migrasi      # jalankan seluruh migrasi berurutan
npm run db:verifikasi   # periksa RLS, trigger, dan integritas katalog
```

| Berkas | Isi |
|---|---|
| `supabase/migrations/0001_schema.sql` | Tabel, tipe, indeks, trigger |
| `supabase/migrations/0002_rls.sql` | Row Level Security + trigger profil otomatis |
| `supabase/migrations/0003_seed_master.sql` | 6 UPT + 270 indikator |
| `supabase/migrations/0004_seed_daerah_irigasi.sql` | 577 Daerah Irigasi |
| `supabase/migrations/0005_rename_triwulan.sql` | Label periode `TW I` → `Triwulan I` |
| `supabase/migrations/0006_username.sql` | Kolom `profil.username` + login pakai username |
| `supabase/migrations/0007_aset.sql` | Tabel `aset` (register aset irigasi) + RLS |
| `supabase/migrations/0008_ringkasan_aset.sql` | View `ringkasan_aset` untuk kartu jumlah |
| `supabase/migrations/0009_penilaian_aset.sql` | Tabel penilaian per bangunan (Komponen I) |
| `supabase/migrations/0010_kode_aset_upt.sql` | Nomor aset: golongan di segmen ke-3, UPT di segmen ke-4 |
| `supabase/migrations/0011_aset_draf.sql` | Tabel `aset_draf` + `aset_draf_berkas` (Data Aset Draf IKSI) |
| `supabase/migrations/0012_kode_asli.sql` | Nomor aset kembali ke nomor asli buku; nomor bentukan sistem pindah ke `kode_siksi` |
| `supabase/migrations/0013_tandai_di_beda.sql` | Menandai aset yang nama D.I. di buku berbeda dari D.I. tautannya |
| `supabase/migrations/0014_golongan_aset.sql` | Segmen golongan pada nomor aset: 01 bangunan, 02 tanah |
| `supabase/migrations/0015_golongan_nomor_tak_baku.sql` | Golongan untuk 13 nomor yang segmennya menyatu di buku |
| `supabase/migrations/0016_kode_upt.sql` | Segmen wilayah: 2 digit UPT + 3 digit nomor D.I.; kolom `kode_siksi` dihapus |
| `supabase/migrations/0017_bendung_baru.sql` | Nilai enum `bendung_baru`, wadah draf bendung versi berkas GIS .dbf |
| `supabase/migrations/0018_ringkasan_aset_unik.sql` | View ringkasan: pisahkan jumlah aset (identitas berbeda) dari jumlah baris |
| `supabase/migrations/0019_ringkasan_aset_draf.sql` | View ringkasan draf, bentuknya sejalan dengan `ringkasan_aset` |
| `supabase/migrations/0020_panjang_saluran.sql` | Kolom `aset.panjang` (meter) dari berkas GIS |
| `supabase/migrations/0021_salin_penilaian_periode.sql` | Fungsi `salin_penilaian_periode()` untuk menyalin satu periode sekaligus |
| `supabase/migrations/0022_edit_aset_draf.sql` | Kolom `diedit_manual`, `diubah_oleh`, `diubah_pada` pada `aset_draf` |
| `supabase/migrations/0023_urutan_aset_draf.sql` | Kolom `nomor_di` (angka dari `data->>'Nomor DI'`), `urutan`, `dari_berkas_baru`; urutan tampil draf per D.I. |
| `supabase/migrations/0024_periode_terisi.sql` | Fungsi `periode_terisi()`: periode yang sudah berisi beserta jumlah D.I.-nya, bahan pilihan sumber salin periode |
| `supabase/migrations/0025_aset_gis.sql` | Kolom `aset.nama_bang`, `no_gis`, `atribut` untuk register dari berkas GIS terbaru; view `ringkasan_aset` ikut menghitung keduanya |
| `supabase/migrations/0026_aset_hanya_admin.sql` | Tambah & ubah aset khusus Administrator; petugas UPT hanya membaca register |
| `supabase/migrations/0027_kunjungan.sql` | Tabel `kunjungan_harian` (satu baris per hari WIB) dan fungsi `catat_kunjungan()` untuk strip Statistik Pengunjung beranda; hanya service-role |

> Runner mencatat migrasi yang sudah dijalankan di tabel `_migrasi`, jadi
> `npm run db:migrasi` aman diulang — hanya berkas baru yang dieksekusi, dan
> tiap berkas dibungkus transaksi. Untuk database yang sudah terlanjur
> dimigrasi sebelum pelacakan ada:
> `node scripts/migrasi.mjs --tandai 0001_schema.sql 0002_rls.sql …`

> **Status proyek zegnkphfhvcjydjuhbrq: sudah dimigrasi** (PostgreSQL 17.6).
> `db:verifikasi` hijau — 7 tabel ber-RLS, 5 fungsi, 1 trigger, 6 UPT,
> 270 indikator, 577 D.I.
>
> Migrasi memakai **DIRECT_URL (port 5432, mode session)**, bukan DATABASE_URL
> (port 6543, mode transaction) — DDL seperti `CREATE TYPE` gagal lewat pooler
> mode transaction.
>
> **Kata sandi Postgres wajib di-URL-encode** di connection string:
> `#` → `%23`, `*` → `%2A`. Tanpa itu, `#` dibaca sebagai penanda fragment dan
> koneksi gagal dengan pesan autentikasi yang menyesatkan.

**Akun pertama** (wajib — tidak ada pendaftaran mandiri):

```bash
npm run buat-admin "Nama Lengkap" admin "KataSandiRahasia"
```

Selanjutnya akun UPT dibuat lewat menu **Pengguna** di aplikasi.

> **Akun yang sudah ada** (uji coba — ganti sebelum dipakai sungguhan):
>
> | Username | Peran | Kata sandi |
> |---|---|---|
> | `admin` | Administrator | `IksiAdmin#2026` |
> | `upt.temanggung` | Regional I | `UptIksi#2026` |
> | `upt.parakan` | Regional II | `UptIksi#2026` |
> | `upt.ngadirejo` | Regional III | `UptIksi#2026` |
> | `upt.kranggan` | Regional IV | `UptIksi#2026` |
> | `upt.kandangan` | Regional V | `UptIksi#2026` |
> | `upt.tembarak` | Regional VI | `UptIksi#2026` |

### Perintah lain

```bash
npm test            # 224 test — paritas hitungan & ekspor terhadap Excel, identitas aset
npm run build       # build produksi
npm run lint        # eslint
npx next typegen    # regenerasi tipe route (WAJIB setelah menambah halaman)

npm run e2e             # uji browser sungguhan (Playwright): login, toast, konfirmasi
npm run db:uji          # uji end-to-end auth + isolasi RLS antar UPT + aset baca-saja bagi UPT
npm run uji-halaman     # render tiap halaman sebagai admin & UPT (butuh dev jalan)
npm run contoh-ekspor   # hasilkan .xlsx dari data live untuk diperiksa manual
npm run contoh-pengajuan -- --periksa  # rencana contoh pengajuan lengkap (status Diajukan), tanpa menulis
npm run contoh-pengajuan               # buat 2 contoh di periode berjalan, untuk melihat tampilan verifikasi admin
npm run contoh-pengajuan -- --hapus    # hapus seluruh contoh (dikenali dari penanda di kolom catatan)
npm run buat-akun-upt   # buat 1 akun per UPT Regional
npm run impor-aset      # impor Bangunan Pengaman dari BUKU ASET IRIGASI WORD 2026.docx (7 jenis GIS dan aset tanah dilewati)
npm run impor-aset -- --periksa   # hanya ringkasan, tanpa menulis
npm run impor-aset-draf  # impor draf dari 6 berkas data/aset-draf/*.xlsx (Bendung dan Tanah Saluran dilewati)
npm run impor-aset-draf -- --periksa
npm run impor-bendung-baru  # impor 584 baris dari data/aset-draf/SDY bendung Kab.dbf
npm run impor-bendung-baru -- --periksa
# ⚠️ dua impor draf di atas kini menolak jalan tanpa --paksa: draf sudah dipadukan
npm run padukan-draf-baru -- --periksa  # rencana memadukan berkas GIS terbaru (data/aset-draf-baru/)
npm run padukan-draf-baru               # jalankan: + Nomor DI, Nama DI, UPT, Nama Bang, + 240 baris
npm run ganti-aset-gis -- --periksa   # rencana register dari berkas GIS terbaru, tanpa menulis
npm run ganti-aset-gis                # jalankan (aman diulang); --hapus-sisa menghapus aset yang tak ada di GIS
# ⚠️ ganti-aset-bendung kini menolak jalan tanpa --paksa: bendung sudah dari ganti-aset-gis
npm run ganti-aset-bendung -- --periksa  # (lama) rencana penggantian aset Bendung dari .dbf
npm run ganti-aset-bendung            # (lama) jalankan penggantian
npm run hapus-tautan-foto -- --periksa  # kolom tautan foto/sketsa di Aset Draf yang akan dihapus
npm run hapus-tautan-foto               # hapus (dengan cadangan); aman diulang
npm run hapus-aset-tanah -- --periksa   # aset tanah + draf Tanah Saluran yang akan dihapus
npm run hapus-aset-tanah                # hapus (dengan cadangan); sudah dijalankan 9 Des 2026, aman diulang
npm run tandai-aset-kembar -- --periksa  # daftar aset yang identik, tanpa menulis
npm run tandai-aset-kembar            # tandai perlu_tinjau
npm run galeri:foto -- "<folder>"     # foto kegiatan -> WebP di src/assets/galeri (lalu daftarkan di src/lib/publik/galeri.ts)
```

> **`npm run uji-halaman` wajib dijalankan setiap kali menyentuh layout, Shell,
> atau props yang menyeberang server → klien.** `npm run build` TIDAK menangkap
> galat serialisasi Server/Client Component — hanya render sungguhan yang bisa.

---

## Tech stack

| Bagian | Pilihan | Alasan |
|---|---|---|
| Framework | **Next.js 16.3.4** (App Router, TS) | Server Action → form 158 indikator tanpa API layer terpisah |
| Styling | **Tailwind CSS v4** | Token tema di `globals.css` (`@theme`), biru dominan |
| Database & Auth | **Supabase** | RLS memisahkan 6 UPT tanpa kode tambahan |
| Ekspor Excel | **ExcelJS** | Bisa menulis merge cell, border, format akuntansi |
| Grafik | **Recharts** | |
| Validasi | **Zod** | Dipakai di semua Server Action |
| Test | **Vitest** | Fokus pada paritas dengan Excel |

> `npm audit` melaporkan CVE `uuid` transitif dari ExcelJS (bounds check v3/v5/v6
> saat argumen `buf` dipakai). ExcelJS tidak memakai jalur itu; `audit fix --force`
> menurunkan ExcelJS ke v3 (breaking). Dibiarkan — cek ulang saat ExcelJS rilis baru.

---

## Hasil analisis Excel (TERVALIDASI — jangan diubah tanpa test ulang)

### Struktur penilaian
**270 node**, **158 indikator input**, hierarki 6 level. Bobot total tepat 100%:

| Kode | Komponen | Bobot | Indikator |
|---|---|---:|---:|
| I | Prasarana Fisik | 45 | 109 |
| II | Produktivitas Tanam | 15 | 3 |
| III | Sarana Penunjang OP | 10 | 15 |
| IV | Organisasi Personalia | 15 | 14 |
| V | Dokumentasi | 5 | 8 |
| VI | P3A/GP3A | 10 | 9 |

### Empat pola agregasi (dipetakan 1:1 dari formula kolom H)
1. `leaf` — `bobot × input / 100`
2. `weighted_children` — `bobot × SUM(anak) / 100` (bobot anak berjumlah 100)
3. `sum_children` — `SUM(anak)` (anak sudah berbobot absolut)
4. `sum_children_div100` — `SUM(anak) / 100`; **hanya 1 node**: VI.3 Kehadiran Rapat
   (bobot anak 100/60/40 = 200, dibagi 100 → maks 2 = bobot induk)

### ⚠️ Logika Kantong Lumpur (paling rawan)
Toggle `ada`/`tidak` mengubah bobot **18 node**:

| Node | ada | tidak |
|---|---:|---:|
| I.1.1-1 Bendung | 4 | 5 |
| I.1.1-2 Pintu-pintu bendung | 7 | 8 |
| I.1.1-3 Kantong lumpur | 2 | **0** |
| I.3.3-3.a.a-1.i Bocoran | 30 | 20 |
| I.3.3-3.a.a-1.ii Fasilitas penguras | **0** | 10 |

Plus 13 node turunan. Kedua skenario menghasilkan total **tepat 100.000000**.

**Jumlah indikator relevan berbeda:**
- kantong lumpur `ada` → **157** (Fasilitas penguras bobot 0)
- kantong lumpur `tidak` → **152** (sub-pohon Kantong Lumpur mati)

`isRelevan()` menelusuri **seluruh rantai induk**, bukan node itu saja — leaf di
bawah Kantong Lumpur berbobot 100 (relatif); yang di-nol-kan adalah induknya.

### Dua skala kategori (jangan tertukar)
- **Per indikator** (kolom I–L Form Penilaian): `<60` Jelek · `60–79` Sedang · `80–89` Baik · `90–100` Baik Sekali
- **IKSI total** (Permen PUPR 12/2015): `80–100` Sangat Baik (SB) · `70–79` Baik (B) · `55–69` Kurang (K) · `<55` Jelek (J)

### Modul Aset Irigasi (Permen PUPR 23/PRT/M/2015)

> **Sejak 9 Desember 2026 menu Aset hanya berisi bangunan.** Seluruh aset tanah
> (golongan 02) dihapus atas keputusan Dinas; lihat "Aset tanah dihapus" di
> bawah. Angka dan uraian aset tanah di bagian ini adalah catatan sejarah.

Sumber: `BUKU ASET IRIGASI WORD 2026.docx` (~866 halaman, `word/document.xml` 91 MB).
Diimpor jadi **11.045 aset** dari 15 jenis, tertaut ke D.I. lewat kode:

```
33 . 23 . 010306 . 0538 . 01001 . 2002    ← format buku
prov  kab   SDA      D.I.  tipe+urut  tahun
```

**Kode D.I. di buku = 4 digit terakhir kode D.I. di sistem** (`0538` → `33230538`).
Diverifikasi 14/14 pada sampel; 561 dari 563 kode buku cocok dengan master 577 D.I.

#### Nomor aset berformat SIKSI (migrasi 0014, 0015, 0016)

Buku sumber memberi nomor yang seragam se-kabupaten: `010306` pada segmen ke-3
untuk SELURUH aset, dan segmen ke-4 hanya memuat nomor D.I. tanpa penunjuk
wilayah. Akibatnya golongan aset maupun UPT pengelolanya tidak terbaca sama
sekali dari nomornya. Diperiksa ke dua sumber, tanpa satu pun pengecualian:

| Sumber | Segmen ke-3 asli | Baris |
|---|---|---:|
| Buku Aset (.docx) | `010306` semuanya | 11.467 |
| Berkas draf GIS (.xlsx) | `010306` semuanya | 9.924 |

Atas keputusan Dinas, dua segmen dibuat berbicara:

```
33 . 23 . 010306 . 01287 . 01001 . 2002
^^   ^^     ^^      ^^ ^^   ^^^^^   ^^^^
prov kab  golongan  |   |   tipe &  tahun
                    |   |   urut
                    |   nomor D.I. (3 digit)
                    UPT Regional (01..06)
```

| Segmen | Isi | Hasil |
|---|---|---:|
| ke-3 | `010306` bangunan (BAB III) | 9.852 aset |
| ke-3 | `020306` tanah (BAB IV), 8 jenis dari Tanah Saluran sampai Jalan Inspeksi | 1.615 aset |
| ke-4 | 2 digit UPT + 3 digit nomor D.I. | 11.274 aset |

**337 aset tidak punya segmen wilayah**: 193 belum tertaut D.I. sehingga
UPT-nya tidak diketahui, 13 nomornya tidak baku (segmen ke-4 dan ke-5 tertulis
menyatu di buku), sisanya kode D.I.-nya tidak dikenal master. Semuanya sudah
bertanda `perlu_tinjau`. Menebak UPT-nya justru menyembunyikan pekerjaan
perapian yang memang harus dilakukan (sejak migrasi 0026 oleh Administrator).

| Kolom | Isi | Ditampilkan? |
|---|---|---|
| `aset.kode` | nomor berformat SIKSI | **ya, di semua tempat** |
| `aset.kode_buku` | nomor buku apa adanya, jejak asal-usul | tidak |
| `aset_draf.kode` | nomor berformat SIKSI, aturan sama | **ya** |
| `aset_draf.kode_draf` | nomor berkas draf apa adanya | tidak |

⚠️ **Nomor di layar karena itu berbeda dari Buku Aset cetak.** `kode_buku`
tetap ikut dicari di halaman Aset, dan nomor draf apa adanya ikut masuk
`teks_cari`, supaya petugas yang mengetik nomor persis seperti di berkasnya
tetap menemukan barisnya.

Aturannya ada satu tempat saja untuk aplikasi: `nomorAset()` di
`src/lib/aset.ts`, dipakai server action penyuntingan aset. Skrip impor
memakai salinan aturan yang sama karena berjalan di luar bundel Next.
Penggantian golongan memakai regex yang **hanya menyasar ruas ke-3**, dan
segmen wilayah hanya disentuh bila ruas ke-4-nya paling banyak 5 digit —
keduanya supaya 13 nomor bersegmen menyatu lewat apa adanya.

Kolom `kode_siksi` yang sempat ada **dihapus** di migrasi 0016: isinya jadi
persis sama dengan `kode`, dan dua kolom yang wajib seiring hanya menunggu
saatnya berselisih.

> **Batas 3 digit nomor D.I.** Nomor D.I. muat di 3 digit selama master berisi
> ≤ 999 D.I. (sekarang 577). Migrasi 0016 berhenti dengan galat, bukan memotong
> digit, bila batas itu suatu saat terlampaui.

⚠️ **`aset.kode` SENGAJA tidak unik.** Buku sumber memuat 1.033 kode berulang —
mis. tiga bendung D.I. Ngasalan sama-sama `...0011.01001.2002` padahal
nomenklatur dan desanya berbeda. Yang mendekati unik adalah **nomenklatur**
(`BNDG.0229`), tetapi aset tanah (1.615 baris) tidak memilikinya sama sekali.
Karena itu kunci tabel adalah `id` internal.

Baris bermasalah **tidak dibuang** saat impor, melainkan ditandai `perlu_tinjau`
beserta alasannya, jadi daftar kerja di halaman Aset:
- 144 baris tanpa nomor aset (79 Sadap, 65 Saluran Pelimpah)
- kode D.I. `9000` (79 aset, penampung sementara) dan `0831` (7 aset) tidak ada di master
- 11 kode formatnya tidak baku (segmen menyatu)

### Data Aset Draf IKSI (menu khusus admin)

Sumber kedua, terpisah dari Buku Aset: hasil pendataan lapangan berbasis GIS,
8 berkas di `data/aset-draf/` berisi **10.691 baris**: 7 .xlsx dan 1 .dbf.
Sejak November 2026 dipadukan dengan berkas GIS terbaru (lihat subbagian
"Dipadukan dengan berkas GIS terbaru" di bawah), jadi **10.931 baris**, lalu
**10.256 baris** sejak kartu Tanah Saluran dihapus (9 Desember 2026, lihat
"Aset tanah dihapus").
Sengaja tidak bertahun dan belum terverifikasi, jadi dipakai sebagai bahan
pembanding terhadap menu Aset Irigasi, bukan sumber resmi. (Sejak 6 November
2026 isi berkas GIS terbarunya juga menjadi sumber register untuk tujuh jenis
bangunan; lihat "Register dari berkas GIS terbaru" di bawah. Menu draf ini
sendiri tidak berubah.) Karena itu **hanya admin**
yang bisa membukanya, ditegakkan di tiga lapis: RLS, `ambilSesiAdmin()` di
halaman, dan pemeriksaan peran di route handler.

| Jenis | Baris | Kolom | Berkas asal | Berkas terbaru |
|---|---:|---:|---|---|
| Saluran | 4.741 | 31 | `02.SALURAN FIX.xlsx` | `2.Sdy_Saluran_Irigasi_Kab_fix.xlsx` |
| Sadap | 3.262 | 36 | `03.SADAP FIX.xlsx` | `3.bangunan_irigasi_sadapabagi_UTM_fix.xlsx` |
| Saluran Pelimpah | 532 | 29 | `04.PELIMPAH FIX.xlsx` | `4._bangunan_pelimpah_buang_UTM_fix.xlsx` |
| Terjunan | 521 | 27 | `05.TERJUNAN FIX.xlsx` | `5.bangunan_terjunan_UTM_fix.xlsx` |
| Talang | 58 | 27 | `06.TALANG FIX.xlsx` | `6.bangunan_talang_UTM_fix.xlsx` |
| Gorong-gorong | 556 | 29 | `07.GORONG GORONG FIX.xlsx` | `7.bangunan_gorong_fix.xlsx` |
| ~~Tanah Saluran~~ (dihapus 9 Desember 2026) | 675 | 15 | `12,TANAH SALURAN FIXXXX.xlsx` | tidak ada |
| Bendung Baru | 586 | 60 | `SDY bendung Kab.dbf` | `1.SDY_bendung_Kab_fix.xlsx` |

**Kolom tautan foto dan sketsa sudah dihapus** (12 November 2026, atas
permintaan user, `npm run hapus-tautan-foto`). Berkas draf lama membawa 23
kolom `Link_foto1/2/3`, `Link_skets`, `Link_sket1/2`, `link_fotoe`, dan
`Lnk_skt_s1/2`, berisi 27.974 sel alamat berkas di komputer pembuat data GIS
dulu (`C:\Database_irigasi_Temanggung\Foto\...\IMG_xxx.jpg`) yang tidak bisa
dibuka dari mana pun. Kolomnya dihapus dari `aset_draf.data` DAN dari
`aset_draf_berkas.kolom`, jadi hilang dari tabel maupun Ekspor Excel;
`teks_cari` disusun ulang tanpa alamat itu. Jumlah kolom di tabel atas sudah
angka sesudahnya. Yang tidak disentuh: berkas Excel asli di `data/aset-draf/`
dan folder Dinas, register Aset Irigasi (memang tidak punya kolom tautan), dan
penanda `diedit_manual`. Seluruh isi yang dihapus beserta susunan kolom
lamanya dicadangkan di
`data/cadangan/hapus-tautan-foto-2026-11-12T12-24-04-211Z.json`; untuk
mengembalikan, gabungkan `tautan` ke `data` per id dan pulihkan `kolom` per
jenis. ⚠️ Impor ulang draf dengan `--paksa` akan membawa kolom ini kembali;
jalankan `hapus-tautan-foto` lagi sesudahnya (aman diulang).

#### Dipadukan dengan berkas GIS terbaru (November 2026)

Dinas mengirim versi baru tujuh berkas draf (folder "DATA Aset Draf IKSI 2026
baru fix", disalin ke `data/aset-draf-baru/`). Titiknya sama dengan draf lama,
tetapi kolomnya tinggal 10-11, judulnya dua baris dengan sel gabungan
("Koordinat" di atas X/Y), dan D.I.-nya sudah dibetulkan: ada kolom nomor
D.I. sendiri, tidak lagi dibaca dari nomor aset. Koordinatnya derajat desimal
walau nama berkasnya memuat "UTM". Tanah Saluran tidak ikut dikirim.

**Atas permintaan Dinas, isi draf lama TIDAK diganti.** `npm run
padukan-draf-baru` memasangkan tiap baris lama dengan barisnya di berkas
terbaru, lalu menambah empat kolom paling depan: **Nomor DI, Nama DI, UPT
("Regional 1".."Regional 6"), Nama Bang** (penamaan baru, mis. `Sd.Smg.07`).
Baris yang hanya ada di berkas terbaru ikut ditambahkan. Kolom yang tidak
punya isi tampil **"-"**, di layar maupun di Ekspor Excel.

| Jenis | Baris lama | Berpasangan | Hanya di lama | Ditambahkan | Sesudahnya |
|---|---:|---:|---:|---:|---:|
| Bendung Baru | 584 | 583 | 1 | 2 | 586 |
| Saluran | 4.669 | 4.540 | 129 | 72 | 4.741 |
| Sadap | 3.116 | 3.027 | 89 | 146 | 3.262 |
| Saluran Pelimpah | 527 | 512 | 15 | 5 | 532 |
| Terjunan | 514 | 509 | 5 | 7 | 521 |
| Talang | 50 | 49 | 1 | 8 | 58 |
| Gorong-gorong | 556 | 546 | 10 | 0 | 556 |
| Tanah Saluran | 675 | tidak ada berkas terbaru | | | 675 |

Jumlah baris ber-Nomor DI di tiap jenis sama persis dengan jumlah baris
bernomor di berkas terbaru (mis. sadap 3.117, saluran 4.578), jadi tiap baris
berkas terbaru terwakili tepat sekali.

Cara memasangkan:
- **Bangunan titik: koordinat X/Y 6 desimal.** Setiap titik berkoordinat di
  berkas terbaru ketemu pasangannya, tanpa sisa.
- **Saluran: panjang ruas 6 desimal.** Berkas terbarunya tidak berkoordinat,
  tetapi panjangnya hasil hitungan GIS bersepuluh desimal, jadi praktis unik.
- **Bendung tanpa koordinat**: nama yang sama persis (15), lalu satu-satunya
  sisa di D.I. yang sama (10, bendung yang namanya diubah, mis. "PMA GEMPOL
  (MA)" menjadi "PMA GEMPOL").
- Kunci kembar dipilih menurut kemiripan isi kolom lain, lalu urutan baris.
- Baris jumlah di bawah tabel berkas terbaru (`SUM` panjang saluran, jumlah
  pintu sadap) dibuang.

Kolom berkas terbaru yang namanya beda tapi isinya sama dipetakan ke kolom
lama (dicek pada pasangan, nyaris 100% sama): Bahan Konstruksi bendung =
`mtrial_B`, Awal/Akhir Saluran = `R_sal_bng`/`R_sal_bng2`, `bhn bngnan`
gorong = `bhn_bngnan`, Nama Bang bendung = `Keterangan`. Bahan Konstruksi
saluran tidak punya padanan (paling dekat `tipe_prof`, cuma 2.380 dari 4.522
sama), jadi ditambahkan sebagai kolom baru setelah `Lebar rata`.

Yang ikut berubah, dan alasannya:
- **Bendung Baru**: `Nomer DI` dan `UPT` lama diganti Nomor DI dan UPT hasil
  koreksi. UPT lama berbeda dari master di 387 baris; berkas terbaru tinggal
  11 D.I. D.I. 161 dan 252 sekarang punya bendung, tinggal D.I. 241 (memang
  berbagi dengan 240). Satu bendung lama tidak ada di berkas terbaru: BD DUNG
  JAMBU (D.I. 316, desa Getas, tanpa koordinat). Barisnya dipertahankan dan
  tetap memakai `Nomer DI` lamanya.
- **Tanah Saluran**: `Nomer DI` dipindah ke Nomor DI, lalu Nama DI dan UPT
  dicocokkan dari nomor itu menurut berkas terbaru. Empat nomornya di luar
  master (9000, 9239, 9244, 9249) dibiarkan apa adanya.
- **Tautan `di_id` mengikuti Nomor DI** hasil koreksi, jadi kartu jumlah D.I.
  ikut terkoreksi. Baris yang Nomor DI-nya "-" (tidak ada di berkas terbaru,
  atau di sana bernomor D.I. 0) tidak lagi tertaut.
- **Nomor aset menyesuaikan segmen wilayahnya** (2 digit UPT + 3 digit
  nomor D.I.) dengan kolom UPT dan Nomor DI barisnya, seperti
  `ganti-aset-bendung` dulu: 2.931 nomor berubah. `kode_draf` (nomor asli
  berkas) tidak disentuh dan tetap bisa dicari. Baris editan manual hanya
  disesuaikan digit UPT-nya bila D.I. di nomornya sudah sama dengan Nomor DI;
  kelima editan bendung Sidodadi dulu ternyata sama persis dengan berkas
  terbaru.
- **750 sel `****` di 25 bendung dikosongkan.** Itu penanda luapan angka
  dBase (angka tidak muat di lebar kolomnya), bukan nilai; berkas terbaru pun
  mengosongkan sel yang sama.

**Urutan tampil tabel dan ekspor** kini: Nomor DI dari kecil ke besar (baris
"-" paling bawah), lalu urutan baris berkas terbaru, lalu `baris_ke`. Postgres
yang mengurutkan lewat kolom `nomor_di` (migrasi 0023), angka yang dihitung
sendiri dari `data->>'Nomor DI'`; sebagai teks, D.I. 10 akan jatuh sebelum
D.I. 2. Menyunting sel Nomor DI langsung menggeser letak barisnya dan ikut
memperbarui `di_id`. Kotak cari ikut menyasar Nama Bang dan Nama DI, dan kode
D.I. 1-4 digit dicocokkan persis ke Nomor DI di semua jenis.

⚠️ **`impor-aset-draf` dan `impor-bendung-baru` kini menolak jalan tanpa
`--paksa`** bila draf sudah dipadukan. Impor ulang mengosongkan jenisnya, jadi
empat kolom baru dan 240 baris tambahan ikut hilang. Bila memang perlu,
jalankan `padukan-draf-baru` lagi sesudahnya; skrip itu aman diulang
(sisipannya dikenali lewat `dari_berkas_baru` + `urutan`, dan baris editan
manual tidak ditimpa). Cadangan sebelum pemaduan:
`data/cadangan/aset-draf-2026-11-05T12-38-53-605Z.json`.

> `ganti-aset-bendung` membaca draf ini. Bila dijalankan ulang, ia memakai
> D.I. hasil koreksi dan menyisipkan 2 bendung baru (CEKDAM 2, BD Tingal) ke
> register. Itu keputusan terpisah untuk menu Aset Irigasi, belum dijalankan.

Temuan di berkas terbaru yang belum dibereskan, bahan pertanyaan ke Dinas:

| Temuan | Jumlah |
|---|---:|
| Singkatan D.I. di Nama Bang dipakai >1 D.I. (mis. "Blk" oleh 7 D.I.), jadi Nama Bang hanya unik bersama Nomor DI | saluran 103, sadap 90, pelimpah 42, gorong 38, terjunan 19 singkatan |
| Nama Bang kembar di D.I. yang sama, isi barisnya beda | saluran 134, sadap 34, gorong 18, terjunan 6, pelimpah 4 baris |
| Salah ketik Nama Bang: koma/titik koma ganti titik (`Sd,PG2`), awalan tak seragam (Sl/SL/sl/Sll) | - |
| `Sl.Crb.01` sampai `05` muncul juga di berkas sadap | 5 |
| Titik tanpa koordinat | sadap 146, bendung 26, talang 8, terjunan 7, pelimpah 5 |
| Bangunan ber-Nomor DI 0 di bawah tabel | saluran 34, sadap 56, gorong 16, pelimpah 8, talang 1 |
| UPT beda dari master, konsisten di semua berkas (mis. 393 Sabrang R3 jadi R6, 254 Sirawu R6 jadi R1) | 11 D.I. |
| Bendung D.I. 316 dinamai "TL Dung Jambu" di titik yang dulu BD PRINGAPUS (Ngadisepi); BD DUNG JAMBU lama (Getas) tidak ada lagi | 1 |
| Ukuran gorong janggal (lebar sampai 50, tinggi sampai 90) | - |

**Admin bisa mengedit langsung di tabel** (migrasi 0022): klik dua kali sebuah
sel untuk mengubahnya, tombol "Tambah baris" untuk menambah baris kosong, ikon
tempat sampah di kolom nomor (muncul saat kursor di atas baris) untuk
menghapus. Semuanya lewat `src/app/(app)/aset-draf/actions.ts`.

Baris yang ditambah/diubah manual tetap ditandai `diedit_manual = true` di
database (siapa dan kapan ada di `diubah_oleh`/`diubah_pada`), pola yang sama
dengan `massal` pada nilai per bangunan dan `perlu_tinjau` pada aset resmi.
**Sempat ditampilkan** sebagai latar kuning pudar + ikon pensil di kolom
nomor, tetapi dicabut lagi karena dirasa mengganggu di layar — kolomnya
sendiri sudah cukup jarang dilihat orang lain selain admin yang mengeditnya.
Datanya tetap tersimpan kalau suatu saat penanda ini mau ditampilkan lagi
dengan cara lain.

⚠️ **Yang SENGAJA tidak diikutkan**: menyunting sel tidak menjalankan ulang
`nomorAset()` atau pencocokan D.I. Pipeline itu panjang dan penuh pengecualian
per jenis (lihat `ganti-aset-bendung.mjs` dan tabel `KOREKSI_DI`-nya), dan
meniru sebagiannya di form edit berisiko salah pada kasus yang belum ketahuan.
Kolom nomor aset (`kolom_kode`, mis. "Nomor.Bang") karena itu ditulis apa
adanya ke kolom `kode` sesuai yang diketik admin, bukan diformat ulang otomatis.

> Kartu **Bendung** (`01.BENDUNG.xlsx`, 594 baris) DIHAPUS: Dinas memakai
> berkas GIS sebagai gantinya, dan menu Aset Irigasi pun sudah berisi data
> dari berkas itu. Berkas .xlsx-nya tetap disimpan di `data/aset-draf/` dan
> masih bisa diunduh, hanya tidak lagi diimpor: barisnya dihapus dari
> `aset_draf`, dan entrinya dicabut dari `BERKAS` di skrip impor serta dari
> `JENIS_DRAF`.

**Kolomnya tidak dijadikan kolom tabel.** Susunannya berbeda jauh antar jenis
(63 lawan 12) dan tidak ada irisan yang berarti, jadi satu baris disimpan apa
adanya di `aset_draf.data` (jsonb) dan urutan kolom aslinya dicatat sekali per
jenis di `aset_draf_berkas.kolom`. Ekspor membaca urutan itu kembali, sehingga
berkas hasil ekspor sejajar dengan berkas draf aslinya: nama sheet, nama kolom,
dan urutannya identik (diperiksa di `npm run uji-halaman`). Menambah berkas
draf baru cukup menambah satu baris di `BERKAS` pada skrip impor, tanpa migrasi.

**Pencarian disamakan dengan menu Aset Irigasi.** Kotak cari menyasar kolom
identitas saja, bukan seluruh kolom, supaya kata kunci yang sama memberi
jawaban yang sama di kedua menu. Daftar kolomnya per jenis ada di `KOLOM_CARI`
(`src/lib/aset-draf.ts`), padanan dari tujuh kolom yang dicari menu Aset
Irigasi:

| Aset Irigasi | Draf |
|---|---|
| `nomenklatur` | `NUM` / `nomenk` / `noment` |
| `nama` | `Keterangan` / `Nama_sal` / `NAMA_SALUR` |
| `nama_di_buku` | `LAYER` / `NAME` / `NAMA DI` |
| `desa`, `kecamatan` | `DESA`, `KECAMATAN` (hanya jenis yang punya) |
| `kode`, `kode_buku` | kolom tabel `kode` dan `kode_draf` |

Sebelumnya menu ini mencari ke seluruh kolom lewat `teks_cari`, sehingga
"Pasangan Batu" mengembalikan 448 baris dan "Ogee" 39, padahal kata yang sama
nihil di menu Aset Irigasi. `teks_cari` tetap ada sebagai cadangan bagi jenis
yang belum punya daftar kolom identitas.

**Kode D.I. 4 digit tetap bisa diketik.** Di menu Aset Irigasi, mengetik
`0001` mengenai segmen ke-4 `kode_buku` sehingga menunjuk D.I. 1. Bendung Baru
tidak punya nomor buku yang sahih, jadi kata kunci berupa 1-4 digit
dicocokkan PERSIS ke kolom `Nomer DI` setelah nol di depannya dibuang.

Sejalan dengan itu, `kode_draf` TIDAK ikut dicari untuk `bendung_baru`
(`KODE_DRAF_TAK_DICARI`). 556 dari 584 barisnya memuat nomor contekan yang
sama persis, `33.23.010306.0001.01001.2002`; selama nomor itu ikut dicari,
mengetik `0001` mengembalikan 556 baris yang tidak ada hubungannya dengan
D.I. 1.

> Hasilnya tidak selalu sama angkanya dengan menu Aset Irigasi, dan itu benar.
> `0001` memberi 7 baris di Aset Irigasi tetapi 2 di Bendung Baru, sebab lima
> di antaranya bernomor buku `...0001...` padahal menurut berkas GIS berada di
> D.I. 552, 162, 261, 442, dan 32. Nomor D.I. 1 memang penampungan salah kode
> di Buku Aset. Sisanya sama: BD Aji Bangkong yang sungguh-sungguh di D.I. 1,
> dan BNDG.0001 yang kena lewat nomenklaturnya.


> **Bug yang ikut ketahuan dan dibetulkan.** Kata kunci pada filter `or()`
> PostgREST WAJIB dikutip; koma dan kurung di dalamnya dibaca sebagai sintaks
> filter. Di menu Aset Irigasi, mencari `(MA)` mengembalikan 0 baris padahal
> ada 345, dan `a,b` membuat permintaannya ditolak server. Yang pertama paling
> berbahaya: tidak ada galat, daftarnya sekadar kosong, padahal puluhan bendung
> memang bernama "PMA ... (MA)". Pengutipannya kini terpusat di
> `src/lib/cari.ts` dan dipakai kedua menu.

**Nomor aset ikut berformat SIKSI.** Berkas draf memuat nomornya pada kolom
`Nomor.Bang` (atau `NOMOR BANG` / `Nomor Tanh`). Golongan dan segmen wilayah
dipasang dengan aturan yang sama persis seperti menu Aset Irigasi, supaya nomor
di kedua menu bisa disandingkan langsung — memang itu gunanya menu Draf.

| | Baris |
|---|---:|
| Berformat SIKSI (golongan + wilayah) | 9.840 |
| Tetap format draf (D.I. tidak dikenali / nomor menyatu) | 84 |
| Tidak punya nomor aset di berkas | 777 |

Kolom kodenya diganti saat ekspor juga, sedangkan `aset_draf.data` tetap
menyimpan nomor draf apa adanya.

> **Tombol "Berkas asli" (unduh .xlsx/.dbf mentah dari `data/aset-draf/` apa
> adanya) sengaja DIHAPUS** — bukan lupa dibuat. Awalnya ada supaya admin bisa
> membandingkan nomor tampilan dengan berkas sumber, tetapi menu ini memang
> tidak pernah punya fitur edit sama sekali (murni bahan pembanding, baca +
> cari + Ekspor Excel saja), dan admin yang sungguhan memegang akun ini sudah
> punya akses langsung ke berkas sumbernya di luar aplikasi. Jadi tombolnya
> cuma jalan pintas ke sesuatu yang sudah bisa mereka buka sendiri. Ikut
> dihapus: cabang `?asli=1` di `/api/aset-draf/[jenis]`, dan seluruh isi
> `outputFileTracingIncludes` di `next.config.ts` (satu-satunya alasan
> `data/aset-draf/` perlu ikut ke build standalone).

#### Bendung Baru (berkas .dbf)

> **November 2026:** Nomor DI dan UPT bendung ini sudah diganti hasil koreksi
> berkas GIS terbaru. D.I. 161 dan 252 sekarang punya bendung, jadi temuan
> "nomor D.I. yang tidak muncul" di bawah tinggal D.I. 241, dan `KOREKSI_DI`
> untuk PMA Sirancah tidak diperlukan lagi oleh berkas terbaru. Lihat
> "Dipadukan dengan berkas GIS terbaru" di atas.

Kartu kesembilan, dari `SDY bendung Kab.dbf` hasil GIS. Isinya bendung juga,
tetapi **bukan versi lain** dari `01.BENDUNG.xlsx` (kini sudah dihapus): 584
baris lawan 594, dan
satu kolom tambahan, `UPT`. Keduanya sengaja disimpan berdampingan sebagai dua
kartu sampai Dinas memutuskan mana yang dipakai; tidak ada yang menimpa.

Formatnya dBase, bukan .xlsx, jadi impornya berdiri sendiri di
`scripts/impor-bendung-baru.mjs` (pembaca dBase ditulis sendiri, belasan baris,
tanpa dependensi baru). Skrip itu hanya menghapus-tulis baris berjenis
`bendung_baru`; sebaliknya `impor-aset-draf` kini juga hanya menghapus delapan
jenis yang diurusnya, supaya kedua skrip tidak saling menghapus hasil.

**D.I. diambil dari kolom `Nomer DI`, bukan dari nomor aset.** Ini satu-satunya
jenis draf yang begitu. Sebabnya nomor aset di berkas ini belum digarap: 584
baris hanya memuat 25 nomor berbeda, dan segmen ke-4-nya cuma 21 nilai, jadi
satu nomor dipakai puluhan bendung sekaligus. Kolom `Nomer DI` justru bersih,
dan hasilnya terbukti: 584 dari 584 baris tertaut D.I., dan nama D.I. pada
berkas cocok dengan master pada 579 di antaranya.

**Segmen UPT diambil dari kolom `UPT` berkas GIS**, bukan dari
`daerah_irigasi.upt_id` seperti jenis draf lain. Menurut Dinas pembagian UPT di
berkas GIS inilah yang mutakhir; master masih memuat pembagian lama dan berbeda
di 386 dari 584 baris. Satu baris yang kolom UPT-nya kosong (D.I. 523, BD
Silumut Ngadirejo) memakai UPT master sebagai cadangan.

> Akibatnya nomor bendung di menu ini BERBEDA dari menu Aset Irigasi, yang
> masih memakai UPT master seperti 15 jenis aset lainnya. Itu disadari dan
> dibiarkan: register menyusul setelah master dibetulkan.

**Jumlahnya 577, bukan 584.** 584 baris dikurangi 7 bendung suplesi (namanya
memuat "spl" atau "suplesi", dan semuanya nebeng di D.I. yang sudah punya
bendung utama) menghasilkan tepat **577 bendung utama**, sama dengan jumlah
D.I. Ketujuhnya: BDspl Kalinongko Wanutengah (D.I. 11), BDspl Gesingsuroloyo 2
(45), BDspl Kuwelan 2 (85), BD Suplesi Kwagean 2 (86), BDspl Salam (137),
BDspl Sigondang (475), Spl Silingseng (524).

**Satu nomor D.I. dibetulkan saat impor** lewat tabel `KOREKSI_DI` di skrip,
bukan dengan menyunting berkas .dbf-nya, supaya berkas dari Dinas tetap utuh:

| Bendung | Di berkas | Dibetulkan jadi | Dasar |
|---|---:|---:|---|
| PMA Sirancah (MA) | 258 | 252 | `LAYER` baris itu tertulis `DI SIRANCAH (MA)`; D.I. 252 memang bernama "D.I. Sirancah (MA)", sedangkan 258 "D.I. Sitalang Kedu" |

Sesudah koreksi itu, 575 D.I. punya bendung utama. Dua yang tersisa:

- **D.I. 241 Sipelus Kandangan** memang tidak punya bendung sendiri. `LAYER`
  bendung di D.I. 240 tertulis `DI SIPELUS KALORAN (240 dan 241)`; petugas
  survei mencatat satu bendung melayani dua D.I. Bukan data hilang.
- **D.I. 161 Sidodadi** belum ketahuan yang mana. Master punya empat D.I.
  bernama Sidodadi di nomor 161-164, berkasnya menaruh dua bendung di 164
  (Lowungu di Bansari, Jumo di Parakan) dan mengosongkan 161. Master tidak
  membedakan keempatnya dengan keterangan apa pun, jadi dari data saja tidak
  bisa ditentukan. Menunggu jawaban Dinas.

Yang masih harus diputuskan Dinas sebelum data ini bisa dipakai:

| Temuan | Jumlah |
|---|---:|
| Nomor D.I. dipakai dua baris (bendung utama + suplesi, atau benar-benar tabrakan) | 10 |
| Nomor D.I. yang tidak muncul sama sekali (161, 241, 252) | 3 |
| Baris tanpa koordinat `X`/`Y` | 26 |
| Baris tanpa isi kolom `UPT` (DI 523, BD Silumut Ngadirejo) | 1 |
| Kolom `UPT` berbeda dari `daerah_irigasi.upt_id` di master | 387 |

Dua di antara nomor dobel itu jelas keliru, bukan sekadar suplesi: `Nomer DI`
258 dipakai PMA Sirancah (Kaloran) sekaligus BD Sitalang Kedu (Wonoboyo), dan
`Nomer DI` 11 dipakai BD Aji Nongko sekaligus BDspl Kalinongko Wanutengah.

> **Diperbarui November 2026.** Catatan lama di sini menyebut segmen UPT nomor
> aset draf memakai `daerah_irigasi.upt_id`, padahal `impor-bendung-baru`
> sejak awal memakai kolom `UPT` berkas GIS. Sekarang semua jenis draf sama:
> segmen wilayah mengikuti kolom UPT dan Nomor DI barisnya, hasil koreksi
> berkas GIS terbaru. Lihat "Dipadukan dengan berkas GIS terbaru".

#### Bendung diganti dari berkas GIS (`npm run ganti-aset-bendung`)

Atas permintaan Dinas, data Bendung di register resmi diganti dengan isi draf
Bendung Baru. Baris dipasangkan lewat nomenklatur: kolom `NUM` di berkas GIS
berisi nilai yang sama dengan `aset.nomenklatur`. Pasangannya jatuh 1:1:

| | Baris |
|---|---:|
| Diperbarui di tempat, `aset.id` tidak berubah | 558 |
| Disisipkan sebagai bendung baru, tidak ada di Buku Aset | 26 |
| Dipertahankan, tidak ada di berkas GIS (seluruhnya belum tertaut D.I.) | 8 |
| **Bendung sesudahnya** | **592** |

Yang 558 **diperbarui, bukan dihapus lalu disisipkan ulang**, supaya `aset.id`
tidak berubah. `penilaian_aset_nilai` menunjuk id itu dengan `on delete
cascade`; menghapusnya akan ikut menghapus nilai yang sudah diisi petugas.

Nomor asetnya dihitung ulang dari `kode_buku` memakai aturan yang sama persis
dengan sebelumnya, jadi formatnya tidak berubah sedikit pun. Yang berubah
hanyalah D.I. tautannya, dan karena itu segmen wilayahnya ikut terkoreksi pada
21 baris. Nomor buku tidak pernah disentuh.

Segmen UPT tetap diambil dari `daerah_irigasi.upt_id`, **bukan** dari kolom
`UPT` berkas GIS. Keduanya berbeda di 387 dari 584 baris. Master yang dipakai
supaya nomor Bendung sebangun dengan seluruh jenis aset lain; kolom `UPT` asli
tetap tersimpan utuh di `aset_draf.data`.

Yang perlu diketahui sebelum angkanya dipercaya:

- **22 bendung berpindah D.I.** 7 dari belum tertaut jadi tertaut, 15 pindah
  antar-D.I. Dari 15 itu, 14 jelas koreksi (nama bendung cocok dengan nama D.I.
  tujuannya, sedangkan tautan lama banyak yang nyasar ke D.I. Aji Bangkong).
  Satu keliru: BNDG.0515 PMA Sirancah pindah ke D.I. Sitalang Kedu karena nomor
  D.I. 258 dipakai dua bendung di berkas GIS. Harus dibetulkan manual.
- **14 bendung berubah nama** dari "Bendung Tetap" jadi "Tidak Ada", mengikuti
  kolom `type_bdgng` berkas GIS apa adanya.
- **26 bendung baru ditandai `perlu_tinjau`**: nomor urut objeknya (segmen ke-5)
  dibentuk skrip, bukan berasal dari Dinas. Nomenklatur dan `kode_buku`-nya
  sengaja dibiarkan kosong supaya tidak tampak seolah bersumber dari buku.

Skripnya **aman diulang**. Baris sisipan dikenali kembali lewat penanda asal di
`catatan` dan nomornya dipakai lagi apa adanya, jadi jalan kedua tidak
menyisipkan baris kembar maupun menggeser nomor yang sudah dipakai di lapangan.
Sebelum apa pun berubah, seluruh baris bendung disalin ke `data/cadangan/`.

> **Bendung tidak lagi bersumber dari buku.** `npm run impor-aset` dulu
> mengosongkan SELURUH tabel `aset` sebelum menulis ulang isinya dari
> `BUKU ASET IRIGASI WORD 2026.docx`. Sekali dijalankan lagi setelah
> penggantian ini, seluruh bendung versi GIS tertimpa diam-diam dan 26 bendung
> yang hanya ada di berkas GIS hilang untuk selamanya, berikut nilai penilaian
> per bangunan yang menunjuknya lewat `on delete cascade`.
>
> Karena itu skrip itu kini melewati jenis `bendung` sepenuhnya
> (`JENIS_BUKAN_DARI_BUKU`): barisnya tidak diimpor, dan pengosongan tabelnya
> dibatasi pada jenis yang memang bersumber dari buku. Impornya sekarang
> 11.045 baris dari 15 jenis, bukan 11.611 dari 16.

> Draf Bendung Baru sendiri TIDAK ikut berubah: tetap 584 baris, 63 kolom.
> Menu Aset Draf adalah bahan pembanding, dan tetap begitu setelah penggantian.

#### Register dari berkas GIS terbaru (`npm run ganti-aset-gis`, 6 November 2026)

Atas permintaan Dinas, berkas GIS terbaru (folder "DATA Aset Draf IKSI 2026
baru fix", salinannya di `data/aset-draf-baru/`) **dipakai sungguhan**, bukan
cuma dipadukan ke menu Aset Draf. Tujuh jenis yang dinilai per bangunan kini
berisi persis baris-baris berkas itu, jadi daftar bangunan di form penilaian
sama dengan Excel yang dipegang petugas. Bangunan Pengaman dan seluruh aset
tanah tetap dari Buku Aset (tidak ada di berkas GIS).

| Jenis | Baris berkas | Diperbarui di tempat | Disisipkan | Dihapus (tak ada di berkas) | Pindah D.I. |
|---|---:|---:|---:|---:|---:|
| Bendung | 585 | 583 | 2 | 9 | 8 |
| Saluran | 4.578 | 4.504 | 74 | 138 | 1.690 |
| Sadap | 3.117 | 2.971 | 146 | 144 | 754 |
| Saluran Pelimpah | 509 | 504 | 5 | 22 | 107 |
| Terjunan | 516 | 509 | 7 | 4 | 100 |
| Talang | 56 | 48 | 8 | 2 | 14 |
| Gorong-gorong | 530 | 530 | 0 | 26 | 213 |

**Rantai pemasangannya**: baris berkas terbaru → baris draf lewat kolom "No."
(= `aset_draf.urutan`, dibuat `padukan-draf-baru`) → aset register lewat
nomenklatur lama di baris draf. Kolom nomenklaturnya beda per jenis:
`NUM` (saluran, terjunan, gorong, bendung), `nomenk` (sadap, pelimpah),
`noment` (talang); dibakukan tanpa spasi dan tanpa nol di depan angka. 25
bendung yang dulu disisipkan `ganti-aset-bendung` dikenali lewat namanya di
`catatan`. Pasangan **diperbarui di tempat** supaya `aset.id`, dan nilai
penilaian per bangunan yang menunjuknya, tidak hilang.

Kolom yang diisi dari berkas (migrasi 0025):

| Kolom | Isi |
|---|---|
| `nama_bang` | kolom "Nama Bang" Dinas, mis. `Sd.Abk.01`; bendung: nama bendung. **Pengenal utama di form** |
| `no_gis` | kolom "No." berkas; jalan ulang skrip mengenali aset lewat ini |
| `atribut` | seluruh kolom ukuran, bahan, dan koordinat berkas apa adanya (kunci = judul kolom) |
| `di_id` | dari "Nomor DI" berkas, bukan lagi ditebak dari kode nomor aset buku |
| `panjang`, `bangunan_hulu/hilir` | saluran: `panjang`, "Awal Saluran", "Akhir Saluran" |

Nomenklatur, nomor aset buku, desa, dan kecamatan dipertahankan.

**Sistem tidak membuat kode sendiri.** Bangunan yang cuma ada di berkas GIS
disisipkan tanpa nomor aset dan dikenali lewat Nama Bang-nya. Nomor 25 bendung
yang dulu dibentuk sistem (segmen ke-5 buatan skrip) dikosongkan. Nomor aset
buku yang D.I.-nya kini berbeda juga **tidak** disesuaikan segmen wilayahnya;
nomornya dibiarkan apa adanya.

**345 aset yang tidak ada di berkas terbaru dihapus** (`--hapus-sisa`, atas
keputusan Dinas), termasuk 1 saluran dengan 5 nilai uji coba. Cadangan lengkap
seluruh baris tujuh jenis sebelum diubah:
`data/cadangan/ganti-aset-gis-2026-11-06T02-12-59-939Z.json`.

**11 D.I. pindah UPT Regional** mengikuti kolom UPT berkas (seragam di semua
berkas), beserta `penilaian.upt_id`-nya: 191 Sigorok R3→R2, 240 Sipelus
Kaloran R4→R5, 254 Sirawu R6→R1, 316 Dung Jambu R5→R4, 324 Gelaran II R1→R2,
334 Janggor (MA) R6→R5, 373 Makamdowo R5→R4, 393 Sabrang R3→R6, 526 Sinongko
Gejagan R3→R2, 539 Sirawu (MA) R6→R1, 573 Wangan Aji R2→R1.

**Tanda `perlu_tinjau` dihitung ulang**: alasan soal tautan D.I. dari buku
gugur karena D.I. kini dari Nomor DI berkas. Tujuh jenis ini turun dari ±840
jadi 145, sisanya nomor aset buku yang memang kosong (78 sadap, 56 pelimpah)
dan format nomor tidak baku. Nama D.I. di berkas yang berbeda ejaan dari master
("SEWUNI TEPUSEN" lawan "Sewuni Tepusan", "PUCUNG 1" lawan "Pucung I")
**hanya dilaporkan skrip**, tidak ditandai: seluruhnya terbukti beda ejaan,
bukan salah tautan.

**Di form penilaian** (`rincianAset()`, `ukuranRingkas()`, `rincianGis()` di
`src/lib/aset.ts`): lencana daftar memakai Nama Bang, baris kedua memuat ukuran
ringkas ("1 pintu · 1 × 1 m", "0,8 × 1 × 3 m") seperti panjang saluran, dan
kartu bangunan terpilih memuat ukuran & bahan per jenis (label terbaca, nama
kolom asli muncul saat kursor diarahkan) serta koordinat dengan tautan Google
Maps. Peringatan "di buku tertulis D.I. lain" tidak lagi muncul untuk bangunan
dari GIS. Menu Aset Irigasi ikut: kolom Aset memuat Nama Bang + nomenklatur
buku, dialog Ubah Aset punya blok baca-saja "Dari berkas GIS Dinas", dan
pencarian menjangkau Nama Bang.

Pengaman supaya tidak tertimpa lagi: `impor-aset` melewati ketujuh jenis ini
(`JENIS_BUKAN_DARI_BUKU`), `ganti-aset-bendung` menolak jalan tanpa `--paksa`,
dan `tandai-aset-kembar` ikut menghitung Nama Bang + nomor baris GIS.

Temuan di berkas Dinas yang dibiarkan apa adanya (bahan pertanyaan):

| Temuan | Contoh |
|---|---|
| Nama Bang menyiratkan D.I. lain dari Nomor DI-nya | `Gr.Abk.01`, `Gr.Abk.02` (singkatan Aji Bangkong, koordinat di Aji Bangkong) tertulis D.I. 2 Aji Barang |
| X dan Y sama-sama lintang | sebagian pelimpah, mis. `Pp.Abr.01` (X = Y = -7,2346); di form koordinatnya ditandai "di luar kabupaten" tanpa tautan peta |
| Nama Bang kembar di D.I. yang sama | ditandai "kode kembar" di form, dibedakan lewat ukuran/koordinat |

#### Aset tanah dihapus (`npm run hapus-aset-tanah`, 9 Desember 2026)

Penilaian IKSI tidak punya satu pun indikator soal tanah, jadi atas keputusan
Dinas (disampaikan user) **seluruh aset tanah dihapus dari database**:

| Yang dihapus | Jumlah |
|---|---:|
| Menu Aset: 8 jenis golongan 02. Tanah Saluran 675, Tanah Bangunan Saluran 591, Tanah Lambiran Sungai 133, Tanah Lambiran Saluran 114, Tanah Saluran dari Mata Air 76, Tanah Tidak Tersedia KIB 12, Tanah Rumah 7, Jalan Inspeksi 7 | 1.615 aset |
| Menu Aset Draf: kartu Tanah Saluran (`aset_draf_berkas` + `aset_draf`) | 675 baris |
| Nilai penilaian per bangunan yang ikut terhapus | 0 |

Jalan Inspeksi ikut (dikonfirmasi user) karena di buku namanya "Tanah Jalan
Inspeksi" dan nomornya bergolongan 02. Indikator I.5 Jalan Masuk/Inspeksi tidak
terpengaruh: indikator itu dinilai sebagai prosentase se-jaringan, tidak pernah
per aset. Sesudahnya menu Aset berisi **9.919 aset, 148 bertanda perlu
ditinjau** (dulu 503; 355 di antaranya aset tanah), dan menu Aset Draf tinggal
7 kartu, 10.256 baris.

Cadangan seluruh baris yang dihapus, apa adanya:
`data/cadangan/hapus-aset-tanah-2026-12-09T14-18-52-020Z.json`. Untuk
mengembalikan: insert lagi dengan `overriding system value` supaya id-nya sama,
`aset_draf_berkas` lebih dulu daripada `aset_draf`. Berkas sumbernya tidak
disentuh (Buku Aset .docx, `data/aset-draf/12,TANAH SALURAN FIXXXX.xlsx`).

Yang ikut disesuaikan supaya aset tanah tidak kembali:
- `URUTAN_JENIS` dan tipe `JenisAsetResmi` (`src/lib/aset.ts`) tanpa aset
  tanah, jadi saringan jenis dan form Tambah Aset tidak menawarkannya; skema
  server di `aset/actions.ts` menolaknya;
- `JENIS_DRAF` tanpa Tanah Saluran, jadi kartunya hilang dan
  `/aset-draf/tanah_saluran` jadi 404. Warna kuning kartu tanah di
  `kartu-jenis.tsx` ikut dibuang;
- `impor-aset` melewati aset tanah (`JENIS_TANAH`), `impor-aset-draf` tidak lagi
  memuat berkas Tanah Saluran, dan `TANPA_BERKAS` di `padukan-draf-baru` kosong
  (kalau tidak, skrip itu berhenti di awal karena drafnya tidak ada);
- `e2e/dialog-aset.spec.ts` membuka bendung, bukan tanah saluran.

Enum `jenis_aset` di database **tidak** diubah (Postgres tidak bisa membuang
nilai enum tanpa membuat ulang tipenya), jadi label di `JENIS_ASET`, tipe
`JenisAsetTanah`, dan aturan golongan 02 tetap ada di kode.

#### Jumlah aset, bukan jumlah baris

Kartu **Rincian per Jenis** dulu menampilkan `count(*)`, yaitu jumlah baris.
Sejak migrasi 0018, angka yang ditonjolkan adalah **jumlah aset**: identitas
yang berbeda, dirangkai dari nomenklatur, nama, nomor aset, D.I., desa, dan
kecamatan. Jumlah barisnya turun jadi keterangan kecil dan **hanya muncul bila
berbeda**, sehingga selisihnya terbaca sebagai penanda data yang perlu
dirapikan, bukan tersembunyi.

Tiga jenis yang angkanya berbeda:

| Jenis | Aset | Baris | Selisih |
|---|---:|---:|---:|
| Tanah Saluran | 673 | 675 | 2 |
| Tanah Bangunan Saluran | 589 | 591 | 2 |
| Tanah Tidak Tersedia KIB | 11 | 12 | 1 |
| **Seluruhnya** | **11.632** | **11.637** | **5** |

Lima baris itu identik seluruh identitasnya, jadi tidak bisa dibedakan siapa
pun yang memeriksanya di lapangan. Barisnya **tidak dihapus**: menghapus salah
satu berarti menebak mana yang palsu, padahal bisa jadi memang ada dua
bangunan berdampingan yang datanya belum dibedakan. Semuanya ditandai
`perlu_tinjau` lewat `npm run tandai-aset-kembar`, sehingga muncul di daftar
kerja perapian. Keputusannya diambil Administrator dari laporan petugas UPT
yang mengenal lapangannya (sejak migrasi 0026 UPT tidak lagi mengubah register
sendiri). Skrip itu aman diulang dan melepas tandanya sendiri bila
barisnya kelak tidak kembar lagi.

Kartunya juga menyebut **berapa D.I.** yang diwakili tiap jenis. Petugas yang
terbiasa dengan kerangka 577 D.I. melihat 592 bendung dan bisa menyangka ada
salah hitung; dengan keterangan "574 D.I." hubungan kedua angka itu langsung
terbaca. Selisih bendung sendiri memang nyata: 577 bendung utama, 7 bendung
suplesi, dan 8 bendung buku yang belum tertaut D.I.

> Angka kartu SENGAJA tidak diturunkan jadi 577. Kartu yang menyebut 577
> sementara daftar di bawahnya memuat 592 baris adalah kebingungan yang lain
> lagi, dan yang lebih sulit ditelusuri.


Kartu di menu **Aset Draf** memakai perlakuan yang sama (view
`ringkasan_aset_draf`, migrasi 0019): angka besarnya jumlah aset dengan satuan
"aset", bukan "baris", ditambah jumlah D.I. sebagai keterangan. Dua menu yang
menghitung hal yang sama dengan satuan berbeda hanya menimbulkan salah paham.

Di sinilah kebingungannya paling terasa: nomor D.I. cuma sampai 577, tetapi
kartu Bendung Baru menampilkan 584 tanpa penjelasan apa pun di layar. Dengan
keterangan "575 D.I.", selisihnya langsung terbaca sebagai beberapa D.I. yang
punya lebih dari satu bangunan.

Tidak satu pun dari 8 berkas draf memuat baris kembar, jadi `jumlah_aset`
selalu sama dengan `jumlah`. Kolomnya tetap disediakan supaya berkas draf
berikutnya yang memuat baris ganda langsung ketahuan, tanpa perlu mengubah
apa pun lagi.

**Jumlah aset per D.I. — alasan IKSI dinilai agregat:**

| | Total | D.I. punya | Punya >1 | Terbanyak |
|---|---:|---:|---:|---:|
| Bendung | 592 | 574 | 10 | 2 |
| Sadap | 3.115 | 416 | 360 | 68 |
| Saluran | 4.642 | 348 | 324 | 987 |

IKSI **tidak** menilai per unit. Deskriptor kondisinya berbicara soal keseluruhan
jaringan — "Setiap ruas berubah", "Sadap liar tiap 50 m", "Prosentase ... dalam
kondisi baik". Jadi tetap **satu penilaian per D.I. per triwulan**; daftar aset
hanya ditampilkan sebagai konteks di dalam form.

### Identitas bangunan saat mengisi (audit 18 September 2026)

Penilaian Komponen I dikerjakan **per bangunan**, jadi salah mengenali baris
berarti nilai masuk ke bangunan yang keliru — dan tidak ada mekanisme lain yang
akan menangkapnya. Audit atas 9.996 bangunan menemukan daftar di form dulu
menampilkan **nomenklatur + nama + desa saja**, yang tidak cukup:

- **Seluruh 4.642 saluran bernama sama persis**, "Saluran Sekunder". Kolom
  `nama` untuk saluran tidak punya nilai lain.
- **14 D.I. punya saluran dengan nomenklatur kembar.** Terparah D.I. Sandong:
  11 ruas sama-sama `SAL.03783`, sama namanya, sama ruas hulu–hilirnya, sama
  Desa Jamusan Kec. Jumo. Pembedanya hanya empat digit di tengah nomor aset.
- **10 saluran tidak punya nomenklatur** sama sekali (D.I. 275).
- **Nomor aset pun berulang**: D.I. Sandong punya dua saluran bernomor
  `...0397.02001.2002` di desa berbeda.

Karena itu form sekarang membawa dan menampilkan keping identitas yang lengkap:

| Keping | Sumber | Kegunaan |
|---|---|---|
| Nomenklatur | `aset.nomenklatur` | sebutan lapangan |
| Nama | `aset.nama` | jenis bangunan |
| **Ruas** | `bangunan_hulu` → `bangunan_hilir` | pembeda antar-ruas saluran |
| **Letak** | `desa`, `kecamatan` | memastikan lokasi |
| **Nomor aset** | `aset.kode` (asli buku) | dicocokkan dengan berkas cetak |
| **Nama Bang** (sejak Nov 2026) | `aset.nama_bang` (berkas GIS Dinas) | pengenal utama, sama dengan Excel petugas |
| **Ukuran & bahan** (sejak Nov 2026) | `aset.atribut` | pembeda antar-bangunan sejenis, mis. "1 pintu · 1 × 1 m" |
| **Koordinat** (sejak Nov 2026) | `aset.atribut` X/Y | tautan Google Maps; titik di luar kabupaten ditandai |

Hasilnya: **0 bangunan yang tidak terbedakan** dari 9.996, dari sebelumnya
puluhan. `penandaKembar()` tetap ada sebagai jaring pengaman dan menandai
nomenklatur yang dipakai bersama, karena nomenklatur itulah yang paling
menonjol di daftar dan ke situ pula mata penilai tertuju.

**Yang masih kurang dan butuh keputusan Dinas:**

| Temuan | Jumlah | Akibat |
|---|---:|---|
| Gorong-gorong tanpa desa & kecamatan | 556 | letaknya tidak bisa ditampilkan |
| Bangunan pengaman tanpa desa, kecamatan, nomenklatur | 28 | hanya nomor aset yang membedakan |
| Sadap tanpa nomor aset | 79 | tidak bisa dicocokkan dengan buku |
| Saluran pelimpah tanpa nomor aset | 65 | sama |
| Bangunan tanpa `di_id` | 316 | **tidak akan pernah muncul di form mana pun** |

Berkas draf GIS tidak bisa menambal yang pertama: `07.GORONG GORONG FIX.xlsx`
memang tidak punya kolom DESA, hanya koordinat X/Y/Z.

### ⚠️ Aset yang mungkin tertaut ke D.I. yang salah (migrasi 0013)

Penautan aset ke Daerah Irigasi dikerjakan **semata-mata lewat kode 4 digit**
pada nomor aset, tanpa pernah mencocokkan namanya. Satu kode yang keliru di
buku karena itu memindahkan seluruh bangunannya ke D.I. lain tanpa ada yang
tahu — dan sejak penilaian per bangunan, bangunan itu akan dinilai oleh UPT
yang salah, pada D.I. yang salah.

Dari 11.274 aset yang tertaut dan punya nama D.I. di buku:

| | Aset |
|---|---:|
| Nama buku = nama master | 9.564 |
| Beda ejaan / penyebutan lebih panjang (dianggap sama) | 684 |
| **Nama D.I. benar-benar berbeda** | **1.026** |

235 pasangan D.I. berbeda. Contoh terbesar:

| Nama di buku | Tertaut ke | Aset |
|---|---|---:|
| DI SILUMUT KARANGTEJO | D.I. Aji Bangkong (33230001) | 176 |
| DI NDUREN | D.I. Sandong (33230397) | 55 |
| DI Kalinongko suplesi | D.I. Aji Nongko (33230011) | 48 |
| DI KALIPACAR TEMANGGUNG | D.I. Kd. Buntung (33230064) | 44 |
| DI BELIK KUTOANYAR | D.I. Aji Tegowanuh (33230289) | 41 |

Migrasi 0013 **tidak memindahkan apa pun** — memindahkan berarti menebak, dan
tebakan yang salah lebih berbahaya daripada data yang ditandai. Yang dilakukan
hanya menandainya `perlu_tinjau` supaya muncul sebagai daftar kerja di halaman
Aset, dan form penilaian memperingatkan langsung di kartu bangunannya.

Perbandingannya memakai trigram similarity (`pg_trgm`, ambang 0.4), bukan
sama-persis, supaya "Pucung 2" lawan "Pucung II" tidak ikut tertandai. Fungsi
`nama_di_baku()` di database dan `namaDiBaku()` di `src/lib/aset.ts` sengaja
dibuat identik, supaya daftar kerja dan peringatan di layar tidak pernah
berbeda kesimpulan.

### Master data
- **577 D.I.** (kode 33230001–33230577), semuanya punya UPT.
- **6 UPT**: I-Temanggung(49) · II-Parakan(106) · III-Ngadirejo(172) · IV-Kranggan(76) · V-Kandangan(113) · VI-Tembarak(61)
  (sejak 6 November 2026, setelah 11 D.I. pindah mengikuti berkas GIS terbaru;
  sebelumnya 47 · 104 · 175 · 75 · 113 · 63)

### Kolom tambahan "Kondisi Prasarana Fisik" (bukan bagian template)

Kolom **M** disisipkan atas permintaan Dinas (sejak kolom No. DI dan UPT
Regional ikut disisipkan, letaknya di **O**): nilai Prasarana Fisik pada
skalanya sendiri (0–100), bukan sumbangannya ke total yang maksimumnya 45.
Alasannya angka seperti 36 sulit dibaca sebagai "seberapa baik prasarananya",
padahal itu setara 80%.

- **Informasi saja.** Tidak masuk rentang `SUM` kolom Jumlah, tidak mengubah
  nilai IKSI, dan tidak diberi nomor di baris 9 (nomor-nomor itu dirujuk teks
  catatan "Kolom 9-15", jadi memberinya nomor akan membuat catatan salah).
- Ditulis sebagai formula `IF(N..="","",N../45*100)` supaya ikut berubah bila
  Total diedit di Excel.
- Pembaginya diambil dari katalog lewat `BOBOT_PRASARANA_FISIK`, bukan angka 45
  yang ditulis tangan.

### Kolom tambahan "No. DI" dan "UPT Regional" (bukan bagian template, 6 November 2026)

Dua kolom disisipkan atas permintaan Dinas, di semua ekspor supaya bentuk
berkasnya satu:

- **C "No. DI"**: nomor D.I. (191 untuk D.I. Sigorok), sama dengan kolom
  "Nomor DI" berkas GIS. Kolom "No." di B tetap nomor urut. Pada ekspor
  seluruh kabupaten keduanya kebetulan sama, tetapi pada ekspor per UPT "No."
  mulai dari 1 lagi dan tanpa kolom ini tidak ada yang menunjuk D.I. mana di
  baris itu. Sumbernya `BarisRekap.nomorDi` (4 digit terakhir kode D.I.).
- **F "UPT Regional"**, tepat setelah nama D.I.: nama UPT lengkap
  ("Regional II - Parakan"), supaya siapa pun yang membaca berkasnya tidak
  perlu menebak dari judul atau nama berkas.

Keduanya tidak diberi nomor di baris 9 (alasan yang sama dengan kolom
Kondisi). Tabel Rekapitulasi (dan dulu pratinjau Ekspor) ikut punya kedua kolom, dan
kolom UPT Regional di sana kini selalu tampil, juga bagi akun UPT (dulu hanya
untuk admin yang melihat seluruh kabupaten).

⚠️ **Akibat tiga sisipan: kolom template C..D bergeser satu huruf (D..E),
E..L dua huruf (G..N), dan M..S tiga huruf** (Total Prasarana Fisik M→P, …
Jumlah S→V). Luas di H, bekuan panel sesudah G ("Tahun"), blok tanda tangan
T:V. Karena itu test paritas membandingkan lewat fungsi `geser()`, bukan pada
alamat sel yang sama. Membandingkan alamat yang sama akan lolos secara palsu.

### Template rekap (`IKSI 2026 FINAL.xlsx`)
- Baris 10–586 data · baris 587 Total (luas `SUM`, skor **`AVERAGE`**) · catatan 589–599 · tanda tangan 602–611 (kolom Q, merge Q:S).
- Kolom C = awalan `"D.I."`, kolom D = nama tanpa awalan. Kolom E ("Tahun") kosong di baris data.
- **Inkonsistensi di file sumber:** penomoran baris 9 memberi M=11…S=17, tetapi catatan
  baris 598 menyebut "Kolom 9…15" (selisih 2). Ekspor mengikuti **layout sel**, dan
  teks catatan disalin apa adanya.
- Areal terdampak **tidak diturunkan** dari Form Penilaian. Dulu input terpisah (tab "Areal Terdampak"); tab itu dihapus 7 Desember 2026, kolomnya kini dilengkapi langsung di berkas Excel.
  **Sejak 9 Desember 2026 ekspor mengisi kolom 4-9 dengan nilai komponen Prasarana Fisik, bukan areal** (lihat Keputusan desain 9 Desember).

---

## Verifikasi (WAJIB tetap hijau)

```
npm test     →  224 passed
```

**Mesin skoring** (`scoring.test.ts`, 32 test)
- Mereproduksi **seluruh 270 nilai cache Excel**, 0 mismatch
- Total master **99.946** ✓ persis sel H9
- Semua indikator = 100 → total **100.000000** pada kedua skenario kantong lumpur
- Fixture: `src/lib/iksi/__fixtures__/master-excel.json`

**Ekspor Excel** (`rekap-excel.test.ts`, 26 test) — sebagian membandingkan
**langsung terhadap `IKSI 2026 FINAL.xlsx`**:
- Judul kolom, penomoran baris 9, lebar kolom, format angka → identik
- Baris Total memakai `AVERAGE` untuk skor & `SUM` untuk luas
- Kolom Jumlah ditulis sebagai formula hidup, bukan angka mati
- Catatan kriteria IKSI lengkap

**Ekspor Form Penilaian per D.I.** (`form-penilaian-excel.test.ts`, 31 test),
acuannya templat `src/lib/ekspor/templat/form-penilaian-master.xlsx` (salinan
byte-demi-byte `PENILAIAN IKSI (MASTER Angger).xlsx`):
- 270 node katalog terpetakan ke barisnya; templat yang bergeser ditolak
- Hasil 270 rumus kolom H sama dengan yang dihitung Excel di file master,
  0 mismatch; total **99.946** ✓
- Rumus, 1.682 sel gabungan, lebar kolom, dan tinggi baris templat utuh;
  hanya sheet "Form Penilaian" yang ikut
- Sorotan kolom kondisi: 5 aturan format bersyarat, batasnya sama dengan
  `kategoriKondisi` termasuk pecahan (59,99 Jelek, 79,5 Sedang, 80 Baik),
  sel kosong tidak disorot, gaya tetap sel deskriptor utuh, templat yang
  rentang di judul I7..L7-nya diubah ditolak

---

## Yang SUDAH selesai

- [x] Ekstraksi + validasi penuh kedua Excel
- [x] `src/lib/iksi/` — katalog 270 node, tipe, mesin skoring
- [x] Migrasi DB + RLS + seed (6 UPT, 270 indikator, 577 D.I.)
- [x] Supabase client (browser/server/proxy) + proteksi rute
- [x] Tema biru + UI kit + komponen Dialog
- [x] **Masuk** — split panel, ilustrasi skema irigasi SVG inline
- [x] App shell (sidebar responsif) & navigasi berbasis peran
- [x] **Dasbor** — statistik, donut kategori, bar per-UPT, tabel progres
- [x] **Penilaian** — daftar + filter + dialog buat baru
- [x] **Form penilaian** — tab per komponen, kartu 4-deskriptor klik-cepat,
      slider penyetel, skor langsung, autosave 2 detik (tab Areal Terdampak dihapus 7 Desember 2026)
- [x] Alur status: draft → diajukan → disetujui / revisi
- [x] **Salin penilaian periode sebelumnya** — per D.I. dari dalam form, dan
      satu periode sekaligus lewat fungsi SQL; yang sudah dinilai dilewati
- [x] **Edit langsung di Data Aset Draf** — ubah sel, tambah/hapus baris,
      asal suntingan tetap tercatat di database (lihat `diedit_manual`)
- [x] **Rekapitulasi** — tabel gaya template, filter UPT, semua baris tanpa
      paginasi, satu baris Total, kolom dan saringan Status
- [x] **Unduh Excel rekap** — tombol Unduh Excel Rekapitulasi di Rekapitulasi
      (menu Ekspor Excel dihapus 9 Desember 2026), blok tanda tangan bisa diatur
- [x] **Daerah Irigasi** — master data, pencarian, urut per kolom, paginasi
- [x] **Pengguna** — buat akun, aktif/nonaktif, atur ulang sandi (admin)
- [x] Skrip `npm run buat-admin`
- [x] Login memakai **username**, bukan email
- [x] **Toast notifikasi** berbahasa Indonesia (sukses/galat/info/peringatan)
- [x] **Dialog konfirmasi** untuk aksi yang sulit dibatalkan
- [x] Tombol verifikasi Administrator (Setujui / Kembalikan untuk Revisi)
- [x] Uji browser Playwright — 15 skenario
- [x] **Modul Aset Irigasi** — 11.637 aset (11.045 dari buku + 592 bendung dari
      berkas GIS), daftar + cari + filter + paginasi,
      tambah/ubah/hapus (khusus Administrator, UPT hanya melihat), penanda "perlu ditinjau"
- [x] Konteks aset di form penilaian (menjawab "bendung yang mana yang dinilai?")
- [x] **Paginasi bernomor** di semua tabel (`1 … 4 [5] 6 … 24`), kolom "Ke
      halaman", dan pilihan 25/50/100 baris per halaman
- [x] **Dropdown dengan kotak cari** otomatis bila pilihannya lebih dari 10
      (mis. 577 D.I. di dialog Aset), dan tidak lagi terpotong di dalam dialog
- [x] **Pemberitahuan** (11 November 2026): lonceng di sidebar dan header layar
      sempit, angka di menu Penilaian dan judul tab, toast saat pengajuan masuk
      atau penilaian dikembalikan/disetujui, panel antrean verifikasi di
      Dashboard, kartu "Menunggu Verifikasi", bilah Status Penilaian, dan kolom
      "Menunggu" di tabel per UPT. Lihat "Pemberitahuan" di Keputusan desain
- [x] **Hasil Penilaian per D.I.** (7 Desember 2026): menu baru `/hasil`, nilai tiap
      indikator dan nilai akhir IKSI satu D.I., plus unduhan Excel berformat
      sheet "Form Penilaian" file master. Lihat "Hasil Penilaian per D.I." di Keputusan desain
- [x] **Tampilan ponsel situs publik** (8 Desember 2026): lembar bawah peta bisa
      diseret ke bawah untuk menutup, gerak laci menu dijalankan compositor (tidak
      tersendat lagi), tombol Aksesibilitas tidak bergeser saat halaman digulir,
      kartu dasbor mini IKSI kecil di kaki kanan ilustrasi. Lihat "Perbaikan
      tampilan ponsel" di Keputusan desain

- [x] Migrasi dijalankan ke Supabase (proyek `zegnkphfhvcjydjuhbrq`)
- [x] Uji end-to-end auth + isolasi RLS antar UPT (`npm run db:uji`)
- [x] Ekspor 577 baris diverifikasi baris-demi-baris terhadap template
- [x] Akun Administrator pertama dibuat

## Yang BELUM

- [ ] Ganti kata sandi admin & UPT bawaan
- [ ] Penanda asal salinan (`disalin_dari` + lencana), supaya verifikator bisa
      membedakan penilaian salinan dari hasil survei baru
- [ ] Buat akun UPT sungguhan lewat menu Pengguna
- [ ] Uji alur lengkap lewat UI: isi penilaian → ajukan → admin setujui → ekspor.
      Separuh pertama lulus 11 November 2026 lewat browser sungguhan (Playwright):
      `upt.ngadirejo` mengisi D.I. Kembang Tening 157/157 (9 bangunan, 78 isian per
      bangunan), Ajukan baru aktif setelah lengkap, status jadi `diajukan`, muncul di
      "Menunggu verifikasi" admin, dan skor tersimpan (80,791) sama dengan hitung
      ulang mesin skoring. Tinggal setujui → rekap → ekspor
- [ ] **Admin membuka penilaian berstatus Diajukan: form tidak terkunci.**
      `bisaEdit` di `penilaian/[id]/page.tsx` selalu true untuk admin, jadi tombol
      Simpan Draft dan Ajukan Penilaian ikut tampil di atas Setujui/Kembalikan.
      Ajukan pasti gagal ("Perubahan status tidak diizinkan", tidak ada transisi
      diajukan → diajukan), dan klik deskriptor tidak sengaja tersimpan oleh
      autosave tanpa jejak siapa yang mengubah. Putuskan: kunci form untuk admin
      selama Diajukan/Disetujui, atau cukup sembunyikan tombol Ajukan
- [ ] **Putuskan indikator per bangunan yang bangunannya tidak ada di register
      D.I.** (per 6 November 2026: 386 dari 577 D.I., mis. Aji Kawah berhenti di
      149/153). Kelompoknya tetap wajib tetapi form tidak menyediakan tempat
      mengisi, jadi tombol Ajukan tidak pernah aktif. Pilihan: (A) kembali jadi
      kartu isian biasa seperti Excel, bobot tetap; (B) tidak berlaku, bobotnya
      hilang dan D.I. itu tidak bisa mencapai 100
- [x] ~~Notifikasi untuk Administrator saat ada pengajuan~~: selesai, lihat
      "Pemberitahuan" di Keputusan desain
- [ ] Dialog "Kembalikan untuk revisi" belum punya isian alasan, jadi
      pemberitahuan petugas UPT hanya menyebut penilaiannya dikembalikan, tanpa
      apa yang harus diperbaiki. Butuh kolom baru (mis. `catatan_revisi`, migrasi)
- [ ] Hapus contoh pengajuan (D.I. Kenton, Gemblong, dan Kembang Tening, Triwulan
      IV 2026, dibuat 11 November 2026) setelah selesai dilihat:
      `npm run contoh-pengajuan -- --hapus`. Kembang Tening diisi lewat UI lalu diberi
      penanda yang sama di kolom `catatan`, jadi ikut terhapus. Selama masih ada,
      angka Triwulan IV di dasbor ikut menghitungnya. Gemblong sempat dikembalikan
      lalu diajukan ulang saat menguji pemberitahuan, jadi berlabel "Diajukan ulang"
- [ ] **`npm run uji-halaman` gagal 4 pemeriksaan, tetapi bukan kebocoran** (dicek
      11 November 2026). Halaman khusus admin yang dibuka akun UPT (`/pengguna`,
      `/aset-draf`, `/aset-draf/[jenis]`) kini HTTP 200 berisi pengalihan di browser
      (`meta refresh` + `NEXT_REDIRECT;replace;/dasbor;307`, dicek lagi 17
      November 2026 setelah dashboard pindah ke `/dasbor`), dan form penilaian UPT lain
      HTTP 200 berisi halaman tidak ditemukan (`NEXT_HTTP_ERROR_FALLBACK;404`), tanpa
      data penilaiannya. Penyebabnya `loading.tsx`: halaman mengalir lebih dulu
      sehingga `redirect()`/`notFound()` tidak sempat mengubah kode status. Hasilnya
      sama walau layout tidak memuat pemberitahuan. Skrip ujinya yang perlu
      disesuaikan (terima 200 + penanda tersebut), atau pengalihannya dipindah ke
      `proxy.ts` bila kode status 307/404 memang diinginkan
- [ ] Buka `IKSI_2026_TWIII.xlsx` di Excel, bandingkan visual dengan template
- [ ] Administrator merapikan 148 aset bertanda "perlu ditinjau" lewat halaman Aset (per 9
      Desember 2026; 503 sebelum aset tanah dihapus, 1.373 di awal). 145 di
      tujuh jenis dari berkas GIS, 3 bangunan pengaman dari Buku Aset
- [ ] Bila perapian terlalu berat untuk admin sendiri: alur usulan perbaikan
      aset (petugas UPT mengajukan, Administrator menyetujui). Sekarang
      laporannya lewat luar aplikasi
- [x] ~~Putuskan 1.026 aset yang nama D.I.-nya berbeda~~ untuk tujuh jenis
      bangunan: D.I.-nya kini dari Nomor DI berkas GIS terbaru. Sisa 4 di
      bangunan pengaman, yang masih ditautkan lewat kode buku (dulu 332;
      328 lainnya aset tanah, yang sudah dihapus 9 Desember 2026)
- [ ] Putuskan nasib kode D.I. `9000` dan `0831` (tambah ke master, atau petakan ulang)
- [ ] Lengkapi letak (desa/kecamatan) bangunan dari berkas GIS: berkasnya tidak
      punya kolom desa (dicek 8 Desember 2026: dari sebelas lapisan, hanya
      bendung yang punya DESA/KECAMATAN). Sementara form menulis "desa belum
      ada" dan memakai koordinat + tautan peta. 28 bangunan pengaman juga
      belum berletak
- [ ] Nomor aset 78 sadap + 56 saluran pelimpah dari buku memang kosong, ditambah
      242 bangunan yang cuma ada di berkas GIS. Sistem sengaja tidak membuatkan
      nomor; menunggu nomor resmi dari Dinas
- [x] ~~Tautkan 316 bangunan yatim~~: seluruh bangunan yang dinilai per unit
      kini tertaut lewat Nomor DI berkas GIS (0 tanpa D.I.)
- [ ] Tanyakan ke Dinas temuan berkas GIS terbaru: `Gr.Abk.01/02` tertulis D.I.
      Aji Barang, koordinat sebagian pelimpah X = Y (lihat "Register dari berkas
      GIS terbaru")
- [ ] Jalankan `npm run uji-halaman` dengan dev server hidup: `nama_bang` dan
      `atribut` aset kini menyeberang server → klien di form penilaian
- [ ] Deploy (Vercel) + set environment variable produksi
- [ ] Rotate kata sandi database (sempat dibagikan saat setup)
- [ ] **Matikan pendaftaran mandiri Supabase** (Authentication, "Allow new users
      to sign up"; per 16 November 2026 masih terbuka) dan ubah trigger
      `handle_new_user` agar membaca `peran`/`upt_id` dari `raw_app_meta_data`.
      Sekarang siapa pun bisa mendaftar lewat API dengan `peran: "admin"`;
      yang menahan hanya konfirmasi email
- [x] ~~jagaTeman: beranda ke akar situs~~ (17 November 2026): beranda di `/`,
      dashboard IKSI di `/dasbor`, `/beranda` dialihkan permanen ke `/`
- [ ] (Opsional) kelompokkan halaman IKSI di bawah satu awalan (mis.
      `/panel/...`) begitu situs publik punya banyak halaman; sekarang halaman
      IKSI selain dashboard masih di akar (`/penilaian`, `/rekap`, dst.)
- [ ] jagaTeman: halaman peta interaktif sendiri (pengganti peta qgis2web situs
      lama) dari tabel `aset`; poligon batas D.I. belum ada di database, minta
      berkas aslinya ke tim GIS Dinas
- [ ] jagaTeman: foto asli resolusi tinggi (minimal 1920 px) untuk hero,
      alamat kantor, surel, dan media sosial resmi untuk footer

---

## Keputusan desain

**Cincin gulir di tombol Kembali ke Atas** (9 Desember 2026, situs publik;
user: "kalo di scroll ada button panah ke atas ... bisa ga kalo misal scroll
itu ada outlinenya gitu loh sesuai panjang yg di scroll itu aja. untuk
scrollbar kanan yg di mobile biarin aja"). Bingkai tombol bulat "Kembali ke
atas" (`tombol-melayang.tsx`) kini cincin 3 px: jalur `jt-garis` dengan isian
`jt-kobalt` yang bertambah searah jarum jam dari atas sesuai porsi halaman
yang sudah digulir, dan penuh di ujung halaman. Berlaku di ponsel dan desktop
karena tombolnya satu. Nilainya ditulis langsung ke `stroke-dashoffset`
(lingkaran `pathLength` 100) paling banyak sekali per bingkai, bukan lewat
state React; panjang halaman yang berubah ikut terhitung lewat ResizeObserver
dan peristiwa resize. Scrollbar bawaan ponsel tidak diubah.

**Menu, tombol, dan alur penilaian dirapikan** (9 Desember 2026, user: "di menu
ada expor excel tapi untuk apaa gitu sedangkan di menu lain mungkin ada expor
excel lagi ... coba telusuri yg lain dan aku minta kamu memperbaikinya",
Rekapitulasi "gaperlu berikutnya berikutnya ... dibawah sendiri hanya ada 1
total", slider IKSI "kekecilan ... pekerja yg sudah tua").
- **Menu "Ekspor Excel" dihapus.** Namanya tidak menyebut berkas apa, padahal
  Hasil per D.I. juga punya unduhan Excel, dan halamannya cuma mengulang tabel
  Rekapitulasi sebagai pratinjau. Unduhannya kini tombol **Unduh Excel
  Rekapitulasi** di kepala halaman Rekapitulasi
  (`components/rekap/tombol-unduh-rekap.tsx`), yang membuka dialog: pilihan
  **Semua Penilaian** (bawaan, untuk memantau) atau **Hanya yang Disetujui**
  (laporan resmi, sama dengan `?final=1` dulu), masing-masing dengan jumlah
  D.I.-nya, lalu blok tanda tangan. Jabatan kini kotak teks berbaris (Enter =
  baris baru, diubah ke pemisah "|" yang dibaca `/api/ekspor`); jabatan, nama,
  dan NIP diingat di localStorage `siksi-ttd-rekap`. `/ekspor` tinggal
  `redirect()` ke `/rekap` dengan tahun, triwulan, dan upt; panel-ekspor.tsx
  dan loading.tsx-nya dihapus, begitu pula mode `ringkas` dan
  `kolomPrasarana="areal"` di `TabelRekap`. Isi berkas Excel tidak berubah.
- **Dua unduhan Excel menyebut berkasnya**: "Unduh Excel Rekapitulasi" dan
  "Unduh Excel Form Penilaian" (Hasil per D.I.). Tombol di bawah yang kedua
  dulu "Buka Form Penilaian", bentrok dengan nama berkas itu; kini menurut
  keadaan: "Periksa dan Verifikasi" (admin, Diajukan), "Lanjutkan Mengisi"
  (UPT, Draft atau Perlu Revisi), selain itu "Lihat Isian Penilaian". Data
  Aset Draf: "Ekspor Excel" jadi "Unduh Excel".
- **Tabel Rekapitulasi tanpa halaman.** Semua D.I. (sampai 577) tampil dalam
  satu kotak gulir setinggi layar (`max-h-[calc(100dvh-8rem)]`): kepala kolom
  menempel di atas, satu-satunya baris Total menempel di bawah, dan bilah geser
  mendatar selalu terjangkau. Total dihitung ulang untuk baris yang sedang
  tampil (rumusnya dipindah ke `lib/total-rekap.ts`, dipakai juga
  `ambilRekap()`), berketerangan "172 D.I." atau "3 D.I. yang tampil"; kolom
  nilainya "-" bila tak satu pun baris bernilai. Kolom baru **Status**
  (lencana) dan saringan status (Disetujui, Diajukan, Perlu Revisi, Draft,
  Belum Dinilai, dengan jumlahnya) menggantikan saringan sudah/belum dinilai,
  karena tabel ikut memuat nilai sementara Draft dan Perlu Revisi.
- **"Sudah Dinilai" satu arti di semua halaman**: diajukan atau disetujui
  (`STATUS_SUDAH_DINILAI` di tampilan.ts, dipakai juga ringkasan.ts). Kartu
  Rekapitulasi (Sudah Dinilai, Rata-rata IKSI, Distribusi Kategori) dan
  ringkasan papan Penilaian ("3 sudah dinilai · 6 masih dikerjakan · 568
  belum dinilai") dulu ikut menghitung draft. Di data uji rata-rata
  Rekapitulasi jadi tertarik draft bernilai 13,9 dan 16,7 dan tidak sama
  dengan Dashboard.
- **Nama status seragam**: Draft, Diajukan, Perlu Revisi, Disetujui, Belum
  Dinilai, di lencana, judul grup papan Penilaian (dulu "Sedang dikerjakan",
  "Menunggu verifikasi", "Selesai"), bilah Status Penilaian dan kartu
  "Diajukan" di Dashboard (dulu "Menunggu Verifikasi"), kolom "Diajukan" tabel
  per UPT (dulu "Menunggu"), dan saringan Rekapitulasi. Penjelasannya pindah
  ke keterangan di bawah judul.
- **"Reset periode" jadi "Hapus Penilaian Periode Ini"** dan pindah dari kepala
  halaman (di sebelah "Salin dari Periode Lain") ke bagian sendiri di dasar
  papan Penilaian, dengan kalimat akibatnya. Tidak tampil sama sekali bila
  tidak ada yang boleh dihapus. Konfirmasi ketik "hapus" tetap.
- Label lain: "Buka papan penilaian" jadi "Buka Halaman Penilaian", "Lihat
  rekapitulasi" jadi "Lihat Rekapitulasi", "Mulai nilai" jadi "Mulai
  Menilai", "Salin dari periode lain" dan "Kembali ke daftar penilaian"
  berhuruf kapital di awal kata.
- **Slider nilai indikator diperbesar** (`.slider-nilai` di globals.css): area
  sentuh 40 px (dulu 20), jalur 12 px (dulu 6), tombol geser 28 px berbingkai
  3 px (dulu 16 px, 2 px) dengan `box-sizing: border-box` supaya sama di
  Chrome dan Firefox, penanda fokus papan ketik di tombol geser. Label "Nilai"
  14 px, kotak angka 80 x 40 px berhuruf 16 px. Di ponsel slider mengambil satu
  baris penuh; kotak angka, "%", dan Catatan turun ke baris kedua.
- **Bilah geser mendatar tabel ditebalkan.** "Slider yang kekecilan" ternyata
  maksud user bilah geser ke samping di bawah tabel ("maksud aku tuh slider yg
  horizontal ini"), bukan slider nilai; slider nilai di atas terlanjur
  diperbesar dan dibiarkan. Kelas baru `.scroll-tabel` (globals.css) di semua
  tabel lebar: Rekapitulasi, Hasil per D.I., Aset Irigasi, Daerah Irigasi,
  Data Aset Draf, Pengguna, tabel per UPT di Dashboard, dan tampilan daftar
  Penilaian. Bilah mendatar 16 px berbentuk slider: rel tipis 6 px biru muda
  (`brand-200`) dengan pegangan kapsul biru 14 px (`brand-500`, disorot
  `brand-600`, diseret `brand-700`), membulat tanpa tombol panah, ujung rel
  menjorok 6 px dari sudut kotak; bilah tegak 12 px dengan rel 4 px. Warnanya
  lewat variabel `--gulir-*` yang ditimpa di mode gelap. Versi pertamanya
  (jalur `--garis`, thumb abu tua `--teks-lembut`) dinilai user "kayak hitam
  dan kurang modern"; empat varian (kapsul biru, kapsul + titik pegangan, rel
  slider, rel + titik pegangan) dipotret di tabel Rekap, lalu rel slider yang
  dipasang. Firefox: `scrollbar-width: auto`. `.scroll-halus` (sidebar,
  dropdown, dialog) tetap ramping, tetapi properti standarnya kini hanya
  untuk Firefox: dulu terpasang untuk semua peramban, sehingga di Chrome 121+
  gaya `::-webkit-scrollbar`-nya diabaikan dan yang tampil scrollbar bawaan
  tipis berpanah berwarna biru pucat.
- **Kolom Total Prasarana Fisik pindah ke kelompok Indeks.** Di tabel
  Rekapitulasi, kolom "Total" (maks 45%) yang dulu di ujung kelompok
  Prasarana Fisik kini kolom pertama kelompok Indeks Kondisi Sistem Irigasi,
  berjudul "Total Prasarana Fisik" (user: "total yg 45% itu prasarana fisik
  masuk yg indeks aja yg kanan dengan tulisan total prasarana fisik").
  Kelompok Indeks jadi memuat keenam aspek IKSI (45 + 15 + 10 + 15 + 5 + 10)
  yang berjumlah kolom Jumlah; Prasarana Fisik tinggal enam komponen dan
  Kondisi (skala 100). Urutan kolom tidak berubah, hanya pengelompokan kepala
  tabel. Berkas Excel tetap mengikuti template: di sana Total Prasarana Fisik
  (P7) masih di bawah Prasarana Fisik.
- **Excel rekap: kolom 4-9 kini nilai komponen Prasarana Fisik.** User
  mengekspor rekap dan mendapati keenam kolom Bangunan Utama sampai Kantor
  Perumahan dan Gudang kosong, "langsung hasilnya totalnya". Di template Dinas
  keenamnya areal terdampak (Ha), yang tidak diisi lagi sejak tab Areal
  Terdampak dihapus (7 Desember), jadi selalu kosong. Kini berisi nilai
  I.1..I.6 seperti tabel di web: baris 8 "Nilai Maks 13%" dan seterusnya
  (merge tegak I7:I8..N7:N8 template dilepas, baris 7 dipertinggi jadi 63),
  baris Total merata-ratakan (dulu SUM), dan catatan nomor 2 diganti ("Kolom
  4-9 : Nilai komponen Prasarana Fisik ..."). Nama sheet dan judul baris 7
  tetap sama dengan template, jadi test paritas tetap lulus (35 test).
  `ambilRekap()` tidak lagi menarik `areal_terdampak` (satu query lebih sedikit
  per rekap dan ekspor); `areal` dibuang dari `BarisRekap`,
  `hitungTotalRekap`, dan `scripts/contoh-ekspor.mts`. Tabel dan isinya di
  database tidak disentuh, dan `salin_penilaian_periode` masih ikut
  menyalinnya.

**Perbaikan tampilan ponsel** (8 Desember 2026, user: lembar peta "gabisa
diseret kebawah ... hanya bisa disilang aja?", menu hamburger "kurang smooth ...
kayak frame frame", tombol aksesibilitas "kadang gerak gerak sendiri di mobile
klo di scroll", kotak IKSI "kecil aja di mobile ... di kaki kanan itu tumpuk
aja"). Diukur di build produksi lokal, emulasi Pixel 7, CPU 4x lebih lambat,
dibanding versi lama di jagateman.vercel.app.
- **Lembar bawah peta** (Pilih Layer dan Rincian di layar penuh, Rincian di
  /peta ponsel) jadi satu komponen `LembarBawah` (peta/lembar-bawah.tsx). Kepala
  lembar (pegangan + judul) bisa diseret kapan saja; isi lembar ikut menyeret
  hanya bila sudah di puncak gulirannya dan jari turun, selain itu isinya
  digulir biasa. Menutup bila dilepas setelah turun min(120 px, 30% tinggi
  lembar) atau dilempar > 0,5 px/ms; kalau tidak, kembali. Posisi seret lewat
  properti `translate` langsung di DOM (tanpa render React per gerakan),
  animasi naiknya `transform` (`jt-lembar-naik`), jadi tidak saling timpa.
  Gerakan dikurangi: langsung tertutup tanpa luncuran. 15 uji sentuh lulus
  (seret pendek kembali, seret jauh dan lempar cepat menutup, isi tetap bisa
  digulir, tombol silang tetap jalan).
- **Laci menu ponsel**: semua geraknya transform dan opacity yang dijalankan
  compositor. Tirai dulu `clip-path` dan akordeonnya `grid-template-rows`
  (keduanya digambar ulang main thread tiap bingkai). Sekarang tirai = dua
  kotak bertumpuk yang bergeser berlawanan, akordeon = FLIP (isi grup dipasang
  seketika, baris di bawahnya meluncur dari letak lama dengan WAAPI). Latar
  redup tanpa blur. Kunci gulir halaman (overflow + inert) ditunda sampai
  sesudah bingkai pertama. Hasil jejak Chrome: versi lama kehilangan 5 bingkai
  saat laci dibuka dan 5 saat ditutup, versi baru 0; animasi laci yang gagal
  masuk compositor tinggal transisi warna teks. Lihat gotcha 64.
- **Tombol Aksesibilitas** ditambat dari bawah (`bottom`), dengan tinggi acuan
  `document.documentElement.clientHeight`, bukan `top` dari `innerHeight`.
  innerHeight berubah setiap bilah alamat ponsel muncul atau hilang saat
  digulir, dan dulu tombolnya meluncur naik turun mengikutinya (terukur di
  versi lama: 759 sampai 815 px). Transisi posisi baru dipasang sebingkai
  setelah tombol berdiri di posisi simpanannya, jadi tidak meluncur dari pojok
  bawaan saat halaman dimuat. Selama digeser posisinya juga dihitung dari
  bawah, jadi saat dilepas meluncur mulus ke tepi.
- **Kartu dasbor mini IKSI** di ponsel dan tablet ikut menumpang di pojok kanan
  bawah ilustrasi (dulu selebar kolom di bawahnya): lebar tetap 18rem,
  `scale` 0,42 di ponsel, 0,5 mulai sm, 0,62 mulai xl. Menutupi sebagian sepatu
  tokoh perempuan, sesuai permintaan. Tampilan lg ke atas tidak berubah
  (dibandingkan dengan potret 1100 dan 1440 px).

**Statistik Pengunjung di akhir beranda, dihitung sendiri** (8 Desember 2026,
user menunjukkan strip pengunjung portal Pemda DIY: "saya pengen buat kayak gini
tapi nnti ngaruh ga yaa kalo misal ganti domain gitu atau pindah database"; dari
tiga varian bergambar dipilih C, "tapi jangan di dalam footer, kayak pilihan yg
lain aja"). Berkas: statistik-pengunjung.tsx, pencatat-kunjungan.tsx,
src/lib/publik/kunjungan.ts (+ test), kunjungan-klien.ts, api/kunjungan/route.ts.
- Tampilan: kartu biru malam `rounded-4xl` tepat di atas footer (setelah ajakan
  MATUR), judul kecil kapital "Statistik Pengunjung", "Dihitung sejak <hari
  pertama>" di kanan, lima butir ringkas (ikon jt-padi dalam kotak, angka,
  label): Pengunjung Hari Ini, Tayangan Hari Ini, Pengunjung 7 Hari, Total
  Pengunjung, Total Tayangan. "Views" pada contoh ditulis "Tayangan";
  "Terakhir Diperbarui" diganti "Dihitung sejak" karena angkanya selalu
  terbaru dan totalnya baru mulai dihitung saat fitur ini tayang. Ponsel dua
  kolom.
- Hiasan latar (dipilih dari empat varian bergambar: Ombak Air, Ornamen Budaya,
  Kontur + Cahaya, Grafik Naik; user: "kayaknya yg c aja sih ok"): garis kontur
  `.jt-kontur` 15% berukuran tetap `bg-size-[1200px_auto]`, bukan `cover`
  (kartunya pendek, jadi di ponsel `cover` mengecilkan polanya sampai garisnya
  nyaris hilang), dan dua cahaya radial: kobalt di kiri atas, azure di kanan
  bawah. Lapisnya `-z-10` di dalam kartu `relative isolate overflow-hidden`.
- Data: tabel `kunjungan_harian` (migrasi 0027), SATU BARIS PER HARI WIB
  (pengunjung, tayangan), tanpa IP atau data pribadi. Bukan Google atau Vercel
  Analytics, supaya angkanya ikut ke mana pun situsnya pindah: ganti domain dan
  pindah hosting tidak mengubah apa-apa (efeknya hanya pengunjung pada hari
  pindahan terhitung sekali lagi, karena cookie terikat domain), pindah database
  cukup membawa tabel ini. `catat_kunjungan(p_catat, p_pengunjung_baru)` menambah
  secara atomik lalu mengembalikan ringkasan dalam satu panggilan; tabel dan
  fungsinya dicabut dari anon dan authenticated, hanya service-role lewat rute API.
- Penghitungan: `PencatatKunjungan` di layout publik memanggil POST
  /api/kunjungan setiap halaman publik dibuka, termasuk pindah halaman tanpa
  muat ulang. Strip beranda memakai jawaban permintaan yang sama
  (`catatKunjungan()`: satu permintaan per kedatangan, aman dari Strict Mode).
  Pengunjung = satu peramban per hari lewat cookie `jt_kunjungan` yang hanya
  berisi tanggal WIB. Bot disaring lewat user agent (`apakahBot()`, termasuk
  HeadlessChrome dan Lighthouse; ponsel merek CUBOT sengaja lolos). Halaman
  aplikasi yang wajib login tidak dihitung.
- Hanya MENCATAT di produksi (`NODE_ENV=production` dan bukan Preview Vercel):
  server dev dan Preview memakai database yang sama dengan produksi, jadi di sana
  angkanya hanya dibaca. Build produksi di server sendiri tetap mencatat.
- /api/kunjungan dikecualikan dari matcher proxy (gotcha 63). Bila rute gagal
  (mis. migrasi belum dijalankan: 503), strip disembunyikan; selama menunggu,
  angkanya berupa kerangka setinggi aslinya.
- Migrasi 0027 dijalankan 8 Desember 2026 atas izin user (hanya 0027 yang
  tertunda). Diuji: kunci anon ditolak 42501 untuk fungsi maupun tabelnya; di
  server dev rute menjawab 200 berangka 0 dan strip tampil tanpa galat (dev
  tidak mencatat, jadi angka baru bergerak setelah tayang di produksi).

**Desa dulu, koordinat pelengkap; kata "letak" tidak dipakai lagi** (8 Desember
2026, user: "knp ada letak blm dicatat?", lalu "yg penting tau desanya kaan ...
nnti tinggal koordinat belum ada gitu aja. tapi kalo misal cuma koordinat aja
ya kayak aneh"). Desa dan kecamatan hanya ada di Buku Aset. Dari sebelas
berkas di "PETA DATA Bangunan Irigasi baru", kolom DESA dan KECAMATAN cuma ada
di lapisan bendung; sadap, pelimpah, terjunan, talang, gorong-gorong, dan
lainnya hanya memuat koordinat. Bangunan yang hanya ada di berkas GIS (mis.
Sd,Jrk.02 sampai 04 di D.I. Jarak) karena itu tanpa desa, dan dulu tertulis
"letak belum dicatat" kuning miring: terbaca seolah ada yang lupa mengisi, dan
"letak" rancu dengan titik koordinat.
- Daftar Per Bangunan, dialog salin, panel aset D.I., dan kepala kartu
  bangunan terpilih menulis desa saja (`keteranganDesa()` di aset.ts):
  "Kemloko, Kec. Kranggan" atau "desa belum ada". Yang kosong redup pada
  bangunan dari berkas GIS dan kuning pada bangunan buku, sama seperti
  "nomor aset belum ada". Koordinat tidak ditampilkan di sana.
- Rincian bangunan: baris "Letak" menjadi "Desa", disusul "Koordinat" yang
  kini ada untuk semua bangunan titik, termasuk bangunan buku. Keduanya
  menulis "belum ada" bila kosong; koordinat kosong kuning hanya pada
  bangunan GIS, yang semestinya bertitik.
- Kepala D.I. menulis "desa belum ada". Kolom Lokasi tabel Aset Irigasi
  menulis "desa belum ada" dengan "Lihat di peta" kecil di bawahnya bila
  titiknya ada (dulu tautan peta saja).
- Tautan "lihat di peta" yang sempat ditambahkan di kepala kartu bangunan
  terpilih dibuang lagi hari itu juga: koordinat cukup di rincian.
Desanya tetap tidak ditebak dari koordinat; lihat butir tertunda "Lengkapi
letak".

**Form penilaian: salin per bangunan memilih tujuan, panel Nilai IKSI
tersembunyi, kepala D.I. baru** (8 Desember 2026).
- Tombol "Salin ke {jenis} lain" membuka `DialogSalinNilai`: tujuan dicentang
  sendiri (awalnya tidak ada yang tercentang), saringan Belum diisi / Hasil
  salinan / Sudah diisi, dan lencana "Akan ditimpa" bila isian manual yang
  berbeda akan tertimpa. Rincian di RENCANA-PENILAIAN-PER-BANGUNAN.md
  ("Tujuan salinan dipilih sendiri").
- Panel Nilai IKSI tersembunyi sejak halaman dibuka (user: "biar lebih luas
  kalo menilai"). Penggantinya rel ramping `RelNilai` (xl ke atas) berisi
  nilai, tanda simpan, dan tanda siap diajukan. Garis cahaya mengitari rel
  sekali saat halaman dibuka dan sekali tiap isian tersimpan, bukan menurut
  jam. Versi pertama sempat terlihat "macet" karena berhenti selamanya begitu
  panel pernah dibuka (penanda di localStorage, kini dibuang).
- Kartu identitas D.I. diganti `KepalaDi` (varian C dari lima pilihan
  bergambar): latar biru pucat berombak, pil "Sedang dinilai" atau "Hanya
  dilihat", letak dan tiga luas, serta kotak Kelengkapan berbilah progres.
- Slider nilai tetap bisa digeser walau indikatornya belum diisi (user: "maybe
  dibuat bisa aja walaupun blm milih"); dulu terkunci sampai kategori dipilih
  atau angka diketik. Selama kosong tombolnya abu-abu di ujung kiri, dan
  mengeklik tombol tanpa menggeser tidak mengisi apa-apa. `.slider-nilai`
  diberi `touch-action: pan-y` supaya usapan tegak di ponsel tetap
  menggulir halaman, bukan mengisi indikator yang kebetulan tersentuh.
- Per Bangunan menampilkan sub-bagian seperti baris judul Excel (user: "dari
  romawi iv lngsung ke 1 dan yg ngisi kan gatau itu tu sub nilai bagian
  apaa"). Kelompok Bendung kini terbagi a Mercu sampai h Pagar pengaman,
  Pintu-pintu bendung atas pintu pengambilan dan penguras, Kantong lumpur
  atas a sampai c. `kelompokUntukAset()` mengembalikan `nomor` dan
  `bagian` (daun dipecah menurut induk langsungnya). Tiap judul membawa
  hitungan terisinya, dan judul tepat di atas kartu menempel di bawah kepala
  kartu bangunan (tingginya diukur, `--kepala-bangunan`). Kelompok tanpa
  sub-bagian (sadap, saluran, talang, terjunan) menempelkan judul
  kelompoknya.
- Sub-bagian berwarna (user memilih varian B dari empat gambar: "kasih warna
  lain dong biar ga bingung pas nilai", lalu minta konsisten di tab per D.I.
  juga). Aturannya satu, di `warna-bagian.tsx`: judul yang langsung
  membawahi kartu indikator mendapat lencana nomor berwarna, kartunya garis
  tebal sewarna di tepi kiri (`garis` di KartuIndikator). Warna menurut
  urutan di antara saudara: a nila, b fuchsia, c biru, d ungu, berulang, jadi
  bagian yang sama berwarna sama di kedua tab. Merah, kuning, biru muda, dan
  hijau tidak dipakai karena itu warna kondisi Jelek sampai Baik Sekali.
  Kartu penunjuk "Dinilai per bangunan" ikut berwarna bila kelompoknya
  langsung berisi kartu (2.1 Kapasitas saluran, dst.); kelompok bersub-bagian
  seperti 1.1 Bendung tetap polos. Daun langsung di bawah komponen (II
  Produktivitas Tanam) tanpa warna karena tidak punya judul bagian.

**Rekapitulasi di web: kolom Bangunan Utama sampai Kantor/Perumahan berisi
NILAI komponen Prasarana Fisik; berkas Excel rekap tetap areal terdampak** (7
Desember 2026). Petugas UPT Kranggan mengisi D.I. Jarak lalu bertanya kenapa
keenam kolom itu "masih 0". Di template resmi (IKSI 2026 FINAL.xlsx) keenamnya
memang areal terdampak dalam hektar: catatan "Kolom 4-8: Diisi areal terdampak
...", rumus seperti Kantor = Luas - Bangunan Utama - Saluran - Bangunan
Saluran, dan 229 D.I. ber-Bangunan Utama di atas 13. User memilih: **web
menampilkan nilai komponen** (maks 13%, 10%, 9%, 4%, 4%, 5%, berjumlah Total
Prasarana Fisik 45%), **berkas Excel rekap dan pratinjaunya di menu Ekspor
tetap areal** sesuai template. **Diganti 9 Desember 2026:** areal tidak diisi
lagi, jadi berkas Excel ikut memuat nilai komponen (lihat entri 9 Desember).
- **Tab Areal Terdampak dihapus dari form** (permintaan user berikutnya, hari
  yang sama: "tab areal terdampak itu gausah di form"). Ikut dibuang: state
  dan pengirimannya di autosave, `areal` di skema `simpanPenilaian` (kiriman
  form lama dibuang Zod, tidak gagal), salinan areal di "salin dari periode
  lain", dan pengambilan `areal_terdampak` di `ambilPenilaian()`;
  panel-areal.tsx dihapus. Tabel `areal_terdampak` dan isinya TIDAK
  disentuh, dan masih dibaca ekspor Excel rekap. Karena form dulu menyimpan
  enam angka 0 di setiap autosave, `ambilRekap()` kini memperlakukan baris
  areal yang keenamnya 0 sebagai belum diisi (kosong di Excel), seragam
  dengan penilaian baru yang tidak punya baris areal. Kolom areal di Excel
  dilengkapi langsung di berkasnya bila diperlukan.
- `TabelRekap` dulu punya prop `kolomPrasarana`: "nilai" (bawaan, Rekapitulasi)
  atau "areal" (pratinjau Ekspor, dengan baris kepala "Areal Terdampak (Ha),
  dilengkapi di berkas Excel"). Prop itu ikut dihapus bersama pratinjau
  Ekspor (9 Desember 2026); berkas Excel tetap areal. Kepala kolom skor kini bertanda persen
  ("maks 15%"). Baris Total: nilai dirata-ratakan, areal dijumlahkan.
- Nilai I.1..I.6 disimpan di `skor_komponen` dengan kunci kode
  (`skorKomponenTersimpan()`; null = komponen belum punya isian). Penilaian
  yang tersimpan sebelumnya belum punya kunci itu: `ambilRekap()` menghitung
  nilainya dari isian "I.%" (`hitungPrasaranaLama()`), per 40 penilaian.
  Begitu disimpan ulang, kuncinya ikut tersimpan. Yang sudah disetujui tidak
  pernah disimpan ulang, jadi akan terus lewat jalur hitung ini; ringan
  selama jumlahnya sedikit. Bila kelak banyak, buat skrip pengisi sekali jalan.
- Sebelum tabnya dihapus, kotak isian areal sempat diperbaiki: angka 0 yang
  diketik pertama dulu langsung hilang sehingga "0,5" tersimpan 5, dan koma
  desimal bisa mengosongkan isian (gotcha 61). Pembaca angkanya,
  `bacaAngkaDesimal()` di utils.ts, dipertahankan untuk kotak desimal lain.

**Hasil Penilaian per D.I. + ekspor Form Penilaian** (7 Desember 2026, permintaan user:
setelah UPT mengisi, hasil per D.I. bisa dilihat dengan memilih D.I.-nya, dan
diekspor dalam format Excel draf IKSI 2026 yang langsung terisi, walau belum
selesai dan tanpa menunggu persetujuan; luas yang tidak ada dikosongkan; yang
diekspor HANYA sheet Form Penilaian, tanpa "WAJIB DIBACA" dan "Database").
- Menu "Hasil Penilaian per D.I." (`/hasil`, ikon ClipboardCheck) tepat di bawah
  Penilaian. Semula "Hasil per D.I."; user minta nama lengkap asal tetap satu
  baris. Diukur dengan Inter 14 px medium di Chromium: 149 px, ruang teks menu
  178 px (sidebar 256 px dikurangi padding, ikon, dan jarak), jadi hurufnya
  tidak perlu dikecilkan. Label menu di Shell kini dibungkus `truncate`
  supaya tidak pernah patah dua baris. Halaman: pemilih D.I. berkotak cari (label memuat status dan
  kelengkapan), panah kiri/kanan ikon saja (user: tombol bertulisan
  "Sebelumnya/Berikutnya" diganti "panah aja") yang berpindah di daftar yang
  sedang tersaring, saringan "Status Penilaian" di tempat tombol tadi (Semua
  yang Dinilai, Draft, Diajukan, Perlu Revisi, Disetujui, Belum Dinilai,
  masing-masing berjumlah; yang 0 tidak bisa dipilih), kartu identitas sejajar
  kepala sheet (nama/kode, kecamatan, desa, tiga luas, UPT, triwulan,
  tahun), kartu Nilai IKSI (total, kategori, enam komponen, kelengkapan,
  Unduh Excel, Buka Form Penilaian), lalu satu kartu per komponen berisi
  tabel bergaya Form Penilaian (kolom kondisi yang sesuai nilainya disorot,
  "Belum diisi", "Tidak berlaku" untuk node berbobot 0 pada skenario
  kantong lumpurnya, penanda "Rata-rata per bangunan").
- Bawaan (user menanyakan, usulannya "yg diajukan terakhir"): saringan
  Diajukan, membuka yang paling akhir DIAJUKAN (`diajukan_pada`, ikut
  `KartuPenilaian.diajukanPada`), bukan yang paling akhir diperbarui. Bila
  periode itu belum punya yang diajukan, jatuh ke Semua yang Dinilai dengan
  yang paling akhir diperbarui, dan halaman menyebutnya. `?di=` (KODE D.I.,
  dari tombol form atau tautan) selalu dibuka; statusnya yang tidak cocok
  dengan `?status=` membuat saringan mengikuti D.I. itu. Memilih D.I.
  menulis `status` juga, ganti status membuang `di`, ganti UPT (admin)
  membuang keduanya. Aturannya di `src/lib/saringan-hasil.ts` (diuji).
- Form penilaian punya tombol "Lihat Hasil & Unduh Excel" di panel Nilai
  IKSI; isian yang belum tersimpan autosave dikirim dulu sebelum pindah.
- Sumber angka: `penilaian_nilai` apa adanya (termasuk rata-rata per
  bangunan), sama dengan rekap, disaring `nilaiBerlaku()` (scoring.ts) lalu
  `hitungSkor()`. Tidak menghitung ulang dari `penilaian_aset_nilai`.
- Nilai yang belum lengkap ditandai "Nilai sementara" di halaman, dan di
  berkas lewat baris status di bawah judul (A2:N2, sisipan di luar templat):
  status, "x dari y indikator terisi (nilai sementara)", waktu unduh WIB.
- Ekspor MENGISI templat (`src/lib/ekspor/templat/form-penilaian-master.xlsx`,
  salinan byte-demi-byte file master), tidak menyusun ulang seperti rekap:
  barisnya tetap, sedangkan gayanya penuh kekhasan tangan. Diisi: F3
  "Nama / Kode" (bentuk kolom "Nama (Kode)" sheet Database), F4..F5, I3..I5
  (kosong bila tidak tercatat), K3..K5, N10, sel kuning tiap indikator,
  H413/H414 (jumlah P3A/GP3A), dan keterangan penilai di kolom Keterangan.
  Rumus kolom H dibiarkan hidup, hasil tersimpannya diisi mesin skoring,
  `fullCalcOnLoad` menyuruh Excel menghitung ulang. Dua sel berfungsi AI
  Google Sheets (`__xludf.DUMMYFUNCTION`) dikosongkan. Setelan cetak
  ditambahkan (mendatar, selebar satu halaman, judul kolom 7:8 berulang).
  Nama berkas `PENILAIAN IKSI <nama D.I.> (<kode>) <triwulan> <tahun>.xlsx`
  mengikuti pola penamaan di sheet WAJIB DIBACA.
- Kolom kondisi yang sesuai nilai ikut disorot di berkas Excel, seperti di
  halaman (8 Desember 2026, user: "kalo ekspor yg hasil per di itu ada
  warnanya kayak yg di preview juga"). Deskriptor terpilih berlatar 100,
  bertulisan 800, berbingkai tipis 500 warna kondisinya (rose, amber, sky,
  emerald); tiga deskriptor lain slate 500 (halaman memakai slate 400 dan
  latar 50, di kertas terlalu pucat). Berupa FORMAT BERSYARAT, bukan warna
  tetap: berkasnya hidup, jadi angka sel kuning yang diubah di Excel ikut
  memindahkan sorotannya. Lima aturan untuk 158 indikator (satu per kolom
  I..L, satu peredup berprioritas terendah), rumusnya mis.
  `AND(ISNUMBER($I15),$I15>=60,$I15<80)`, relatif terhadap deskriptor
  teratas (baris 14) sehingga tiap deskriptor membaca sel kuning di
  bawahnya; batasnya dari `INFO_KATEGORI_KONDISI`. Judul I7..L7 beserta
  rentangnya ikut diperiksa. Penampil yang tidak mengenal format bersyarat
  menampilkan templat polos.
- Route `/api/hasil/ekspor?id=<penilaian>`: RLS + pemeriksaan UPT, 404 untuk
  penilaian UPT lain. Templat dibaca dari disk, jadi diikutkan ke fungsi
  Vercel lewat `outputFileTracingIncludes` (gotcha 60).
- Gaya dasar sel tabel rincian di `.tabel-hasil` (globals.css), bukan kelas
  per `<td>`: HTML rincian turun dari ±464 ribu ke ±167 ribu karakter.

**Panel peta layar penuh: tab lebih tinggi, pegangan Sembunyikan di tepi kanan,
panel lebih lebar** (2 Desember 2026, user: tab "Pilih Layer" "kurang lebar ke
atas dan ke bawah", tombol menutup "taruh kanan sini", panel "kurang lebar"
sampai "Lapor Kondisi" patah baris). Berkas: panel-peta.tsx, peta-interaktif.tsx.
- Tab tegak (`TombolBukaPanelTegak`): `min-h-64` (256 px, dulu ±180), ikon
  40 px, huruf 0,95rem.
- Pegangan `TombolSembunyikanPanel` di tengah tepi kanan panel, cerminan tab
  tegak (sama 62 x 256 px: lingkaran chevron kiri lalu "Sembunyikan" tegak).
  Pegangan pertama yang sempit dinilai "kurang panjang ... terlalu sempit" dan
  label "Ringkas" ditolak. Ikut meluncur bersama panel, seperti pegangan panel
  samping Google Maps; tombol "Ringkas" di kepala panel dibuang.
- Hover tab dan pegangan **tidak bergerak** (dulu melebar ke kanan sementara
  chevronnya bergeser; user: "hovernya aneh kayak gerak gerak"): bayangan
  menebal, chevron tab menggelap, lingkaran pegangan jadi kuning emas.
  Diukur: kotak keduanya sama persis sebelum dan saat disorot. Panel dibungkus dua lapis: luar `top-20 bottom-11` (ruang yang
  boleh dipakai, sama dengan max-h lama, tembus klik), dalam `relative flex
  max-h-full` setinggi panel (aside diregangkan flex); pegangan `absolute
  top-1/2 left-[calc(100%-1px)]`. Diukur 1440 x 900: panel 400 x 776, pegangan
  menempel 1 px dan tepat di tengah.
- Panel melayang dan kartu rincian `w-100` (400 px, dulu 352). Di /peta di luar
  layar penuh pada 1024 sampai 1279 px kartu rincian tetap `w-88`, karena
  petanya cuma ±600 px. Kotak cari ikut 25rem supaya tepi kanannya segaris.
- Baris "Lapor Kondisi" + "Salin Tautan": flex, tiap tombol selebar isinya
  lalu sisa ruang dibagi rata (`flex-1 whitespace-nowrap`), dan `flex-wrap`
  untuk ponsel sangat sempit; dulu dua kolom sama lebar. Diukur di 352 dan
  400 px: keduanya satu baris, koordinat ikut muat satu baris.
- Diverifikasi dengan CSS Tailwind yang disusun ulang, karena server dev user
  saat itu menyajikan CSS basi (gotcha 57).

**Pindah ke beranda di server dev dipercepat** (2 Desember 2026, user: "klo
pindah kembali ke beranda ... kyk lama responnya"). Diukur Playwright, klik
"Beranda" di navbar dari /iksi:
- Produksi: 90 sampai 180 ms tanpa permintaan ke server (beranda statis dan
  sudah di-prefetch). HP lambat (CPU 4x): 0,4 sampai 0,6 s sampai alamat
  berganti, tugas terpanjang sampai 0,46 s (render klien beranda yang besar).
- Server dev: 0,9 sampai 1,4 s, 700 sampai 830 ms di antaranya render server,
  terutama `ambilStatistikBeranda` yang di dev berjalan pada setiap kunjungan
  (4.578 ruas saluran diambil 1000 baris per permintaan secara berurutan:
  0,4 sampai 1 s ke Supabase).
- Perbaikan di `src/lib/data/beranda.ts`: halaman pertama sekaligus meminta
  `count: "exact"`, sisa halaman diminta serentak (0,15 sampai 0,5 s), dan
  hasilnya disimpan `unstable_cache` (kegagalan ditangkap di luar cache, jadi
  tidak ikut tersimpan): 10 menit di dev, sejam di produksi. Awalnya 10 menit
  di semua lingkungan, dan `next build` menunjukkan beranda ikut revalidate
  tiap 10 menit, bukan sejam: Next memakai revalidate terpendek di antara data
  sebuah halaman. Setelah dibedakan, keluaran build kembali `○ /  1h`. Sesudahnya di server dev: permintaan RSC
  110 sampai 200 ms, klik sampai beranda tampil 0,45 sampai 0,85 s; sisanya
  ongkos React mode pengembangan. Angka beranda tetap sama (577 D.I., 6 UPT,
  591 km, 4.578 ruas, 5.313 bangunan). Akibat sampingan: di server dev, data
  yang baru diimpor muncul di statistik beranda paling lambat 10 menit kemudian.

**Tombol ke aplikasi jadi kartu peluncur "Buka Aplikasi Penilaian"** (2 Desember
2026, user: tombol biasa berlabel "Mulai Menilai" sulit ditemukan; jalan di
navbar ditolak, "cma desain buttonnya aja"). Letaknya tetap di ujung kartu
bobot dan kategori halaman /iksi (`BobotKategoriIksi` dan `TombolMasukIksi`
di rincian-iksi.tsx):
- Kartu biru tua (gradasi `#24449e` ke `#152c6b`, senada panel halaman Masuk)
  bertekstur `jt-kontur`, dengan medali putih berbingkai kuning PU `#ffcd00`
  berikon papan centang yang menyembul di pojok kanan atas (gaya lencana
  judul bagian). Isinya keterangan kuning "Mulai Menilai di Sini" (ajakan;
  "Khusus UPT Regional dan Administrator" ditolak user: "gausah pakai kata
  khusus UPT dll"), judul putih "Aplikasi Penilaian IKSI", lalu tombol.
- Tombol kuning PU bertulisan biru tua (kontras 7 : 1), kotak biru tua
  bertanda PU bergaris emas di kiri, chevron di kanan. Tandanya garis tepi
  bidang BIRU "kaki tiga" logo PU (bidang di antara P, U, dan setengah
  lingkaran kuning: satu kaki ke atas, dua ke kiri dan kanan bawah). Riwayat
  ikonnya: ikon dasbor Lucide; tanda PU berisi kuning penuh (user: "ganti
  logo PU ... ttp warnanya emas") dinilai "jelek"; garis tepi bentuk kuning
  (P, U, setengah lingkaran) juga salah tangkap: yang dimaksud "tanpa kuning,
  jadi hanya yg kayak kaki 3 itu aja, cuman kasih outline". Versi raster
  dengan garis 1,75 px di sisi DALAM bentuk lalu dinilai "nabrak nabrak":
  di kaki yang sempit garis kiri dan kanannya bertemu. Kini SVG vektor
  `public/img/jagateman/ikon/tanda-pu-garis.svg` (`npm run ikon:pu`, 0,8 KB):
  bidang biru = kebalikan bagian kuning logo-pupr.png tanpa bingkai (yang
  tebalnya beda per sisi), tepinya ditelusuri marching squares (presisi di
  bawah piksel, bantalan 1 px menutup ujung kaki), disederhanakan RDP, lalu
  digambar dengan garis di TENGAH tepi, 1,5 px bila tampil 26 px
  (`size-6.5`). Dipakai sebagai CSS mask, diwarnai `#ffcd00`. Pita terang `jt-kilap` (globals.css)
  menyapunya tiap 3,5 detik (sapuan 1,5 detik lalu jeda 2 detik; dulu jeda
  3,5 detik, user: jeda munculnya "kurang cepet dikit", bukan sapuannya)
  supaya mata tertuju ke sana; mati bila gerakan
  dikurangi atau "Hentikan animasi", dan saat mati pitanya diam di luar
  tombol (keyframes memakai properti `translate`, sama dengan utilitas
  translate Tailwind v4, bukan `transform`).
- Ponsel: kotak ikon disembunyikan dan label ditengahkan, jadi label tetap
  satu baris sampai 360 px; tinggi tombol tetap 60 px (label `min-h-10`).
  Wadah kartu memakai `pt-10` (padding) supaya medali tidak menabrak kisi
  kategori saat `lg:mt-auto` bernilai 0. Diukur 360 sampai 1440 px: label
  satu baris, teks keterangan tidak menyentuh medali (terdekat 19 px di 1024).
- Entri kotak cari situs ikut berjudul "Buka Aplikasi Penilaian IKSI"; "mulai
  menilai" tetap jadi kata kunci tersembunyi.

**Ilustrasi Penilaian IKSI berganti tokoh** (2 Desember 2026, permintaan user:
pakai gambar "yang ada nama sdy-nya"). Sorotan IKSI di beranda dan pengantar
halaman /iksi kini memakai `public/img/jagateman/ilustrasi/penilaian-iksi.webp`
(1252 x 1002 px, `ILUSTRASI_IKSI` di rincian-iksi.tsx), dibuat
`npm run ilustrasi:iksi` (`scripts/ilustrasi-iksi.mjs`) dari
`icon_login_iksi_sdy.png` di folder induk: dua tokoh berompi IKSI, yang
laki-laki berpapan nama "SUDIYONO, S.T.", dan papan "IKSI".
- Latar putih sumber dibuang dengan `scripts/buang-latar-putih.mjs` (modul
  bersama, juga dipakai `gambar-masuk.mjs`), lalu tokoh ditaruh di atas latar
  gumpalan bawaan gambar bergaya ilustrasi lama: krem `#fff0c2` di belakang
  tokoh, biru muda `#d9e8ff` di belakang papan, titik dan kilau. Gumpalan krem
  itulah yang membuat celana dan topi biru tua tokoh terbaca di kartu hijau
  tua beranda. Letak gumpalan dihitung dari kotak tokoh (pecahan lebar/tinggi).
- DasborMini pindah dari kiri bawah ke **kanan bawah** ilustrasi, di bawah
  papan, dan diperkecil (scale 0,5 pada 1024 sampai 1279 px, 0,62 mulai xl):
  di kiri bawah ia menutupi tokoh laki-laki, dan lebih besar dari itu ia
  menutupi kaki tokoh perempuan. Ponsel: tetap di bawah ilustrasi, hanya
  menumpang di tepi bawah gumpalan (-mt-4), di bawah sepatu tokoh.
- `penilaian-iksi.svg` lama tidak dipakai lagi, berkasnya dibiarkan.

**Tanpa nama "SIKSI" di tampilan** (2 Desember 2026, user: "untuk iksi itu
tidak ada nama sistem SIKSI"; huruf S-nya berarti "Sistem", dobel dengan S di
IKSI). Namanya Penilaian Indeks Kinerja Sistem Irigasi, disingkat Penilaian
IKSI, sama dengan judul tab peramban yang sudah lama dipakai. Diganti: judul
halaman Masuk dan sidebar ("Penilaian IKSI" + "Indeks Kinerja Sistem
Irigasi"), kepala versi ponsel, dialog "Keluar dari Penilaian IKSI?" (uji
`e2e/toast-konfirmasi.spec.ts` ikut), toast "Selamat datang kembali di
Penilaian IKSI.", dan pembuat (creator) berkas Excel rekap serta Data Aset
Draf. Kunci internal (`siksi-tema`, `siksi-sidebar`, `siksi-tampilan`,
`siksi-antrean`, `siksi:pemberitahuan`) sengaja tetap supaya setelan pengguna
tidak ter-reset; sebutan "nomor berformat SIKSI" di komentar kode juga tetap
karena tidak tampil.

**Halaman Masuk didesain ulang** (2 Desember 2026, rujukan user: halaman masuk
SITABA Kementerian PU; "biar bagus dan sempurna"). Berkas: `src/app/masuk/`
(`page.tsx`, `panel-merek.tsx`, `form-masuk.tsx`), gambar dari
`npm run gambar:masuk` (`scripts/gambar-masuk.mjs`).
- Kiri (layar lebar): panel biru tua (`#1e3a8a`) yang tepi kanannya melengkung,
  dengan pita pucat di luar lengkung seperti rujukan dan tekstur `jt-kontur`
  samar. Lengkungnya tepi elips 136% x 160% panel (`rounded-[50%]`), jadi
  mundur sekitar 15% lebar panel di tepi atas dan bawah. Ponsel dan tablet:
  pita di atas form yang tepi bawahnya melengkung.
- Ilustrasi: dua tokoh berompi IKSI buatan user (`icon_login_iksi.png` di
  folder induk, RGB berlatar putih). Latarnya dibuang dengan isi banjir dari
  tepi gambar, plus pita peralihan 2 px yang alfanya dihitung dari keputihan
  (tanpa pinggiran putih di atas biru). Celana dan topi tokoh biru tua seperti
  panelnya, jadi tokoh berdiri di depan cakram terang dengan dua cincin riak.
- Kanan: lambang Kabupaten + logo PU + "Dinas PUPR / Kabupaten Temanggung",
  judul "Penilaian IKSI" dengan kepanjangan "Indeks Kinerja Sistem Irigasi"
  (bukan "SIKSI", lihat entri di atas), sambutan satu baris, form, tombol
  "Masuk" biru tua, lalu tautan "Kembali ke Beranda" di posisi tombol kedua
  rujukan ("Masuk dengan akun Kepegawaian" tidak punya padanan).
- Garis kontur rujukan diganti **Tugu Jam Temanggung bergaris** (permintaan
  user): `tugu-garis.webp` dari `tugu_tmg_tanpabg_icon.png`, hanya garis
  merahnya (isi krem transparan), putih beralfa, dipakai sebagai CSS mask
  (`brand-900` 8% di tema terang, putih 5% di gelap), 86% tinggi layar di
  kanan bawah. Sengaja terpotong tepi kanan supaya tidak di belakang form
  (user: "agak kekanan lagi ... biar ga mengganggu form", separuh pun boleh):
  digeser `translate-x` 34% dari lebarnya sendiri (batang dan jam utuh) di
  layar 1280 px ke atas dan tablet, 50% di 1024 sampai 1279 px, 56% di ponsel.
  Diukur 390 sampai 1920 px: tepi kiri jam tugu selalu di kanan form.
- Kredit "Sudiyono, S.T." (sudah ada sejak desain lama): pojok kiri bawah panel
  biru dengan garis emas pendek seperti tanda tangan; di ponsel dan tablet di
  kaki halaman, di atas hak cipta.
- Muat tanpa menggulir di 1280 x 720, 1024 x 768, 1440 x 900, dan 1920 x 1080
  (diukur Playwright). Kelas `latar-mesh` dan variabel `--mesh-*` di
  globals.css dihapus karena hanya dipakai halaman Masuk lama; foto
  `public/img/ilustrasi-masuk.png` kini tidak dipakai di mana pun.
- Yang dijaga uji e2e tetap: `#username`, `#sandi`, label persis "Username",
  satu-satunya tombol bernama persis "Masuk" (jalan ke beranda sengaja tautan),
  galat di `form [role="alert"]`.

**"Legenda" peta jadi "Keterangan"** (2 Desember 2026, user: "jangan legenda
deh", minta istilah yang sering dipakai di web). Berlaku untuk judul kartu di
samping peta (beranda dan /peta), tab "Lapisan | Keterangan" di panel layar
penuh dan lembar bawah ponsel, serta aria-label panelnya. Sengaja satu kata:
tiap tab panel melayang (`w-88`) cuma sekitar 154 px. Nama di kode (komponen
`Legenda`, nilai tab `legenda`, `KELOMPOK_LEGENDA`) tidak diubah.

**Kartu Kenali Bangunan: jumlah dan "Lihat di Peta" muncul saat disorot**
(2 Desember 2026, user: "lihat di peta sama jumlah bangunan itu mungkin muncul
kalo di hover aja"). Hanya di perangkat ber-hover (`[@media(hover:hover)]`);
di layar sentuh keduanya tetap tampil. Disembunyikan dengan opacity, jadi
ruangnya tetap dipesan dan kartu tidak melonjak; muncul juga saat tautannya
difokus keyboard (`group-focus-within`). Tautannya sengaja tanpa translate:
`::after` yang dibentangkan ke seluruh kartu ikut menyusut ke teks karena
translate menjadikan tautan containing block.

**Optimasi kecepatan situs publik** (1 Desember 2026, user: "biar semua
terasa cepat, maps tidak ngelag walaupun semua layer dicentang"; aplikasi
penilaian IKSI yang ber-login tidak disentuh). Diukur dengan Playwright, HP
kelas menengah = CPU diperlambat 4x, GPU sungguhan (`--use-angle=d3d11`,
tanpa itu Chromium headless memakai SwiftShader dan angka gambar peta tidak
realistis):

| Ukuran | Sebelum | Sesudah |
|---|---|---|
| /peta HP: macet saat memuat (jumlah tugas panjang) | 2,8-3,0 s | 1,35-1,4 s |
| /peta HP: beku terlama | 1,1-1,2 s | 0,19-0,34 s |
| /peta HP: sendatan >50 ms saat geser/zoom | 3-4 (s/d 117 ms) | 0 |
| Beranda HP digulir sampai peta: macet / beku terlama | 4,1-4,4 s / 1,5 s | 1,6-2,0 s / 0,3-0,5 s |
| /peta sampai bita pertama (produksi) | 0,4-1,4 s (render server) | statis dari CDN (halaman statis lain ±0,13 s) |

- **Peta dari ubin vektor, bukan GeoJSON.** Biang beku terbesar: MapLibre 5
  menyalin GeoJSON yang dimuat lewat `setData(objek)` dengan fungsi
  serialisasinya sendiri di utas utama (±1,7 s di HP untuk 6,6 MB data), dan
  data GeoJSON berbasis URL pun tetap DIKIRIM BALIK worker ke utas utama
  (`geojson_worker_source.ts` loadData: `result.data = params.data`). Kini
  `npm run peta:impor` membuat ubin MVT zoom 8-14 (`public/data/peta/ubin/`,
  367 berkas, 157 di antaranya 0 byte supaya tidak ada 404) dengan pustaka
  yang sama yang dipakai MapLibre di dalam (`@maplibre/geojson-vt` +
  `@maplibre/vt-pbf`, devDependency), satu sumber `vector` berlapis
  `daerah-irigasi`, `jaringan`, `bangunan`. Properti di ubin hanya l, f, n
  (nama hanya di zoom labelnya); nomor fitur `i` = id fitur ubin, dibaca
  lewat `feature.id`. Zoom 8-13 toleransi penyederhanaan bawaan MapLibre,
  zoom 14 nyaris utuh (lewat 14 diperbesar). Dicek: tampilan lama dan baru
  identik di empat tingkat zoom, 23 kartu rincian (11 jenis) identik.
- **Rincian terpisah** (`rincian-bangunan/jaringan/daerah-irigasi.json`):
  properti lengkap tanpa geometri + `t` titik wakil, `k` kotak batas, `pj`
  panjang garis (dihitung saat impor, tidak dibulatkan supaya kartu sama
  persis). Di /peta dimuat saat browser senggang setelah ubin tampil; di
  beranda baru saat kartu peta disentuh atau kotak carinya dipakai. Bahan
  cari (±200 ms CPU di HP) baru dibuat saat kotak cari peta difokus/diisi.
- **Sorotan fitur terpilih** pakai sumber ubin kedua (`irigasi-pilihan`,
  ubin yang sama dari cache) dengan saringan `["==", ["id"], i]`; lapisan
  sorotan disembunyikan saat tidak ada pilihan jadi ubinnya tidak dimuat.
  Mengganti saringan memaksa MapLibre mengolah ulang semua ubin sumbernya,
  makanya bukan di sumber data utama.
- Kursor tangan: `queryRenderedFeatures` paling sekali per bingkai dan tidak
  selama peta bergerak (dulu tiap mousemove, termasuk sepanjang seretan).
  `validateStyle: false`. Gedung 3D (fill-extrusion) Liberty dibuang, gedung
  datar dipakai di semua zoom dan diwarnai mirip atap 3D (peta tidak bisa
  dimiringkan, jadi dari atas tampak sama).
- **/peta statis**: ?lapisan=, ?pilih=, ?cari= dibaca di browser
  (`PetaDariAlamat`, dibungkus Suspense, HTML awal berisi `KerangkaPeta`
  seukuran peta, CLS 0). `PetaInteraktif` mengikuti perubahan ?lapisan=/?pilih=
  dari luar (menu navbar saat sudah di /peta) tetapi mengabaikan alamat yang
  ditulisnya sendiri lewat replaceState.
- **Proxy melewatkan halaman publik** (`/`, /peta, /galeri, /iksi, termasuk
  muatan RSC `.rsc`/`.segments`): proxy Next 16 berjalan di runtime Node, jadi
  di Vercel tiap kunjungan memanggil fungsi server dulu. Diuji terhadap regex
  hasil kompilasi (`.next/server/functions-config-manifest.json`): 25 alamat,
  halaman aplikasi IKSI tetap lewat proxy.
- Panel Aksesibilitas (±700 baris) dimuat saat pertama dibuka (next/dynamic,
  diunduh lebih awal saat tombolnya disorot/difokus).
- Bonus perbaikan: kotak cari navbar tidak pernah menemukan kode aset (label
  "Kode Aset" vs "Kode aset" di `entriPeta`).

**Tampilan ponsel dirapikan** (1 Desember 2026, user: kartu di ponsel "gede
trus panjang", minta "kiri kanan ... kayak web modern", tapi desktop jangan
berubah). Semua perubahan hanya di bawah `sm` (640 px): kelas dasar untuk
ponsel, lalu `sm:` mengembalikan nilai lama. Dicek dengan skrip pembanding
produksi vs lokal di 640/768/1024/1440 px (/, /galeri, /iksi): 0 beda posisi,
ukuran, huruf, dan warna; beda piksel hanya ikon hamburger tablet dan tombol
Aksesibilitas melayang (posisinya memang tidak tentu antarpotret).

- Kenali Bangunan, Dalam Angka, langkah alur /iksi, daftar layanan Tentang:
  kisi dua kolom berukuran ringkas (ilustrasi bangunan 4 : 3 selebar kartu,
  nama lalu jumlah bertumpuk, fungsi tetap utuh berhuruf 0,8rem).
- Kartu dokumen Informasi Publik: mendatar (logo kiri, teks rata kiri),
  kira-kira separuh tinggi kartu tegak. Dua kolom tidak dipilih karena
  deskripsi O & P panjang dan tombolnya akan patah baris.
- /galeri: kisi dua kolom dengan `KartuAlbum ringkasPonsel` (4 : 5, kategori
  jadi tulisan kuning di atas judul karena kapsulnya tidak muat sebaris
  dengan jumlah foto). Halaman turun dari ±9.300 ke ±4.600 px.
- Baris saring /galeri (keluhan "filternya agak kepotong"): tetap bergeser
  mendatar, tetapi tepinya memudar (mask-image) sesuai arah yang masih bisa
  digeser, ada panah bulat kiri/kanan, dan tombol yang dipilih digeser ke
  tengah.
- Kartu melayang "Dinas PUPR" di Tentang ke tengah tepi bawah kartu logo
  (di kanan nyaris menempel tepi layar). Footer: Jelajahi dan Informasi
  Publik berdampingan.
- **Menu ponsel**: tombol hamburger kini satu tombol buka/tutup yang garisnya
  berubah jadi silang (`IkonMenu`: meluncur ke tengah lalu berputar dengan
  pegas; menutup urutannya dibalik). Laci (`LaciMenu`) terbuka di BAWAH
  navbar (navbar jadi putih), seperti tirai (clip-path) dengan baris yang
  muncul bergiliran, dan ikut beranimasi saat menutup karena tetap
  terpasang (`inert` + `invisible` saat tertutup) setelah tombol menu
  pertama kali disentuh, disorot, atau difokus; sebelum itu laci tidak ada di
  DOM sama sekali (hemat hidrasi, apalagi di desktop). Bukan dialog modal lagi;
  saudara navbar lainnya dibekukan `inert` selama laci terbuka. Akordeon
  bertinggi beranimasi (grid-rows 0fr ke 1fr); sepuluh jenis bangunan jadi
  ubin dua kolom. Laci menutup sendiri saat layar melebar sampai lg.

**Judul bagian, pita MATUR, dan peta bergaya baru** (30 November 2026, tiga
rujukan user: portal Pemda DIY jogjaprov.go.id dan halaman Peta Wilayah
Sungai situs BWS Sumatera VI; plus "warna yang menarik dan sesuai UI UX web
modern"):

- **Judul bagian ala "Pengumuman Terbaru" Pemda DIY** (`JudulBagian`, dipakai
  semua bagian beranda, /iksi, dan sorotan IKSI yang dulu berlabel sendiri):
  lencana kapsul bertint berisi ikon tugu Temanggung + label kapital, judul,
  garis hias (dua garis memudar ke luar + titik bercincin di tengah; di judul
  rata kiri garis kirinya pendek dan tegas), lalu deskripsi. Ikon tugu
  buatan user (`tugu_tmg_tanpabg_icon.png`, 30 November 2026; versi
  `..._denganbg_...` berlingkaran pink tidak dipakai). PNG sumbernya sudah
  transparan: pendar merah yang tampak di pratinjau hanya sisa warna di
  piksel beralfa 0. `npm run ikon:tugu` memotongnya rapat dan mewarnai ulang
  per bagian (`BAGIAN` di skrip, proporsi tinggi tugu) meniru foto Tugu Jam
  Temanggung yang ditunjukkan user, dalam paduan biru dan kuning: mahkota
  kuning emas, badan putih bergaris biru tua, jam emas, pelataran alas beraksen
  emas, cincin kotak-kotak biru tua dan putih (`tugu.webp`). **Lencana
  akhir: "medali menyembul"** (pilihan D dari empat contoh yang digambar,
  user: "bagus bgt"): kapsul kuning bergradasi setinggi 32 px bertulisan biru
  malam, medali putih 46 px berbingkai `jt-emas` dan bercincin pemisah putih
  yang menyembul 12 px di atas dan bawah kapsul (`my-3` memesan ruangnya),
  senada dengan tokoh MATUR yang keluar dari kartu. Kapsulnya sama di latar
  gelap (penanda bagian seragam), hanya cincin pemisahnya tembus pandang. Di
  judul rata kiri kapsul digeser 9 px supaya tepi medali lurus dengan judul.
  Garis hias `jt-emas` #f5ac00 dengan titik biru malam (latar gelap: #ffd27a).
  Yang DITOLAK user hari itu: lencana biru kobalt polos ("kesannya kayak biru
  semua", lencana harus langsung terlihat sebagai penanda bagian), merah
  seperti rujukan Pemda DIY ("tiba-tiba merah, ga sesuai color palet"), dan
  kapsul kuning polos ("terlalu simple"). Pilihan lain yang sempat digambar:
  medali di dalam kapsul, dan tutup biru berpotongan miring + badan kuning.
- **Pita MATUR ala spanduk "SiBakul Jogja"**: kartu bergradasi terang (teks
  gelap di kiri) ke biru kobalt berkontur (kanan), tokoh penari "Layanan"
  buatan user (`npm run ilustrasi:matur`: label pitanya dibuang dengan
  memotong tepat di garis atas pita, jadi kakinya terpotong lurus; bayangan
  abu-abu ikut dibuang) duduk tepat di tepi bawah kartu dan menjulang
  ±70 px melewati garis atasnya, menyodorkan tangan ke ponsel obrolan MATUR
  hiasan (em-based, kerangka tanpa kata seperti dasbor mini IKSI). Wadah
  ilustrasinya `overflow-hidden` dengan tepi atas 6rem di atas kartu dan tepi
  bawah = tepi bawah kartu; latar kartu di lapis sendiri yang terpotong sudut,
  jadi kartunya sendiri tidak memotong. lg: tokoh saja; xl: tokoh + ponsel;
  di bawah lg ilustrasinya jadi baris bawah kartu (tokoh dan ponsel muncul dari
  tepi bawah). Tombol "Chat MATUR" hijau WhatsApp.
- **Peta beranda disederhanakan** (user: tombol "buka peta", "bendung",
  "sebaran", dll. "terlalu banyak"): gambar SVG sebaran (`/sebaran.svg`,
  `svg-sebaran.ts`, `ambilTitikSebaran`) beserta daftar kelompok dan sepuluh
  tombol jenis DIHAPUS. Gantinya `PetaInteraktif varian="beranda"`: peta
  sungguhan bergaya halaman BWS (kotak cari, Peta | Satelit), kartu Lapisan
  berisi tiga kelompok saja (bangunan, saluran dan jembatan, batas D.I.) dan
  Legenda, satu tombol "Buka peta lengkap" di kanan atas peta (posisi "Lihat
  Semua" Pemda DIY). Tombolnya `TautanLihatSemua`, bentuknya sama dengan
  "Lihat semua" di Galeri (tautan teks polos dinilai user "terlalu simple"):
  tulisan biru malam, lingkaran panah kuning emas, disorot terisi biru malam. Peta dibuat saat kartunya < 600 px dari layar
  (IntersectionObserver), jadi MapLibre dan GeoJSON tidak memberati
  pembukaan beranda; gestur kooperatif (Ctrl + gulir untuk zoom, dua jari di
  ponsel) supaya pengunjung yang menggulir tidak terjebak di peta. Klik fitur
  = kartu singkat dengan tautan `/peta?pilih=<i>`; alamat beranda tidak
  diubah. Di layar lebar tinggi kartu peta mengikuti kolom Lapisan + Legenda
  (sel grid meregang, kartu `flex-1`, minimal 34rem), jadi tepi atas dan
  bawahnya rata (user minta "disejajarin"; dulu peta 38rem tetap dan kolom
  kanan lebih panjang). Halaman /peta ikut berganti tata letak, lihat "Peta
  interaktif".
- Aksen kartu panel peta (bilah kecil di judul LAPISAN/LEGENDA) memakai
  kuning logo PUPR `#ffcd00`, bukan `jt-padi` yang pernah dinilai user oranye.
- **Huruf kapital di awal kata untuk judul, label, nama, dan tombol** di
  seluruh situs publik (user: "pakai huruf besar aja semua di awal kata
  kecuali kayak singkatan dan kata sambung, pokoknya sesuai penulisan yang
  benar"; contoh keluhannya "Saluran irigasi"). Aturannya seperti judul
  menurut PUEBI: kata tugas di tengah tetap kecil (di, ke, dari, dan, yang,
  untuk, per, dalam, sampai, seputar, bersama, agar, ...), singkatan dan kode
  apa adanya (IKSI, UPT, D.I., e-PAKSI), kata ulang kapital di kedua bagian
  (Gorong-Gorong, Gotong-Royong). Deskripsi, kalimat, pesan status ("Memuat
  data peta"), dan satuan sesudah angka ("585 bangunan") tetap huruf kecil.
  Teks tetap ditulis langsung begitu di kode (nama bangunan di bangunan.ts,
  menu di tautan.ts, judul album di galeri.ts, label Aksesibilitas, dst.);
  teks dari data yang tidak bisa diubah di sumbernya (label rincian dan
  subjenis dari berkas GIS, label komponen katalog IKSI yang kapital semua)
  dirapikan saat tampil lewat `judulKata()` di `src/lib/publik/huruf.ts`.
  Pemeriksa otomatis yang dipakai (30 November 2026): skrip Playwright yang
  menandai teks tebal/judul/tombol pendek berkata awal huruf kecil di /,
  /peta, /galeri, /iksi; hasil akhirnya hanya "Memuat data peta" (sengaja).
- **Nama "Peta Interaktif" konsisten**: halaman /peta berjudul "Peta
  Interaktif" (jejak Beranda › Peta Irigasi › Peta Interaktif), item menu
  navbar dan footer juga "Peta Interaktif" (dulu "Peta irigasi lengkap", user:
  tidak konsisten dengan bagian beranda yang pengunjung kenal sebagai peta
  interaktif). Kelompok menunya jadi "Peta Utama"; menu atas tetap "Peta
  Irigasi". Tombol beranda "Buka Peta Interaktif Lengkap" ("Lengkap"
  ditambahkan 2 Desember 2026 atas permintaan user), kartu singkat peta
  beranda "Lihat Rincian di Peta Interaktif". Di kotak cari situs, entri bagian
  beranda (/#peta) kini "Peta di Beranda" supaya tidak kembar.
- **Jarak antarbagian beranda dirapatkan** (user: "terlalu lebar sih
  semuanya ... agak disempitin dikit tapi tetap ideal"): jarak atas tiap
  bagian `pt-16 sm:pt-20 lg:pt-24` (64/80/96 px; dulu 96/112 px ditambah 12 px
  margin atas lencana). Lencana tidak lagi punya margin atas; medalinya
  menumpang 12 px ke jarak itu. Pengecualian: Informasi publik +16 px (kartu
  melayang bagian Tentang menjorok 32 px), pita MATUR `lg:pt-36` (kepala tokoh
  menjulang ±70 px), pita Galeri `mt-16 sm:mt-20 lg:mt-24` dengan isi
  `py-12 sm:py-14 lg:py-16`. Kenali bangunan di bawah hero: kapsul lencana
  32/44/48 px di atas dasar hero (lapis putih ombak padat mulai 58/73/87 px),
  jadi puncak medali tetap 14 sampai 27 px di bawah lembah ombak terdalam.
  Jarak judul ke isi juga turun 8 px (kartu bangunan dan angka `mt-12`,
  dokumen `mt-10`). Diukur 30 November 2026: 96 px (1440) dan 64 px (390)
  antara bagian.
- **Tombol dan kartu putih tidak berubah warna latar saat disorot** (user:
  putih yang jadi hijau muda "kayak aneh, mending gausah pakai warna"): cukup
  terangkat, bayangan menebal, atau bingkai menyala. Diterapkan di tombol
  "Lihat Penilaian IKSI", "Salin tautan" kartu rincian peta, dan kartu
  panel menu navbar (dulu `hover:bg-jt-salju`; bingkai kobalt yang diminta
  user tetap).

**Beranda publik jagaTeman di akar situs `/`** (17 November 2026). Proyek ini
menjadi website SDA Temanggung (jagaTeman) dengan IKSI sebagai salah satu
bagiannya. Beranda ada di grup rute `(publik)`; **dashboard IKSI pindah dari
`/` ke `/dasbor`** (`RUTE_DASBOR` di `src/lib/nav.ts`, dipakai proxy, aksi
masuk, `ambilSesiAdmin`, pemberitahuan, dan situs publik). Setelah masuk,
pengguna mendarat di `/dasbor`. Alamat lama `/beranda` dialihkan permanen (308)
lewat `redirects()` di `next.config.ts`. Proxy mencocokkan `/` PERSIS, bukan
awalan: pencocokan awalan akan membuka seluruh aplikasi IKSI tanpa login.

Urutan beranda (sejak 29 November 2026): hero, **Kenali bangunan (sepuluh
jenis, tepat di bawah hero)**, Peta interaktif (dulu Peta sebaran), Statistik, **sorotan Penilaian
IKSI** (kartu hijau tua, rinciannya di halaman /iksi), Galeri kegiatan (pita
biru selebar layar), Tentang, Informasi publik, ajakan MATUR. Ombak kaki hero
berakhir putih (`OMBAK_HERO`), warna latar Kenali bangunan; section itu
ditarik naik ke bagian putih ombak (`diBawahHero`: `-mt-6 pt-4`, plus
`relative` supaya judulnya digambar di atas hero). Lihat "Penilaian IKSI
pindah ke halaman /iksi" di bawah.

Sebelumnya (17 sampai 28 November 2026): Penilaian IKSI langsung di bawah
hero, lalu Akses cepat, Statistik, Peta sebaran, Kenali bangunan. Ombak hero
dulu berakhir di hijau sangat muda (`WARNA_ATAS_IKSI` = `#e8f6ef`, titik awal
gradasi section IKSI) supaya hijaunya mulai tepat di bawah garis ombak.

Latar pita IKSI, versi keempat (17 November 2026, kini di halaman /iksi):
hijau daun (`#22b573`) yang **menebal dari atas ke bawah** (`GRADASI_IKSI`
di src/components/publik/iksi/rincian-iksi.tsx).
Tepi atasnya putih (menyambung lapis putih ombak hero), tipis sekali di
belakang judul, makin pekat ke bawah, lalu **berakhir tegas**: garis lurus,
tanpa ombak dan tanpa memudar, meniru section Layanan di situs DSDA yang
ditunjukkan user. Kartu Akses cepat tidak lagi menumpang ke section IKSI;
kartunya berdiri di latar putih dengan jarak atas sendiri (`pt-16`,
`lg:pt-20`). Hijaunya tipis hanya di sekitar judul, sudah hijau sedang di
deretan kartu langkah, dan pekat mulai kartu bobot (user: bagian tipisnya
jangan terlalu jauh ke bawah). Titik henti bagian atas memakai **rem**, bukan
persen: tinggi judul sekitar 16 sampai 18rem di semua ukuran layar, padahal
tinggi section di HP hampir dua kali lipat desktop; rem juga ikut membesar
saat ukuran teks dinaikkan lewat menu Aksesibilitas. Deskripsi judul di
section ini memakai `text-jt-tinta/80` (prop baru `kelasDeskripsi` di
JudulBagian), bukan `jt-kabut`: di latar yang mulai hijau abu-abu itu turun
ke 4,1 sampai 4,3 : 1 (3,2 : 1 di HP dengan teks 140%), sedangkan tinta 80%
diukur 7,4 sampai 7,6 : 1 (terendah 6,2 : 1).
Riwayat: biru penuh ("biru semua, gaenak"); biru, toska, hijau, putih
(bagian judul masih biru penuh, "aneh"); putih, hijau, putih (user minta
hijaunya mulai dari atas, tipis lalu tebal, dan kakinya tegas); hijau
menebal dengan bagian tipis sampai sepertiga section (kurang naik ke atas).

**Versi kelima (29 November 2026, halaman /iksi): kedua tepi memudar,
hijau paling pekat di tengah.** Di /iksi pita itu tidak lagi menyambung
ombak hero, jadi tepi atas yang lurus dan kaki hijau tua yang langsung
bertemu putih (sebelum ombak footer) terasa "tiba-tiba pisah" bagi user.
Seluruh latar pita (gradasi, semburat, kontur) kini satu lapis bertopeng
`TOPENG_PITA_IKSI`: pudar masuk 12rem di atas dan pudar keluar 12rem di
bawah, lengkung smoothstep sembilan titik henti supaya ujung pudaran tidak
tampak sebagai garis. `GRADASI_IKSI` kini menebal ke tengah (`#22b573` di
60%, di belakang kartu bobot) lalu kembali muda di kaki (`#dff3e9`), jadi
pudaran bawah sehalus pudaran atas. Dua percobaan yang DITOLAK user hari
itu: (1) kaki hijau tua dipudarkan 18rem ke putih ("aneh yg bawah"), (2)
pita disambung ke footer lewat `-mb-32 sm:-mb-40` sehingga ombak footer
menumpang di atas hijau ("aneh kalo bawahnya nempel footer"). Aturan "kaki
tegas" di atas berlaku untuk versi beranda dulu, bukan /iksi.

Hari yang sama: kartu biru "Aplikasi Penilaian IKSI" di samping pengantar
/iksi dihapus (tombolnya kembar dengan tombol di kartu bobot) dan tempatnya
diisi ilustrasi penilaian dari sorotan beranda (`ILUSTRASI_IKSI`, kini
diekspor dari rincian-iksi.tsx untuk kedua tempat). Judul dan keterangan
kartu itu pindah menjadi ajakan (CTA) di atas tombol "Mulai menilai" di
kolom kategori kartu bobot, dipisah garis tipis.

| Berkas | Isi |
|---|---|
| `src/app/(publik)/layout.tsx` | Kerangka publik: Plus Jakarta Sans, navbar, footer, tombol mengambang. Selalu terang |
| `src/app/(publik)/page.tsx` | Beranda: isi slide hero dan susunan bagian; `revalidate = 3600` |
| `src/components/publik/beranda/judul-bagian.tsx` | `JudulBagian` (lencana bermedali tugu, judul, garis hias bertitik, deskripsi) dan `LencanaBagian` |
| `src/components/publik/beranda/peta-beranda.tsx` | Bagian peta beranda: judul, tombol "Buka Peta Interaktif Lengkap", `PetaInteraktif varian="beranda"` |
| `src/components/publik/beranda/tautan-lihat-semua.tsx` | `TautanLihatSemua`: kapsul bergaris tepi + chevron berlingkar ("Lihat semua" Galeri, varian `gelap`; "Buka Peta Interaktif Lengkap", varian terang biru malam + lingkaran emas) |
| `src/components/publik/beranda/ajakan-matur.tsx` | Pita ajakan MATUR: kartu bergradasi, tokoh penari menjulang di atas kartu, ponsel obrolan hiasan |
| `scripts/ikon-tugu.mjs` | `npm run ikon:tugu`: ikon tugu medali lencana (diwarnai seperti Tugu Jam Temanggung, paduan biru-kuning) dari `tugu_tmg_tanpabg_icon.png` buatan user |
| `scripts/tokoh-matur.mjs` | `npm run ilustrasi:matur`: tokoh "Layanan" tanpa label untuk pita MATUR dari `iconmenu_layanan.png` |
| `src/app/(app)/dasbor/page.tsx` | Dashboard aplikasi IKSI (dulu `src/app/(app)/page.tsx`) |
| `src/lib/data/beranda.ts` | Angka ringkasan dan koordinat titik, lewat klien service-role |
| `src/lib/publik/tautan.ts` | Semua alamat tautan dan isi menu (peta lama, Google Drive, MATUR) |
| `src/lib/publik/bangunan.ts` | Sepuluh jenis bangunan (termasuk saluran irigasi, sama dengan 10 berkas GIS): nama, fungsi, jumlah dan satuan (bangunan/ruas), ilustrasi biasa dan polos, tautan peta |
| `src/lib/publik/lapisan-peta.ts` | Lapisan halaman /peta, tiga kelompok warna titik, pembaca `?lapisan=` |
| `src/lib/publik/peta-indeks.json` | DIBUAT `npm run peta:impor`: jumlah per lapisan, versi data, batas peta |
| `src/app/(publik)/peta/page.tsx` | Halaman peta interaktif (publik, tanpa login) |
| `src/components/publik/peta/` | `PetaInteraktif` (MapLibre, varian halaman dan beranda), `mesin-peta.ts` (gaya dan lapisan), kartu panel Lapisan/Legenda, kartu rincian, ikon penanda |
| `public/data/peta/ubin/{z}/{x}/{y}.pbf` | DIBUAT `npm run peta:impor`: ubin vektor zoom 8-14 (lapisan daerah-irigasi, jaringan, bangunan) yang digambar peta; sampai November 2026 berupa tiga berkas `.geojson` |
| `public/data/peta/rincian-*.json` | DIBUAT `npm run peta:impor`: properti lengkap + titik wakil/kotak batas/panjang, untuk kotak cari dan kartu rincian peta |
| `src/components/publik/peta/peta-dari-alamat.tsx` | `PetaDariAlamat` (membaca ?lapisan=/?pilih=/?cari= di browser, /peta statis) dan `KerangkaPeta` |
| `scripts/peta-impor.mjs` | Shapefile GIS Dinas ke ubin vektor + rincian + indeks cari (lihat "Peta interaktif" di bawah dan "Optimasi kecepatan" di atas) |
| `scripts/ilustrasi-bangunan.mjs` | Pembuat 20 SVG ilustrasi bangunan (10 jenis, biasa dan polos) dan ilustrasi lain di `public/img/jagateman/ilustrasi/` (penilaian IKSI) |
| `scripts/gambar-menu.mjs` | `npm run menu:gambar`: tokoh panel dropdown navbar dari `iconmenu_*.png` buatan user (latar putih jadi transparan, dipotong rapat) |
| `scripts/ornamen-kuda.mjs` | `npm run ornamen:kuda`: masker ornamen kuda lumping dari `kuda_lumpingbaru.png` buatan user |
| `src/components/publik/` | Navbar, footer, tombol mengambang, dan bagian-bagian beranda |
| `src/components/publik/ombak-air.tsx` | `OmbakAir`: pembatas bagian berupa lapis-lapis air yang bergerak, plus susunan `OMBAK_HERO`, `OMBAK_FOOTER`, `OMBAK_LATAR_FOOTER` |
| `src/components/publik/cari-situs.tsx` | Kotak cari situs (dialog modal, combobox): halaman + fitur peta dari `cari.json` |
| `src/components/publik/ikon-menu.ts` | Ikon tiap kunci menu publik, dipakai navbar dan kotak cari |
| `src/components/publik/peta/cari-peta.ts` | Aturan cari bersama (`normal`, `awalanNama`, `entriPeta`, `cari`) untuk kotak cari /peta dan navbar |
| `public/data/peta/cari.json` | DIBUAT `npm run peta:impor`: indeks ringkas kotak cari navbar (tanpa geometri) |
| `src/components/publik/aksesibilitas.tsx` | Tombol Aksesibilitas mengambang (bisa digeser, menempel ke tepi kiri/kanan), pintasan Alt + A |
| `src/components/publik/aksesibilitas-sidebar.tsx` | Sidebar Aksesibilitas: profil cepat, ukuran teks, ubin fitur |
| `src/components/publik/aksesibilitas-terapkan.ts` | Menerapkan pengaturan ke `<html>` dan mode baca suara (Web Speech API) |
| `src/components/publik/aksesibilitas-store.ts` | Pengaturan aksesibilitas dan posisi tombol, disimpan di localStorage |
| `src/components/publik/gulir-melayang.tsx` | Jempol gulir melayang pengganti scrollbar halaman di perangkat bertetikus |
| `public/img/jagateman/` | Logo (berwarna, putih, ikon J, `ikon-j.svg` vektor induk J), pola kontur, ilustrasi bangunan |
| `src/lib/publik/logo.ts` | Logo sebagai static import (`LOGO.berwarna/putih/ikon`), supaya alamatnya ikut berubah saat berkasnya diganti |
| `scripts/logo-j.mjs` | Pembuat tanda J (vektor dari gambar rujukan) dan penanamnya ke logo, ikon J, `src/app/icon.png`, `src/app/apple-icon.png` |

- **Data publik lewat service-role**, pengecualian yang dicatat juga di
  `src/lib/supabase/admin.ts`: kueri tetap tanpa masukan pengunjung, dan yang
  keluar hanya angka ringkasan (sejak 30 November 2026 tanpa koordinat lagi:
  peta beranda membaca berkas statis `public/data/peta/`).
  Angka penilaian IKSI sengaja TIDAK ditampilkan sampai diputuskan boleh publik.
- **Titik peta memakai tiga kelompok warna** (sadap & bagi, bendung,
  bangunan pelengkap), bukan enam jenis: pada peta titik, lebih dari tiga warna
  tidak lagi aman dibedakan pembaca buta warna (`WARNA_KELOMPOK` di
  lapisan-peta.ts; kartu Legenda membaca `KELOMPOK_LEGENDA`). Ukuran titik
  sama untuk semua kelompok, supaya luas warna sebanding dengan jumlah
  bangunan. (Gambar SVG sebaran berlatar `jt-malam` yang dulu di beranda
  dihapus 30 November 2026.)
- **Aksesibilitas: tombol mengambang + sidebar** (17 November 2026, meniru
  "Menu Aksesibilitas" situs DSDA tetapi lebih modern). Tombol bawaannya di
  kiri bawah (kanan bawah sudah berisi WhatsApp dan "kembali ke atas"); bisa
  digeser dengan mouse atau jari, menempel ke tepi terdekat saat dilepas, dan
  posisinya diingat. Diklik (atau Alt + A) membuka sidebar dari sisi tombol
  (sisinya dikunci selama terbuka). Tata letak sidebar mengacu dua menu
  aksesibilitas situs pemerintah yang ditunjukkan user, dari atas:
  - saklar utama: **Mode suara** (Web Speech API, suara Indonesia bila ada;
    teks yang dibacakan diberi bingkai kuning) dan **Hentikan animasi**;
  - **8 profil disabilitas** (urutan seperti DSDA): gangguan motorik, netra
    total, buta warna, disleksia, gangguan penglihatan, kognitif &
    pembelajaran, kejang & epilepsi, ADHD; tiap profil menyalakan beberapa
    pengaturan, ditekan lagi untuk mematikannya;
  - **Teks**: ukuran 87,5 sampai 140%, tinggi baris (normal, 1,5×, 1,75×, 2×),
    spasi teks (normal, kecil, sedang, besar; tingkat besar = WCAG 1.4.12),
    rata tulisan (normal, kiri, tengah, kanan, rata);
  - ubin **Tampilan** (kontras normal/tinggi/gelap, saturasi
    normal/rendah/tanpa warna/tinggi, sembunyikan gambar), **Membaca**
    (pertebal huruf, huruf ramah disleksia Lexend dengan `preload: false`,
    panduan baca), **Navigasi** (sorot tautan, sorot fokus, kursor besar);
  - **posisi tombol** siap pakai (4 pojok), untuk pengunjung yang sulit
    menggeser;
  - atur ulang semua.
  Kontras gelap = `invert(1) hue-rotate(180deg)` di `<html>`; foto dan
  ilustrasi dibalik lagi, sedangkan logo jagaTeman (`data-a11y-logo`) sengaja
  ikut berbalik supaya tetap terlihat. "Sembunyikan gambar" tidak menyentuh
  logo dan lambang (`data-a11y-tetap`). Pengaturan dipasang di `<html>`
  (kelas `jt-a11y-*`, ukuran huruf, filter) dan dilepas lagi saat
  pengunjung pindah ke aplikasi IKSI. Pengaturan format lama di localStorage
  tetap terbaca (`rapikan()` di aksesibilitas-store.ts). "Hentikan animasi" juga membuat
  `useKurangiGerak()` bernilai benar, jadi slider, angka bergerak, dan gulir
  halus ikut berhenti. Inilah mekanisme penghenti gerak otomatis (WCAG 2.2.2)
  setelah tombol jeda di samping titik slider dihapus atas permintaan user.
- **Ikon dan favicon** (17 November 2026). Tombol Aksesibilitas memakai
  simbol kursi roda dinamis (`ikon-aksesibilitas.tsx`, geometri ikon lucide
  `accessibility` tetapi lebih tebal dan padat). Favicon seluruh situs
  (`src/app/icon.png` 96 px, `apple-icon.png` 180 px) kini huruf J putih di
  kotak gradien biru, menggantikan lambang kabupaten; versi J berwarna di
  kotak putih nyaris hilang di tab peramban bertema terang.
- **Scrollbar ramping** di wadah bergulir situs publik (kelas `jt-gulir`,
  plus `jt-gulir-sudut` untuk wadah bersudut atas melengkung supaya jalurnya
  mulai di bawah lengkungan).
- **Scrollbar halaman diganti jempol melayang** (`gulir-melayang.tsx`, 17
  November 2026). Di Windows scrollbar bawaan memakan jalur 12 px yang tampak
  sebagai pita di samping section berwarna penuh (user menyebutnya "roller"),
  dan CSS tidak bisa membuatnya melayang. Di perangkat bertetikus
  (`(hover: hover) and (pointer: fine)`) scrollbar bawaan disembunyikan
  lewat CSS, dan komponen ini menggambar pil tipis di tepi kanan: muncul saat
  digulir atau tetikus mendekati tepi, memudar 1,2 detik setelah diam, bisa
  diseret (daerah pegangnya 14 px sampai piksel terakhir layar, jadi tetikus
  yang mentok ke kanan tetap memegangnya), klik di jalurnya menggulir satu
  layar, dan selalu tampil bila gerakan dikurangi. Layar sentuh tidak diubah.
  Sengaja disembunyikan lewat CSS, bukan menunggu komponennya terpasang, supaya
  lebar halaman tidak meloncat 12 px saat hidrasi. Uji perilakunya:
  `uji-gulir-melayang.mjs` (16 cek) di scratchpad sesi 17 November.
- **Navbar publik**: di layar 1400 px ke atas lambang kabupaten menempel di
  pojok kiri atas layar, sedangkan logo jagaTeman, menu, dan tombol cari
  sejajar dengan isi halaman (wadah `max-w-7xl`, logo lurus dengan teks hero).
  Di bawah 1400 px tidak ada ruang di pojok, jadi lambang tampil tepat di
  depan logo seperti semula.
- **Menu navbar: dropdown terbuka saat DISOROT, panel lebar berkartu**
  (27 November 2026, rujukan user: portal Pemda DIY, "di gambar itu aku ga
  klik"). Sempat salah tafsir jadi "hanya klik"; yang benar sorotan membuka.
  Jeda buka 90 ms (`JEDA_BUKA`) menyaring kursor yang sekadar lewat, jeda
  tutup 200 ms (`JEDA_TUTUP`) memberi waktu turun ke panel; daftar menu
  setinggi navbar (`self-stretch`) dan panel tetap anak `<li>`-nya, jadi
  kursor tidak "keluar" saat turun. Klik mouse pada menu yang sudah terbuka
  karena disorot tidak menutupnya (kebiasaan sorot lalu klik); papan ketik
  dan sentuhan tetap membuka-tutup; Esc dan klik di luar menutup. Tombol
  menu yang terbuka bergaris bawah seperti tautan lain (28 November 2026,
  user: "jangan putih rounded gitu ... garis bawah aja"; dulu kapsul putih
  di atas hero dan biru embun di navbar putih). Panel (`PanelMenu`): selebar wadah navbar, tokoh
  penari jathilan buatan user di kiri (layar `xl`; `GrupMenu.gambar` =
  `public/img/jagateman/menu/<kunci>.webp` dari `npm run menu:gambar`, sejak
  29 November 2026; dulu ilustrasi bangunan saluran, ukur, bendung; panel
  minimal 16rem di `xl` supaya tokoh di panel satu baris tidak mengecil),
  judul + `GrupMenu.deskripsi` + tombol tutup X, lalu kartu (`KartuMenu`)
  dalam grid 3 kolom (2 kolom bila bagiannya hanya 2 kartu). Kartu disorot
  seperti gambar rujukan: bingkai menyala kobalt, judul kobalt, panah kecil
  berlingkar muncul di kanan (hanya saat disorot). Kartu jenis bangunan
  berketerangan jumlah ("585 bangunan"). Tautan luar TIDAK diberi ikon panah
  miring (permintaan user; juga di laci ponsel dan kotak cari), cukup teks
  pembaca layar "(membuka tab baru)".
- **Garis bawah menu**: SEMUA tombol dan tautan navbar, termasuk menu
  ber-dropdown (sejak 28 November 2026; sebelumnya dropdown memakai latar
  tipis dan kapsul): muncul saat disorot atau difokus, dan tetap tampil untuk
  menu halaman aktif (mis. Peta Irigasi di /peta) serta menu yang panelnya
  sedang terbuka. Tumbuh dan menyusut dari TENGAH, kuning padi di atas hero,
  kobalt di navbar putih. Versi pertama
  tumbuh dari kiri dan menyusut ke kanan (`origin-left`/`origin-right`);
  titik tumbuh yang berpindah membuat garis meloncat bila kursor keluar di
  tengah animasi (keluhan user: "kadang besar kadang kecil"). Semuanya di
  `kelasTautan()`. Catatan Tailwind v4: `scale-x-*` memakai properti CSS
  `scale`, jadi transisinya `transition-[scale,opacity]`, bukan `transform`.
- **Tombol Masuk dihapus** dari navbar dan dari laci menu ponsel (27 November
  2026, permintaan user): petugas masuk lewat tombol "Masuk ke Penilaian
  IKSI" di bagian IKSI beranda atau menu Layanan > Penilaian IKSI (keduanya
  ke /dasbor, yang mengalihkan ke /masuk bila belum masuk).
- **Kotak cari situs** (27 November 2026): ikon kaca pembesar di navbar,
  pintasan Ctrl/⌘ + K atau "/". `cari-situs.tsx` (dimuat dinamis saat pertama
  dibuka) memakai `<dialog>` modal bawaan browser (fokus terkunci, Esc
  menutup) dan pola combobox (panah atas/bawah, Enter). Isinya: pintasan saat
  kosong; hasil "Halaman" (menu + bagian beranda, termasuk deskripsi menu,
  mis. "lapor" menemukan MATUR); hasil "Di peta irigasi" (6 teratas, membuka
  `/peta?pilih=<i>`); dan "Lihat semua N hasil di peta" (`/peta?cari=<kueri>`,
  kotak cari peta langsung terisi). Data peta dari `public/data/peta/cari.json`
  (dibuat `peta:impor`, 10.645 fitur tanpa geometri, ±880 KB mentah / ±75 KB
  brotli, diunduh sekali saat kotak dibuka). Aturan cari dipakai bersama
  dengan kotak cari /peta (`src/components/publik/peta/cari-peta.ts`): semua
  kata kueri harus ada; urutan jenis cocok (+2), nama diawali kueri (+1), tiap
  kata kueri cocok di awal salah satu kata nama (+1, `awalanNama`: "DI Kali
  Pacar" cocok untuk "kalipacar"), D.I. +0,5 supaya tampil sebelum bendung
  bernama sama. Proxy kini melewatkan seluruh `/data/` (sebelumnya hanya
  `.geojson`), karena `cari.json` akan dialihkan ke /masuk.
- **Footer**: latar kontur diganti ombak samar (`OMBAK_LATAR_FOOTER`,
  opasitas 3 sampai 6 persen), tautan "Masuk petugas" dihapus, hak cipta di
  tengah dan menyebut Bidang Sumber Daya Air.
- **Hero sederhana bergaya situs DSDA** (26 November 2026, permintaan user
  "simple aja, ga terlalu ramai"): tiap slide hanya kalimat pendek + judul
  besar di atas foto penuh, titik slide kecil di tengah bawah (tepat di atas
  ombak), panah di tepi kiri dan kanan. Tombol, chip angka, deskripsi, dan ilustrasi dihapus dari hero
  (`SlideHero = { id, label, judul, latar? }`). Slide tanpa `latar` memakai
  gradien biru jagaTeman. Foto: slide 1 `aliran-bambu.jpg` (dari berkas user
  `carousel_coba.jpg`, 5000 px diperkecil ke 2400 px, 142 KB); slide 2
  `petani-tanam-padi.jpg` (dari berkas user `carousel slide 2.png`, isinya
  JPEG 5824 px; dipotong rasio 1,6 supaya petani berada di sisi kanan, lalu
  2400 x 1500, 281 KB); slide 3 `sungai-hulu-hilir.jpg` (dari `carousel
  3.jpeg`, 4961 px; diambil 76% kiri mulai 20% dari atas supaya rumah tani
  bergeser ke kanan judul, 2400 x 1500, 469 KB); slide 4 `saluran-gunung.jpg`
  (dari panorama `carousel 4.jpg` 3456 x 1376; dipotong 1,6 dengan ujung
  saluran di 62% lebar, 2202 x 1376, 404 KB). Semua foto berasio 1,6 supaya
  pas di layar 1440 x 900 dan varian next/image-nya tidak perlu diperbesar;
  `posisi` (object-position) menjaga subjeknya tetap terlihat di ponsel.
- **Foto hero dimuat bertahap:** `<Image>` hanya dipasang untuk slide yang
  sedang atau pernah tampil plus slide sesudahnya (state `dimuat` di
  HeroBeranda). Saat beranda dibuka hanya foto 1 dan 2 yang diunduh; foto
  berikutnya menyusul tiap slide berganti, atau langsung saat titiknya diklik.
- **Titik slide** gaya umum situs modern (27 November 2026; user menilai versi
  lama "jaraknya terlalu lebar dan tidak familiar"): titik 8 px berjarak
  8 px, yang aktif kapsul 28 px berisi bilah progres, langsung di atas foto
  tanpa kapsul kaca (dulu titik 6 px berjarak 18 px di kapsul kaca gelap).
  Bayangan gelap tipis (`shadow-[0_1px_5px_rgba(0,0,0,0.5)]`) menjaga titik
  putih terlihat di bagian foto yang terang. Diletakkan absolut 16 px di atas
  wadah ombak (`bottom-36 sm:bottom-44 lg:bottom-52`, wadah ombak 128/160/192
  px). Tombolnya 24 px tinggi tetapi hanya selebar titik + 8 px; target
  24 x 24 px WCAG 2.5.8 dipenuhi lewat pengecualian "equivalent": panah
  kiri/kanan menjalankan fungsi yang sama.
- **Lapis foto hero `.jt-lapis-foto` (globals.css) hitam netral, bukan biru**
  (permintaan user: birunya dihilangkan supaya fokus ke foto). Pita atas 0,6
  ke 0 dalam 300 px menjaga tulisan navbar transparan tetap terbaca di atas
  foto apa pun; pita bawah 0,4 ke 0 untuk peralihan ke ombak; layar lebar
  gelap di kiri lalu bening ke kanan (`--ujung-teks`), layar sempit digelapkan
  merata 0,48. Gradien melandai mengikuti kurva smoothstep supaya tidak
  berpita. Kolom teks hero dibatasi `min(44rem, 52vw)` supaya judul tetap 3
  baris dan tidak menimpa subjek foto di kanan. Titik slide duduk di kapsul
  kaca gelap dan panah di lingkaran kaca gelap, karena keduanya berada di
  bagian foto yang bening. Kontras terukur terhadap piksel foto paling terang
  (8 ukuran layar, keempat slide): judul minimal 3,34 : 1 dan kalimat
  3,41 : 1 (teks besar, cukup 3), tautan navbar minimal 6,4 : 1, panah
  4,9 : 1, titik 5,5 : 1. Kalimat kecil minimal 24 px dan judul tebal sehingga tergolong teks
  besar. Jangan pakai `quality` selain 75 di next/image tanpa menambah
  `images.qualities`.
- **Pergantian foto hero tanpa kilasan biru:** foto baru memudar masuk di atas
  foto lama (`z-1`), foto lama baru memudar keluar sesudahnya (`delay-700`).
  Kalau keduanya memudar bersamaan, gradien biru di bawahnya sempat terlihat.
  Saat slide tujuan tidak berfoto, foto lama langsung memudar.
- **Semua slide hero dirender bertumpuk di satu sel grid**, bukan hanya slide
  aktif. Panjang judul berbeda (2 vs 3 baris) dulu mengubah tinggi teks, dan
  karena hero memusatkan isinya, titik navigasi, gambar, bahkan tinggi hero
  melompat 38 sampai 75 px tiap slide berganti. Kini tinggi area teks selalu
  setinggi slide terpanjang; slide tersembunyi `invisible` + `inert` +
  `aria-hidden`. Judul tertambat di atas dan tombol di dasar (`mt-auto`), jadi
  posisi semua elemen sama persis di semua slide (diukur 0 px di lima ukuran
  layar). Kalau menambah slide, cukup tambahkan ke array; tidak ada yang perlu
  disetel.
- **Pembatas bagian berupa air yang bergerak** (`OmbakAir`, 17 November 2026),
  di kaki hero dan tepi atas footer. Tiga lapis gelombang bergeser dengan
  kecepatan dan arah berbeda sambil mengalun naik turun; lapis terakhir
  berwarna latar bagian sesudahnya. Bentuknya jumlah sinus berfrekuensi bulat,
  SVG memuat tepat dua periode, jadi geser -50% tersambung tanpa patahan. Yang
  dianimasikan elemen `<svg>` dan pembungkusnya (dikerjakan GPU), bukan
  `<path>`. Mati total saat "kurangi gerakan" aktif. Komponen server, dikirim ke
  hero (komponen klien) sebagai prop `ombak`.
  Kartu Akses cepat sempat di bawah section IKSI; sejak 29 November 2026
  dihapus dari beranda (lihat "Penilaian IKSI pindah ke halaman /iksi").
  Frekuensi utama gelombang sengaja 2 atau 3: dengan frekuensi 1 ombaknya
  nyaris datar di monitor lebar dan di HP.
- **Logo** dari berkas `logojagatemanbaru_redesign.png`; latar putihnya dibuang
  supaya bisa tampil di atas warna apa pun.
- **Tanda J diganti bentuk resminya** (27 November 2026, gambar rujukan dari
  user): J berpalang atas, palang dan batang hijau, lengkung bawah biru,
  dipisah celah gelombang yang meruncing (±2 px di tepi kanan batang, ±25 px
  di ekor hijau), ujung lengkung kiri terpotong lurus. J lama (batang + U, biru
  semua) tidak dipakai lagi. Dibuat ulang sebagai vektor oleh
  `node scripts/logo-j.mjs`: tepinya diukur per baris/kolom dari gambar
  rujukan (843 x 842) lalu dicocokkan dengan Bezier kubik (galat terbesar
  2,7 px pada tinggi ±790 px), jadi bersih dari derau JPEG. Warna disesuaikan
  palet situs atas izin user: hijau dari `jt-daun` (#2cc884 ke #1ea86a), biru
  dari `jt-azure` ke `jt-kobalt` (#4a9dff ke #1e5ae6, sama dengan "TEMAN"
  di tulisan logo). Hanya J yang diganti: skrip membangun ulang kolom 0..149
  logo (J lama di kolom 2..98) dan menyalin garis pemisah serta tulisan
  JAGATEMAN apa adanya, kanvas tetap 778 x 133.
  **J berwarna hanya di latar terang**: `logo.png` (navbar setelah digulir,
  laci menu ponsel) dan logo tegak bagian Tentang (lihat di bawah). Di latar gelap
  semuanya putih seperti semula, atas permintaan user setelah melihat versi
  berwarna: `logo-putih.png` (navbar di atas hero, footer) putih semua
  termasuk J, dan ikon tab (`src/app/icon.png`, 96 px, sudut membulat) serta
  ikon ponsel (`apple-icon.png`, 180 px) memakai ubin semula (gradasi
  diagonal `jt-kobalt` #1e50e6 ke `jt-malam` #0a1f5c) dengan J putih, tepi
  14% dan 20%. Celah gelombang pada J putih tembus pandang.
- **Bagian Tentang memakai logo tegak di kartu putih** (29 November 2026,
  permintaan user, pengganti foto sawah `ilustrasi-masuk.png`; sejak 2 Desember
  2026 foto itu juga tidak dipakai lagi oleh halaman /masuk): J vektor (`LOGO.ikonVektor`, dari `ikon-j.svg`) di
  atas, tulisan logo (`LOGO.tulisan`: `tulisan.png` 572 x 94 px, dipotong
  `node scripts/logo-j.mjs` dari `logo.png` tanpa J dan garis pemisah) di
  bawahnya. Tulisan disajikan `unoptimized` supaya tepi hurufnya tidak
  berbercak WebP. Kartu melayang kini lambang Kabupaten dengan "Dinas PUPR
  Kabupaten Temanggung / Bidang Sumber Daya Air" (dulu J dengan "Bersama 6 UPT
  Regional"; jumlah UPT sudah tampil di Statistik, jadi prop `jumlahUpt`
  dihapus). Di ponsel logo dinaikkan (`pb-12`) supaya tidak bersentuhan
  dengan kartu melayang di layar 360 px.
- **Nomor WhatsApp MATUR tidak ditulis di halaman** (29 November 2026,
  permintaan user): kartu ajakan MATUR di beranda dan kotak "Hubungi kami" di
  footer cukup memuat tombol chat. `NOMOR_MATUR` di `tautan.ts` tetap dipakai
  untuk tautan wa.me, `NOMOR_MATUR_TAMPIL` dihapus. Jangan menampilkan
  nomornya lagi tanpa ditanya.
- **Tautan Google My Maps situs lama dihapus** (29 November 2026, user:
  "udah ada itu semua di peta"): kartu "Peta di Google Maps" di Informasi
  publik beranda (kini dua kartu dokumen, judul "Dokumen yang bisa dibuka
  siapa saja") dan tiga tautannya di kolom Informasi publik footer.
  `PETA_GOOGLE` dan kunci ikon `google` ikut dihapus. Peta Bendung, D.I. Aji
  Jaya, dan D.I. Aji Watubuan sudah ada di /peta (dicek di data peta).
- **Kartu dokumen Informasi publik memakai logo** (29 November 2026,
  permintaan user): ikon map dan timbangan diganti logo di tengah atas kartu,
  di kotak putih yang sama (`BINGKAI_LOGO`; di kartu biru kotak ini wajib
  karena tepi biru tua logo PUPR menyatu dengan latar). Logo PUPR untuk
  O & P, lambang Kabupaten untuk Peraturan irigasi, isi kartu rata tengah.
  `public/img/logo-pupr.png` = berkas user `pupr logo.png` di folder induk
  dengan pinggiran putihnya dipotong (600 x 600 jadi 540 x 535), dipakai lewat
  static import. Kalau logonya diganti, potong ulang dari folder iksi-web:
  `node -e "require('sharp')('../pupr logo.png').trim({background:'#ffffff',threshold:10}).png({palette:true,colours:128,dither:0}).toFile('public/img/logo-pupr.png')"`.
  Di bawah judul O & P ditulis kepanjangannya ("Operasi dan Pemeliharaan")
  dan deskripsinya menjelaskan kedua kata itu untuk orang awam; kartu
  peraturan diberi baris "Dasar hukum" supaya kedua kartu sejajar.
  Tepi kartu: mula-mula kartu putih diberi bayangan luar (user: "biar ga
  nyatu sama bg"), lalu kartu O & P juga ("yg o dan p kok nggak?"), lalu user
  minta "bukan menonjol tapi malah memiliki kesan kedalaman" sehingga sempat
  dibuat kartu cekung (bayangan dalam, latar abu kebiruan, cahaya dan logo
  naik saat disorot; commit `fefd94e`). User menilainya "aneh" dan memutuskan
  "datar aja deh kayak awal tadi, tapi dengan garis luar". Hasil akhir
  (`KARTU`): kedua kartu datar tanpa bayangan dan tidak bergerak, garis luar
  1 px di sisi dalam tepi kartu (`inset-ring-1 inset-ring-jt-malam/15`); saat
  disorot garis yang SAMA menebal jadi 2 px dan berwarna kuning emas, panah
  bergeser. Kuningnya kuning logo PUPR `#ffcd00` (user minta "kuning emas";
  `jt-padi` #ffb524 dinilai aneh karena condong oranye di samping biru kartu
  O & P). Garis di sisi dalam supaya di kartu biru menempel pada biru, bukan
  pada latar putih. Jangan memisahkan garis tepi (ring luar) dari garis sorot
  (inset): user melihatnya sebagai garis dobel.
  Jangan menambah bayangan atau efek kedalaman ke kartu ini lagi tanpa ditanya.
- **Peta /peta: boleh diputar, satelit berhenti di zoom 18** (29 November
  2026, keluhan user di HP). (1) Rotasi dinyalakan: dua jari di layar sentuh,
  klik kanan atau Ctrl + seret dengan tetikus, tombol kompas
  ("Kembalikan arah utara") di NavigationControl. Kemiringan 3D tetap mati
  (`pitchWithRotate: false`, `touchPitch: false`). Sebelumnya rotasi sengaja
  dimatikan tanpa catatan alasan. (2) "Kalo kebesaran malah not found": Esri
  World Imagery belum punya citra zoom 19 di sebagian besar pedesaan
  Temanggung dan mengirim ubin abu-abu "Map data not yet available" (8 dari
  12 titik bendung contoh; zoom 18 tersedia di 60 dari 60 titik). Sumber
  satelit kini `maxzoom: 18` (`ZOOM_MAKS_SATELIT`); lewat itu ubin zoom 18
  diperbesar, peta sendiri tetap sampai zoom 19. (3) Lapisan gedung gaya
  Liberty (`building`, `building-3d`) ternyata di atas lapisan satelit, jadi
  kotak putihnya menutupi atap asli saat diperbesar; kini disembunyikan di
  mode Satelit (`terapkanDasar`).
- **Peta interaktif sendiri di `/peta`** (24 November 2026), menggantikan peta
  qgis2web situs lama (Page1 sampai Page6) dan Google My Maps. Gratis tanpa
  kunci API dan tanpa Google Drive:
  - **MapLibre GL JS** (sumber terbuka, WebGL; dimuat dinamis hanya di /peta),
    peta jalan **OpenFreeMap** gaya Liberty (ubin vektor OSM, tanpa kunci dan
    tanpa batas pemakaian), citra satelit **Esri World Imagery** (gratis dengan
    atribusi; layanan pihak ketiga, kalau suatu saat berubah peta jalan tetap
    jalan). Citra disisipkan ke gaya yang sama sebagai lapisan raster di bawah
    label, jadi ganti peta dasar tanpa memuat ulang data. Kalau OpenFreeMap
    tidak terjangkau, peta jatuh ke citra satelit saja.
  - **Data dari shapefile GIS Dinas** (kini folder "PETA DATA Bangunan
    Irigasi baru"; versi 24 November disimpan user sebagai "... lama"),
    diubah `npm run peta:impor -- "<folder>"` menjadi tiga berkas statis di
    `public/data/peta/` plus `peta-indeks.json`. Sebelas lapisan: bendung 585,
    sadap & bagi 3.173, bangunan ukur 6, talang 57, terjunan 516,
    gorong-gorong 546, pelimpah & pembuang 517, saluran 4.613 ruas, jembatan 5,
    pengaman saluran 50, daerah irigasi 577 (17.696 ha). Data diperbarui =
    jalankan ulang skrip lalu terbitkan; halaman meminta `?v=<versi>` jadi
    cache browser (sehari, `headers()` di next.config) langsung tergantikan.
    Berkas dikenali dari kata di namanya, bukan nomor urutnya (nomor di folder
    baru bergeser: saluran 2, sadap 3, pengaman 8, jembatan 9).
  - **Saluran diganti berkas ruas per ruas** (27 November 2026,
    `2.sdy Saluran Irigasi Kab`, PolyLineZ, derajat WGS84): 4.613 ruas
    (sekunder 4.471, tersier 99, primer 1, tanpa fungsi 42), dulu 505 garis
    panjang berkas 2018 yang cuma punya `Fungsi Sal` dan `Nama DI`. Tiap ruas
    kini punya Nama Bang (`Sl.Sgr.02`), nomenklatur `NUM`, kode aset, panjang
    (`panjang`, meter, cocok dengan garisnya: median rasio 0,998), ruas
    `R_sal_bng` → `R_sal_bng2`, lebar, tipe profil/lining, kondisi. Jadi ruas
    ikut pencarian, dan kartu memakai panjang Dinas (hitungan garis hanya
    cadangan untuk 64 ruas yang kolomnya kosong/`****`). D.I. dari `NAME`
    (19 ruas kosong); 25 ruas ber-Nomor DI 0. Semua lapisan lain identik
    dengan versi 24 November (hash sama). Berkas jaringan 2,9 MB mentah,
    ±228 KB brotli (Vercel mengirim `.geojson` terkompresi). `?pilih=` untuk
    jembatan, pengaman, dan D.I. bergeser nomornya karena saluran bertambah.
  - **Label kode ruas di peta** (permintaan user: "jadi ga harus di klik dlu"):
    lapisan `saluran-label`, Nama Bang satu kali di tengah tiap ruas
    (`symbol-placement: line-center`), miring biru di samping garis, mulai
    zoom 15; bisa diklik untuk membuka kartunya. Data Dinas memang tidak punya
    nama sebutan saluran, hanya kode. Ruas yang terlalu pendek atau berkelok
    untuk tulisannya tidak berlabel (median ruas 79 m: ±31% berlabel di zoom
    15, 54% di 16, 74% di 17, 85% di 18). Urutannya di bawah label D.I. dan
    bangunan, jadi saat bertabrakan label bangunan yang didahulukan.
  - Angka "ruas saluran" di bagian statistik beranda tetap dari register aset
    (database), bukan dari berkas peta ini, jadi bisa berbeda sedikit dari
    4.613: Excel yang dipakai register (6 November) memuat 4.578 ruas
    ber-Nomor DI, shapefile 21 November memuat 4.588.
  - **Temuan, bahan pertanyaan ke tim GIS:** sekitar 164 km dari 344 km garis
    berkas lama tidak punya padanan dalam 30 m di berkas baru. 81 km di luar
    batas 577 D.I. kabupaten (saluran primer Galeh dan Progo Manggis, garis
    berlabel "Sungai", garis tanpa nama D.I.), wajar tidak ada di data BMD
    kabupaten. 83 km sisanya di DALAM batas D.I., tersebar di 51 D.I.
    (terpanjang Selilin 5,9 km, Tloyo (MA) 4,3 km, Gunungan 3 km, Sitalang
    Jumo 2,7 km). Selain itu 46 Nomor DI punya lebih dari satu `NAME`
    (beda ejaan, kadang nama D.I. lain, mis. 524 "Silingseng" dan "Semindi"),
    dan 68 Nama Bang kembar dalam D.I. yang sama.
  - **Warna titik tiga kelompok** (sadap & bagi biru, bendung oranye, bangunan
    pelengkap toska), divalidasi skill dataviz `--pairs all` terhadap latar
    peta jalan `#f8f4f0` (langkah terang) dan rata-rata citra satelit
    Temanggung `#414e36` (langkah gelap). Jenis tepatnya dibedakan glif di
    penanda (perbesaran 14 ke atas), daftar lapisan, dan kartu rincian; tiap
    titik bercincin putih plus cincin gelap tipis karena warnanya di bawah
    3 : 1 terhadap kedua latar. Saluran biru tebal-tipis menurut fungsi,
    pengaman ungu putus-putus, jembatan biru malam, D.I. hijau tipis, sorotan
    pilihan kuning padi.
  - **Tata letak sejak 30 November 2026** (rujukan user: halaman "Peta
    Wilayah Sungai" situs BWS Sumatera VI): /peta jadi halaman biasa,
    `KepalaHalaman` (judul, deskripsi, jejak; navbar transparan di atasnya,
    jadi `/peta` masuk `HALAMAN_HERO_GELAP`) lalu kartu peta membulat dan
    kolom kanan berisi kartu **Lapisan** (sebelas lapisan, tombol
    tampilkan/sembunyikan bangunan) dan **Legenda** (tiga warna titik + garis
    dan area, ikut tema peta dasar), plus catatan sumber. Di atas peta: kotak
    cari (kiri atas, hasilnya menurun di bawahnya) dan pilihan **Peta |
    Satelit** (kanan atas, kapsul putih, pilihan aktif biru malam). Kontrol
    MapLibre pindah ke kanan bawah. Kartu peta menempel (`lg:sticky top-24`,
    tinggi `100dvh - 8.5rem`) saat kolom kanan digulir. Fitur terpilih: panel
    "Rincian" di kiri atas peta (desktop, berhenti di atas baris atribusi) atau
    lembar bawah (ponsel; kartu peta digulir ke puncak layar dulu saat memilih
    dari hasil cari). Kartu rincian berisi ilustrasi, atribut, koordinat,
    petunjuk arah Google Maps, **lapor kondisi ke MATUR** (pesan WhatsApp
    terisi nama bangunan dan koordinat), dan salin tautan. Alamat bisa
    dibagikan: `/peta?lapisan=bendung,talang` dan `/peta?pilih=<i>` (i = nomor
    urut fitur di berkas data; berubah bila data diimpor ulang). Footer kini
    tampil di /peta; dulu peta memenuhi layar dan footer disembunyikan.
  - **Layar penuh** (30 November 2026, user: ikon layar penuh bawaan MapLibre
    tidak disadari, "apalagi orang awam yang sudah tua"): kontrol
    `FullscreenControl` diganti tombol kapsul bertulisan "Layar Penuh"
    (ikon di lingkaran kuning emas) di samping Peta | Satelit; di ponsel di
    kiri baris kedua. Saat layar penuh: tombol "✕ Tutup" biru malam di pojok
    kanan atas (user: "jadi ga harus pakai Esc"), dan panel Lapisan & Legenda
    melayang seperti versi awal /peta, BAWAANNYA DIRINGKAS jadi kapsul
    (user: bisa buka-tutup kalau menghalangi peta). Dibuka: panel kiri
    setinggi isi (maks. tinggi peta) dengan tab Lapisan | Legenda dan tombol
    "Ringkas"; di bawah 1024 px berupa lembar bawah di dalam kartu peta (di
    luar elemen layar penuh tidak ada yang tampil). Rincian fitur terpilih
    tampil di tempat yang sama, juga untuk peta beranda (pengganti kartu
    singkatnya). Memakai Fullscreen API; Safari iPhone tidak mendukungnya
    untuk elemen biasa, jadi di sana kartu peta dibuat `fixed inset-0 z-90`
    (`penuhSemu`) dengan kelas `jt-peta-penuh` di `<html>` yang mengunci
    gulir dan mematikan transform animasi `jt-muncul` leluhur (transform
    membuat `fixed` terkurung). Esc juga menutup layar penuh semu.
  - Komponennya satu (`PetaInteraktif`, prop `varian`), dipakai juga bagian
    peta beranda (`varian="beranda"`, lihat "Keputusan desain" 30 November).
    Gaya peta dasar, lapisan data, dan warna per tema ada di
    `src/components/publik/peta/mesin-peta.ts`.
  - Proxy melewatkan seluruh `/data/` (sejak 27 November 2026, untuk
    `cari.json`; kini juga ubin `.pbf` dan rincian) dan sejak 1 Desember 2026
    juga halaman publik `/`, /peta, /galeri, /iksi. `/peta` tetap di
    `RUTE_PUBLIK` sebagai pengaman. `?cari=<kueri>` mengisi kotak cari peta.
- **Sembilan ilustrasi bangunan baru** (24 November 2026, gaya datar
  isometrik): bendung, sadap & bagi, bangunan ukur, talang, terjunan,
  gorong-gorong, pelimpah & pembuang, jembatan, pengaman saluran. Dibuat
  `node scripts/ilustrasi-bangunan.mjs` (mesin isometrik kecil, satu palet dan
  satu arah cahaya), tiap jenis dua berkas: dengan latar gumpalan untuk latar
  terang dan `-polos` untuk hero gelap. Revisi pertama dinilai user "warnanya
  agak sama dan kurang besar" (diorama lebar, bangunannya kecil): kini tiap
  adegan dipotong rapat di sekitar bangunannya lalu diperbesar otomatis sampai
  memenuhi kanvas, sisi beton diberi bayangan lebih tegas, dan tiap jenis punya
  warna latar sendiri (`TEMA` di skrip) supaya mudah dibedakan, juga di menu
  dan daftar lapisan peta. Ilustrasi 3D lama (`*.webp` di folder
  yang sama) sudah tidak dipakai; boleh dihapus kalau tidak dibutuhkan lagi.
- **Saluran irigasi jadi jenis ke-10** (27 November 2026, user: "di beranda
  kok cuma 9? harusnya 10, kurang saluran irigasi"). Masuk `BANGUNAN` di urutan
  kedua (urutan aliran air, sama dengan nomor berkas GIS), jadi otomatis ikut
  kartu "Kenali bangunan", tombol jenis di bagian peta beranda, dan menu navbar
  "Peta per jenis bangunan" (2 kolom, kini pas 5 baris). Entri "Saluran irigasi"
  terpisah di kolom "Peta interaktif" navbar dihapus supaya tidak dobel. Kartu
  beranda tetap 3 kolom; kartu ke-10 yang sendirian di baris terakhir
  diletakkan di tengah (`lg:col-start-2`). Ilustrasinya saluran trapesium
  berlapis pasangan batu yang dipotong di tepi depan supaya penampangnya
  tampak, jalan inspeksi dengan petugas, patok, sawah, latar aprikot (`TEMA`,
  sengaja hangat karena kartunya diapit bendung dan sadap yang berlatar
  biru/hijau). Pelajaran mesin isometriknya: `B.tanah` bersisi atas hijau, jadi
  potongan tanah yang permukaan atasnya ada di bawah air harus digambar
  SEBELUM air (kalau tidak, muncul segitiga hijau menutupi air), dan muka
  depan potongan berbahan sama digambar sebagai satu bidang di akhir
  (`{ tutup: false }` lalu `{ sisi: false }`) supaya tidak ada garis sambungan.
- **Galeri kegiatan** (28 November 2026, rujukan user: galeri portal Pemda
  DIY, warnanya disesuaikan palet jagaTeman). Isi di `src/lib/publik/galeri.ts`:
  26 album dari 35 foto folder `kegiatan`, diimpor statis dari
  `src/assets/galeri` (dibuat `npm run galeri:foto`: WebP mutu 75, sisi
  terpanjang 1600 px, metadata/GPS dibuang). Seri foto bernomor jadi satu album;
  salah ketik nama berkas dibetulkan di judul. **Urutan album = urutan tampil,
  teratas dianggap terbaru.** Tanggal belum ada (user: "gausah pake tanggal
  dulu"), jadi `tanggal` dikosongkan dan tidak tampil di mana pun; Sidang II
  Komisi Irigasi 2026 di paling atas (user: kegiatan terbaru; judulnya dari
  tulisan di layar ruang sidang pada fotonya).
  - Beranda: `GaleriKegiatan` setelah Kenali bangunan, pita biru malam selebar
    layar (`LatarGaleri`) dengan ornamen kuda lumping di kanan dan keris di kiri
    (`ornamen-budaya.tsx`; permintaan user: vektor budaya Temanggung yang
    samar). Sejak 29 November 2026 kuda lumpingnya desain user (siluet kertas
    potong): masker gambar `public/img/jagateman/ornamen/kuda-lumping.webp`
    dari `npm run ornamen:kuda`, diisi kuning muda 12% (isi siluet 30% dari
    itu, garis hias penuh); keris tetap garis putih 6%. Kuda lumpingnya bergoyang pelan
    (`animate-jt-jaran`, mati bila gerakan dikurangi). Korsel 10 album terbaru
    plus kartu "Lihat semua". Tata letaknya grid tiga kolom: celah kiri,
    deretan (paling lebar 76rem = lebar isi halaman, jadi sejajar judul), celah
    kanan. Panah bulat putih duduk di tengah celah kosong itu, tidak menumpang
    di kartu (user: "jangan nempel konten tp di ruang kosong itu di tengah
    tengah"); celahnya minimal 4,5rem, di layar sempit deretannya yang
    mengalah. Panah tetap putih saat disorot, hanya membesar sedikit (user tidak
    mau warna sorot biru muda), dan meredup di ujung deretan; di ponsel tanpa panah dan tanpa
    celah, cukup digeser jari. Tombol "Lihat semua" berupa kapsul utuh yang
    seluruhnya terisi kuning saat disorot (user protes versi pertama yang
    berubah saat disorot hanya lingkaran panahnya). Bergeser sendiri tiap
    3 detik pakai setTimeout (user: biar pengunjung tetap melihat kegiatan
    lain tanpa menggeser; 5 lalu 3,5 detik dua kali dinilai "kurang cepet
    dikit", sempat 2,5 detik, lalu user memilih 3 detik; angkanya di `DURASI`
    korsel-galeri.tsx). Tidak bergeser selama kursor di atas kartu, fokus Tab
    di dalam korsel, modal terbuka, atau korsel tidak terlihat; kursor dan
    fokus diperiksa saat akan bergeser (`:hover`, `:focus-visible`), bukan
    disimpan sebagai state dari pointerenter/leave dan focus/blur, jadi tidak
    ada "berhenti" yang tertinggal (lihat gotcha 52). Tidak bergeser sama
    sekali bila gerakan dikurangi;
    sengaja TANPA tombol jeda (user: "gausah pakai pause"), sama dengan hero.
    Judul dan deskripsinya masing-masing satu baris di layar lebar
    (`JudulBagian` diberi `className="max-w-none"`) supaya pita tidak terlalu
    tinggi (user: "biar ga terlalu lebar atas bawah"). Kelas `jt-muncul`
    sengaja di pembungkus, bukan di kartu: deretan `overflow-x-auto` juga wadah
    gulir tegak, jadi linimasa `view()` kartu di dalamnya akan mengacu ke
    deretan itu, bukan ke halaman.
  - `/galeri`: kepala ringkas sekitar 320 px termasuk navbar, berisi judul dan
    jejak halaman (Beranda › Informasi Publik › Galeri kegiatan), berornamen,
    tanpa ombak (rujukan user: kepala halaman Agenda Kegiatan DSDA Jakarta;
    versi pertama yang setinggi hero dinilai "terlalu lebar"). Navbar
    transparan di atasnya (`HALAMAN_HERO_GELAP`). Di bawahnya kalimat
    penjelas, saring kategori + cari (urutan kata bebas), dan kisi kartu. Tanpa
    geser otomatis (user: "kalo di detail gausah").
  - Modal album (`modal-album.tsx`, `<dialog>` + showModal seperti kotak
    cari): foto dalam deretan scroll-snap (geser jari, panah, ←/→, gambar
    kecil), bagikan WhatsApp/Facebook/X/salin tautan, plus Web Share bila
    peramban mendukung (Instagram tidak punya tautan bagikan untuk web), dan
    tombol kegiatan sebelum/berikutnya. Dikendalikan `?album=<slug>`
    (`alamat-album.ts`): pushState saat buka (tombol Kembali menutup modal),
    replaceState saat pindah album, tutup = mundur satu langkah, atau cukup
    menghapus parameter bila modal terbuka dari tautan langsung. Yang dibagikan
    selalu `/galeri?album=<slug>`, jadi **slug jangan diubah setelah tayang**.
  - Foto layar penuh (`foto-layar-penuh.tsx`, 9 Desember 2026, permintaan
    user): foto di modal album bisa diklik/diketuk (label "Perbesar" di pojok
    kiri atas foto), lalu tampil memenuhi layar berlatar hitam dengan satu
    tombol "Tutup" di kanan atas, tanpa kontrol lain. Perbesar lewat roda
    tetikus (di titik kursor), klik foto (2,5x, klik lagi kembali), cubit dua
    jari, atau ketuk dua kali; seret untuk menggeser (meluncur sedikit saat
    dilepas), maksimal 4x; papan ketik + / - / 0 / panah. Klik/ketuk di luar
    foto, Esc, dan tombol Kembali Android menutup foto saja, album tetap
    terbuka. Wujudnya `<dialog>` kedua (showModal) di dalam modal album; letak
    foto ditulis langsung ke `transform` tanpa render ulang React. Yang dimuat
    berkas induk 1600 px (`unoptimized`) di atas versi modal yang sudah ada di
    cache, jadi foto langsung tampil lalu menajam. Lihat gotcha 68.
  - Masuk menu Informasi Publik, footer, dan kotak cari situs (tiap album jadi
    entri). `/galeri` didaftarkan di `RUTE_PUBLIK` (src/lib/supabase/middleware.ts):
    **rute publik baru WAJIB didaftarkan di situ**, kalau tidak pengunjung
    dilempar ke /masuk.

- **Panah seragam: chevron** (29 November 2026, user: "biar konsisten gunakan
  panah yg sama", rujukan panah tombol geser hero). Semua panah di situs
  publik memakai ChevronRight/ChevronLeft/ChevronUp lucide seperti tombol
  geser hero dan korsel galeri: tombol dan tautan ajakan (Lihat Penilaian
  IKSI, Lihat di peta, Lihat semua, Mulai menilai), tautan Google Drive di
  Informasi Publik dan footer (dulu panah miring), dan tombol kembali ke atas.
  Jangan memakai ArrowRight/ArrowUpRight lagi. Pengecualian: petunjuk tombol
  papan ketik di kotak cari (↑ ↓ dan ↵), karena itu gambar tombolnya.
- **Penilaian IKSI pindah ke halaman /iksi** (29 November 2026). User: "penilaian
  iksi itu bukan yg utama di jagaTeman", jadi beranda hanya memuat sekilasnya
  dan sepuluh jenis bangunan naik tepat di bawah hero.
  - Beranda: `SorotanIksi` (sorotan-iksi.tsx) di bawah Statistik, dengan desain
    sendiri supaya tetap terlihat walau di bawah (user: "walaupun dibawah tpi
    ttp tau user"): kartu hijau tua (warna IKSI di situs ini), tiga angka dari
    katalog (6 komponen, jumlah indikator, 4 kategori), satu tombol "Lihat
    Penilaian IKSI" ke /iksi (dulu "Pelajari penilaian IKSI", diganti 2 Desember
    2026: user tidak mau kata "Pelajari"; "Masuk" sengaja tidak dipakai karena
    tombol ini cuma ke halaman info dan kata masuk sudah dibuang dari tombol
    aplikasi. Tombol "Masuk petugas" dihapus 29 November 2026: user ingin
    pengunjung masuk ke halaman /iksi dulu), ilustrasi
    penilaian buatan sendiri (lihat di bawah), dan kartu dasbor mini hiasan (`DasborMini` di
    sorotan-iksi.tsx): kerangka (skeleton) abu-abu sebagai ganti judul dan
    angka, donat berwarna, legenda berupa titik warna dan garis kerangka, dan
    tujuh batang hijau yang naik turun (animasi `jt-batang` yang menggeser
    batang, bukan mengubah tingginya; diam bila gerakan dikurangi). Rujukan
    user: gambar kartu dasbor berisi angka besar, donat, dan grafik batang
    ("kyk gini ni maksudnya"), setelah versi kartu skala nilai dan versi
    lencana ikon dinilai belum pas; lalu "gausah kata kata beneran", cukup
    kerangka, dan batang hijaunya bergerak. Versi sebelumnya sempat berisi
    bobot komponen IKSI. Karena tidak membawa informasi, kartunya aria-hidden.
    **Jangan diisi angka IKSI karangan** seperti "87%" di gambar rujukan:
    pengunjung akan mengiranya hasil penilaian, padahal menampilkan hasil IKSI
    ke publik belum diputuskan. Palet donat tetap yang lolos pemeriksa buta
    warna panduan visualisasi data. Layar lebar: menumpang di
    pojok kiri bawah ilustrasi dan melayang pelan (geser ke kiri hanya mulai
    1280 px; di bawahnya kolom kanan terlalu sempit dan kartu akan menimpa
    kotak angka). Pada 1024 sampai 1279 px kartu diperkecil (`scale-80`,
    pangkal kiri bawah) dan diturunkan (`-bottom-16`), karena di ukuran asli
    kartu menutupi hampir seluruh ilustrasi. Ponsel dan tablet: di bawah ilustrasi. Teks putih
    hanya di bagian gradien yang gelap (kontras minimal 4,9 : 1). `id="iksi"`
    dipertahankan, jadi tautan lama /#iksi tetap mendarat di sorotan ini.
    Donat di sini hiasan dasbor mini atas permintaan user; untuk membaca bobot
    dengan teliti, halaman /iksi memakai daftar batang terhadap 100%.
  - Ilustrasi sorotan: `public/img/jagateman/ilustrasi/penilaian-iksi.svg`,
    dibuat `node scripts/ilustrasi-bangunan.mjs penilaian-iksi` (mesin dan
    gaya isometrik yang sama dengan ilustrasi bangunan; adegan
    `penilaianIksi()` dan objek `ILUSTRASI` di skrip). Isinya papan penilaian
    raksasa (pengukur setengah lingkaran empat warna kategori IKSI, sama
    dengan token `kat-*`, jarum di "sangat baik", daftar periksa dua centang
    dan satu kosong), petugas berpapan catatan, saluran dengan pintu air di
    hulu, sawah. User minta vektor sendiri pengganti gambar bangunan ukur
    ("buat sendiri vektor yg menggambarkan penilaian iksi"). Papan dan petugas
    sengaja di kanan atas gambar, karena kiri bawahnya ditumpangi DasborMini;
    kalau adegan diubah, cek lagi di 1024, 1280, dan 1440 px. **Sejak 2
    Desember 2026 tidak dipakai lagi**, diganti ilustrasi tokoh (lihat entri
    "Ilustrasi Penilaian IKSI berganti tokoh" di bagian atas Keputusan desain).
  - Halaman /iksi (app/(publik)/iksi/page.tsx): KepalaHalaman (jejak Beranda ›
    Layanan › Penilaian IKSI), pengantar "Apa itu IKSI?" dengan angka kunci,
    kartu "Aplikasi Penilaian IKSI" berisi tombol "Mulai menilai", lalu pita hijau berisi alur
    empat langkah serta kartu bobot dan kategori (AlurIksi dan
    BobotKategoriIksi di iksi/rincian-iksi.tsx, isi section lama). Alamatnya
    sengaja /iksi, bukan /penilaian, yang sudah dipakai aplikasi (wajib masuk).
  - Tautan: `TAUTAN_IKSI` kini halaman publik /iksi; aplikasi menjadi
    `TAUTAN_MASUK_IKSI` (= RUTE_DASBOR). Menu Layanan > Penilaian IKSI, footer,
    dan sorotan beranda menuju /iksi; kotak cari punya entri "Mulai menilai
    IKSI" untuk yang mengetik "masuk" atau "login". /iksi terdaftar di
    `RUTE_PUBLIK` dan `HALAMAN_HERO_GELAP`.
  - **Tanpa kata "petugas" di teks publik IKSI** (29 November 2026, user:
    "masuk petugas" terasa aneh, pakai misalnya "mulai menilai"). Yang menilai
    disebut UPT Regional; tombol ke aplikasi berlabel "Mulai menilai" (kartu
    aplikasi di /iksi, kartu bobot, entri cari situs) dengan catatan "Perlu
    akun UPT Regional atau Administrator". Kata itu masih ada di alt foto
    galeri dan fungsi jembatan, karena di sana artinya orang di lapangan,
    bukan peran akun; kata kunci tersembunyi cari situs juga tetap memuatnya.
  - Kartu Akses cepat dihapus dari beranda: setelah sepuluh kartu bangunan
    naik ke atas, letaknya jauh di bawah sehingga tidak lagi "cepat", dan
    keempat tautannya (peta, IKSI, O & P, MATUR) sudah ada di navbar, sorotan
    IKSI, Informasi publik, ajakan MATUR, dan tombol WhatsApp melayang.
  - `KepalaHalaman` (kepala-halaman.tsx) kini dipakai /galeri dan /iksi;
    latarnya `LatarOrnamen` (dulu `LatarGaleri`, pindah dari folder galeri).

**Pemberitahuan diturunkan dari status penilaian, bukan tabel sendiri** (11
November 2026). Satu angka "menunggu tindakan Anda" tampil di empat tempat:
lonceng, menu Penilaian, judul tab peramban (`(3) Penilaian IKSI ...`), dan
panel teratas Dashboard. Administrator: penilaian berstatus `diajukan`. Petugas
UPT: berstatus `revisi`, ditambah kabar yang baru disetujui (14 hari).

| Berkas | Isi |
|---|---|
| `src/lib/pemberitahuan.ts` | tipe, `ringkasUntuk()` per peran, `kejadianBaru()` bahan toast, `waktuRelatif()` (murni, aman untuk klien) |
| `src/lib/data/pemberitahuan.ts` | `ambilPemberitahuan()`: 4 query bersamaan, disaring RLS |
| `src/app/api/pemberitahuan/route.ts` | GET JSON untuk tarikan berkala browser |
| `src/components/layout/pemberitahuan.tsx` | `PenyediaPemberitahuan`, `TombolPemberitahuan`, `segarkanPemberitahuan()` |
| `src/components/dasbor/panel-tindakan.tsx` | panel antrean verifikasi (admin) / perlu direvisi (UPT) |
| `src/components/dasbor/bilah-status.tsx` | sebaran status per periode di Dashboard |

- **Tidak ada pemberitahuan basi.** Begitu pengajuan diperiksa, ia hilang dari
  daftar sendiri. Tidak ada status "sudah dibaca" yang perlu dirawat; penanda
  "Baru" cukup membandingkan waktu kejadian dengan kapan lonceng terakhir
  dibuka (`localStorage`, per akun, memakai jam server).
- **Hitungannya semua periode**, karena pengajuan triwulan lalu tetap harus
  diperiksa walau Dashboard sedang menampilkan triwulan ini. Rinciannya
  ditampilkan sebagai tautan per periode ke papan Penilaian. Kartu "Menunggu
  Verifikasi" dan bilah Status Penilaian sebaliknya mengikuti periode terpilih.
- **Kapan diperbarui:** layout mengirim data bersama halaman (bersamaan dengan
  `ambilSesi()`, jadi tidak menambah waktu tunggu dan tidak berkedip), lalu
  browser menarik `/api/pemberitahuan` tiap menit, saat tab kembali dibuka,
  saat pindah halaman (paling sering tiap 5 detik), dan seketika setelah
  ajukan/setujui/kembalikan di form. Route Handler, bukan Server Action, supaya
  tarikan berkala tidak merender ulang halaman (gotcha 29).
- **Angka harus sama di mana pun.** Kartu dan bilah status dirender server, jadi
  begitu tarikan membawa angka baru, Dashboard dan papan Penilaian memanggil
  `router.refresh()`. Form penilaian sengaja tidak, karena menyegarkannya
  menarik ulang ribuan baris nilai. Penyegaran itu tidak berulang: datanya
  membawa angka yang sama dengan tarikan yang memicunya.
- **Toast hanya untuk kejadian pihak lain**: admin diberi tahu pengajuan masuk
  ("Pengajuan baru masuk", atau "Pengajuan ulang masuk" setelah revisi), UPT
  diberi tahu penilaiannya dikembalikan atau disetujui. Toast kini bisa memuat
  tautan (`tautan` di `OpsiToast`).
- **`ubahStatus` kini juga mencatat `diverifikasi_oleh/_pada` saat
  mengembalikan untuk revisi**, bukan hanya saat menyetujui. Itu yang membuat
  "Dikembalikan 2 jam lalu" dan label "Diajukan ulang" bisa ditampilkan.
- **Panel Dashboard bawaannya terlipat jadi satu baris** (12 November 2026,
  atas permintaan user): ringkasan + chip periode + tombol "Lihat daftar".
  Seluruh baris bisa diklik lewat lapisan `after:` tombolnya (chip diangkat
  `z-10` supaya tetap tautan). Dibuka dengan transisi `grid-template-rows`,
  isi yang terlipat `inert`. Pilihan buka/tutup diingat cookie `KUKI_ANTREAN`
  supaya tidak berkedip. Saat terbuka tampil 5 yang paling lama menunggu;
  "Tampilkan semua" membuka sampai 20 (`BATAS_ANTREAN`) di area bergulir, dan
  selebihnya diarahkan ke papan Penilaian. Chip periode dibatasi 3, sisanya
  "+N periode". Di layar sempit chip turun ke baris kedua dan tombolnya
  tinggal panah.
- **Penanda "ada yang baru" di panel itu** (12 November 2026): bila ada
  pengajuan (UPT: pengembalian) yang terjadi sesudah pengguna terakhir
  melihat, bingkai panel diberi garis cahaya berjalan (`.garis-jalan`, SVG
  `<rect pathLength=100>` dengan `stroke-dashoffset` beranimasi, supaya
  lajunya rata di kartu yang sangat lebar), label "N baru" dengan titik
  berdenyut, dan kalimat keduanya menyebut yang terbaru. Hilang begitu ada
  aksi: panel dibuka/ditutup, pengajuan atau chip periode diklik, atau lonceng
  dibuka. Patokannya SAMA dengan penanda "Baru" di lonceng (`dilihatPada`,
  `localStorage` per akun), jadi melihat di salah satu memadamkan keduanya.
  Saat panel dibuka, yang baru diletakkan paling atas berlabel "Baru" sampai
  panel ditutup. Dengan `prefers-reduced-motion` bingkainya kuning diam.
- Bila suatu saat butuh riwayat (siapa memeriksa apa, kapan), itu tabel log
  terpisah. Pemberitahuan ini sengaja tidak menyimpan apa pun.

Diuji 11 November 2026 lewat browser sungguhan dengan dua akun bersamaan
(admin + `upt.parakan`): kembalikan Gemblong → toast dan angka di sisi UPT,
ajukan ulang → toast di sisi admin, dan angka lonceng, menu, panel, kartu,
serta bilah status sama di tiap langkah.

**Login satu pintu.** UPT ditentukan dari **akun**, bukan dropdown saat login.
Lebih aman (tidak bisa salah/iseng pilih UPT lain) dan RLS jadi satu-satunya
sumber kebenaran.

**Skor dihitung ulang di server** saat simpan — angka kiriman browser tidak
dipercaya, supaya rekap & ekspor tidak bisa dimanipulasi dari klien.

**Register aset hanya diubah Administrator** (migrasi 0026, 6 November 2026).
Dulu petugas UPT boleh menambah dan mengubah aset di wilayahnya; kini mereka
hanya melihat. Di tabel Aset, ikon pensil jadi ikon mata, tombol Tambah
hilang, dan dialognya "Detail Aset" tanpa form, berisi `rincianAset()` yang
sama dengan kartu bangunan di form penilaian. Alasannya:

- Mengubah D.I. atau jenis sebuah aset ikut membuang nilai per bangunan aset
  itu begitu penilaian D.I. lamanya disimpan lagi, karena `simpanPenilaian`
  menyaring nilai terhadap register D.I.-nya. Petugas yang berniat merapikan
  bisa mengubah skor tanpa sadar.
- Tujuh jenis bangunan bersumber berkas GIS Dinas. D.I. dan ruas saluran
  yang disunting tangan kembali ke isi berkas tiap `npm run ganti-aset-gis`
  dijalankan.
- Tabel `aset` tidak mencatat siapa yang mengubah (beda dengan `aset_draf`).

Ditegakkan di tiga lapis: RLS (kuncinya, karena akun UPT bisa memanggil API
Supabase langsung), `tolakBukanAdmin()` di server action, dan tampilan.
⚠️ Pemeriksaan di server action bukan sekadar pesan yang lebih ramah: UPDATE
yang ditolak RLS tidak bergalat, hanya 0 baris yang kena, jadi tanpanya aksi
melapor "Aset diperbarui" padahal tidak ada yang tersimpan.

Konsekuensinya, daftar "Perlu Ditinjau" kini pekerjaan Administrator, dan
petugas UPT melaporkan temuannya di luar aplikasi. Bila bebannya terlalu
berat, jalan berikutnya alur usulan perbaikan (UPT mengajukan, admin
menyetujui), bukan membuka lagi izin ubah. Penilaian per bangunan tidak
terpengaruh: itu tabel `penilaian_aset_nilai`, bukan `aset`.

**Menyalin penilaian triwulan sebelumnya.** Kondisi jaringan jarang berubah
banyak antar triwulan, sedangkan satu UPT memegang sampai 175 D.I. berisi 158
indikator. Ada dua jalan, keduanya menghasilkan draf yang tetap harus diperiksa
dan diajukan seperti biasa:

| Jalan | Letak | Lingkup |
|---|---|---|
| Per D.I. | kartu di dalam form penilaian yang sedang dibuka | satu D.I., sumbernya dipilih dari riwayat D.I. itu |
| Satu periode sekaligus | tombol di sebelah pemilih periode, halaman Penilaian | seluruh D.I. dalam lingkup UPT yang sedang tampil |

**D.I. yang sudah punya penilaian di periode tujuan tidak pernah disentuh**, apa
pun statusnya. Karena itu tombolnya aman ditekan berulang kali dan draf yang
sedang dikerjakan orang lain tidak ikut tertimpa. Laporannya menyebut tiga
angka: berapa yang disalin, berapa dilewati karena sudah dinilai, dan berapa
D.I. yang tetap harus diisi tangan karena periode sumbernya juga kosong.

Salinan sekaligus dikerjakan **fungsi SQL** (`salin_penilaian_periode`), bukan
loop PostgREST dari server action: satu UPT bisa berarti puluhan ribu baris
`penilaian_aset_nilai` (D.I. terberat sendirian 5.197 baris), yang lewat HTTP
berarti ratusan permintaan berurutan dan hampir pasti kehabisan waktu di tengah
jalan.

**Pilihan sumber di dialog salin sekaligus diambil dari data**, lewat fungsi SQL
`periode_terisi` (migrasi 0024): hanya periode yang punya penilaian berisi dalam
lingkup UPT itu, masing-masing dengan jumlah D.I.-nya. Syarat "berisi"-nya sama
dengan fungsi salinnya (`jml_terisi > 0`), jadi periode yang tampil pasti punya
bahan. Periode SESUDAH periode tujuan ikut ditawarkan untuk pengisian susulan.
Saat dialog dibuka, yang terpilih adalah periode terdekat, dan triwulan
sebelumnya menang bila jaraknya sama. Dulu daftarnya dihitung mundur delapan
triwulan tanpa melihat data, sehingga yang ditawarkan sering periode kosong,
bahkan 2024 dan 2025 yang sebelum SIKSI dipakai.

⚠️ **Fungsi SQL itu TIDAK menghitung skor.** `total`, `skor_komponen`,
`jml_terisi`, dan `jml_indikator` disalin apa adanya bersama seluruh nilai yang
melahirkannya, jadi angkanya identik tanpa perlu meniru mesin skoring ke dalam
SQL. Meniru berarti punya dua sumber kebenaran untuk angka yang sudah
diverifikasi 0-mismatch terhadap Excel, dan cepat atau lambat yang satu akan
ketinggalan. Begitu salinannya dibuka lalu diajukan, `simpanPenilaian`
menghitung ulang semuanya dari katalog. Salinan per D.I. memang lewat jalur itu
sejak awal: nilainya dituang ke state form, lalu tersimpan lewat autosave biasa.

Penanda asal salinan (mis. lencana "Disalin dari Triwulan II") **belum dibuat**,
dan itu lubang yang disadari: satu UPT bisa "menyelesaikan" 175 D.I. dalam
sekali klik tanpa ke lapangan, dan Administrator yang memverifikasi tidak punya
cara membedakannya dari hasil survei sungguhan. Penanda `massal` pada nilai per
bangunan ada persis karena alasan yang sama.

**Hapus Penilaian Periode Ini** (dulu tombol merah "Reset periode" di sebelah
"Salin dari periode lain"; sejak 9 Desember 2026 bagian sendiri di dasar papan
Penilaian, lihat keputusan 9 Desember di atas) menghapus
penilaian satu periode dalam lingkup UPT yang sedang tampil, beserta seluruh
data turunannya lewat `on delete cascade`. Aturannya sama dengan hapus satu per
satu: admin bisa menghapus status apa pun, akun UPT hanya draf. Yang dihapus
hanya penilaian yang tampil saat dialog dikonfirmasi, jadi draf yang baru
dibuat petugas lain tidak ikut hilang. Tombol hapusnya baru aktif setelah kata
"hapus" diketik, karena letaknya bersebelahan dengan
aksi yang dipakai tiap triwulan dan satu salah klik bisa menghapus pekerjaan
ratusan D.I. Penghapusan dikirim per 25 penilaian supaya tidak kena batas waktu
Supabase.

**Hijau Excel untuk tombol yang berujung ke berkas Excel.** Varian tombol
`excel` (`--color-excel-600` = #107C41) dan `<IkonExcel>` dipakai tombol yang
berujung ke berkas .xlsx: **Unduh Excel Rekapitulasi** (membuka dialog, yang
tombol akhirnya "Unduh Excel"), **Unduh Excel Form Penilaian** di Hasil per
D.I., dan **Unduh Excel** di Data Aset Draf. Sampai 9 Desember 2026 ada juga
halaman dan menu Ekspor Excel, dengan tombol "Ekspor Excel" di Rekapitulasi
(6 November 2026, atas permintaan Dinas) yang cuma pindah ke halaman itu. Lambang
Excel dibungkus `<IkonExcel>` di `components/ui` — logo Microsoft Excel asli
tidak ada di Simple Icons (ikon merek Microsoft dicabut karena lisensi), jadi
yang dipakai lambang berkas Excel Font Awesome, dan kalau suatu saat diganti
cukup satu berkas yang disunting.

**Katalog indikator ada di kode** (`src/lib/iksi/catalog.ts`), bukan dibaca DB
tiap render: form 158 indikator jadi instan dan hitungannya bisa di-test.
Tabel `indikator` tetap di-seed untuk integritas FK & pelaporan SQL.

**Sub-pohon berbobot 0 disembunyikan** dari form, bukan sekadar di-disable.

**Tidak memakai Prisma (atau ORM lain).** Isolasi antar UPT bertumpu pada RLS,
yang bekerja lewat `auth.uid()` dari sesi Supabase Auth. Prisma menyambung
langsung ke Postgres sebagai role `postgres` tanpa membawa identitas pengguna —
`auth.uid()` menjadi `NULL` dan seluruh policy tidak berfungsi. Memakainya berarti
menulis ulang semua otorisasi di kode aplikasi, dan satu query yang lupa memfilter
`upt_id` langsung membocorkan data antar UPT. Koneksi Postgres langsung hanya
dipakai skrip migrasi/verifikasi yang memang dijalankan manual oleh admin.

**Ekspor membangun sheet dari nol**, bukan menimpa berkas template — supaya
jumlah baris bisa mengikuti filter UPT tanpa merusak merge di bawah tabel.

### Kecepatan (audit 29 September 2026)

Server Supabase ada di Singapura (`ap-southeast-1`), dan tiap permintaan ke
sana makan 100-200 ms pulang-pergi. Hampir semua rasa lambat datang dari
permintaan yang ANTRE satu per satu, bukan dari query yang berat. Yang diubah:

| Bagian | Sebelum | Sesudah |
|---|---|---|
| Pindah menu | layar diam sampai data tiba | `loading.tsx` tiap halaman: kerangka tampil seketika |
| Cek login tiap permintaan | `getUser()` di proxy + di halaman (2x ke server Auth) | `getClaims()`: token ES256 diperiksa lokal, JWKS di-cache 10 menit |
| `ambilSesi()` | dipanggil ulang oleh layout dan halaman | dibungkus `cache()`, sekali per permintaan |
| Buka form penilaian | 5-6 gelombang berurutan | sesi, isian, aset, riwayat diambil bersamaan |
| Data > 1000 baris | halaman ditarik satu per satu | `tarikSemua()`: halaman 1 + `count`, sisanya bersamaan |
| Autosave (tiap 2 detik) | ~10-20 permintaan berurutan + render ulang seluruh form | baca bersamaan, tulis bersamaan, tanpa render ulang |
| Geser slider | semua kartu di tab digambar ulang | hanya kartu itu (`memo` kini benar-benar bekerja) |
| Dasbor | Recharts ikut bundel awal | grafik dimuat belakangan (`next/dynamic`) |
| Kembali ke menu yang baru dibuka | selalu bertanya ke server | `staleTimes.dynamic: 30` |

⚠️ **Autosave SENGAJA tidak memanggil `revalidatePath`.** Lihat gotcha 29.
Kesegaran halaman lain dijaga `FormPenilaian`: bila ada simpanan, form
memanggil `router.refresh()` sekali saat ditinggalkan. Aksi yang mengubah
status (`ubahStatus`, `ulangiPenilaian`, dll.) tetap memanggil
`revalidatePath`, karena di situ halaman form MEMANG harus berubah (terkunci
setelah diajukan).

⚠️ **`staleTimes.dynamic: 30`** berarti perubahan dari pengguna LAIN bisa
baru tampil paling lama 30 detik kemudian saat berpindah menu. Perubahan milik
sendiri tidak terpengaruh: `revalidatePath`, `router.refresh()`, serta
login/keluar (mengubah cookie) mengosongkan cache itu. F5 selalu segar.

> **Uji kecepatan pakai `npm run build && npm run start`, bukan `npm run dev`.**
> Mode dev mengompilasi tiap halaman saat pertama dibuka dan mematikan
> prefetch, jadi selalu jauh lebih lambat dari yang akan dirasakan petugas.

### Paginasi, dropdown, dan pencarian (2 Oktober 2026)

Semua tabel dulu hanya punya tombol Sebelumnya/Berikutnya dan tulisan
`1 / 24`. Halaman 120 dari 233 (tabel Aset) berarti 119 kali klik. Komponen
yang dipakai sekarang, semuanya di `src/components/ui/` dan diekspor ulang
lewat `@/components/ui`:

| Komponen | Isi |
|---|---|
| `Paginasi` (`paginasi.tsx`) | `‹ Sebelumnya 1 … 4 [5] 6 … 24 Berikutnya ›`, kolom "Ke halaman" (muncul bila lebih dari 7 halaman), pilihan 25/50/100 baris, keterangan "Menampilkan 51–100 dari 11.637 aset" |
| `Pilihan` (`pilihan.tsx`) | dropdown kustom; kotak cari muncul sendiri bila opsinya lebih dari 10 (`AMBANG_CARI`), bisa dipaksa lewat prop `cari` |
| `KotakCari` (`kotak-cari.tsx`) | kotak cari seragam: tombol kosongkan, Esc, pemutar selagi server mencari, pintasan "/" |

Logika deret nomornya (`deretHalaman()` di `src/lib/paginasi.ts`) diuji
tersendiri di `paginasi.test.ts`. Dua aturannya disengaja: panjang deret
SELALU tetap (7 keping di layar lebar, 5 di ponsel) supaya tombol Berikutnya
tidak bergeser di bawah kursor setelah diklik, dan "…" tidak pernah dipakai
untuk menyembunyikan satu nomor saja.

| Tabel | Jenis paginasi | Catatan |
|---|---|---|
| Aset Irigasi | server (`?hal=&per=`) | kartu "Rincian per Jenis" kini bisa diklik untuk menyaring |
| Aset Draf | server (`?hal=&per=`) | penggulir tabelnya kembali ke atas tiap ganti halaman |
| Daerah Irigasi | server (`?hal=&per=&urut=`) | **dulu dipotong 500 baris** dari 577; judul kolom kini bisa diklik untuk mengurutkan |
| Rekapitulasi | tidak ada sejak 9 Desember 2026 (dulu browser) | semua baris dalam satu kotak gulir dengan satu baris Total; pilihan urutan (kode, nama, IKSI tertinggi/terendah) hanya mengubah layar, bukan berkas ekspor |
| Per Bangunan | browser | versi `ringkas` tanpa tulisan, karena kata Sebelumnya/Berikutnya sudah dipakai tombol pindah bangunan |

Papan Penilaian tidak dipaginasi (bentuknya kelompok kartu, bukan tabel),
tetapi tiap grup kini menampilkan 24 kartu dulu dengan tombol "Tampilkan 24
lagi" dan "Tampilkan semua". Hasil pencarian selalu tampil seluruhnya.

**Pindah halaman tidak lagi melempar ke puncak halaman.** Penyaring tabel
server diurus `useSaringanUrl()` (`src/lib/saringan-url.ts`) yang memanggil
`router.push(url, { scroll: false })`; letak gulirnya diatur `Paginasi`
lewat prop `jangkar`, yaitu ke awal tabel, dan hanya bila awal tabel itu
memang sudah tidak terlihat. Lihat gotcha 32.

**Halaman di luar jangkauan** (mis. alamat lama `?hal=40` setelah datanya
berkurang) tidak lagi menampilkan "Tidak ada aset" yang menyesatkan, tetapi
"Halaman 40 sudah tidak berisi aset" dengan tombol kembali ke halaman 1.
Menghapus satu-satunya baris di halaman terakhir Aset Draf otomatis mundur
satu halaman.

---

## Gotcha yang sudah menggigit (jangan terulang)

1. **`src/lib/supabase/types.ts` — baris tabel harus `type`, BUKAN `interface`.**
   postgrest-js mensyaratkan `Row extends Record<string, unknown>`; interface TS
   tidak punya index signature implisit → semua hasil `.select()` ter-infer `never`.
2. **Modul di `src/lib/data/` mengimpor kode server** (`next/headers`). Helper yang
   dipakai komponen `"use client"` harus tinggal di `src/lib/tampilan.ts` yang murni.
   Kalau tidak, build gagal dengan "You're importing a module that depends on next/headers".
3. **Next 16 typed routes**: setelah menambah route, jalankan `npx next typegen`
   sebelum `tsc --noEmit`.
4. **Next 16 mendeprekasi `middleware.ts`** → sekarang `src/proxy.ts` yang mengekspor `proxy()`.
5. **Regex di string TS butuh `\\.`** — satu backslash tereskap jadi `.` (karakter apa pun).
6. **Heredoc bash + JSX** merusak backslash & gagal parse. Pakai tool Write untuk file besar.
7. `@types/node` harus `^22` (vitest 5 menolak `^20`).
8. **ExcelJS menormalkan format angka** `\-` → `-` saat baca maupun tulis. Konstanta
   `FMT_AKUNTANSI` sengaja memakai bentuk ternormalisasi agar identik dengan template.
9. **Rekap & ekspor WAJIB urut `kode`, bukan `nama`.** Template memakai urutan
   nomenklatur (33230001…33230577). Sebagian D.I. diberi kode di akhir rentang
   (mis. `33230287` = "Aji Bandunggede"), jadi mengurutkan alfabetis menggeser
   seluruh 577 baris. Diverifikasi 577/577 cocok setelah diperbaiki.
10. **Kata sandi Postgres wajib di-URL-encode** (`#` → `%23`). Tanpa itu koneksi
    putus di karakter `#` dan gagal dengan pesan autentikasi yang menyesatkan.
11. **DDL harus lewat DIRECT_URL (port 5432)**, bukan pooler mode transaction
    (6543) — `CREATE TYPE` dsb. akan gagal di sana.
12. **Policy tabel referensi memakai `to authenticated`**, jadi pengunjung yang
    belum masuk tidak bisa membaca `upt`/`indikator`/`daerah_irigasi` sama sekali.
    Itu disengaja — semua halaman butuh login.
13. **tsx memperlakukan `.ts` sebagai CJS.** Skrip dengan top-level await harus
    berekstensi `.mts`, kalau tidak gagal `ERR_REQUIRE_ASYNC_MODULE`.
14. **Login memakai USERNAME, bukan email.** Supabase Auth tetap butuh email,
    jadi email diturunkan deterministik dari username: `<username>@temanggungkab.go.id`
    (lihat `src/lib/akun.ts`). Tidak ada tabel pencarian, jadi tidak ada endpoint
    yang bisa dipakai menebak username terdaftar. Konsekuensinya tidak ada alur
    "lupa kata sandi" lewat email — pengaturan ulang dilakukan Administrator.
    **Mengubah `DOMAIN_AKUN` akan memutus SELURUH akun yang sudah ada.**
15. **Periode disimpan sebagai `Triwulan I`…`Triwulan IV`**, bukan `TW I`.
    Parameter URL-nya juga `?triwulan=`, bukan `?tw=`. Excel sumber memakai
    singkatan "TW"; sistem ini sengaja memakai kata penuh.
16. **JANGAN kirim komponen React menembus batas server → klien.** Ikon lucide
    adalah objek `forwardRef`, bukan objek biasa. `src/lib/nav.ts` karena itu
    menyimpan `ikon` sebagai kunci string, dan `Shell` (klien) yang memetakannya
    ke komponen. Bug ini LOLOS dari `npm run build`, lint, dan uji halaman
    /masuk — hanya `npm run uji-halaman` yang menangkapnya.
17. **`formData.get()` mengembalikan `null`, bukan `undefined`,** untuk field
    yang tidak dirender. Skema Zod-nya harus `.nullish()`, bukan `.optional()` —
    `optional()` menolak null sehingga SELURUH form gagal divalidasi meski
    field lain sudah benar. Ini pernah membuat tombol Masuk diam saja tanpa
    pesan apa pun. Karena itu `masuk()` kini selalu menyisakan pesan umum bila
    galat validasi tidak punya tempat tampil.
18. **`pkill` tidak mempan mematikan `next dev` di Windows.** Server basi tetap
    memegang port 3000 dan melayani kode lama, sehingga perubahan seolah tidak
    berpengaruh. `Stop-Process` pun bisa ditolak "Access is denied" bila
    prosesnya lahir dari sesi lain. Cara yang paling andal:

    ```bash
    netstat -ano | grep ":3000" | grep LISTENING   # ambil PID-nya
    taskkill //PID <pid> //F                       # garis miring ganda di Git Bash
    ```

    Garis miring ganda itu wajib: Git Bash menerjemahkan `/PID` jadi path
    Windows sebelum sampai ke `taskkill`. Alternatif lain, `npm run e2e` memang
    otomatis memakai server yang sedang berjalan.
19. **`<dialog>` + Tailwind v4 = modal menempel di kiri atas.** Preflight
    Tailwind menyetel `margin: 0` ke SEMUA elemen, padahal `<dialog>` memusatkan
    dirinya lewat `margin: auto` bawaan browser. Komponen `Dialog` karena itu
    wajib memakai kelas `m-auto`.
20. **Next memasang route announcer ber-`role="alert"`** di tingkat dokumen,
    jadi `getByRole("alert")` di Playwright selalu ambigu. Batasi ke dalam
    `<form>` atau elemen induk yang spesifik.
21. **`"404: This page could not be found."` selalu ada di payload RSC** sebagai
    batas not-found bawaan Next, bahkan pada halaman yang sukses. Jangan
    dipakai sebagai penanda galat; andalkan status HTTP.
22. **Nomor yang ditampilkan berbeda dari berkas cetak — pastikan nomor asli
    tetap bisa dicari.** Nomor aset yang tampil berformat SIKSI (golongan + UPT),
    sedangkan petugas memegang Buku Aset yang nomornya lain. Karena itu
    `kode_buku` wajib ikut disertakan di query pencarian halaman Aset, dan nomor
    draf apa adanya wajib ikut masuk `teks_cari`. Tanpa itu, petugas yang
    mengetik nomor dari bukunya akan mendapat hasil nihil dan menyimpulkan
    asetnya hilang. Aturan umumnya: apa pun yang diubah dari berkas sumber harus
    tetap bisa ditemukan lewat bentuk aslinya.
23. **`.select()` di postgrest-js harus satu literal string utuh.** Menyambung
    dengan `+` membuatnya ter-infer `string` biasa, dan seluruh baris hasilnya
    jatuh ke `GenericStringError` — galatnya muncul jauh dari penyebabnya,
    di tempat baris itu dipakai.
24. **Galat form jangan hanya lewat toast.** Halaman Masuk dulu menyuarakan
    "Username atau kata sandi salah" sebagai toast saja. Toast hilang sendiri
    dalam beberapa detik, jadi petugas yang salah ketik melihat form yang
    seolah tidak bereaksi sama sekali. Pesan galat sebuah form ditulis DI DALAM
    form, ber-`role="alert"`, dan menetap sampai percobaan berikutnya. Dua uji
    Playwright memang mencari `form [role="alert"]` dan gagal selama pesannya
    cuma toast.
25. **React mengosongkan field tak terkendali setiap form action selesai.**
    Salah ketik kata sandi berarti username ikut terhapus dan harus diketik
    ulang. Field yang harus bertahan lintas percobaan wajib dikendalikan state.
26. **Dua elemen `sticky` yang sama-sama menempel di puncak akan bertindihan.**
    Bilah tab komponen dan kepala kartu bangunan sama-sama `sticky`. Tingginya
    tidak bisa ditulis tetap karena bilah tab membungkus jadi satu sampai tiga
    baris tergantung lebar layar, dan letaknya berbeda antara layar sempit (di
    bawah header aplikasi setinggi 56px) dan layar lebar (di puncak). Tingginya
    diukur `ResizeObserver` lalu dibagikan lewat CSS variable `--bilah-tab`.
27. **`<option>` berisi lebih dari satu potong tidak terbaca `Pilihan`.**
    `Pilihan` adalah dropdown kustom: `<select>` aslinya disembunyikan dan yang
    dibaca petugas adalah tombol berisi label hasil `opsiDariAnak()`. Dulu
    label hanya diambil bila `props.children` berupa string atau angka;
    `<option>{d.nama} ({d.kode})</option>` bagi React adalah ARRAY, sehingga
    labelnya jatuh ke NILAI option. Akibatnya dropdown Daerah Irigasi di dialog
    Aset menampilkan `287` — id baris di database — bukan nama D.I.-nya.
    Datanya tetap tersimpan benar karena select aslinya utuh; yang salah hanya
    yang dibaca manusia, dan itu justru dasar keputusannya. Sekarang isi option
    dirangkai rekursif lewat `teksAnak()`.
28. **`Pilihan` di dalam `Dialog` memunculkan scrollbar dan panelnya terpotong.**
    Panel melayang `Pilihan` berposisi `absolute`, sedangkan `Dialog` menyetel
    `max-h-[calc(100dvh-2rem)] overflow-y-auto` supaya isi yang panjang tetap
    muat di layar. Elemen berposisi absolut TETAP dihitung sebagai luapan oleh
    leluhur yang bisa digulir, jadi begitu dropdown dibuka, dialognya ikut
    tumbuh: scrollbar muncul di kanan dan ujung panelnya terpotong di tepi
    dialog. Makin panjang daftarnya makin parah, dan `daftarTahun()` yang
    berisi 7 tahun sudah cukup untuk memicunya.
    **Sudah dibetulkan (2 Oktober 2026):** panelnya kini `position: fixed`
    yang letaknya dihitung dari tombolnya, dan dititipkan lewat portal ke
    `<dialog>` terdekat (atau `<body>` di luar dialog). Panel fixed tidak
    dihitung sebagai luapan leluhur mana pun, jadi `Pilihan` aman dipakai di
    dalam dialog. JANGAN dititipkan ke `<body>` saat berada di dalam dialog
    modal: seluruh isi di luar dialog modal tidak bisa diklik maupun difokus.
    Panel juga membuka ke atas sendiri bila ruang di bawah tombol tidak cukup.
29. **`revalidatePath` APA PUN di server action merender ulang halaman yang
    sedang dibuka**, bukan hanya path yang disebut. Kode Next 16 sendiri
    menandainya `// TODO: only revalidate if the path matches`
    (`next/dist/server/web/spec-extension/revalidate.js`). Autosave dulu
    memanggil `revalidatePath("/penilaian")`, dan akibatnya tiap dua detik
    server menarik ulang SELURUH isi form (termasuk ribuan baris aset dan nilai
    per bangunan) lalu mengirimnya ke browser untuk dibuang, karena form
    memegang isiannya sendiri. Aksi yang dipanggil berulang dari halaman yang
    sama jangan memanggil `revalidatePath`.
30. **`memo` tidak ada gunanya bila induknya mengirim fungsi baru tiap render.**
    `KartuIndikator` sudah `memo` sejak awal, tetapi `onUbah={(v) => ...}` di
    induknya membuat tiap geseran slider menggambar ulang seluruh kartu di tab.
    Kartu kini menerima `(kode, nilai)` dan induk mengoper fungsi yang sama ke
    semua kartu.
31. **Perubahan yang dibuat SELAGI autosave berjalan dulu ikut hilang.** Begitu
    simpanan selesai, form menghapus tanda "belum tersimpan" tanpa melihat
    apakah ada isian yang berubah sementara itu, sehingga autosave berikutnya
    tidak pernah jalan. `kirim()` kini membandingkan penghitung perubahan
    (`nomorUbah`) sebelum dan sesudah menyimpan, dan hanya menghapus tandanya
    bila tidak ada yang berubah.
32. **`router.push` ke URL yang hanya beda query string tetap menggulir ke
    puncak halaman.** Segmen halaman dianggap berganti (kuncinya memuat search
    params), dan Next menggulir ke elemen pertama halaman bila elemen itu tidak
    terlihat (`ScrollAndMaybeFocusHandler` di `layout-router.js`). Di halaman
    Aset, mengklik Berikutnya di kaki tabel melempar petugas ke judul dan
    kartu angka, lalu ia harus menggulir turun lagi. Tabel yang menyimpan
    penyaringnya di URL wajib memakai `{ scroll: false }` dan mengatur gulirnya
    sendiri. Sebaliknya, `loading.tsx` TIDAK muncul saat hanya query string
    yang berubah (kunci batas Suspense-nya mengabaikan search params), jadi
    tanda tunggunya harus dari `useTransition` pemanggil: tabelnya diredupkan.
33. **Pencarian tertunda (debounce) jangan memakai `useSearchParams()` hasil
    tangkapan render.** Pencariannya berjalan lewat `setTimeout`, dan nilai
    tangkapan itu bisa sudah basi: penyaring yang diganti selama jeda akan
    terbatalkan diam-diam, termasuk tombol "Hapus semua penyaring" yang
    langsung dibatalkan pencarian yang menyusul 350 ms kemudian.
    `useSaringanUrl()` karena itu membaca `window.location.search` saat
    benar-benar menerapkan, dan mengenali kata kunci yang ia minta sendiri
    supaya ketikan yang masih berjalan tidak tertimpa hasil yang baru tiba.
34. **`className` pada `Pilihan` dulu tidak mengecilkan tombolnya.** Kelas
    seperti `h-9 text-xs` jatuh ke pembungkus, sedangkan tombolnya terpatok
    `h-10 text-sm`, sehingga di bilah penyaring dropdown tampil 4 px lebih
    tinggi dan berhuruf lebih besar daripada kotak cari di sebelahnya. Tombol
    kini `h-full` dan mewarisi ukuran huruf pembungkusnya; bawaannya tetap
    `h-10 text-sm` bila `className` tidak menyebut ukuran.
35. **Microsoft Edge memasang tombol mata sendiri di kolom kata sandi**
    (`::-ms-reveal`), di samping tombol mata buatan aplikasi. Munculnya hanya
    selagi sandi diketik manual (tidak saat diisi otomatis, dan hilang setelah
    kolomnya ditinggal), jadi mata terlihat dua "kadang-kadang" saja. Chromium
    biasa dan Chrome tidak punya tombol itu, sehingga Playwright bawaan tidak
    bisa memperlihatkannya; pakai `chromium.launch({ channel: "msedge" })`.
    Disembunyikan di `globals.css` (`input::-ms-reveal, input::-ms-clear`),
    berlaku untuk halaman Masuk dan dialog Atur Ulang Kata Sandi sekaligus.
36. **Huruf dari next/font yang variabelnya dipasang BUKAN di `<html>` wajib
    `@theme inline`.** Plus Jakarta Sans (situs publik) memasang
    `--font-plus-jakarta` pada div pembungkus. Di `@theme` biasa,
    `--font-jakarta: var(--font-plus-jakarta)` dihitung di `:root` tempat
    variabel itu belum ada, nilainya jadi tidak sah, dan halaman diam-diam
    tetap memakai Inter tanpa galat apa pun. Inter aman karena variabelnya
    di `<html>`. Periksa dengan `getComputedStyle(el).fontFamily`, bukan mata.
37. **`backdrop-filter` (dan `filter`, `transform`) menjadikan elemen wadah
    bagi turunan `position: fixed`.** Laci menu ponsel yang ditaruh di dalam
    `<header>` ber-`backdrop-blur` hanya setinggi header, bukan selayar.
    Karena itu `LaciMenu` dirender di luar `<header>` (`src/components/publik/navbar.tsx`).
    Pengecualiannya elemen akar: filter di `<html>` tidak mengurung elemen
    fixed, jadi filter kontras dan abu-abu panel Aksesibilitas dipasang di sana.
38. **Slider yang berhenti saat ada fokus di dalamnya bisa macet karena klik
    mouse.** Chrome memberi fokus ke tombol yang diklik, jadi setelah titik
    slide diklik, fokus tertinggal di tombol itu dan slider berhenti sampai
    pengunjung mengklik tempat lain ("kadang macet"). Hero kini hanya berhenti
    bila elemen yang difokus cocok dengan `:focus-visible`, yaitu fokus dari
    keyboard.
39. **Kontras tinggi jangan pakai `filter: contrast()`.** Filter itu mendorong
    abu-abu muda menjadi putih, sehingga garis tepi kartu (`ring-jt-garis`)
    dan latar `jt-salju` malah HILANG. Kontras dibuat dengan menimpa token
    `--color-jt-*` di `.jt-a11y-kontras .situs-publik`; ini berhasil karena
    utilitas Tailwind v4 merujuk `var(--color-...)`, bukan nilai warna jadi.
40. **Di Chrome 121+, `scrollbar-width`/`scrollbar-color` mematikan seluruh
    gaya `::-webkit-scrollbar`**, dan `scrollbar-color` diwariskan ke semua
    turunan. Thumb membulat dan margin jalur hanya bisa lewat
    `::-webkit-scrollbar`, jadi properti standar dipasang khusus Firefox lewat
    `@supports not selector(::-webkit-scrollbar)`. (Kelas lama `.scroll-halus`
    di aplikasi IKSI memasang keduanya, jadi di Chrome versi webkit-nya tidak
    berlaku.) Chromium headless Playwright menyembunyikan scrollbar; pakai
    `ignoreDefaultArgs: ["--hide-scrollbars"]` untuk memotretnya.
41. **Berkas `.prj` dari Dinas bisa salah.** Shapefile saluran berlabel derajat
    padahal angkanya UTM, gorong-gorong sebaliknya, batas D.I. tanpa `.prj`.
    `peta-impor.mjs` sengaja mengabaikan `.prj` dan menebak dari angka di
    header `.shp` (lebih dari 180 berarti UTM zona 49S). Jangan "memperbaiki"
    skrip supaya membaca `.prj` lagi.
42. **MapLibre memberi wadah peta `position: relative`** (CSS-nya dimuat setelah
    Tailwind), jadi `absolute inset-0` pada wadah itu diam-diam tidak berlaku dan
    tinggi peta jadi 0. Beri wadahnya ukuran sendiri (`size-full`).
43. **Gaya Liberty OpenFreeMap memenuhi konsol** dengan peringatan "Expected
    value to be of type number, but found null" (rank, admin_level, ref_length
    yang kosong) dan "Image ... could not be loaded" (ikon POI yang tidak ada di
    sprite). Keduanya ditangani di `peta-interaktif.tsx` (coalesce saat gaya
    dimuat, gambar kosong lewat `styleimagemissing`); ikon kita sendiri
    (`ikon-*`) jangan diisi gambar kosong, karena `addImage` berikutnya akan gagal.
    Uji peta di Playwright perlu `--enable-unsafe-swiftshader` supaya WebGL jalan.
44. **Kotak centang `sr-only` di dalam daftar bergulir wajib punya leluhur
    `relative` di barisnya.** `sr-only` = `position: absolute`; tanpa leluhur
    berposisi di dalam daftar, kotaknya diletakkan relatif terhadap panel luar di
    posisi daftar yang belum digulir. Begitu barisnya diklik (fokus pindah ke
    kotak itu), browser menggulir panel luar, walau `overflow-hidden`, supaya
    kotak itu terlihat: isi panel naik dan bagian bawahnya putih kosong (terjadi
    di panel /peta, 26 November 2026). Perbaikannya `relative` pada `<label>`
    baris dan `overflow-clip` (bukan `overflow-hidden`) pada panelnya, karena
    kotak `overflow: clip` sama sekali tidak bisa digulir.
45. **Kelas Tailwind baru di komponen kadang tidak ikut terbentuk di server
    dev.** Perubahan JSX langsung tampil, tetapi CSS tidak dibangun ulang, jadi
    kelas yang belum pernah dipakai di mana pun (mis. `lg:max-w-[40rem]`) sama
    sekali tidak berefek. Terjadi 26 November 2026 di hero.tsx (Turbopack,
    folder OneDrive). Cara cek: cari nama kelasnya di berkas CSS yang dimuat
    halaman. Pemicunya: simpan `src/app/globals.css` dengan perubahan kecil
    (komentar pun cukup), atau mulai ulang `npm run dev`.
46. **Berkas GIS Dinas bisa berganti susunan kolom tanpa berganti jenis.**
    27 November 2026 berkas saluran berubah dari 3 kolom (`Fungsi Sal`,
    `Nama DI`) menjadi 31 kolom (`Idt_salur`, `NAME`, `Nama Bang`, ...). Skrip
    lama tetap jalan tanpa galat, tetapi akan menghasilkan 4.613 ruas tanpa
    D.I. dan semuanya berfungsi "lainnya". Kini tiap lapisan di
    `peta-impor.mjs` punya daftar `wajib`; kolom yang hilang menghentikan
    skrip dengan pesan berisi kolom yang ada. Kalau skrip berhenti di sini,
    sesuaikan `baca` lapisannya, jangan hapus pemeriksaannya.
47. **Mengganti isi gambar di public/ tidak langsung terlihat lewat
    `next/image`.** Next 16 menyimpan hasil optimasi 4 jam
    (`images.minimumCacheTTL` bawaan 14400) dan tidak punya cara membatalkan
    cache itu; alamat `/img/jagateman/logo.png` yang sama terus menyajikan
    logo lama (terjadi saat J diganti, 27 November 2026). Gambar yang isinya
    bisa berganti dipakai lewat static import (`src/lib/publik/logo.ts`):
    alamatnya berisi hash isi berkas, jadi otomatis baru. Ikon `src/app/icon.png`
    aman karena Next sudah menempelkan hash di alamatnya.
48. **Next 16 tidak menggulir untuk tautan ke alamat yang sama persis.**
    Navigasi dianggap pindah jangkar hanya bila #-nya BERBEDA
    (`onlyHashChange` di `next/dist/client/components/segment-cache/navigation.js`).
    Gejalanya (keluhan user "Tentang Kami kadang gamau diklik"): klik
    "Tentang Kami" kedua kalinya setelah menggulir ke atas diam saja karena
    alamat sudah `/#tentang`; "Beranda"/logo di tengah beranda diam saja, dan
    bila alamat masih `/#tentang` malah melompat ke bagian Tentang. Kini klik
    ke halaman yang sedang dibuka ditangani `gulir-jangkar.ts`
    (`klikTautanHalamanSama` di onClick, `TautanJangkar` untuk komponen
    server seperti footer, `gulirHalamanSama` di kotak cari): gulir ke
    jangkar atau ke puncak, alamat diperbarui lewat `history.pushState`.
    Tautan jangkar baru ke halaman yang sama wajib lewat salah satunya.
49. **Di Vercel, `usePathname()` beranda bisa bernilai `/index` saat render
    server.** Build lokal merender beranda dengan alamat `/` (payload RSC
    `"c":["",""]`), tetapi halaman yang dibuat ulang Vercel lewat ISR
    (`revalidate` 1 jam) dirender dengan `/index` (`"c":["","index"]`).
    Next mengambil alamat itu dari `req.url` (`prepareInitialCanonicalUrl`),
    sedangkan browser membaca `window.location` = `/`. Gejalanya (keluhan user
    28 November 2026, "kadang pas pertama buka navbarnya kayak sudah
    digulir"): HTML berisi navbar putih, browser ingin transparan, dan React
    TIDAK membetulkan atribut yang berbeda saat hidrasi, jadi navbar putih
    tertinggal di puncak beranda sampai pengunjung menggulir lalu kembali ke
    atas. "Kadang" karena selepas deploy HTML-nya masih hasil build (benar),
    salah lagi setelah Vercel membuatnya ulang; masuk lewat klik logo dari
    halaman lain dan `npm run dev` selalu benar. Navbar kini membaca alamat
    lewat `useJalurHalaman()` (`/index` dianggap `/`). Komponen publik lain
    yang menggambar sesuatu berdasarkan `usePathname()` wajib memakai
    normalisasi yang sama.
50. **`scroll-padding` berisi calc() berpersen tidak bisa dibaca sebagai
    piksel.** `getComputedStyle(el).scrollPaddingInlineStart` mengembalikan
    ekspresinya, jadi `parseFloat` menghasilkan NaN. Gejalanya (korsel galeri
    beranda, 28 November 2026): geser otomatis diam di kartu pertama, karena
    posisi tujuan meleset sejauh jarak tepi lalu di-snap balik ke kartu yang
    sama. Posisi kartu kini diukur relatif terhadap kartu pertama, yang
    menempel di posisi gulir 0 (`geser` di korsel-galeri.tsx).
51. **Next 16 ikut menggulir halus saat PINDAH HALAMAN** bila `<html>`
    ber-`scroll-behavior: smooth` (situs publik memasangnya untuk #jangkar).
    Halaman baru tampil dari posisi gulir lama lalu meluncur ke atas, dan
    navbar beranda sempat putih sebelum transparan. Next 15 dulu mematikannya
    sendiri; Next 16 hanya bila `<html>` diberi `data-scroll-behavior="smooth"`
    (kini dipasang di src/app/layout.tsx). Gulir ke #jangkar di halaman yang
    sama tetap halus. Peringatan "Detected `scroll-behavior: smooth`" di konsol
    dev menandai atribut ini hilang.
52. **Dialog yang ditutup dengan Esc mengembalikan fokus ke pemicunya
    lengkap dengan `:focus-visible`.** Esc dihitung interaksi papan ketik,
    jadi kartu yang tadinya diklik tetikus kini tampak "difokus papan ketik".
    Gejalanya (keluhan user "kadang berhenti sendiri", 28 November 2026):
    korsel galeri beranda, yang berhenti selama fokus papan ketik ada di
    dalamnya, diam terus setelah modal album ditutup dengan Esc sampai
    pengunjung mengklik tempat lain. Fokus kini hanya dihitung bila tombol
    Tab dipakai setelah klik/ketukan terakhir (`lewatPapanKetik` di
    korsel-galeri.tsx). Catatan: dugaan awal bahwa menggulir halaman dengan
    roda tetikus membuat pointerleave tidak terkirim TERNYATA SALAH; di
    Chromium pointerleave tetap terkirim dan `:hover` ikut diperbarui.
53. **Server dev kadang tidak membuat kelas Tailwind yang baru ditulis.**
    HTML-nya sudah memuat kelas baru, tetapi CSS yang disajikan masih versi
    lama, jadi kelasnya tidak berefek (29 November 2026: `-mb-32`,
    `sm:-mb-40`, `sm:pb-44` di /iksi terhitung 0 px, padahal kelas dari edit
    sebelumnya ada). Diduga pemantau berkas melewatkan perubahan (folder
    proyek ada di OneDrive). `touch src/app/globals.css` TIDAK cukup karena
    isinya tidak berubah. Yang berhasil: ubah isi globals.css sebentar (mis.
    tambah satu baris komentar), tunggu CSS terbangun ulang, lalu kembalikan
    persis; atau mulai ulang `npm run dev`. Cara memeriksa: cari kelasnya di
    berkas CSS `[root-of-the-server]` yang dirujuk HTML. Build produksi tidak
    terkena karena selalu memindai ulang semua berkas.
54. **`cn()` (tailwind-merge) membuang `leading-*` yang ditulis SEBELUM kelas
    ukuran huruf.** tailwind-merge menganggap `text-lg`, `text-[0.9rem]`,
    dst. ikut mengatur tinggi baris (warisan Tailwind v3), jadi
    `cn("leading-snug", "text-lg")` menjadi `"text-lg"` saja. 1 Desember
    2026 ini membuat judul kartu album galeri (beranda dan /galeri) bertinggi
    baris 28 px, bukan 24,75 px, setelah kelasnya dipecah ke beberapa argumen
    `cn`. Taruh `leading-*` di argumen PALING AKHIR (atau pakai modifier
    `text-sm/snug`). String className biasa tanpa `cn` tidak terkena.
    Ketahuan lewat skrip pembanding produksi vs lokal (posisi, ukuran, huruf,
    warna tiap teks/gambar) yang dipakai untuk memastikan perubahan khusus
    ponsel tidak menggeser tampilan >= 640 px.
55. **GeoJSON besar di MapLibre 5 membekukan utas utama, juga lewat URL.**
    `setData(objek)` menjalankan serialisasi MapLibre (fungsi `serialize`,
    terlihat sebagai `aE` di profil produksi) atas seluruh objek di utas
    utama: ±1,7 s di HP kelas menengah untuk 6,6 MB. Memberi URL tidak
    menolong banyak, karena worker mengirim balik data hasil unduhannya ke
    utas utama (`loadData` di geojson_worker_source.ts). Untuk data sebesar ini
    pakai ubin vektor (lihat "Optimasi kecepatan situs publik"). Saat mengukur
    peta dengan Playwright, luncurkan Chromium dengan
    `--use-angle=d3d11 --ignore-gpu-blocklist`: tanpa itu WebGL berjalan di
    SwiftShader (CPU) dan waktu gambar peta jauh lebih buruk dari perangkat
    sungguhan.
56. **`next build` gagal `EBUSY ... rmdir .next\static\chunks`** bila ada
    proses (termasuk shell yang direktori kerjanya) di dalam `.next`, atau
    `next start` dari build sebelumnya masih jalan. Keluar dari folder itu /
    matikan servernya dulu, lalu ulangi.
57. **Server dev bisa menyajikan CSS Tailwind basi** (2 Desember 2026): kelas
    baru di JSX sudah tampil di elemen, tetapi aturannya tidak ada di CSS
    (contoh `w-100`, `bottom-11`, `left-[calc(100%-1px)]`, bahkan
    `tracking-[0.06em]` halaman Masuk), padahal pemindai Tailwind menemukannya.
    Menyentuh `globals.css` tidak menolong; proyek ini di folder OneDrive.
    Tanda-tandanya: ukuran/posisi elemen tidak berubah walau kelasnya benar.
    Cek dengan mencari aturan kelas itu di TEKS lembar CSS yang disajikan
    (ambil href `link[rel=stylesheet]`, unduh, cari string). Jangan lewat
    `document.styleSheets[].cssRules`: aturan Tailwind v4 bersarang di
    `@layer`, jadi `selectorText` tingkat atas tidak pernah cocok dan hasilnya
    selalu tampak "basi". Obatnya: matikan lalu jalankan ulang `npm run dev`
    (terbukti 7 Desember 2026: server baru menyajikan semua kelas). Untuk memverifikasi tanpa
    mengganggu server user: susun CSS segar (`compile` dari `@tailwindcss/node`
    atas globals.css + `new Scanner(...).scan()` dari `@tailwindcss/oxide` atas
    src) lalu suntikkan ke halaman Playwright lewat `addStyleTag`.
58. **Kolom Keterangan Form Penilaian tidak selalu satu sel per indikator**
    (7 Desember 2026). Kebanyakan memang M:N digabung sepanjang dua baris
    indikatornya, tetapi sebagian berupa SATU blok untuk sekelompok
    indikator, mis. M307:N311 "Cangkul, sabit, garuk, ..." yang dipakai
    bersama judul III.1.1 dan kedua indikatornya. Menulis ke sel mana pun
    di blok itu menimpa sel induknya. Ekspor Hasil Penilaian per D.I. karena itu
    mengumpulkan catatan per blok (`blokKeterangan()`), membaca teks
    bawaannya sekali, dan memberi nomor indikator ("Catatan i: ...") bila
    bloknya dipakai bersama. ExcelJS `getCell()` pada sel anak gabungan
    mengembalikan isi INDUKNYA, jadi test yang membaca sel anak bisa lolos
    walau tulisannya mendarat di baris lain: periksa `cell.master.address`.
59. **ExcelJS menulis rentang cetak `$A1:$N439` dari `printArea: "A1:N439"`**
    (barisnya relatif). Ia sekadar menempelkan "$" di depan tiap ujung, jadi
    tulis `A$1:N$439` untuk mendapat `$A$1:$N$439` seperti tulisan Excel.
    ExcelJS juga menulis `fullCalcOnLoad` tetapi tidak membacanya kembali
    (`calcProperties` selalu `{}` setelah dimuat): periksa lewat
    `xl/workbook.xml` di dalam zip (JSZip), bukan lewat objek workbook.
60. **Berkas yang dibaca lewat `fs` saat permintaan datang harus ikut
    terlacak ke fungsi server Vercel.** Templat ekspor Form Penilaian
    (`src/lib/ekspor/templat/`) diikutkan lewat `outputFileTracingIncludes`
    di next.config.ts. Buktikan setelah `next build`: path templatnya harus
    ada di `.next/server/app/api/hasil/ekspor/route.js.nft.json`.
61. **Kotak angka terkendali yang menampilkan 0 sebagai kosong memakan
    ketikan.** `<input type="number" value={v === 0 ? "" : v}>` dengan
    `onChange` → `Number(teks) || 0`: angka 0 yang diketik pertama langsung
    lenyap (0 → kosong), jadi "0,5" tersimpan 5; ketikan setengah jadi seperti
    "12," dilaporkan peramban sebagai "" lalu ikut terhapus. Pegang TEKS
    ketikan di state sendiri, baca angkanya terpisah (`bacaAngkaDesimal()` di
    utils.ts, terima koma maupun titik), dan rapikan tampilannya saat blur.
    (Contohnya dulu `IsianHa` di panel-areal.tsx, kini dihapus bersama tab Areal Terdampak.)
62. **Format bersyarat ExcelJS: isi warna latar dxf di `fgColor` DAN
    `bgColor`.** Untuk isian solid di aturan format bersyarat, Excel
    mengambil warnanya dari `bgColor`, sebagian aplikasi lain dari
    `fgColor`; contoh di dokumentasi ExcelJS hanya memakai `bgColor`.
    Tipe `Worksheet` ExcelJS 4.4 juga belum memuat `conditionalFormattings`
    (padahal terbaca dari berkas), dan bagian gaya yang tidak ada terbaca
    `null`, bukan `undefined`. Sheet hasil ekspor Form Penilaian bernama
    `sheet2.xml` di dalam zip (nomor sheet templat), bukan `sheet1.xml`.
63. **Rute API yang dipanggil pengunjung publik wajib dikecualikan dari matcher
    proxy.** `perbaruiSesi` mengalihkan setiap permintaan tanpa sesi ke /masuk,
    termasuk POST dari `fetch` di halaman publik, sehingga pencatat kunjungan
    gagal diam-diam. /api/kunjungan dikecualikan persis (`api/kunjungan$`) di
    src/proxy.ts. Uji: POST tanpa cookie ke server dev harus dijawab rute itu
    sendiri (sebelum migrasi 0027: 503 JSON), bukan 307 ke /masuk.
64. **`transition-[visibility]` dua arah membuat SEMUA gerak di dalamnya jatuh
    ke main thread.** Saat membuka, bingkai pertama transisi visibility masih
    `hidden` (nilai awal), padahal transform dan opacity anak-anaknya mulai di
    bingkai itu. Chrome menilai gerak itu "tidak berefek" (kode 131072,
    CompositorPropertyAnimationsHaveNoEffect) dan menjalankannya di main thread
    sampai selesai, jadi tersendat begitu main thread sibuk. Pasang transisi
    visibility hanya saat MENUTUP: `buka ? "visible" : "invisible
    transition-[visibility] duration-300"` (laci menu, navbar.tsx). Cara
    memeriksa: rekam jejak dengan kategori `blink.animations`, lihat event
    "Animation" berargumen `compositeFailed` (hanya animasi yang gagal yang
    tercatat).
65. **Seret berbasis pointer di elemen `touch-action: none` tetap meninggalkan
    fling.** Gulirnya disaring, tetapi `GestureFlingStart` dari seretan yang
    dilepas cepat sudah ditangkap FlingController sebelum disaring. Ketukan
    berikutnya (dalam ±1 detik) dianggap penghenti fling, jadi tidak menjadi
    `click`: tombol harus diketuk dua kali. Obatnya: pendengar `touchmove`
    tidak pasif yang memanggil `preventDefault()` di pegangan seret. Dipasang
    di kepala `LembarBawah` dan tombol Aksesibilitas. Terukur: ketukan pertama
    sesudah seret cepat 1/4 berhasil tanpa ini, 4/4 dengan ini.
66. **Jangan menghitung letak elemen fixed dari `window.innerHeight` di
    ponsel.** Nilainya berubah setiap bilah alamat muncul atau hilang saat
    digulir (ada event resize). Tambat dengan `bottom`/`top` CSS, dan bila
    perlu tinggi layar pakai `document.documentElement.clientHeight`, yang
    tetap.
67. **Menguji sentuhan dengan Playwright headless.**
    - `Input.synthesizeScrollGesture` bersumber sentuh tidak mengirim
      `touchmove` sama sekali dan tidak menggulir, bahkan di halaman kosong.
    - `Input.dispatchTouchEvent` mengirim event-nya tetapi tidak menghasilkan
      gulir bawaan. Uji keputusan pengendali lewat `defaultPrevented`.
    - Begitu ada pendengar `touchmove` tidak pasif, tiap panggilan CDP makan
      ±45 ms. Uji lemparan wajib memberi `timestamp` eksplisit.
    - Hati-hati, user agent perangkat Playwright (Pixel 7, iPhone 13) tidak
      dikenali `apakahBot()`. Membuka build produksi lokal (`next start`)
      dengan emulasi itu ikut MENCATAT kunjungan ke `kunjungan_harian` produksi
      (8 Desember 2026: uji tampilan ponsel di build lokal hampir pasti ikut
      tercatat untuk tanggal itu; isi tabelnya belum diperiksa). Uji di server
      dev (tidak mencatat), atau pakai user agent berisi "HeadlessChrome".
68. **React meneruskan `onClose` dialog anak ke dialog induknya.** Di DOM,
    peristiwa `close` tidak menggelembung, tetapi React 19 hanya menahan
    `scroll`/`scrollend` di targetnya (dicek di react-dom-client,
    `accumulateTargetOnly`); `close`, `cancel`, `load`, dan sejenisnya tetap
    dikirim ke penangan di semua leluhurnya di pohon React, juga lewat portal.
    Tanpa pengaman, menutup foto layar penuh galeri (dialog di dalam modal
    album) ikut memanggil `onTutup` album. Kini induk memeriksa
    `e.target === e.currentTarget` dan anak memanggil `e.stopPropagation()`.
69. **Jangan menjalankan `npx prettier`.** Proyek ini tidak memakai Prettier
    (tidak ada di package.json). npx mengunduh versi terbaru dari luar lalu
    memformat ulang SELURUH berkas dengan lebar 80 kolom, jauh dari gaya berkas
    di sini. 9 Desember 2026 sempat terjadi pada kartu-indikator.tsx dan
    dipulihkan dari HEAD. Rapikan tangan, lalu cukup `npx eslint <berkas>`.
70. **Kepala dan Total tabel yang menempel butuh kotak gulir sendiri.**
    `position: sticky` menempel pada leluhur bergulir terdekat. Pembungkus
    `overflow-x-auto` sudah menjadi kotak gulir (overflow-y ikut dihitung
    auto), jadi `thead sticky top-0` di dalamnya tidak pernah menempel saat
    halamannya yang digulir. Beri kotak itu tinggi maksimum dan
    `overflow-auto` (lihat `TabelRekap`). Latar `thead`/`tfoot` harus pekat:
    latar sel kepala yang tembus pandang (bg-brand-50/60) ditumpuk di atasnya,
    dan tanpa itu baris yang lewat di bawahnya ikut terlihat.
