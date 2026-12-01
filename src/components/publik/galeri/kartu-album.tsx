"use client";

import Image from "next/image";
import type { MouseEvent } from "react";

import { CalendarDays, Expand, Images, MapPin } from "lucide-react";

import { type AlbumGaleri, labelKategori, tanggalAlbum, tautanAlbum } from "@/lib/publik/galeri";
import { cn } from "@/lib/utils";

import { bukaAlbum } from "./alamat-album";

/**
 * Kartu satu album: foto sampul penuh, lapis hitam netral melandai di bawah
 * (warna foto tetap asli), judul, lokasi, kategori, dan jumlah foto.
 *
 * Berupa tautan sungguhan ke /galeri?album=<slug>: klik biasa membuka modal
 * di halaman ini juga, sedangkan klik tengah atau Ctrl/⌘ + klik membuka album
 * itu di tab baru seperti tautan biasa.
 *
 * Urutan DOM sengaja judul lebih dulu, baru label kategori dan jumlah foto
 * (yang tampil di pojok atas lewat posisi absolut), supaya pembaca layar
 * menyebut judulnya dulu.
 *
 * `ringkasPonsel` (kisi dua kolom halaman /galeri di ponsel): kartu tegak
 * 4 : 5, huruf lebih kecil, dan kategori pindah dari kapsul di pojok atas ke
 * tulisan kuning di atas judul, karena kapsul "Operasi & Pemeliharaan" tidak
 * muat sebaris dengan jumlah foto di kartu selebar itu. Mulai sm kartunya
 * sama dengan kartu biasa.
 */
export function KartuAlbum({
  album,
  sizes,
  gelap = false,
  ringkasPonsel = false,
  className,
}: {
  album: AlbumGaleri;
  /** Atribut `sizes` gambar sampul, sesuai lebar kartu di tata letak pemakainya. */
  sizes: string;
  /** Kartu di atas latar biru gelap (galeri beranda): cincin fokus kuning muda. */
  gelap?: boolean;
  /** Kartu ringkas di bawah sm (kisi dua kolom ponsel). */
  ringkasPonsel?: boolean;
  className?: string;
}) {
  const sampul = album.foto[0];
  const jumlah = album.foto.length;

  const klik = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    bukaAlbum(album.slug);
  };

  return (
    <a
      href={tautanAlbum(album.slug)}
      onClick={klik}
      className={cn(
        "group relative isolate block overflow-hidden bg-jt-malam-tua",
        ringkasPonsel ? "aspect-4/5 rounded-2xl sm:aspect-4/3 sm:rounded-3xl" : "aspect-4/3 rounded-3xl",
        "shadow-[0_24px_50px_-28px_rgba(6,19,59,0.7)] ring-1 transition-[translate,box-shadow] duration-300",
        "hover:-translate-y-1 hover:shadow-[0_34px_60px_-28px_rgba(6,19,59,0.8)] motion-reduce:hover:translate-y-0",
        "focus-visible:outline-none focus-visible:ring-4",
        gelap ? "ring-white/10 focus-visible:ring-[#ffd27a]" : "ring-black/5 focus-visible:ring-jt-kobalt",
        className,
      )}
    >
      <Image
        src={sampul.gambar}
        alt=""
        fill
        sizes={sizes}
        placeholder="blur"
        className="-z-10 object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        style={sampul.posisi ? { objectPosition: sampul.posisi } : undefined}
      />
      {/* Lapis hitam netral: pekat di bawah tempat judul, tipis di atas untuk label. */}
      <span
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(0_0_0/0.86)_0%,rgb(0_0_0/0.6)_26%,rgb(0_0_0/0.18)_55%,rgb(0_0_0/0.08)_78%,rgb(0_0_0/0.3)_100%)]"
      />

      <div
        className={cn(
          "absolute",
          ringkasPonsel ? "inset-x-3 bottom-3 flex flex-col sm:inset-x-5 sm:bottom-5 sm:block sm:pr-12" : "inset-x-5 bottom-5 pr-12",
        )}
      >
        <h3
          className={cn(
            "font-bold text-white [text-shadow:0_1px_12px_rgb(0_0_0/0.35)]",
            ringkasPonsel ? "line-clamp-4 text-[0.9rem] sm:line-clamp-3 sm:text-lg" : "line-clamp-3 text-lg",
            // Paling akhir: cn() (tailwind-merge) membuang leading-* yang
            // ditulis SEBELUM kelas ukuran huruf seperti text-lg.
            "leading-snug",
          )}
        >
          {album.judul}
        </h3>
        {/* Kategori versi ponsel: di atas judul (order-first), setelah judul di DOM. */}
        {ringkasPonsel && (
          <span className="order-first mb-1 text-[0.7rem] font-semibold leading-snug text-[#ffd27a] sm:hidden">
            {labelKategori(album.kategori)}
          </span>
        )}
        {(album.lokasi || album.tanggal) && (
          <span
            className={cn(
              "flex flex-wrap items-center font-medium text-white/85",
              ringkasPonsel
                ? "mt-1 gap-x-3 gap-y-0.5 text-xs sm:mt-1.5 sm:gap-x-4 sm:gap-y-1 sm:text-sm"
                : "mt-1.5 gap-x-4 gap-y-1 text-sm",
            )}
          >
            {album.lokasi && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className={cn("shrink-0", ringkasPonsel ? "size-3.5 sm:size-4" : "size-4")} aria-hidden />
                {album.lokasi}
              </span>
            )}
            {album.tanggal && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className={cn("shrink-0", ringkasPonsel ? "size-3.5 sm:size-4" : "size-4")} aria-hidden />
                {tanggalAlbum(album.tanggal)}
              </span>
            )}
          </span>
        )}
      </div>

      <div
        className={cn(
          "absolute flex items-start gap-3",
          ringkasPonsel ? "inset-x-3 top-3 justify-end sm:inset-x-4 sm:top-4 sm:justify-between" : "inset-x-4 top-4 justify-between",
        )}
      >
        <span
          className={cn(
            "rounded-full bg-black/40 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/20 backdrop-blur-md",
            ringkasPonsel && "hidden sm:inline",
          )}
        >
          {labelKategori(album.kategori)}
        </span>
        {jumlah > 1 && (
          <span
            className={cn(
              "inline-flex shrink-0 items-center rounded-full bg-white/90 font-bold text-jt-malam shadow-sm",
              ringkasPonsel
                ? "gap-1 px-2 py-0.5 text-[0.7rem] sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-xs"
                : "gap-1.5 px-2.5 py-1 text-xs",
            )}
          >
            <Images className={ringkasPonsel ? "size-3 sm:size-3.5" : "size-3.5"} aria-hidden />
            {jumlah} foto
          </span>
        )}
      </div>

      {/* Tanda "buka", muncul saat disorot atau difokus. */}
      <span
        aria-hidden
        className={cn(
          "absolute bottom-5 right-5 size-10 translate-y-1 place-items-center rounded-full bg-white text-jt-malam opacity-0 shadow-lg transition-[opacity,translate] duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100",
          ringkasPonsel ? "hidden sm:grid" : "grid",
        )}
      >
        <Expand className="size-4" />
      </span>
    </a>
  );
}
