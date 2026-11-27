"use client";

import Image from "next/image";
import { type CSSProperties, type ReactNode, useState } from "react";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

import { useKurangiGerak } from "../gerak";

export interface SlideHero {
  id: string;
  /** Kalimat pendek di atas judul, mis. "Air untuk Kehidupan". */
  label: string;
  /** Judul besar slide. */
  judul: string;
  /**
   * Foto latar penuh. Tanpa foto, slide memakai gradien biru jagaTeman.
   * `posisi` = object-position, supaya bagian penting foto tidak terpotong.
   */
  latar?: { src: string; posisi?: string };
}

/** Lama satu slide tampil. */
const DURASI = 7000;

/**
 * Hero beranda: slider sederhana bergaya situs DSDA, foto penuh dengan
 * kalimat pendek dan judul besar, tanpa tombol maupun ilustrasi.
 *
 * Pergantian slide digerakkan oleh animasi CSS bilah progres pada titik
 * aktif (onAnimationEnd), bukan setTimeout. Dengan begitu bilah dan
 * pergantiannya selalu sinkron, dan menjeda cukup dengan menghentikan
 * animasinya. Saat pengunjung meminta gerakan dikurangi (setelan sistem atau
 * "Hentikan animasi" di panel Aksesibilitas), animasinya mati sehingga slide
 * tidak berganti sendiri. Itulah mekanisme penghenti gerak otomatis yang
 * diminta WCAG 2.2.2.
 *
 * `ombak` adalah pembatas air di kaki hero (OmbakAir). Dikirim dari halaman
 * sebagai elemen jadi, karena OmbakAir komponen server sedangkan hero ini
 * komponen klien.
 */
