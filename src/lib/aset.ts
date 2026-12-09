import type { AtributAset, JenisAset } from "@/lib/supabase/types";
import { formatAngkaPotong, formatPanjang } from "@/lib/utils";

/**
 * Aset tanah: golongan 02, BAB IV Buku Aset.
 *
 * Seluruhnya dihapus dari database atas keputusan Dinas (9 Desember 2026),
 * karena penilaian IKSI tidak menilai tanah (scripts/hapus-aset-tanah.mjs).
 * Jenisnya masih ada di enum `jenis_aset` database, jadi masih ada di
 * `JenisAset`.
 */
export type JenisAsetTanah =
  | "tanah_saluran"
  | "tanah_bangunan_saluran"
  | "tanah_saluran_ma"
  | "tanah_lambiran_sungai"
  | "tanah_lambiran_saluran"
  | "tanah_rumah"
  | "tanah_tidak_tersedia_kib"
  | "jalan_inspeksi";

/**
 * Jenis aset yang boleh ada di menu Aset Irigasi dan form penambahan aset.
 *
 * Sama dengan enum `jenis_aset` di database, dikurangi dua kelompok:
 *   - `bendung_baru`, yang ditambahkan migrasi 0017 semata-mata sebagai wadah
 *     berkas draf .dbf;
 *   - seluruh aset tanah (`JenisAsetTanah`), yang sudah dihapus.
 * Tipe ini yang menjaga keduanya tidak muncul lagi, bukan kedisiplinan orang
 * yang mengeditnya.
 */
export type JenisAsetResmi = Exclude<JenisAset, "bendung_baru" | JenisAsetTanah>;

/**
 * Label dan konteks tiap jenis aset irigasi.
 *
 * Mengikuti Tabel 2.2 "Daftar Kodefikasi Tipe Bangunan Irigasi" pada
 * Buku Aset Irigasi 2026. `kodeTipe` adalah segmen tipe pada nomor aset
 * (mis. `33.23.010306.01538.[01]001.2002` → 01 = Bendung).
 */
export interface InfoJenisAset {
  label: string;
  /** Bentuk singkat untuk lencana dan kolom sempit. */
  singkat: string;
  kodeTipe: string;
  /** Bab/seksi pada buku sumber. */
  seksi: string;
  keterangan: string;
  /** Aset tanah tidak memakai nomenklatur. */
  punyaNomenklatur: boolean;
}

export const JENIS_ASET: Record<JenisAset, InfoJenisAset> = {
  bendung: {
    label: "Bendung",
    singkat: "Bendung",
    kodeTipe: "01",
    seksi: "3.1",
    keterangan: "Bangunan utama pengarah/penangkap air",
    punyaNomenklatur: true,
  },
  /**
   * Bendung versi berkas GIS `SDY bendung Kab.dbf`, khusus menu Aset Draf.
   *
   * Bukan tipe bangunan tersendiri di Buku Aset, jadi `kodeTipe` dan `seksi`-nya
   * sama dengan Bendung. Dibuat sebagai jenis terpisah dari `bendung` supaya
   * menu Aset Draf (bahan pembanding) tidak pernah menimpa data resmi di menu
   * Aset Irigasi. Labelnya sengaja sama, "Bendung": kartu pembanding lawannya
   * (`01.BENDUNG.xlsx`) sudah dihapus, jadi tidak ada lagi yang perlu
   * dibedakan namanya di layar.
   */
  bendung_baru: {
    label: "Bendung & MA",
    singkat: "Bendung",
    kodeTipe: "01",
    seksi: "3.1",
    keterangan: "Bendung versi berkas GIS",
    punyaNomenklatur: true,
  },
  sadap: {
    label: "Bangunan Sadap / Bagi",
    singkat: "Sadap",
    kodeTipe: "03",
    seksi: "3.3",
    keterangan: "Pengatur dan pembagi debit air ke saluran",
    punyaNomenklatur: true,
  },
  saluran: {
    label: "Saluran Irigasi",
    singkat: "Saluran",
    kodeTipe: "02",
    seksi: "3.2",
    keterangan: "Saluran pembawa (primer / sekunder)",
    punyaNomenklatur: true,
  },
  saluran_pelimpah: {
    label: "Saluran Pelimpah",
    singkat: "Pelimpah",
    kodeTipe: "04",
    seksi: "3.4",
    keterangan: "Saluran pembuang kelebihan debit air",
    punyaNomenklatur: true,
  },
  talang: {
    label: "Talang Air",
    singkat: "Talang",
    kodeTipe: "05",
    seksi: "3.6",
    keterangan: "Bangunan pelengkap penyeberang air",
    punyaNomenklatur: true,
  },
  gorong_gorong: {
    label: "Gorong-gorong",
    singkat: "Gorong",
    kodeTipe: "06",
    seksi: "3.7",
    keterangan: "Bangunan pelintasan di bawah jalan/tanah",
    punyaNomenklatur: true,
  },
  terjunan: {
    label: "Terjunan",
    singkat: "Terjunan",
    kodeTipe: "07",
    seksi: "3.5",
    keterangan: "Bangunan peredam energi pada topografi curam",
    punyaNomenklatur: true,
  },
  bangunan_pengaman: {
    label: "Bangunan Pengaman Saluran",
    singkat: "Pengaman",
    kodeTipe: "08",
    seksi: "3.9",
    keterangan: "Talud dan bangunan pengaman saluran",
    punyaNomenklatur: false,
  },
  /*
   * Aset tanah (golongan 02, BAB IV). Seluruhnya DIHAPUS dari database atas
   * keputusan Dinas (9 Desember 2026), karena penilaian IKSI tidak menilai
   * tanah; lihat scripts/hapus-aset-tanah.mjs. Labelnya tetap di sini hanya
   * karena enum `jenis_aset` di database masih memuat jenisnya. Jenis ini
   * tidak ada di URUTAN_JENIS, jadi tidak bisa dipilih di menu mana pun.
   */
  tanah_rumah: {
    label: "Tanah Rumah",
    singkat: "T. Rumah",
    kodeTipe: "11",
    seksi: "4.1",
    keterangan: "Lahan rumah dinas penjaga pintu air, staf, atau pos pengamatan",
    punyaNomenklatur: false,
  },
  tanah_saluran: {
    label: "Tanah Saluran",
    singkat: "T. Saluran",
    kodeTipe: "12",
    seksi: "3.8",
    keterangan: "Lahan sempadan untuk akses pemeliharaan dan pengamanan saluran",
    punyaNomenklatur: false,
  },
  tanah_bangunan_saluran: {
    label: "Tanah Bangunan Saluran",
    singkat: "T. Bang. Sal.",
    kodeTipe: "12",
    seksi: "4.2",
    keterangan: "Lahan bangunan saluran irigasi",
    punyaNomenklatur: false,
  },
  tanah_saluran_ma: {
    label: "Tanah Saluran dari Mata Air",
    singkat: "T. Sal. MA",
    kodeTipe: "13",
    seksi: "4.3",
    keterangan: "Lahan sempadan saluran yang bersumber dari mata air",
    punyaNomenklatur: false,
  },
  tanah_lambiran_sungai: {
    label: "Tanah Lambiran Sungai",
    singkat: "T. Lamb. Sungai",
    kodeTipe: "14",
    seksi: "4.4",
    keterangan: "Lahan lambiran di tepi sungai",
    punyaNomenklatur: false,
  },
  tanah_lambiran_saluran: {
    label: "Tanah Lambiran Saluran",
    singkat: "T. Lamb. Saluran",
    kodeTipe: "15",
    seksi: "4.5",
    keterangan: "Lahan lambiran di tepi saluran irigasi",
    punyaNomenklatur: false,
  },
  tanah_tidak_tersedia_kib: {
    label: "Tanah Tidak Tersedia KIB",
    singkat: "T. Tanpa KIB",
    kodeTipe: "16",
    seksi: "4.6",
    keterangan: "Tanah yang belum memiliki Kartu Inventaris Barang",
    punyaNomenklatur: false,
  },
  jalan_inspeksi: {
    label: "Jalan Inspeksi",
    singkat: "Jalan Insp.",
    kodeTipe: "17",
    seksi: "4.7",
    keterangan: "Tanah jalan inspeksi jaringan irigasi",
    punyaNomenklatur: false,
  },
};

