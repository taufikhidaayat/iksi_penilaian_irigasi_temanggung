"use client";

import Image from "next/image";
import { useEffect, useEffectEvent, useId, useRef, useState, useSyncExternalStore } from "react";

import { CalendarDays, Check, ChevronLeft, ChevronRight, Images, Link2, MapPin, Share2, X, ZoomIn } from "lucide-react";
import { FaFacebookF, FaWhatsapp, FaXTwitter } from "react-icons/fa6";

import { type AlbumGaleri, labelKategori, tanggalAlbum, tautanAlbum } from "@/lib/publik/galeri";
import { cn } from "@/lib/utils";

import { useKurangiGerak } from "../gerak";
import { FotoLayarPenuh } from "./foto-layar-penuh";

/**
 * Tampilan saat kartu album diklik (rujukan user: modal galeri portal Pemda
 * DIY): kategori, judul, lokasi, foto yang bisa digeser, lalu tombol bagikan.
 * Ditambah tombol pindah ke kegiatan sebelum/sesudahnya, karena sebagian
 * besar album hanya berisi satu foto.
 *
 * `<dialog>` bawaan lewat showModal(), seperti kotak cari situs: fokus terkunci
 * di dalam, Esc menutup, isi halaman di belakangnya tidak bisa disentuh. Klik
 * di latar gelap juga menutup. Penutupan apa pun berakhir di `onTutup`, yang
 * menghapus ?album= dari alamat (lihat alamat-album.ts); modal ini sendiri
 * dibongkar oleh PenampilAlbum begitu alamatnya berubah.
 */