export function HeroBeranda({ slide, ombak }: { slide: SlideHero[]; ombak?: ReactNode }) {
  const [aktif, setAktif] = useState(0);
  // Foto latar dimuat bertahap: slide yang sedang atau pernah tampil, plus
  // slide sesudahnya supaya fotonya sudah siap saat berganti. Pengunjung yang
  // langsung menggulir ke bawah tidak ikut mengunduh semua foto hero.
  const [dimuat, setDimuat] = useState<ReadonlySet<number>>(() => new Set([0, 1]));
  const [fokusKeyboard, setFokusKeyboard] = useState(false);
  const kurangiGerak = useKurangiGerak();

  const jumlah = slide.length;
  const berjalan = !fokusKeyboard && !kurangiGerak && jumlah > 1;
  const ke = (i: number) => {
    const tujuan = ((i % jumlah) + jumlah) % jumlah;
    const sesudahnya = (tujuan + 1) % jumlah;
    setAktif(tujuan);
    setDimuat((lama) => (lama.has(tujuan) && lama.has(sesudahnya) ? lama : new Set([...lama, tujuan, sesudahnya])));
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Sorotan jagaTeman"
      className="relative isolate overflow-hidden bg-jt-malam text-white"
      // Slide berhenti selama fokus KEYBOARD ada di dalam hero, supaya isi
      // yang sedang dibaca tidak berganti di tengah jalan. Fokus dari klik
      // mouse sengaja diabaikan: Chrome memberi fokus ke tombol yang diklik,
      // dan dulu slide jadi macet setelah titiknya diklik sampai pengunjung
      // mengklik tempat lain.
      onFocus={(e) => setFokusKeyboard((e.target as HTMLElement).matches(":focus-visible"))}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFokusKeyboard(false);
      }}
    >
      <LatarHero slide={slide} aktif={aktif} dimuat={dimuat} />

      <h1 className="sr-only">jagaTeman, portal jaringan irigasi Kabupaten Temanggung</h1>

      {/* Jarak bawah menyisakan tempat untuk pembatas ombak (128/160/192 px)
          dan titik slide di atasnya; jarak kiri-kanan untuk panah. */}
      <div className="relative mx-auto flex min-h-[88svh] max-w-7xl flex-col justify-center px-14 pb-48 pt-28 sm:px-20 sm:pb-56 lg:min-h-svh lg:px-24 lg:pb-64 lg:pt-32">
        {/* Semua slide ditumpuk di satu sel grid, jadi tinggi wadah ini selalu
            setinggi slide terpanjang: titik navigasi tidak melompat saat slide
            berganti meskipun judulnya beda jumlah baris. */}
        <div className="grid" aria-live={berjalan ? "off" : "polite"}>
          {slide.map((x, i) => {
            const tampil = i === aktif;
            return (
              <div
                key={x.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} dari ${jumlah}: ${x.label}`}
                aria-hidden={!tampil}
                inert={!tampil}
                className={cn("col-start-1 row-start-1 self-center", tampil ? "visible" : "invisible")}
              >
                {/* Kunci berganti saat slide menjadi aktif: isinya dipasang
                    ulang sehingga animasi masuknya diputar lagi. */}
                <IsiSlide key={tampil ? `aktif-${x.id}` : x.id} slide={x} />
              </div>
            );
          })}
        </div>

        {/* Titik slide gaya umum situs modern (permintaan user, 27 November
            2026): titik 8 px berjarak 8 px, yang aktif memanjang jadi kapsul
            berisi bilah progres, langsung di atas foto tanpa kapsul kaca.
            Bayangan gelap tipis menjaga titik putih tetap terlihat di bagian
            foto yang terang. Letaknya 16 px di atas wadah ombak (puncak
            gelombangnya bisa menyentuh tepi atas wadah). Tombolnya setinggi
            24 px tetapi selebar titik + 8 px; target sentuh 24 x 24 px tetap
            terpenuhi lewat panah kiri/kanan yang menjalankan fungsi yang sama
            (pengecualian "equivalent" WCAG 2.5.8). */}
        {jumlah > 1 && (
          <div
            role="group"
            aria-label="Pilih slide"
            className="pointer-events-none absolute inset-x-0 bottom-36 z-10 flex justify-center sm:bottom-44 lg:bottom-52"
          >
            <div className="pointer-events-auto flex items-center">
              {slide.map((x, i) => (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => ke(i)}
                  aria-label={`Slide ${i + 1}: ${x.label}`}
                  aria-current={i === aktif ? "true" : undefined}
                  className="group grid h-6 place-items-center rounded-full px-1"
                >
                  <span
                    className={cn(
                      "relative block h-2 overflow-hidden rounded-full shadow-[0_1px_5px_rgba(0,0,0,0.5)] transition-all duration-300 motion-reduce:transition-none",
                      i === aktif ? "w-7 bg-white/40" : "w-2 bg-white/70 group-hover:bg-white",
                    )}
                  >
                    {i === aktif && (
                      <span
                        key={aktif}
                        className="jt-progres absolute inset-0 rounded-full bg-white"
                        style={
                          {
                            animationDuration: `${DURASI}ms`,
                            animationPlayState: berjalan ? "running" : "paused",
                          } as CSSProperties
                        }
                        onAnimationEnd={() => ke(aktif + 1)}
                      />
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {jumlah > 1 && (
        <>
          <TombolPanah arah="kiri" onClick={() => ke(aktif - 1)} />
          <TombolPanah arah="kanan" onClick={() => ke(aktif + 1)} />
        </>
      )}

      {ombak}
    </section>
  );
}

/**
 * Kalimat pendek dan judul besar satu slide, masuk bergiliran.
 *
 * Di layar lebar kolom teks dibatasi 44rem, dan paling lebar 52% layar di
 * laptop kecil, supaya tetap berada di bagian kiri foto yang digelapkan
 * (`.jt-lapis-foto`, perkiraan ujungnya ada di `--ujung-teks`) dan tidak
 * menimpa subjek foto di kanan. Kalau lebar ini atau ukuran judul diubah,
 * ukur ulang kontrasnya: judul yang terlalu lebar akan masuk ke area foto
 * yang terang.
 */
function IsiSlide({ slide: s }: { slide: SlideHero }) {
  return (
    <div className="[text-shadow:0_2px_24px_rgb(0_0_0/0.4)] lg:max-w-[min(44rem,52vw)]">
      {/* Minimal 24 px di semua layar: tergolong teks besar (WCAG), jadi cukup 3 : 1 di atas foto. */}
      <p className="jt-naik text-2xl font-medium text-white/90 lg:text-[2rem] lg:leading-tight">{s.label}</p>
      <h2
        className="jt-naik mt-3 max-w-4xl text-balance text-[clamp(2.4rem,6vw,5rem)] font-extrabold leading-[1.04] tracking-[-0.02em] lg:text-[clamp(3.25rem,5vw,4.5rem)]"
        style={{ animationDelay: "90ms" }}
      >
        {s.judul}
      </h2>
    </div>
  );
}

/**
 * Panah di tepi kiri/kanan hero, setinggi tengah area teks. Lingkaran kaca
 * gelapnya menjaga panah tetap terlihat: panah kanan duduk di bagian foto
 * yang sengaja dibiarkan bening.
 */
function TombolPanah({ arah, onClick }: { arah: "kiri" | "kanan"; onClick: () => void }) {
  const Ikon = arah === "kiri" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={arah === "kiri" ? "Slide sebelumnya" : "Slide berikutnya"}
      className={cn(
        "absolute top-[44%] grid size-12 -translate-y-1/2 place-items-center rounded-full bg-black/25 text-white ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-black/45",
        arah === "kiri" ? "left-1 sm:left-4 lg:left-8" : "right-1 sm:right-4 lg:right-8",
      )}
    >
      <Ikon className="size-6" aria-hidden />
    </button>
  );
}

/**
 * Latar hero: gradien biru, cahaya, dan pola kontur (untuk slide tanpa foto);
 * di atasnya foto latar tiap slide yang punya `latar`, bersilang pudar
 * mengikuti slide aktif. Foto diberi lapis gelap netral (`.jt-lapis-foto` di
 * globals.css) supaya tulisan putih tetap terbaca.
 *
 * Pergantian antarfoto: foto baru memudar masuk DI ATAS foto lama (z-1),
 * sedangkan foto lama baru memudar keluar setelah foto baru utuh (delay).
 * Kalau keduanya memudar bersamaan, gradien biru di bawahnya sempat terlihat
 * di tengah pergantian. Saat slide aktif tanpa foto, foto lama langsung
 * memudar ke gradien biru.
 *
 * `dimuat`: indeks slide yang fotonya sudah boleh dipasang (lihat HeroBeranda).
 * Lapisnya tetap dirender agar transisi berjalan, hanya <Image>-nya yang ditunda.
 */
function LatarHero({ slide, aktif, dimuat }: { slide: SlideHero[]; aktif: number; dimuat: ReadonlySet<number> }) {
  const aktifBerfoto = Boolean(slide[aktif]?.latar);
  return (
    <div aria-hidden className="absolute inset-0 -z-10">
      <div className="absolute inset-0 bg-[linear-gradient(135deg,#06133b_0%,#0a1f5c_38%,#1840c4_80%,#2a6cf0_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(55%_60%_at_85%_28%,rgba(59,140,255,0.5),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(40%_45%_at_8%_92%,rgba(34,181,115,0.16),transparent_70%)]" />
      <div className="jt-kontur absolute inset-0 opacity-[0.14]" />
      {slide.map((x, i) =>
        x.latar ? (
          <div
            key={x.id}
            className={cn(
              "absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none",
              i === aktif ? "z-1 opacity-100" : cn("opacity-0", aktifBerfoto && "delay-700"),
            )}
          >
            {dimuat.has(i) && (
              <Image
                src={x.latar.src}
                alt=""
                fill
                sizes="100vw"
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "auto"}
                className="object-cover"
                style={{ objectPosition: x.latar.posisi ?? "center" }}
              />
            )}
            <div className="jt-lapis-foto absolute inset-0" />
          </div>
        ) : null,
      )}
    </div>
  );
}