/**
 * Urutan tampil, sekaligus jenis yang bisa dipilih di saringan dan form
 * tambah aset pada menu Aset Irigasi.
 *
 * Hanya bangunan (BAB III). Aset tanah (BAB IV) sengaja tidak ada lagi: sudah
 * dihapus dari database atas keputusan Dinas (9 Desember 2026), karena
 * penilaian IKSI tidak menilai tanah.
 */
export const URUTAN_JENIS: JenisAsetResmi[] = [
  "bendung",
  "sadap",
  "saluran",
  "saluran_pelimpah",
  "terjunan",
  "talang",
  "gorong_gorong",
  "bangunan_pengaman",
];

/**
 * Posisi sebuah jenis pada urutan tampil, untuk mengurutkan daftar aset.
 *
 * Dipakai daripada `URUTAN_JENIS.indexOf()` langsung karena indexOf
 * mengembalikan -1 untuk jenis di luar daftar, yang justru melemparnya ke
 * paling depan. Jenis seperti itu ada: `bendung_baru` hanya hidup di menu
 * Aset Draf dan tidak pernah masuk URUTAN_JENIS.
 */
export function urutanJenis(jenis: JenisAset): number {
  const i = (URUTAN_JENIS as JenisAset[]).indexOf(jenis);
  return i < 0 ? URUTAN_JENIS.length : i;
}

/** Jenis yang termasuk bangunan fisik (BAB III), bukan aset tanah. */
export const JENIS_BANGUNAN: JenisAset[] = [
  "bendung",
  "sadap",
  "saluran",
  "saluran_pelimpah",
  "terjunan",
  "talang",
  "gorong_gorong",
  "bangunan_pengaman",
];

/**
 * Sebutan yang ditampilkan untuk sebuah aset.
 *
 * Nama Bang dari berkas GIS Dinas didahulukan ("Sd.Abk.01"), lalu nomenklatur
 * buku: itulah yang dipakai petugas di lapangan. Nomor aset spasial terlalu
 * panjang untuk jadi judul.
 */
export function sebutanAset(a: {
  nomenklatur: string | null;
  nama: string;
  nama_bang?: string | null;
}): string {
  const pengenal = a.nama_bang ?? a.nomenklatur;
  return pengenal ? `${pengenal} · ${a.nama}` : a.nama;
}

/**
 * Pengenal singkat sebuah bangunan untuk lencana di daftar: Nama Bang dari
 * berkas GIS, atau nomenklatur buku bila bangunannya belum ada di berkas itu.
 */
export function pengenalAset(a: { nomenklatur: string | null; nama_bang?: string | null }): string | null {
  return a.nama_bang ?? a.nomenklatur ?? null;
}

