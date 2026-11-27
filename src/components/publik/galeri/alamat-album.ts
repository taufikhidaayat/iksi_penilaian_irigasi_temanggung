import { PARAM_ALBUM } from "@/lib/publik/galeri";

/*
 * Modal album galeri dikendalikan lewat ?album=<slug> di alamat halaman yang
 * sedang dibuka (beranda atau /galeri), memakai history.pushState/replaceState.
 * Next 16 menyelaraskan keduanya dengan useSearchParams tanpa meminta data ke
 * server dan tanpa menggulir halaman (lihat `pushState` di
 * next/dist/client/components/app-router.js).
 *
 *   - Buka: entri riwayat baru, jadi tombol Kembali (termasuk gestur kembali
 *     di ponsel) menutup modal, bukan meninggalkan halaman.
 *   - Pindah album di dalam modal: entri yang sama diganti, supaya Kembali
 *     tidak melangkah mundur satu per satu album.
 *   - Tutup: bila entrinya dibuat di sini, mundur satu langkah. Bila modal
 *     terbuka dari tautan yang dibagikan (alamat dibuka langsung) atau halaman
 *     dimuat ulang saat modal terbuka, parameternya cukup dihapus: mundur di
 *     situ bisa melempar pengunjung keluar situs atau memuat ulang halaman.
 *
 * Hanya dipanggil dari penangan peristiwa di browser.
 */

const PENANDA = "albumGaleri";

/** Entri riwayat saat ini dibuat `bukaAlbum` di dokumen ini (bukan sebelum dimuat ulang). */
let dibukaDiSini = false;

function alamat(slug: string | null) {
  const url = new URL(window.location.href);
  if (slug) url.searchParams.set(PARAM_ALBUM, slug);
  else url.searchParams.delete(PARAM_ALBUM);
  return url;
}

const entriDariSini = () => dibukaDiSini && window.history.state?.[PENANDA] === true;

export function bukaAlbum(slug: string) {
  window.history.pushState({ [PENANDA]: true }, "", alamat(slug));
  dibukaDiSini = true;
}

export function pindahAlbum(slug: string) {
  window.history.replaceState({ [PENANDA]: entriDariSini() }, "", alamat(slug));
}

export function tutupAlbum() {
  if (entriDariSini()) {
    dibukaDiSini = false;
    window.history.back();
    return;
  }
  window.history.replaceState({}, "", alamat(null));
}
