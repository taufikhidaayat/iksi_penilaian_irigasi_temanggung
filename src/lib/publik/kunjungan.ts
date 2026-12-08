/**
 * Statistik pengunjung situs publik jagaTeman: aturan bersama rute
 * /api/kunjungan (server) dan strip "Statistik Pengunjung" di beranda.
 *
 * Angkanya disimpan per hari di tabel `kunjungan_harian` (migrasi 0027).
 * "Pengunjung" dihitung satu peramban per hari lewat cookie yang hanya berisi
 * tanggal; tidak ada IP atau data pribadi yang disimpan.
 */

/** Cookie penanda "peramban ini sudah dihitung hari ini". Isinya tanggal WIB saja. */
export const NAMA_COOKIE_KUNJUNGAN = "jt_kunjungan";

export interface RingkasanKunjungan {
  pengunjungHariIni: number;
  tayanganHariIni: number;
  /** Jumlah pengunjung harian hari ini dan enam hari sebelumnya. */
  pengunjung7Hari: number;
  totalPengunjung: number;
  totalTayangan: number;
  /** Hari pertama tercatat (YYYY-MM-DD, WIB); null bila belum ada kunjungan sama sekali. */
  sejak: string | null;
}

const FORMAT_TANGGAL_ISO = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Tanggal WIB berbentuk YYYY-MM-DD, sama dengan pergantian hari di database. */
export function tanggalWib(waktu: Date): string {
  return FORMAT_TANGGAL_ISO.format(waktu);
}

const FORMAT_TANGGAL_PANJANG = new Intl.DateTimeFormat("id-ID", {
  timeZone: "UTC",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** "2026-12-08" menjadi "8 Desember 2026". */
export function teksTanggal(iso: string): string {
  return FORMAT_TANGGAL_PANJANG.format(new Date(`${iso}T00:00:00Z`));
}

/**
 * Perayap mesin pencari, pratinjau tautan, pemantau, dan peramban tanpa layar
 * (Lighthouse, Playwright). Kebanyakan bot tidak menjalankan JavaScript, jadi
 * tidak pernah memanggil /api/kunjungan; yang menjalankannya disaring di sini.
 * "bot" dicocokkan sebagai akhir kata (Googlebot, bingbot, AhrefsBot), kecuali
 * merek ponsel CUBOT.
 */
const POLA_BOT =
  /(?<!cu)bot\b|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|python|curl|wget|httpclient|axios|node-fetch|go-http|okhttp|java\//i;

/** Permintaan tanpa user agent juga dianggap bot: peramban sungguhan selalu mengirimnya. */
export function apakahBot(userAgent: string | null | undefined): boolean {
  return !userAgent?.trim() || POLA_BOT.test(userAgent);
}

/** Baris hasil `catat_kunjungan` (angka bigint bisa tiba sebagai teks). */
export interface BarisRingkasanKunjungan {
  pengunjung_hari_ini: number | string;
  tayangan_hari_ini: number | string;
  pengunjung_7_hari: number | string;
  total_pengunjung: number | string;
  total_tayangan: number | string;
  sejak: string | null;
}

export function keRingkasanKunjungan(b: BarisRingkasanKunjungan): RingkasanKunjungan {
  return {
    pengunjungHariIni: Number(b.pengunjung_hari_ini),
    tayanganHariIni: Number(b.tayangan_hari_ini),
    pengunjung7Hari: Number(b.pengunjung_7_hari),
    totalPengunjung: Number(b.total_pengunjung),
    totalTayangan: Number(b.total_tayangan),
    sejak: b.sejak,
  };
}