export function ModalAlbum({
  album,
  sebelumnya,
  berikutnya,
  onPindah,
  onTutup,
}: {
  album: AlbumGaleri;
  sebelumnya?: AlbumGaleri;
  berikutnya?: AlbumGaleri;
  onPindah: (slug: string) => void;
  onTutup: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const idJudul = useId();

  // Tidak ditutup di cleanup: di mode dev React menjalankan efek dua kali, dan
  // peristiwa `close` yang tertunda akan langsung menghapus ?album= (sama
  // dengan catatan di cari-situs.tsx).
  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
    const semula = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = semula;
    };
  }, []);

  const jumlah = album.foto.length;

  return (
    <dialog
      ref={dialog}
      aria-labelledby={idJudul}
      // Hanya penutupan modal ini sendiri: React meneruskan peristiwa close dari
      // dialog di dalamnya (foto layar penuh) ke sini, walau di DOM tidak menggelembung.
      onClose={(e) => e.target === e.currentTarget && onTutup()}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="m-auto max-h-none w-[min(60rem,calc(100%-1.5rem))] max-w-none overflow-visible bg-transparent p-0 backdrop:bg-jt-malam-tua/80 backdrop:backdrop-blur-sm"
    >
      <div className="jt-turun flex max-h-[calc(100dvh-1.5rem)] flex-col overflow-hidden rounded-[1.75rem] bg-white shadow-[0_40px_90px_-30px_rgba(6,19,59,0.75)] ring-1 ring-jt-garis sm:h-[min(52rem,calc(100dvh-2.5rem))]">
        <header className="flex shrink-0 items-start gap-4 px-5 pb-4 pt-5 sm:px-7 sm:pt-6">
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold uppercase tracking-[0.14em] text-jt-kobalt">
              {labelKategori(album.kategori)}
              {album.tanggal && (
                <>
                  <span aria-hidden className="text-jt-garis">
                    •
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold normal-case tracking-normal text-jt-kabut">
                    <CalendarDays className="size-3.5" aria-hidden />
                    {tanggalAlbum(album.tanggal)}
                  </span>
                </>
              )}
            </p>
            <h2 id={idJudul} className="mt-1.5 text-xl font-extrabold leading-snug tracking-[-0.01em] text-jt-tinta sm:text-2xl">
              {album.judul}
            </h2>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-jt-kabut">
              {album.lokasi && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-4 text-jt-kobalt" aria-hidden />
                  {album.lokasi}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Images className="size-4 text-jt-kobalt" aria-hidden />
                {jumlah} foto
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Tutup galeri"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-jt-salju text-jt-kabut ring-1 ring-jt-garis transition-colors hover:bg-jt-embun hover:text-jt-kobalt"
          >
            <X className="size-5" aria-hidden />
          </button>
        </header>

        {/* Kunci per album: pindah album memasang ulang penayang, jadi kembali ke foto pertama. */}
        <PenayangFoto key={album.slug} album={album} />

        <footer className="flex shrink-0 flex-col gap-3 border-t border-jt-garis px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <Bagikan album={album} />
          <nav aria-label="Kegiatan lain" className="flex gap-2">
            <TombolPindah arah="sebelumnya" tujuan={sebelumnya} onPindah={onPindah} />
            <TombolPindah arah="berikutnya" tujuan={berikutnya} onPindah={onPindah} />
          </nav>
        </footer>
      </div>
    </dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Penayang foto                                                       */
/* ------------------------------------------------------------------ */

/**
 * Foto-foto satu album dalam deretan bergulir mendatar yang menempel per foto
 * (scroll-snap): di ponsel cukup digeser dengan jari. Panah, gambar kecil,
 * dan tombol ← / → di papan ketik menggulir deretan yang sama; nomor foto
 * aktif dibaca dari posisi gulirnya. Foto utuh (object-contain) di atas latar
 * biru gelap, jadi foto tegak tidak terpotong. Foto yang diklik/diketuk
 * terbuka memenuhi layar dan bisa diperbesar (FotoLayarPenuh).
 */
function PenayangFoto({ album }: { album: AlbumGaleri }) {
  const deretan = useRef<HTMLDivElement>(null);
  const [aktif, setAktif] = useState(0);
  /** Foto yang dibuka layar penuh, beserta alamat versi modalnya yang sudah termuat. */
  const [layarPenuh, setLayarPenuh] = useState<{ i: number; pratinjau?: string } | null>(null);
  const kurangiGerak = useKurangiGerak();
  const foto = album.foto;
  const banyak = foto.length > 1;

  const ke = (i: number) => {
    const el = deretan.current;
    if (!el) return;
    const tujuan = Math.min(Math.max(i, 0), foto.length - 1);
    el.scrollTo({ left: tujuan * el.clientWidth, behavior: kurangiGerak ? "instant" : "smooth" });
  };

  const saatGulir = () => {
    const el = deretan.current;
    if (!el || !el.clientWidth) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    setAktif((lama) => (lama === i ? lama : i));
  };

  // ← / → memindah foto selama modal terbuka, kecuali saat mengetik atau memakai tombol pengubah.
  const tombolPanah = useEffectEvent((e: KeyboardEvent) => {
    // Selama foto layar penuh terbuka, panah menggeser foto yang diperbesar di sana.
    if (layarPenuh) return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if ((e.target as HTMLElement | null)?.closest("input, textarea, select")) return;
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    ke(aktif + (e.key === "ArrowRight" ? 1 : -1));
  });
  useEffect(() => {
    if (!banyak) return;
    const tombol = (e: KeyboardEvent) => tombolPanah(e);
    document.addEventListener("keydown", tombol);
    return () => document.removeEventListener("keydown", tombol);
  }, [banyak]);

  const fotoAktif = foto[aktif] ?? foto[0];

  return (
    <div className="jt-pudar-masuk flex min-h-0 flex-1 flex-col">
      <div className="relative aspect-4/3 w-full shrink-0 bg-jt-malam-tua sm:aspect-auto sm:min-h-56 sm:flex-1">
        <div
          ref={deretan}
          onScroll={saatGulir}
          className="flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain scrollbar-none [&::-webkit-scrollbar]:hidden"
        >
          {foto.map((f, i) => (
            <div
              key={f.gambar.src}
              role="group"
              aria-roledescription="foto"
              aria-label={banyak ? `Foto ${i + 1} dari ${foto.length}` : undefined}
              className="relative size-full shrink-0 snap-center"
            >
              {/* Hanya foto aktif yang bisa dicapai dengan Tab; foto lain lewat panah. */}
              <button
                type="button"
                tabIndex={i === aktif ? 0 : -1}
                onClick={(e) =>
                  setLayarPenuh({ i, pratinjau: e.currentTarget.querySelector("img")?.currentSrc || undefined })
                }
                aria-label={`Perbesar foto: ${f.alt}`}
                className="group absolute inset-0 cursor-zoom-in focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-jt-emas/60"
              >
                <Image
                  src={f.gambar}
                  alt={f.alt}
                  fill
                  sizes="(min-width: 1024px) 60rem, 100vw"
                  placeholder="blur"
                  loading="eager"
                  className="object-contain"
                />
                {/* Petunjuk bertulisan bahwa foto bisa diklik, bukan ikon saja. */}
                <span
                  aria-hidden
                  className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 py-1 pl-2.5 pr-3 text-xs font-bold text-white backdrop-blur-sm transition-colors group-hover:bg-black/75"
                >
                  <ZoomIn className="size-3.5" />
                  Perbesar
                </span>
              </button>
            </div>
          ))}
        </div>

        {fotoAktif.keterangan && (
          <p className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent px-5 pb-3 pt-10 text-sm font-medium text-white sm:px-7">
            {fotoAktif.keterangan}
          </p>
        )}

        {banyak && (
          <>
            <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/55 px-3 py-1 text-xs font-bold tabular-nums text-white backdrop-blur-sm">
              {aktif + 1} / {foto.length}
            </span>
            <TombolFoto arah="kiri" onClick={() => ke(aktif - 1)} disabled={aktif === 0} />
            <TombolFoto arah="kanan" onClick={() => ke(aktif + 1)} disabled={aktif === foto.length - 1} />
            <p aria-live="polite" className="sr-only">
              Foto {aktif + 1} dari {foto.length}
            </p>
          </>
        )}
      </div>

      {banyak && (
        <div className="jt-gulir flex shrink-0 gap-2 overflow-x-auto px-5 pb-1 pt-3 sm:px-7">
          {foto.map((f, i) => (
            <button
              key={f.gambar.src}
              type="button"
              onClick={() => ke(i)}
              aria-label={`Tampilkan foto ${i + 1}`}
              aria-current={i === aktif ? "true" : undefined}
              className={cn(
                "relative h-14 w-20 shrink-0 overflow-hidden rounded-xl ring-2 ring-offset-2 transition-[opacity,box-shadow]",
                i === aktif ? "ring-jt-kobalt" : "opacity-60 ring-transparent hover:opacity-100",
              )}
            >
              <Image src={f.gambar} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      {layarPenuh && (
        <FotoLayarPenuh
          foto={foto[layarPenuh.i] ?? foto[0]}
          pratinjau={layarPenuh.pratinjau}
          onTutup={() => setLayarPenuh(null)}
        />
      )}
    </div>
  );
}

function TombolFoto({ arah, onClick, disabled }: { arah: "kiri" | "kanan"; onClick: () => void; disabled: boolean }) {
  const Ikon = arah === "kiri" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={arah === "kiri" ? "Foto sebelumnya" : "Foto berikutnya"}
      className={cn(
        "absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-jt-malam shadow-lg ring-1 ring-black/5 transition-[opacity,background-color] hover:bg-white disabled:pointer-events-none disabled:opacity-0",
        arah === "kiri" ? "left-3" : "right-3",
      )}
    >
      <Ikon className="size-5" aria-hidden />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Bagikan dan pindah album                                            */
/* ------------------------------------------------------------------ */

const tanpaLangganan = () => () => {};

/**
 * Tombol bagikan. Yang dibagikan selalu alamat /galeri?album=<slug>, juga
 * saat modal dibuka dari beranda. Instagram tidak punya tautan bagikan untuk
 * web, jadi diganti tombol "bagikan lainnya" bawaan perangkat (Web Share API),
 * yang hanya tampil bila peramban mendukungnya.
 */
function Bagikan({ album }: { album: AlbumGaleri }) {
  // Alamat asal dan dukungan Web Share hanya ada di peramban; modal ini memang tidak pernah dirender di server.
  const asal = useSyncExternalStore(tanpaLangganan, () => window.location.origin, () => "");
  const bisaBagikan = useSyncExternalStore(
    tanpaLangganan,
    () => typeof navigator.share === "function",
    () => false,
  );
  const [tersalin, setTersalin] = useState(false);

  useEffect(() => {
    if (!tersalin) return;
    const t = window.setTimeout(() => setTersalin(false), 2200);
    return () => window.clearTimeout(t);
  }, [tersalin]);

  const url = `${asal}${tautanAlbum(album.slug)}`;
  const teks = `${album.judul} | Galeri kegiatan jagaTeman`;
  const tujuan = [
    {
      label: "WhatsApp",
      href: `https://wa.me/?text=${encodeURIComponent(`${teks}\n${url}`)}`,
      Ikon: FaWhatsapp,
      kelas: "bg-jt-wa hover:bg-jt-wa-tua",
    },
    {
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
      Ikon: FaFacebookF,
      kelas: "bg-[#1877f2] hover:bg-[#0e5fcf]",
    },
    {
      label: "X",
      href: `https://x.com/intent/tweet?text=${encodeURIComponent(teks)}&url=${encodeURIComponent(url)}`,
      Ikon: FaXTwitter,
      kelas: "bg-black hover:bg-neutral-800",
    },
  ];

  const salin = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setTersalin(true);
    } catch {
      window.prompt("Salin tautan album ini:", url);
    }
  };

  const kelasBulat =
    "grid size-10 place-items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-jt-kobalt/30";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-sm font-semibold text-jt-tinta">Bagikan</span>
      {tujuan.map(({ label, href, Ikon, kelas }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          title={`Bagikan ke ${label}`}
          className={cn(kelasBulat, "text-white", kelas)}
        >
          <Ikon className="size-4" aria-hidden />
          <span className="sr-only">Bagikan ke {label} (membuka tab baru)</span>
        </a>
      ))}
      <button
        type="button"
        onClick={salin}
        title="Salin Tautan"
        className={cn(
          kelasBulat,
          "ring-1",
          tersalin
            ? "bg-jt-daun/10 text-jt-wa ring-jt-daun/40"
            : "bg-jt-salju text-jt-kabut ring-jt-garis hover:bg-jt-embun hover:text-jt-kobalt",
        )}
      >
        {tersalin ? <Check className="size-4" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
        <span className="sr-only">Salin tautan album</span>
      </button>
      {bisaBagikan && (
        <button
          type="button"
          onClick={() => navigator.share({ title: teks, url }).catch(() => {})}
          title="Bagikan lewat Aplikasi Lain"
          className={cn(kelasBulat, "bg-jt-salju text-jt-kabut ring-1 ring-jt-garis hover:bg-jt-embun hover:text-jt-kobalt")}
        >
          <Share2 className="size-4" aria-hidden />
          <span className="sr-only">Bagikan lewat aplikasi lain</span>
        </button>
      )}
      <span aria-live="polite" className="sr-only">
        {tersalin ? "Tautan album tersalin" : ""}
      </span>
    </div>
  );
}

function TombolPindah({
  arah,
  tujuan,
  onPindah,
}: {
  arah: "sebelumnya" | "berikutnya";
  tujuan?: AlbumGaleri;
  onPindah: (slug: string) => void;
}) {
  const maju = arah === "berikutnya";
  const Ikon = maju ? ChevronRight : ChevronLeft;
  return (
    <button
      type="button"
      disabled={!tujuan}
      onClick={() => tujuan && onPindah(tujuan.slug)}
      title={tujuan?.judul}
      className={cn(
        "inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-jt-tinta ring-1 ring-jt-garis transition-colors hover:bg-jt-salju hover:text-jt-kobalt disabled:pointer-events-none disabled:opacity-40 sm:flex-none",
        maju && "flex-row-reverse",
      )}
    >
      <Ikon className="size-4" aria-hidden />
      {maju ? "Berikutnya" : "Sebelumnya"}
      {tujuan && <span className="sr-only">: {tujuan.judul}</span>}
    </button>
  );
}
