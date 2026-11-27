/**
 * Logo jagaTeman sebagai static import. Alamatnya berisi hash isi berkas
 * (/_next/static/media/logo.<hash>.png), jadi begitu berkasnya diganti
 * (mis. lewat `node scripts/logo-j.mjs`), cache pengoptimal gambar Next ikut
 * terlewati. Dengan alamat tetap seperti "/img/jagateman/logo.png", Next 16
 * menyajikan versi lama sampai 4 jam (`minimumCacheTTL`) dan tidak punya cara
 * membatalkannya, selain mengganti `src` (lihat dokumentasi `next/image`).
 *
 * Berkasnya tetap di public/ supaya alamat lamanya tidak putus.
 */
import ikon from "../../../public/img/jagateman/ikon.png";
import logoPutih from "../../../public/img/jagateman/logo-putih.png";
import logo from "../../../public/img/jagateman/logo.png";

export const LOGO = {
  /** Logo untuk latar terang. */
  berwarna: logo,
  /** Logo untuk latar gelap (navbar di atas hero, footer): putih semua. */
  putih: logoPutih,
  /** Tanda J saja. */
  ikon,
};
