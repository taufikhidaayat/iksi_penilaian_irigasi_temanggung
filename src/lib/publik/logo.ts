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
import type { StaticImageData } from "next/image";

import ikonVektor from "../../../public/img/jagateman/ikon-j.svg";
import logoPutih from "../../../public/img/jagateman/logo-putih.png";
import logo from "../../../public/img/jagateman/logo.png";
import tulisan from "../../../public/img/jagateman/tulisan.png";

export const LOGO = {
  /** Logo untuk latar terang. */
  berwarna: logo,
  /** Logo untuk latar gelap (navbar di atas hero, footer): putih semua. */
  putih: logoPutih,
  /**
   * Tanda J saja, sebagai vektor (tetap tajam di ukuran dan layar apa pun).
   * Impor .svg bertipe `any` di Next, jadi tipenya ditegaskan di sini. Next
   * otomatis menyajikannya tanpa pengoptimal karena berakhiran .svg.
   */
  ikonVektor: ikonVektor as StaticImageData,
  /** Tulisan JAGATEMAN dan JARINGAN IRIGASI TEMANGGUNG saja, tanpa J dan garis pemisah. */
  tulisan,
};