/* ===================================================================
 * Identitas bangunan saat mengisi penilaian
 *
 * Penilaian dikerjakan per bangunan, jadi petugas harus bisa memastikan
 * bangunan di layar adalah bangunan yang sedang ia periksa. Nomenklatur dan
 * nama saja TIDAK cukup:
 *
 *   - seluruh 4.642 saluran bernama sama persis, "Saluran Sekunder";
 *   - 14 D.I. punya saluran dengan nomenklatur kembar, dan 10 saluran tidak
 *     punya nomenklatur sama sekali;
 *   - nomor aset pun berulang: satu D.I. bisa punya dua saluran bernomor
 *     `...0397.02001.2002` yang sama.
 *
 * Karena itu identitas disusun dari beberapa keping sekaligus: nomenklatur,
 * nama, ruas hulu–hilir, dan letak desa/kecamatan.
 * =================================================================== */

/** Keping data yang dipakai menyusun identitas sebuah bangunan. */
export interface AsetBerlokasi {
  nomenklatur: string | null;
  nama: string;
  kode: string | null;
  desa: string | null;
  kecamatan: string | null;
  bangunan_hulu: string | null;
  bangunan_hilir: string | null;
  /** Panjang saluran dalam meter. Null untuk jenis lain dan yang belum terdata. */
  panjang?: number | null;
  /** Kode bangunan dari berkas GIS Dinas (kolom "Nama Bang"), mis. "Sd.Abk.01". */
  nama_bang?: string | null;
  /** Ukuran, bahan, dan koordinat dari berkas GIS; kuncinya judul kolom berkas. */
  atribut?: AtributAset | null;
}

/** Satu baris rincian identitas, siap dirender sebagai pasangan label–nilai. */
export interface RincianAset {
  label: string;
  nilai: string;
  /** Penanda isian yang belum ada; ditampilkan miring kekuningan. */
  kosong?: boolean;
  /** Tautan keluar, mis. titiknya di peta. */
  tautan?: string;
  /** Keterangan saat kursor diarahkan, mis. nama kolom asal di berkas GIS. */
  judul?: string;
}

/**
 * Kolom ukuran dan bahan berkas GIS yang ditampilkan saat mengisi, per jenis.
 *
 * `kunci` adalah judul kolom di berkas Excel Dinas, persis; `label` adalah
 * sebutan yang terbaca petugas. Nama kolom aslinya tetap muncul saat kursor
 * diarahkan, supaya angka di layar bisa dicocokkan langsung dengan berkasnya.
 * Panjang saluran tidak ada di sini karena sudah punya kolomnya sendiri
 * (`aset.panjang`) dan barisnya sendiri di rincian.
 */
interface KepingGis {
  kunci: string;
  label: string;
  satuan?: "m" | "buah";
}

const KEPING_GIS: Partial<Record<JenisAset, readonly KepingGis[]>> = {
  bendung: [
    { kunci: "T_Bend", label: "Tinggi bendung", satuan: "m" },
    { kunci: "L_mercu", label: "Lebar mercu", satuan: "m" },
    { kunci: "Bahan Konstruksi", label: "Bahan konstruksi" },
  ],
  saluran: [
    { kunci: "Lebar tnh", label: "Lebar tanah", satuan: "m" },
    { kunci: "Lebar rata", label: "Lebar rata-rata", satuan: "m" },
    { kunci: "Bahan Konstruksi", label: "Bahan konstruksi" },
  ],
  sadap: [
    { kunci: "jml_pintu", label: "Jumlah pintu", satuan: "buah" },
    { kunci: "L_pintu", label: "Lebar pintu", satuan: "m" },
    { kunci: "T_pintu", label: "Tinggi pintu", satuan: "m" },
    { kunci: "bhn_pintu", label: "Bahan pintu" },
  ],
  saluran_pelimpah: [
    { kunci: "T_Jatuh", label: "Tinggi jatuh", satuan: "m" },
    { kunci: "L_plmph", label: "Lebar pelimpah", satuan: "m" },
    { kunci: "tjnn_b_olk", label: "Terjunan bak olak", satuan: "m" },
    { kunci: "bhn_bngnan", label: "Bahan bangunan" },
  ],
  terjunan: [
    { kunci: "L_bngn", label: "Lebar bangunan", satuan: "m" },
    { kunci: "T_trjun", label: "Tinggi terjunan", satuan: "m" },
    { kunci: "bhn_bngnan", label: "Bahan bangunan" },
  ],
  talang: [
    { kunci: "L_tlng", label: "Lebar talang", satuan: "m" },
    { kunci: "T_tlng", label: "Tinggi talang", satuan: "m" },
    { kunci: "P_tlng", label: "Panjang talang", satuan: "m" },
    { kunci: "Bhn_bngnan", label: "Bahan bangunan" },
  ],
  gorong_gorong: [
    { kunci: "Lebr_grng", label: "Lebar gorong", satuan: "m" },
    { kunci: "T_grng", label: "Tinggi gorong", satuan: "m" },
    { kunci: "P_grng", label: "Panjang gorong", satuan: "m" },
    { kunci: "bhn bngnan", label: "Bahan bangunan" },
  ],
};

/** Ukuran dipotong dua angka di belakang koma, tanpa nol di ujung: "0,7", "1.329,2". */
function formatUkuran(n: number): string {
  const s = formatAngkaPotong(n, 2);
  return s.includes(",") ? s.replace(/,?0+$/, "") : s;
}

