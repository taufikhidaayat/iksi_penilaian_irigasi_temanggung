import { bangunan } from "./bangunan";
import indeks from "./peta-indeks.json";

/**
 * Lapisan halaman peta (/peta). Data dari berkas GIS Dinas lewat
 * `npm run peta:impor`; jumlahnya dibaca dari peta-indeks.json.
 */
export type KunciTitik = "bendung" | "sadap" | "ukur" | "talang" | "terjunan" | "gorong-gorong" | "pelimpah";
export type KunciGaris = "saluran" | "jembatan" | "pengaman";
export type KunciLapisan = KunciTitik | KunciGaris | "daerah-irigasi";

/**
 * Warna titik bangunan: TIGA kelompok, bukan satu warna per jenis. Di peta
 * titik, warna mana pun bisa bersebelahan, dan lebih dari tiga warna tidak
 * lagi aman dibedakan pembaca buta warna (divalidasi dengan validator palet
 * skill dataviz, `--pairs all`, terhadap latar peta terang #f8f4f0 dan citra
 * satelit Temanggung #414e36). Jenis tepatnya ditunjukkan ikon di dalam titik
 * saat diperbesar, daftar lapisan, dan kartu rincian.
 */
export type KelompokWarna = "sadap" | "bendung" | "pelengkap";
export const WARNA_KELOMPOK: Record<KelompokWarna, { terang: string; gelap: string }> = {
  sadap: { terang: "#2a78d6", gelap: "#3987e5" },
  bendung: { terang: "#eb6834", gelap: "#d95926" },
  pelengkap: { terang: "#1baf7a", gelap: "#199e70" },
};

export interface InfoLapisan {
  kunci: KunciLapisan;
  nama: string;
  geometri: "titik" | "garis" | "area";
  jumlah: number;
  satuan: string;
  kelompok?: KelompokWarna;
  /** Ilustrasi bangunan (hanya lapisan bangunan). */
  gambar?: string;
}

const L = indeks.lapisan;

const titik = (kunci: KunciTitik, kelompok: KelompokWarna): InfoLapisan => ({
  kunci,
  nama: bangunan(kunci).nama,
  geometri: "titik",
  jumlah: L[kunci].jumlah,
  satuan: "bangunan",
  kelompok,
  gambar: bangunan(kunci).gambar.src,
});

export const LAPISAN_BANGUNAN: InfoLapisan[] = [
  titik("bendung", "bendung"),
  titik("sadap", "sadap"),
  titik("ukur", "pelengkap"),
  titik("talang", "pelengkap"),
  titik("terjunan", "pelengkap"),
  titik("gorong-gorong", "pelengkap"),
  titik("pelimpah", "pelengkap"),
];

export const LAPISAN_JARINGAN: InfoLapisan[] = [
  {
    kunci: "saluran",
    nama: bangunan("saluran").nama,
    geometri: "garis",
    jumlah: L.saluran.jumlah,
    satuan: "ruas",
    gambar: bangunan("saluran").gambar.src,
  },
  {
    kunci: "jembatan",
    nama: bangunan("jembatan").nama,
    geometri: "garis",
    jumlah: L.jembatan.jumlah,
    satuan: "jembatan",
    gambar: bangunan("jembatan").gambar.src,
  },
  {
    kunci: "pengaman",
    nama: bangunan("pengaman").nama,
    geometri: "garis",
    jumlah: L.pengaman.jumlah,
    satuan: "ruas",
    gambar: bangunan("pengaman").gambar.src,
  },
  { kunci: "daerah-irigasi", nama: "Daerah Irigasi", geometri: "area", jumlah: L["daerah-irigasi"].jumlah, satuan: "D.I." },
];

export const SEMUA_LAPISAN: InfoLapisan[] = [...LAPISAN_BANGUNAN, ...LAPISAN_JARINGAN];
export const KUNCI_TITIK = LAPISAN_BANGUNAN.map((l) => l.kunci as KunciTitik);

const namaKelompok = (k: KelompokWarna) =>
  LAPISAN_BANGUNAN.filter((l) => l.kelompok === k).map((l) => l.nama.toLowerCase());
const daftarKata = (kata: string[]) => (kata.length < 2 ? kata.join("") : `${kata.slice(0, -1).join(", ")}, dan ${kata.at(-1)}`);
const awalKapital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Keterangan tiga kelompok warna titik, untuk kartu Legenda peta. */
export const KELOMPOK_LEGENDA: { kunci: KelompokWarna; label: string; isi?: string }[] = [
  { kunci: "bendung", label: bangunan("bendung").nama },
  { kunci: "sadap", label: bangunan("sadap").nama },
  { kunci: "pelengkap", label: "Bangunan Pelengkap", isi: awalKapital(daftarKata(namaKelompok("pelengkap"))) },
];

export function infoLapisan(kunci: KunciLapisan): InfoLapisan {
  const l = SEMUA_LAPISAN.find((x) => x.kunci === kunci);
  if (!l) throw new Error(`Lapisan tidak dikenal: ${kunci}`);
  return l;
}

/** Lapisan yang tampil dari parameter ?lapisan=bendung,talang. Kosong/tidak dikenal = semua. */
export function lapisanDariParameter(nilai: string | null): Set<KunciLapisan> {
  const dikenal = new Set<string>(SEMUA_LAPISAN.map((l) => l.kunci));
  const pilihan = (nilai ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => dikenal.has(s)) as KunciLapisan[];
  return new Set(pilihan.length ? pilihan : SEMUA_LAPISAN.map((l) => l.kunci));
}

export const INFO_DATA = {
  versi: indeks.versi,
  diimpor: indeks.diimpor,
  batas: indeks.batas as [number, number, number, number],
  luasDiHa: L["daerah-irigasi"].luasHa,
  /** Ubin vektor public/data/peta/ubin/: rentang zoom dan batas wilayahnya (lihat scripts/peta-impor.mjs). */
  ubin: {
    minzoom: indeks.ubin.minzoom,
    maxzoom: indeks.ubin.maxzoom,
    batas: indeks.ubin.batas as [number, number, number, number],
  },
};
