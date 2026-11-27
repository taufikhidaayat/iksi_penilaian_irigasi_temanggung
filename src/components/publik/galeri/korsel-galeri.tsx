"use client";

import Link from "next/link";
import { Suspense, useEffect, useEffectEvent, useId, useRef, useState } from "react";

import { ArrowRight, ChevronLeft, ChevronRight, Images } from "lucide-react";

import type { AlbumGaleri } from "@/lib/publik/galeri";
import { TAUTAN_GALERI } from "@/lib/publik/tautan";
import { cn } from "@/lib/utils";

import { useKurangiGerak } from "../gerak";
import { KartuAlbum } from "./kartu-album";
import { PenampilAlbum } from "./penampil-album";

/**
 * Jeda antar-geser otomatis (28 November 2026): semula 5 detik, lalu 3,5
 * detik (dua kali dinilai user "kurang cepet dikit"), sempat 2,5 detik, dan
 * akhirnya 3 detik atas pilihan user.
 */
const DURASI = 3000;

/** Perangkat bertetikus. Di layar sentuh :hover bisa tertinggal setelah diketuk, jadi tidak dipakai. */
const MEDIA_SOROT = "(hover: hover) and (pointer: fine)";

/**
 * Lebar kartu: 3 kartu penuh plus ujung kartu keempat di layar lebar (tanda
 * deretan ini masih berlanjut), 2 plus sedikit di tablet, 1 plus sedikit di
 * ponsel. Persen = lebar isi deretan.
 */
const LEBAR_KARTU = "w-[85%] sm:w-[calc((100%-1.25rem)/2.15)] lg:w-[calc((100%-2.5rem)/3.15)]";
const UKURAN_KARTU = "(min-width: 1280px) 373px, (min-width: 1024px) 28vw, (min-width: 640px) 38vw, 80vw";

/**
 * Korsel album galeri di beranda (permintaan user 28 November 2026: foto di
 * beranda cukup banyak, jadi bergeser sendiri supaya pengunjung tetap melihat
 * kegiatan lain tanpa harus menggeser).
 *
 * Tiga kolom: celah kiri, deretan kartu, celah kanan. Deretannya paling lebar
 * 76rem, yaitu lebar isi halaman (wadah max-w-7xl dikurangi lg:px-8), jadi di
 * layar lebar kartu pertama sejajar dengan judul di atasnya. Panah kiri-kanan
 * duduk di tengah celah kosong itu, tidak menumpang di atas kartu (user:
 * "jangan nempel konten tp di ruang kosong itu di tengah tengah"). Celahnya
 * minimal 4,5rem: di layar yang lebih sempit, deretan yang mengalah. Tanpa
 * tombol jeda dan tanpa baris kontrol di bawah (user: "biar ga terlalu lebar
 * atas bawah", "gausah pakai pause"). Di ponsel tidak ada panah dan tidak
 * ada celah; deretan selebar layar dan cukup digeser dengan jari.
 *
 * Kartu menempel per kartu (scroll-snap), dan deretan ditutup kartu "Lihat
 * semua kegiatan".
 *
 * Geser otomatis tidak bergeser selama kursor di atas kartu, fokus papan
 * ketik ada di dalam korsel, modal album terbuka, atau korsel tidak terlihat
 * di layar, dan hitungannya dimulai dari awal lagi tiap kali pengunjung
 * menggeser sendiri.
 *
 * Kursor dan fokus diperiksa SAAT AKAN BERGESER (`:hover`,
 * `:focus-visible`), bukan dicatat sebagai state dari peristiwa masuk/keluar,
 * jadi tidak ada keadaan "berhenti" yang bisa tertinggal. Keluhan user
 * "kadang berhenti sendiri" (28 November 2026) yang terbukti: setelah modal
 * ditutup dengan Esc, dialog mengembalikan fokus ke kartu dan fokus itu
 * ber-:focus-visible, seolah pengunjung menjelajah dengan papan ketik, jadi
 * korsel diam sampai pengunjung mengklik tempat lain. Kini fokus hanya
 * dihitung bila tombol Tab dipakai setelah klik/ketukan terakhir
 * (`lewatPapanKetik`). Selebihnya "berhenti" itu disengaja: kursor sedang di
 * atas kartu.
 *
 * Saat
 * pengunjung meminta gerakan dikurangi (setelan sistem atau "Hentikan
 * animasi" di panel Aksesibilitas), korsel tidak bergeser sendiri sama
 * sekali. Itulah mekanisme penghenti gerak otomatis untuk WCAG 2.2.2, sama
 * dengan slider hero.
 */