/** Nilai satu kolom berkas GIS untuk ditampilkan, atau null bila kosong / "-". */
function nilaiGis(atribut: AtributAset | null | undefined, keping: KepingGis): string | null {
  const v = atribut?.[keping.kunci];
  if (v === null || v === undefined) return null;
  if (typeof v === "number") {
    if (!Number.isFinite(v)) return null;
    return keping.satuan ? `${formatUkuran(v)} ${keping.satuan}` : formatUkuran(v);
  }
  const s = v.trim();
  if (s === "" || s === "-") return null;
  const angka = Number(s.replace(",", "."));
  if (keping.satuan && Number.isFinite(angka) && /^-?[\d.,]+$/.test(s)) {
    return `${formatUkuran(angka)} ${keping.satuan}`;
  }
  return s;
}

/**
 * Batas wajar koordinat Kabupaten Temanggung, longgar beberapa kilometer.
 *
 * Sebagian baris berkas pelimpah memuat lintang di kolom X maupun Y
 * (X = Y = -7,23...). Titik seperti itu jatuh di luar wilayah, jadi tidak
 * diberi tautan peta yang menyesatkan, tetapi angkanya tetap ditampilkan.
 */
const BATAS_KOORDINAT = { bujurMin: 109.6, bujurMaks: 110.7, lintangMin: -7.8, lintangMaks: -6.9 };

/** Koordinat titik bangunan dari berkas GIS (X = bujur, Y = lintang). */
export function koordinatAset(
  a: Pick<AsetBerlokasi, "atribut">,
): { lintang: number; bujur: number; wajar: boolean } | null {
  const x = Number(a.atribut?.X);
  const y = Number(a.atribut?.Y);
  if (a.atribut?.X === undefined || a.atribut?.Y === undefined) return null;
  if (!Number.isFinite(x) || !Number.isFinite(y) || (x === 0 && y === 0)) return null;
  const b = BATAS_KOORDINAT;
  const wajar = x >= b.bujurMin && x <= b.bujurMaks && y >= b.lintangMin && y <= b.lintangMaks;
  return { lintang: y, bujur: x, wajar };
}

/**
 * Ringkasan ukuran untuk baris daftar bangunan, mis. "1 pintu · 1 × 1 m".
 *
 * Daftar adalah tempat petugas MEMILIH bangunan, jadi di sinilah satu-dua
 * ukuran paling membedakan perlu terlihat tanpa membuka bangunannya satu per
 * satu. Saluran tidak memakai ini: panjangnya sudah tampil sendiri.
 */
export function ukuranRingkas(a: Pick<AsetBerlokasi, "atribut">, jenis: JenisAset): string | null {
  const u = a.atribut;
  if (!u) return null;
  const m = (kunci: string) => {
    const v = Number(u[kunci]);
    return u[kunci] === null || u[kunci] === undefined || u[kunci] === "" || !Number.isFinite(v)
      ? null
      : formatUkuran(v);
  };
  const gabung = (bagian: (string | null)[]) => {
    const ada = bagian.filter((x): x is string => x !== null);
    return ada.length ? ada.join(" · ") : null;
  };
  const dimensi = (...nilai: (string | null)[]) =>
    nilai.every((x) => x === null) ? null : `${nilai.map((x) => x ?? "?").join(" × ")} m`;

  switch (jenis) {
    case "bendung":
      return gabung([
        m("T_Bend") ? `tinggi ${m("T_Bend")} m` : null,
        m("L_mercu") ? `mercu ${m("L_mercu")} m` : null,
      ]);
    case "sadap":
      return gabung([m("jml_pintu") ? `${m("jml_pintu")} pintu` : null, dimensi(m("L_pintu"), m("T_pintu"))]);
    case "saluran_pelimpah":
      return gabung([
        m("T_Jatuh") ? `jatuh ${m("T_Jatuh")} m` : null,
        m("L_plmph") ? `lebar ${m("L_plmph")} m` : null,
      ]);
    case "terjunan":
      return gabung([
        m("L_bngn") ? `lebar ${m("L_bngn")} m` : null,
        m("T_trjun") ? `tinggi ${m("T_trjun")} m` : null,
      ]);
    case "talang":
      return dimensi(m("L_tlng"), m("T_tlng"), m("P_tlng"));
    case "gorong_gorong":
      return dimensi(m("Lebr_grng"), m("T_grng"), m("P_grng"));
    default:
      return null;
  }
}

/**
 * Ruas sebuah saluran: bangunan di hulu dan di hilirnya.
 *
 * Inilah satu-satunya pembeda antar-ruas pada D.I. yang seluruh salurannya
 * bernama "Saluran Sekunder" dan berada di desa yang sama.
 */
export function ruasAset(a: Pick<AsetBerlokasi, "bangunan_hulu" | "bangunan_hilir">): string | null {
  const { bangunan_hulu: hulu, bangunan_hilir: hilir } = a;
  if (!hulu && !hilir) return null;
  return `${hulu ?? "?"} → ${hilir ?? "?"}`;
}

/**
 * Desa dan kecamatan aset, mis. "Watukumpul, Kec. Parakan". Null bila
 * keduanya kosong; untuk ditampilkan, pakai `keteranganDesa()`.
 */
export function letakAset(a: Pick<AsetBerlokasi, "desa" | "kecamatan">): string | null {
  const bagian = [a.desa, a.kecamatan ? `Kec. ${a.kecamatan}` : null].filter(Boolean);
  return bagian.length > 0 ? bagian.join(", ") : null;
}

