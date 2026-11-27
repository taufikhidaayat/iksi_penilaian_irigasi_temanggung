"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { ALBUM_GALERI, type AlbumGaleri, cariAlbum, PARAM_ALBUM } from "@/lib/publik/galeri";

import { pindahAlbum, tutupAlbum } from "./alamat-album";
import { ModalAlbum } from "./modal-album";

/**
 * Menampilkan modal album bila alamat halaman berisi ?album=<slug> yang
 * dikenal (dibuka lewat kartu, tautan yang dibagikan, atau kotak cari).
 *
 * Wajib dibungkus <Suspense fallback={null}>: di halaman statis,
 * useSearchParams baru terbaca di peramban, dan tanpa Suspense seluruh
 * halaman akan ikut dirender di peramban saja.
 *
 * `daftar` = urutan kartu yang sedang tampil (mis. hasil saringan di
 * /galeri), dipakai tombol kegiatan sebelumnya/berikutnya. Album yang tidak
 * ada di daftar itu (mis. dibuka dari kotak cari) memakai urutan semua album.
 */
export function PenampilAlbum({
  daftar = ALBUM_GALERI,
  onTerbuka,
}: {
  daftar?: readonly AlbumGaleri[];
  /** Dipanggil saat modal terbuka atau tertutup, mis. untuk menjeda korsel beranda. */
  onTerbuka?: (terbuka: boolean) => void;
}) {
  const album = cariAlbum(useSearchParams().get(PARAM_ALBUM));
  const terbuka = Boolean(album);

  useEffect(() => {
    onTerbuka?.(terbuka);
  }, [onTerbuka, terbuka]);

  if (!album) return null;

  const urutan = daftar.some((a) => a.slug === album.slug) ? daftar : ALBUM_GALERI;
  const i = urutan.findIndex((a) => a.slug === album.slug);

  return (
    <ModalAlbum
      album={album}
      sebelumnya={urutan[i - 1]}
      berikutnya={urutan[i + 1]}
      onPindah={pindahAlbum}
      onTutup={tutupAlbum}
    />
  );
}