export function KorselGaleri({
  album,
  jumlahSemua,
  className,
}: {
  album: readonly AlbumGaleri[];
  /** Jumlah semua album, untuk kartu penutup "Lihat semua". */
  jumlahSemua: number;
  className?: string;
}) {
  const idDeretan = useId();
  const wadah = useRef<HTMLDivElement>(null);
  const deretan = useRef<HTMLUListElement>(null);
  const kurangiGerak = useKurangiGerak();

  const [terlihat, setTerlihat] = useState(false);
  const [modalTerbuka, setModalTerbuka] = useState(false);
  /** Dinaikkan untuk memulai hitungan geser otomatis dari awal. */
  const [detak, setDetak] = useState(0);
  const [ujung, setUjung] = useState({ awal: true, akhir: false });

  const berjalan = !kurangiGerak && album.length > 1 && terlihat && !modalTerbuka;

  /** Tab dipakai setelah klik/ketukan terakhir: fokus di korsel berasal dari papan ketik. */
  const lewatPapanKetik = useRef(false);
  useEffect(() => {
    const tombol = (e: KeyboardEvent) => {
      if (e.key === "Tab") lewatPapanKetik.current = true;
    };
    const tunjuk = () => {
      lewatPapanKetik.current = false;
    };
    document.addEventListener("keydown", tombol, true);
    document.addEventListener("pointerdown", tunjuk, true);
    return () => {
      document.removeEventListener("keydown", tombol, true);
      document.removeEventListener("pointerdown", tunjuk, true);
    };
  }, []);
  const ulangHitung = () => setDetak((d) => d + 1);

  /** Geser satu kartu. `putar`: di ujung kanan, kembali ke kartu pertama. */
  const geser = (arah: 1 | -1, putar = false) => {
    const el = deretan.current;
    if (!el) return;
    const maks = el.scrollWidth - el.clientWidth;
    const kini = el.scrollLeft;
    // Posisi gulir saat tiap kartu menempel di tepi kiri, diukur dari kartu
    // pertama (yang menempel di posisi 0). Jangan membaca scroll-padding lewat
    // getComputedStyle: nilai calc() tidak diubah ke px (gotcha 50).
    const kartu = Array.from(el.children as HTMLCollectionOf<HTMLElement>);
    const awal = kartu[0]?.offsetLeft ?? 0;
    const posisi = kartu.map((k) => Math.min(Math.max(k.offsetLeft - awal, 0), maks));
    let tujuan: number;
    if (arah > 0) {
      if (kini >= maks - 4) tujuan = putar ? 0 : maks;
      else tujuan = posisi.find((p) => p > kini + 4) ?? maks;
    } else {
      tujuan = posisi.findLast((p) => p < kini - 4) ?? 0;
    }
    el.scrollTo({ left: tujuan, behavior: kurangiGerak ? "instant" : "smooth" });
  };

  // Geser otomatis. Pewaktu dipasang ulang tiap kali `detak` naik (pengunjung
  // menggeser sendiri) atau korsel kembali berjalan, jadi jedanya selalu penuh.
  const majuOtomatis = useEffectEvent(() => {
    const kartu = deretan.current;
    const fokus = document.activeElement;
    const disorot = Boolean(kartu && window.matchMedia(MEDIA_SOROT).matches && kartu.matches(":hover"));
    const difokus = Boolean(
      lewatPapanKetik.current && fokus && wadah.current?.contains(fokus) && fokus.matches(":focus-visible"),
    );
    if (!disorot && !difokus) geser(1, true);
    ulangHitung();
  });
  useEffect(() => {
    if (!berjalan) return;
    const t = window.setTimeout(() => majuOtomatis(), DURASI);
    return () => window.clearTimeout(t);
  }, [berjalan, detak]);

  // Status ujung deretan untuk panah (tidak bisa ditekan di ujungnya).
  useEffect(() => {
    const el = deretan.current;
    if (!el) return;
    let bingkai = 0;
    const periksa = () => {
      bingkai = 0;
      const maks = el.scrollWidth - el.clientWidth;
      const awal = el.scrollLeft <= 4;
      const akhir = el.scrollLeft >= maks - 4;
      setUjung((u) => (u.awal === awal && u.akhir === akhir ? u : { awal, akhir }));
    };
    const jadwalkan = () => {
      if (!bingkai) bingkai = requestAnimationFrame(periksa);
    };
    jadwalkan();
    el.addEventListener("scroll", jadwalkan, { passive: true });
    const pengamat = new ResizeObserver(jadwalkan);
    pengamat.observe(el);
    return () => {
      cancelAnimationFrame(bingkai);
      el.removeEventListener("scroll", jadwalkan);
      pengamat.disconnect();
    };
  }, []);

  // Geser otomatis hanya selama korsel kelihatan di layar.
  useEffect(() => {
    const el = wadah.current;
    if (!el) return;
    const pengamat = new IntersectionObserver(([e]) => setTerlihat(e.isIntersecting), { threshold: 0.3 });
    pengamat.observe(el);
    return () => pengamat.disconnect();
  }, []);

  return (
    <>
      <div
        ref={wadah}
        role="group"
        aria-roledescription="korsel"
        aria-label="Album kegiatan terbaru"
        className={cn(
          "jt-muncul sm:grid sm:grid-cols-[minmax(4.5rem,1fr)_minmax(0,76rem)_minmax(4.5rem,1fr)] sm:items-center",
          className,
        )}
      >
        <TombolPanah
          arah="kiri"
          idDeretan={idDeretan}
          nonaktif={ujung.awal}
          onClick={() => {
            geser(-1);
            ulangHitung();
          }}
        />

        {/* Ponsel: px-4 sejajar dengan isi halaman, kartu meluber sampai tepi
            layar saat digeser. Layar lebih besar: px-1 / -mx-1 hanya ruang
            untuk cincin fokus. py-3: ruang untuk kartu yang terangkat saat
            disorot, supaya tidak terpotong tepi deretan. */}
        <ul
          ref={deretan}
          id={idDeretan}
          // Sentuhan, roda tetikus, atau tombol: pengunjung sedang menggeser
          // sendiri, jadi hitungan geser otomatis diulang dari awal. Begitu
          // juga saat kursor meninggalkan kartu, supaya kartu tidak langsung
          // bergeser tepat setelah kursor pergi.
          onPointerDown={ulangHitung}
          onPointerLeave={ulangHitung}
          onWheel={ulangHitung}
          onKeyDown={ulangHitung}
          className="flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto overscroll-x-contain px-4 py-3 scrollbar-none sm:-mx-1 sm:scroll-px-1 sm:gap-5 sm:px-1 [&::-webkit-scrollbar]:hidden"
        >
          {album.map((a) => (
            <li key={a.slug} className={cn("shrink-0 snap-start", LEBAR_KARTU)}>
              <KartuAlbum album={a} sizes={UKURAN_KARTU} gelap />
            </li>
          ))}
          <li className={cn("shrink-0 snap-start", LEBAR_KARTU)}>
            <Link
              href={TAUTAN_GALERI}
              className="group flex aspect-4/3 flex-col justify-between rounded-3xl bg-white/6 p-6 ring-1 ring-white/15 backdrop-blur-sm transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ffd27a] sm:p-7"
            >
              <span className="grid size-14 place-items-center rounded-2xl bg-[#ffd27a] text-jt-malam shadow-[0_14px_30px_-12px_rgba(255,210,122,0.6)]">
                <Images className="size-7" aria-hidden />
              </span>
              <span>
                <span className="block text-2xl font-extrabold leading-tight text-white">Lihat semua kegiatan</span>
                <span className="mt-2 block text-white/75">{jumlahSemua} album foto kegiatan di lapangan</span>
                <span className="mt-5 inline-flex items-center gap-2 font-semibold text-[#ffd27a]">
                  Buka galeri
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                </span>
              </span>
            </Link>
          </li>
        </ul>

        <TombolPanah
          arah="kanan"
          idDeretan={idDeretan}
          nonaktif={ujung.akhir}
          onClick={() => {
            geser(1);
            ulangHitung();
          }}
        />
      </div>

      {/* Di luar wadah korsel: fokus di dalam modal tidak dihitung sebagai fokus di korsel. */}
      <Suspense fallback={null}>
        <PenampilAlbum daftar={album} onTerbuka={setModalTerbuka} />
      </Suspense>
    </>
  );
}

/**
 * Panah bulat putih di tengah celah kosong samping deretan (kolom grid
 * sendiri, jadi tidak pernah menutupi foto). Di ujung deretan panahnya
 * meredup dan tidak bisa ditekan. Saat disorot warnanya tetap putih (user
 * tidak mau warna sorot biru muda), cukup membesar sedikit.
 */
function TombolPanah({
  arah,
  idDeretan,
  nonaktif,
  onClick,
}: {
  arah: "kiri" | "kanan";
  idDeretan: string;
  nonaktif: boolean;
  onClick: () => void;
}) {
  const Ikon = arah === "kiri" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={nonaktif}
      aria-controls={idDeretan}
      aria-label={arah === "kiri" ? "Album sebelumnya" : "Album berikutnya"}
      className="hidden size-12 place-items-center justify-self-center rounded-full bg-white text-jt-malam shadow-[0_12px_30px_-8px_rgba(0,0,0,0.55)] transition-[opacity,scale] duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ffd27a] disabled:pointer-events-none disabled:opacity-30 sm:grid"
    >
      <Ikon className="size-6" aria-hidden />
    </button>
  );
}