/** Tautan Google Maps ke satu titik. */
export function tautanPeta(k: { lintang: number; bujur: number }): string {
  return `https://www.google.com/maps/search/?api=1&query=${k.lintang},${k.bujur}`;
}

/**
 * Desa yang siap ditampilkan di daftar dan kepala kartu, termasuk ketika
 * kosong.
 *
 * Desa adalah keterangan lokasi yang dicari penilai; koordinat hanya
 * pelengkap dan punya barisnya sendiri di rincian (`rincianAset()`). Desa dan
 * kecamatan hanya tercatat di Buku Aset, sedangkan berkas GIS Dinas cuma
 * memuat koordinat (kolom DESA dan KECAMATAN hanya ada di lapisan bendung),
 * jadi bangunan yang hanya ada di berkas GIS tidak punya desa.
 *
 * Dulu tertulis "letak belum dicatat": terbaca seolah ada yang lupa mengisi,
 * dan kata "letak" rancu dengan titik koordinat (user, 8 Desember 2026). Kini
 * yang kosong selalu disebut namanya, "desa belum ada". Penandanya mengikuti
 * nomor aset: redup untuk bangunan dari berkas GIS yang memang tidak membawa
 * desa, kuning untuk bangunan buku yang desanya tidak tercatat.
 */
export interface KeteranganDesa {
  /** "Kemloko, Kec. Kranggan", atau "desa belum ada". */
  teks: string;
  ada: boolean;
  /** Kosong padahal sumbernya semestinya mencatat: bangunan buku, bukan dari berkas GIS. */
  peringatan: boolean;
  /** Keterangan saat kursor diarahkan; hanya ada bila desanya kosong. */
  penjelasan?: string;
}

export function keteranganDesa(
  a: Pick<AsetBerlokasi, "desa" | "kecamatan" | "nama_bang">,
): KeteranganDesa {
  const letak = letakAset(a);
  if (letak) return { teks: letak, ada: true, peringatan: false };

  const dariGis = Boolean(a.nama_bang);
  return {
    teks: "desa belum ada",
    ada: false,
    peringatan: !dariGis,
    penjelasan: dariGis
      ? "Desa dan kecamatan hanya tercatat di Buku Aset, sedangkan berkas GIS Dinas cuma memuat koordinat."
      : "Buku Aset belum mencatat desa dan kecamatan bangunan ini.",
  };
}

/**
 * Apakah sebuah aset cocok dengan kata kunci pencarian. `q` sudah dipangkas
 * dan berhuruf kecil.
 *
 * Menjangkau seluruh keping identitas, termasuk Nama Bang dari berkas GIS dan
 * nomor aset asli: petugas yang memegang berkas Excel atau buku cetak mencari
 * lewat kode itu, bukan nama.
 */
export function cocokCariAset(
  a: Pick<
    AsetBerlokasi,
    | "nama_bang"
    | "nomenklatur"
    | "nama"
    | "kode"
    | "desa"
    | "kecamatan"
    | "bangunan_hulu"
    | "bangunan_hilir"
  >,
  q: string,
): boolean {
  return [
    a.nama_bang,
    a.nomenklatur,
    a.nama,
    a.kode,
    a.desa,
    a.kecamatan,
    a.bangunan_hulu,
    a.bangunan_hilir,
  ].some((nilai) => nilai?.toLowerCase().includes(q));
}

/** Baris Nama Bang, atau null untuk bangunan yang tidak ada di berkas GIS. */
function barisNamaBang(a: AsetBerlokasi, jenis: JenisAset): RincianAset | null {
  if (!a.nama_bang) return null;
  return {
    label: jenis === "bendung" ? "Nama bendung" : "Kode bangunan",
    nilai: a.nama_bang,
    judul: 'Kolom "Nama Bang" di berkas GIS Dinas',
  };
}

/**
 * Ukuran dan bahan dari berkas GIS. Kolom yang kosong atau berisi "-" di
 * berkasnya dilewati; itu memang tidak terdata, bukan kekeliruan baris ini.
 */
function barisUkuranGis(a: AsetBerlokasi, jenis: JenisAset): RincianAset[] {
  const hasil: RincianAset[] = [];
  for (const keping of KEPING_GIS[jenis] ?? []) {
    const nilai = nilaiGis(a.atribut, keping);
    if (nilai !== null) hasil.push({ label: keping.label, nilai, judul: `Kolom "${keping.kunci}" di berkas GIS` });
  }
  return hasil;
}

/**
 * Baris koordinat bangunan titik. Null untuk saluran: berkas saluran tidak
 * memuat titik.
 *
 * Koordinat yang kosong ditandai kuning hanya pada bangunan dari berkas GIS,
 * yang semestinya punya titik. Bangunan buku memang tidak pernah membawa
 * koordinat, jadi cukup "belum ada" tanpa tanda.
 */
function barisKoordinat(a: AsetBerlokasi, jenis: JenisAset): RincianAset | null {
  if (jenis === "saluran") return null;
  const k = koordinatAset(a);
  if (!k) return { label: "Koordinat", nilai: "belum ada", kosong: Boolean(a.nama_bang) };
  if (!k.wajar) {
    return {
      label: "Koordinat",
      nilai: `${k.lintang}, ${k.bujur}`,
      kosong: true,
      judul: "Titik ini jatuh di luar Kabupaten Temanggung. Kemungkinan X dan Y di berkas GIS tertukar atau keliru.",
    };
  }
  return {
    label: "Koordinat",
    nilai: `${k.lintang.toFixed(6)}, ${k.bujur.toFixed(6)}`,
    tautan: tautanPeta(k),
    judul: "Buka titiknya di Google Maps",
  };
}

/**
 * Keping yang berasal dari berkas GIS Dinas saja: Nama Bang, ukuran dan bahan
 * per jenis, lalu koordinat. Bila ada Nama Bang, ia selalu baris pertama.
 *
 * Dipakai dialog di menu Aset Irigasi supaya bagian ini tampil sama persis
 * dengan form penilaian tanpa menyalin aturannya.
 */
export function rincianGis(a: AsetBerlokasi, jenis: JenisAset): RincianAset[] {
  const namaBang = barisNamaBang(a, jenis);
  const koordinat = a.nama_bang ? barisKoordinat(a, jenis) : null;
  return [
    ...(namaBang ? [namaBang] : []),
    ...barisUkuranGis(a, jenis),
    ...(koordinat ? [koordinat] : []),
  ];
}

/**
 * Seluruh keping identitas sebagai baris label–nilai, siap dirender.
 *
 * Keping yang kosong DIIKUTKAN dengan penanda, bukan dibuang: desa atau
 * koordinat yang belum ada adalah informasi yang perlu dilihat petugas, bukan
 * tersamar sebagai baris yang tidak ada. Desa ditaruh sebelum koordinat,
 * karena desalah yang dicari penilai; koordinat hanya pelengkap (lihat
 * `keteranganDesa()`).
 *
 * Sejak register diisi dari berkas GIS terbaru (migrasi 0025), pengenal
 * utamanya Nama Bang dari Dinas, diikuti ukuran dan bahan bangunan dari
 * berkas yang sama. Nomenklatur dan nomor aset buku tetap ditampilkan bila
 * ada, tetapi ketiadaannya tidak lagi ditandai sebagai kekurangan selama
 * bangunannya sudah dikenali lewat Nama Bang: sistem sengaja tidak membentuk
 * nomor sendiri untuk bangunan yang hanya ada di berkas GIS.
 */
export function rincianAset(a: AsetBerlokasi, jenis: JenisAset): RincianAset[] {
  const rincian: RincianAset[] = [];
  const dariGis = Boolean(a.nama_bang);
  const namaBang = barisNamaBang(a, jenis);

  rincian.push({ label: "Jenis", nilai: JENIS_ASET[jenis].label });
  if (namaBang) rincian.push(namaBang);

  if (JENIS_ASET[jenis].punyaNomenklatur && (a.nomenklatur || !dariGis)) {
    rincian.push(
      a.nomenklatur
        ? { label: "Nomenklatur", nilai: a.nomenklatur }
        : { label: "Nomenklatur", nilai: "belum ada", kosong: true },
    );
  }

  const ruas = ruasAset(a);
  if (ruas) rincian.push({ label: "Ruas", nilai: ruas });

  /*
   * Panjang hanya berarti bagi saluran, dan di sanalah ia paling dibutuhkan:
   * seluruh 4.642 saluran bernama sama, jadi panjang adalah salah satu dari
   * sedikit keping yang benar-benar membedakan satu ruas dari ruas lain saat
   * petugas mencocokkannya di lapangan.
   *
   * Barisnya DIIKUTKAN dengan penanda ketika kosong, sama seperti desa:
   * "belum terdata" adalah keterangan yang perlu dilihat, bukan baris yang
   * pantas dihilangkan diam-diam.
   */
  if (jenis === "saluran") {
    rincian.push(
      a.panjang === null || a.panjang === undefined
        ? { label: "Panjang", nilai: "belum terdata", kosong: true }
        : { label: "Panjang", nilai: formatPanjang(a.panjang) },
    );
  }

  rincian.push(...barisUkuranGis(a, jenis));

  const desa = keteranganDesa(a);
  rincian.push(
    desa.ada
      ? { label: "Desa", nilai: desa.teks }
      : { label: "Desa", nilai: "belum ada", kosong: desa.peringatan, judul: desa.penjelasan },
  );
  const koordinat = barisKoordinat(a, jenis);
  if (koordinat) rincian.push(koordinat);

  rincian.push(
    a.kode
      ? { label: "Nomor aset", nilai: a.kode }
      : { label: "Nomor aset", nilai: "belum ada", kosong: !dariGis },
  );

  return rincian;
}

/**
 * Membakukan nama Daerah Irigasi untuk dibandingkan.
 *
 * Bentuknya sama persis dengan fungsi `nama_di_baku()` di database (migrasi
 * 0013), supaya penandaan di daftar kerja dan peringatan di layar tidak pernah
 * berbeda kesimpulan: huruf besar, tanpa tanda baca, tanpa awalan "DI".
 */
export function namaDiBaku(nama: string | null): string {
  return (nama ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .replace(/^DI/, "");
}

/**
 * Benarkah nama D.I. di buku menunjuk D.I. yang lain?
 *
 * Aset ditautkan ke D.I. semata-mata lewat kode 4 digit pada nomor asetnya,
 * tanpa pernah mencocokkan namanya. Satu kode yang keliru di buku karena itu
 * memindahkan seluruh bangunannya ke D.I. lain tanpa ada yang tahu.
 *
 * Varian ejaan dan penyebutan yang lebih panjang ("Sirancah Pakurejo" memuat
 * "Sirancah") sengaja tidak dihitung berbeda, supaya peringatannya tetap
 * berarti dan tidak muncul di mana-mana sampai diabaikan orang.
 */
export function namaDiBerbeda(namaBuku: string | null, namaDi: string | null): boolean {
  if (!namaBuku || !namaDi) return false;
  const a = namaDiBaku(namaBuku);
  const b = namaDiBaku(namaDi);
  if (!a || !b || a === b) return false;
  return !a.includes(b) && !b.includes(a);
}

/** Bangunan yang berbagi nomenklatur dengan saudaranya di D.I. yang sama. */
export interface PenandaKembar {
  urutan: number;
  total: number;
  /**
   * Seluruh keping identitasnya pun sama — nomor aset sekalipun. Bangunan
   * seperti ini benar-benar tidak bisa dibedakan dan datanya harus dilengkapi
   * dulu sebelum hasil penilaiannya bisa dipercaya.
   */
  takTerbedakan: boolean;
}

/**
 * Penanda bagi bangunan yang nomenklaturnya dipakai bersama.
 *
 * Nomenklatur adalah yang paling menonjol di daftar, jadi ke situ pula mata
 * penilai tertuju. Begitu satu nomenklatur dipakai beberapa bangunan, daftar
 * itu menyesatkan walau sebenarnya masih bisa dibedakan lewat nomor asetnya:
 * D.I. Sandong punya 11 ruas yang sama-sama bernomenklatur `SAL.03783`,
 * sama-sama "Saluran Sekunder", sama ruasnya, dan sama desanya — pembedanya
 * hanya empat digit di tengah nomor aset.
 *
 * Karena itu kelompoknya dibentuk dari nomenklatur (atau, bagi jenis yang
 * memang tidak bernomenklatur, dari seluruh keping identitas), dan anggota
 * yang bahkan nomor asetnya kembar diberi tanda yang lebih keras.
 */
export function penandaKembar<T extends AsetBerlokasi & { id: number }>(
  daftar: readonly T[],
): Map<number, PenandaKembar> {
  // Ukuran dan koordinat GIS ikut di sidik: berkas Dinas memuat Nama Bang yang
  // kembar di D.I. yang sama (mis. dua "Gr.Abr.01") padahal titiknya berbeda.
  // Keduanya masih bisa dibedakan, jadi tidak pantas disebut "tak terbedakan".
  const sidikPenuh = (a: T) =>
    [
      a.nama_bang ?? "",
      a.nomenklatur ?? "",
      a.nama,
      a.bangunan_hulu ?? "",
      a.bangunan_hilir ?? "",
      a.desa ?? "",
      a.kecamatan ?? "",
      a.kode ?? "",
      a.atribut ? JSON.stringify(a.atribut) : "",
    ].join("|");

  const jumlahSidik = new Map<string, number>();
  for (const a of daftar) {
    const s = sidikPenuh(a);
    jumlahSidik.set(s, (jumlahSidik.get(s) ?? 0) + 1);
  }

  const kelompok = new Map<string, T[]>();
  for (const a of daftar) {
    // Pengenal yang tampil di lencana daftar (Nama Bang, lalu nomenklatur)
    // menentukan kelompoknya, karena ke situlah mata penilai tertuju. Jenis
    // tanpa keduanya (bangunan pengaman, seluruh aset tanah) dikelompokkan
    // lewat seluruh keping identitasnya.
    const kunci = a.nama_bang
      ? `b:${a.nama_bang}`
      : a.nomenklatur
        ? `n:${a.nomenklatur}`
        : `s:${sidikPenuh(a)}`;
    const arr = kelompok.get(kunci);
    if (arr) arr.push(a);
    else kelompok.set(kunci, [a]);
  }

  const hasil = new Map<number, PenandaKembar>();
  for (const arr of kelompok.values()) {
    if (arr.length < 2) continue;
    arr.forEach((a, i) =>
      hasil.set(a.id, {
        urutan: i + 1,
        total: arr.length,
        takTerbedakan: (jumlahSidik.get(sidikPenuh(a)) ?? 0) > 1,
      }),
    );
  }
  return hasil;
}

/** Kode golongan pada segmen ke-3: 01 bangunan (BAB III), 02 tanah (BAB IV). */
export function kodeGolongan(jenis: JenisAset): "01" | "02" {
  return JENIS_BANGUNAN.includes(jenis) ? "01" : "02";
}

/** Segmen ke-3 utuh, mis. `020306` untuk aset tanah. */
export function segmenGolongan(jenis: JenisAset): string {
  return `${kodeGolongan(jenis)}0306`;
}

/**
 * Membetulkan segmen golongan pada sebuah nomor aset, tanpa menyentuh
 * bagian lainnya sedikit pun.
 *
 * Buku Aset menulis `010306` untuk SELURUH aset, termasuk 1.615 aset tanah,
 * sehingga golongan tidak terbaca dari nomornya. Aturan yang dipakai Dinas:
 * `01` bangunan irigasi (BAB III), `02` aset tanah (BAB IV).
 *
 * Penggantiannya memakai regex dan hanya menyasar ruas ke-3, bukan menyusun
 * ulang nomornya dari potongan. Sebabnya 13 nomor di buku punya segmen ke-4
 * dan ke-5 yang tertulis menyatu (`...0010501001.2002`); menyusun ulang akan
 * merapikan atau malah merusak bagian itu diam-diam, padahal baris tersebut
 * sudah bertanda `perlu_tinjau` dan memang harus diperiksa manusia.
 *
 * Aman dipanggil berulang, dan aman atas nomor yang golongannya sudah benar.
 * Nomor kosong atau yang tidak punya tiga ruas dikembalikan apa adanya.
 */
export function terapkanGolongan(kode: string | null, jenis: JenisAset): string | null {
  if (!kode) return kode;
  if (kode.split(".").length < 3) return kode;
  return kode.replace(/^([^.]*\.[^.]*\.)[^.]*/, `$1${segmenGolongan(jenis)}`);
}

/** Wilayah pengelola sebuah aset, sebagaimana tercatat di master D.I. */
export interface WilayahAset {
  uptId: number | null;
  /** Kode D.I. 8 digit dari master, mis. `33230287`. */
  kodeDi: string | null;
}

/**
 * Memasang segmen wilayah: 2 digit UPT + 3 digit nomor D.I., mis. `01287`.
 *
 * Buku memberi nomor yang seragam se-kabupaten, sehingga siapa pengelolanya
 * tidak terbaca dari nomornya. Segmen ke-4 karena itu dibuat berbicara.
 *
 * Nomor DIBIARKAN apa adanya bila:
 *   - asetnya belum tertaut D.I., jadi UPT-nya tidak diketahui. Menebak di
 *     sini berarti memberi nomor wilayah yang salah pada aset yang justru
 *     sedang menunggu dirapikan;
 *   - nomornya bukan 6 segmen, atau segmen ke-4-nya lebih dari 5 digit. Pada
 *     13 baris, segmen ke-4 dan ke-5 tertulis menyatu di buku; menimpanya
 *     akan ikut memusnahkan segmen ke-5.
 *
 * Aman dipanggil berulang: nilainya dihitung dari master, bukan dari isi
 * nomor sebelumnya.
 */
export function terapkanWilayah(kode: string | null, wilayah: WilayahAset): string | null {
  if (!kode || wilayah.uptId === null || !wilayah.kodeDi) return kode;

  const bagian = kode.split(".");
  if (bagian.length !== 6 || bagian[3].length > 5) return kode;

  bagian[3] = segmenWilayah(wilayah.uptId, wilayah.kodeDi);
  return bagian.join(".");
}

/**
 * Nomor aset sebagaimana ditampilkan: nomor sumber dengan segmen golongan dan
 * segmen wilayah dibetulkan.
 *
 * ```
 * 33 . 23 . 010306 . 01287 . 01001 . 2002
 *              ^^      ^^ ^^
 *          golongan   UPT  nomor D.I.
 * ```
 *
 * Satu-satunya tempat aturan ini ditulis untuk aplikasi; skrip impor memakai
 * salinan aturan yang sama karena berjalan di luar bundel Next.
 */
export function nomorAset(
  kode: string | null,
  jenis: JenisAset,
  wilayah: WilayahAset | null,
): string | null {
  const bergolongan = terapkanGolongan(kode, jenis);
  return wilayah ? terapkanWilayah(bergolongan, wilayah) : bergolongan;
}

/**
 * Segmen ke-4: 2 digit UPT + 3 digit nomor D.I., mis. `01287`.
 *
 * `kodeDi` adalah kode 8 digit dari master (mis. `33230287`); yang dipakai
 * hanya nomor urutnya. Tiga digit cukup selama master berisi 577 D.I.
 */
export function segmenWilayah(uptId: number, kodeDi: string): string {
  const nomor = Number(kodeDi.slice(-4));
  return `${String(uptId).padStart(2, "0")}${String(nomor).padStart(3, "0")}`;
}

/**
 * Memecah nomor aset menjadi bagian-bagian bermakna, untuk ditampilkan.
 *
 * Yang diuraikan adalah nomor ASLI dari buku, sesuai yang dilihat petugas:
 *
 *     33 . 23 . 010306 . 0538 . 01001 . 2002
 *    prov  kab    SDA     D.I.  tipe+urut  tahun
 *
 * Nomor bentukan sistem (segmen ke-4 berisi 5 digit: 2 digit UPT + 3 digit
 * D.I.) ikut dikenali supaya data lama tetap terbaca, tetapi bukan itu yang
 * ditampilkan di mana pun.
 */
export function uraikanKode(kode: string | null): { segmen: string; arti: string }[] | null {
  if (!kode) return null;
  const bagian = kode.split(".");
  if (bagian.length !== 6) return null;

  const golongan =
    bagian[2].startsWith("01") ? "Golongan bangunan irigasi"
    : bagian[2].startsWith("02") ? "Golongan aset tanah"
    : "Urusan Bidang SDA";

  // Segmen 5 digit HANYA dibaca sebagai UPT bila dua digit awalnya memang
  // nomor UPT yang ada (01..06). Buku memuat 94 nomor yang segmennya 5 digit
  // karena salah ketik (`00172`, `90000`); membacanya sebagai "UPT Regional 0"
  // akan mengarang keterangan yang tidak ada dasarnya.
  const nomorUpt = bagian[3].length === 5 ? Number(bagian[3].slice(0, 2)) : 0;
  const wilayah =
    nomorUpt >= 1 && nomorUpt <= 6
      ? `UPT Regional ${nomorUpt} · D.I. ${bagian[3].slice(2)}`
      : bagian[3].length === 5
        ? "Kode Daerah Irigasi (tidak baku)"
        : "Kode Daerah Irigasi";

  const arti = [
    "Provinsi Jawa Tengah",
    "Kabupaten Temanggung",
    golongan,
    wilayah,
    "Tipe & nomor urut objek",
    "Tahun pembangunan",
  ];
  return bagian.map((segmen, i) => ({ segmen, arti: arti[i] }));
}
