"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { type ComponentType, type KeyboardEvent, type ReactNode, useEffect, useId, useMemo, useRef, useState } from "react";

import { Building2, ChevronRight, CornerDownLeft, House, Images, Info, Loader2, MapPinned, Search, X } from "lucide-react";

import { ALBUM_GALERI, labelKategori, tautanAlbum } from "@/lib/publik/galeri";
import { INFO_DATA, type KunciLapisan } from "@/lib/publik/lapisan-peta";
import { MENU_PUBLIK, TAUTAN_MASUK_IKSI, TAUTAN_PETA } from "@/lib/publik/tautan";
import { cn } from "@/lib/utils";

import { gulirHalamanSama } from "./gulir-jangkar";
import { IKON_MENU } from "./ikon-menu";
import { awalanNama, cari, type EntriPeta, entriPeta, normal, type Tercari } from "./peta/cari-peta";
import { judulFitur, SimbolLapisan, subjudulFitur } from "./peta/panel-peta";

/*
 * Kotak cari situs, dibuka dari ikon kaca pembesar di navbar atau Ctrl/⌘ + K.
 * Mencari halaman dan bagian situs, serta daerah irigasi, bangunan, dan ruas
 * saluran dari indeks ringkas public/data/peta/cari.json (dibuat
 * `npm run peta:impor`, ±75 KB terkompresi, baru diunduh saat kotak dibuka).
 * Hasil peta membuka /peta?pilih=<i>; "Lihat semua" membuka /peta?cari=<kueri>.
 */

/* ------------------------------------------------------------------ */
/* Halaman dan bagian situs                                            */
/* ------------------------------------------------------------------ */

interface Halaman extends Tercari {
  label: string;
  konteks: string;
  href: string;
  eksternal?: boolean;
  gambar?: string;
  Ikon?: ComponentType<{ className?: string }>;
}

function halaman(label: string, konteks: string, href: string, lain: Partial<Halaman> = {}, keterangan = ""): Halaman {
  return {
    label,
    konteks,
    href,
    teks: normal(`${label} ${konteks} ${keterangan}`),
    nama: normal(label),
    jenis: "",
    awalan: awalanNama(label),
    ...lain,
  };
}

const HALAMAN: Halaman[] = [
  halaman("Beranda", "Halaman utama jagaTeman", "/", { Ikon: House }),
  ...MENU_PUBLIK.flatMap((grup) =>
    (grup.bagian ?? []).flatMap((bagian) =>
      bagian.item.map((item) =>
        halaman(
          item.label,
          bagian.judul ? `${grup.label} · ${bagian.judul}` : grup.label,
          item.href,
          { eksternal: item.eksternal, gambar: item.gambar, Ikon: item.ikon ? IKON_MENU[item.ikon] : undefined },
          item.deskripsi,
        ),
      ),
    ),
  ),
  halaman("Kenali Bangunan Irigasi", "Beranda", "/#bangunan", { Ikon: Building2 }, "fungsi jenis bangunan"),
  halaman("Peta di Beranda", "Beranda", "/#peta", { Ikon: MapPinned }, "peta interaktif sebaran bangunan titik"),
  // Halaman /iksi sudah masuk lewat menu Layanan; entri ini untuk penilai yang
  // mencari "masuk" atau "login". Kata kunci tersembunyi tetap memuat "petugas"
  // supaya pencarian lama tetap kena, tetapi teks tampilnya tanpa kata itu
  // (user, 29 November 2026).
  // Judulnya sama dengan tombol di /iksi sejak 2 Desember 2026; "mulai menilai"
  // (label lama) ikut kata kunci supaya pencarian lama tetap kena.
  halaman("Buka Aplikasi Penilaian IKSI", "Layanan · Penilaian IKSI", TAUTAN_MASUK_IKSI, { Ikon: IKON_MENU.iksi }, "masuk login akun petugas penilai upt administrator aplikasi mulai menilai"),
  halaman("Tentang Kami", "Beranda", "/#tentang", { Ikon: Info }, "bidang sumber daya air dinas pupr"),
  // Album galeri: membuka /galeri dengan modal album itu terbuka.
  ...ALBUM_GALERI.map((a) =>
    halaman(a.judul, `Galeri · ${labelKategori(a.kategori)}`, tautanAlbum(a.slug), { Ikon: Images }, `foto kegiatan ${a.lokasi ?? ""}`),
  ),
];

/** Isi kotak cari sebelum mengetik. */
const PINTASAN = ["Peta Interaktif", "Daerah Irigasi", "Penilaian IKSI", "MATUR", "O & P Irigasi", "Peraturan Irigasi"]
  .map((label) => HALAMAN.find((h) => h.label === label))
  .filter((h): h is Halaman => Boolean(h));

/* ------------------------------------------------------------------ */
/* Indeks peta                                                         */
/* ------------------------------------------------------------------ */

/** [i, lapisan, nama, subjenis, fungsi, nomor D.I., kode D.I., nomenklatur, kode aset]; ujung kosong dibuang. */
type BarisCari = [number, KunciLapisan, (string | null)?, (string | null)?, (string | null)?, number?, (string | null)?, (string | null)?, (string | null)?];

let indeksPeta: Promise<EntriPeta[]> | null = null;

/** Diunduh sekali per kunjungan; gagal = boleh dicoba lagi saat kotak dibuka lagi. */
function muatIndeksPeta() {
  indeksPeta ??= fetch(`/data/peta/cari.json?v=${INFO_DATA.versi}`)
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<{ di: string[]; f: BarisCari[] }>;
    })
    .then(({ di, f }) =>
      f.map(([i, l, n, s, fungsi, nomorDi, kode, nomenklatur, kodeAset]) => {
        const d: [string, string][] = [];
        if (nomenklatur) d.push(["Nomenklatur", nomenklatur]);
        // Label persis seperti di berkas GIS ("Kode aset", a kecil): entriPeta
        // mencocokkan label ini. Dulu "Kode Aset" sehingga kode aset tidak
        // pernah ikut dicari dari kotak cari navbar.
        if (kodeAset) d.push(["Kode aset", kodeAset]);
        return entriPeta({
          i,
          l,
          n: n ?? undefined,
          s: s ?? undefined,
          f: fungsi ?? undefined,
          di: nomorDi !== undefined && nomorDi >= 0 ? di[nomorDi] : undefined,
          kode: kode ?? undefined,
          d,
        });
      }),
    )
    .catch((e: unknown) => {
      indeksPeta = null;
      throw e;
    });
  return indeksPeta;
}

/* ------------------------------------------------------------------ */
/* Komponen                                                            */
/* ------------------------------------------------------------------ */

type Opsi =
  | { jenis: "halaman"; kunci: string; halaman: Halaman }
  | { jenis: "peta"; kunci: string; entri: EntriPeta }
  | { jenis: "semua"; kunci: string; kueri: string };

const BATAS_HALAMAN = 5;
/** 6 hasil peta + baris "Lihat semua" muat tanpa digulir di layar laptop. */
const BATAS_PETA = 6;

export default function CariSitus({ onTutup }: { onTutup: () => void }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const masukan = useRef<HTMLInputElement>(null);
  const idDaftar = useId();
  const [kueri, setKueri] = useState("");
  const [aktif, setAktif] = useState(0);
  const [peta, setPeta] = useState<EntriPeta[] | null>(null);
  const [gagal, setGagal] = useState(false);

  // Buka sebagai modal: fokus terkunci di dalam, Esc menutup, latar tidak bisa
  // disentuh. Tidak ditutup di cleanup: di mode dev React menjalankan efek dua
  // kali, dan peristiwa `close` yang tertunda akan langsung membongkar kotaknya.
  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
    masukan.current?.focus();
    const semula = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    let batal = false;
    muatIndeksPeta()
      .then((x) => !batal && setPeta(x))
      .catch(() => !batal && setGagal(true));
    return () => {
      batal = true;
      document.body.style.overflow = semula;
    };
  }, []);

  const q = kueri.trim();
  const hasilHalaman = useMemo(() => cari(HALAMAN, q, BATAS_HALAMAN), [q]);
  const hasilPeta = useMemo(() => (peta ? cari(peta, q, BATAS_PETA) : null), [peta, q]);

  const opsi = useMemo<Opsi[]>(() => {
    if (!q) return PINTASAN.map((h) => ({ jenis: "halaman", kunci: `p-${h.href}`, halaman: h }));
    return [
      ...(hasilHalaman?.hasil ?? []).map((h) => ({ jenis: "halaman" as const, kunci: `h-${h.href}-${h.label}`, halaman: h })),
      ...(hasilPeta?.hasil ?? []).map((e) => ({ jenis: "peta" as const, kunci: `f-${e.properti.i}`, entri: e })),
      { jenis: "semua" as const, kunci: "semua", kueri: q },
    ];
  }, [q, hasilHalaman, hasilPeta]);

  // Kueri berubah: sorotan kembali ke hasil teratas.
  const [kueriTerakhir, setKueriTerakhir] = useState(q);
  if (q !== kueriTerakhir) {
    setKueriTerakhir(q);
    setAktif(0);
  }
  const terpilih = Math.min(aktif, opsi.length - 1);
  const idOpsi = (n: number) => `${idDaftar}-opsi-${n}`;

  // Sorotan papan ketik selalu terlihat di daftar yang bergulir.
  useEffect(() => {
    document.getElementById(`${idDaftar}-opsi-${terpilih}`)?.scrollIntoView({ block: "nearest" });
  }, [idDaftar, terpilih]);

  // Dialog ditutup lewat elemen asal peristiwa, bukan ref, supaya fungsi ini
  // aman dioper ke baris-baris hasil yang dirangkai saat render.
  const tutup = (asal: Element) => asal.closest("dialog")?.close();
  const buka = (o: Opsi, asal: Element) => {
    tutup(asal);
    if (o.jenis === "halaman") {
      if (o.halaman.eksternal) window.open(o.halaman.href, "_blank", "noopener,noreferrer");
      // Halaman yang sedang dibuka (mis. "Tentang kami" saat alamatnya sudah /#tentang): gulir sendiri.
      else if (!gulirHalamanSama(o.halaman.href)) router.push(o.halaman.href);
    } else if (o.jenis === "peta") {
      router.push(`${TAUTAN_PETA}?pilih=${o.entri.properti.i}`);
    } else {
      router.push(`${TAUTAN_PETA}?cari=${encodeURIComponent(o.kueri)}`);
    }
  };

  const tombol = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!opsi.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const langkah = e.key === "ArrowDown" ? 1 : -1;
      setAktif((terpilih + langkah + opsi.length) % opsi.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      buka(opsi[terpilih], e.currentTarget);
    }
  };

  // Nomor urut opsi dalam daftar datar, untuk sorotan papan ketik.
  let nomor = 0;
  const barisOpsi = (o: Opsi, isi: ReactNode) => {
    const n = nomor++;
    return (
      <div
        key={o.kunci}
        id={idOpsi(n)}
        role="option"
        aria-selected={n === terpilih}
        onMouseMove={() => n !== terpilih && setAktif(n)}
        onClick={(e) => buka(o, e.currentTarget)}
        className={cn(
          "flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors",
          n === terpilih ? "bg-jt-salju ring-1 ring-jt-garis" : "",
        )}
      >
        {isi}
        {/* Petunjuk "Enter membuka ini" di baris yang disorot. */}
        {n === terpilih && <CornerDownLeft className="ml-auto hidden size-4 shrink-0 text-jt-kabut sm:block" aria-hidden />}
      </div>
    );
  };

  const opsiHalaman = opsi.filter((o) => o.jenis === "halaman");
  const opsiPeta = opsi.filter((o) => o.jenis === "peta");
  const opsiSemua = opsi.find((o) => o.jenis === "semua");

  return (
    <dialog
      ref={dialog}
      aria-label="Cari di jagaTeman"
      onClose={onTutup}
      // Klik di latar gelap (bukan di panel) menutup kotak.
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="mx-auto mb-auto mt-[9vh] w-[min(40rem,calc(100%-1.5rem))] max-w-none overflow-visible bg-transparent p-0 backdrop:bg-jt-malam/50 backdrop:backdrop-blur-sm"
    >
      <div className="jt-turun overflow-hidden rounded-3xl bg-white shadow-[0_40px_90px_-30px_rgba(10,31,92,0.6)] ring-1 ring-jt-garis">
        <div className="flex items-center gap-3 border-b border-jt-garis px-5">
          <Search className="size-5 shrink-0 text-jt-kobalt" aria-hidden />
          <input
            ref={masukan}
            type="search"
            role="combobox"
            aria-expanded={opsi.length > 0}
            aria-controls={idDaftar}
            aria-autocomplete="list"
            aria-activedescendant={opsi.length ? idOpsi(terpilih) : undefined}
            aria-label="Cari halaman, daerah irigasi, atau bangunan"
            value={kueri}
            onChange={(e) => setKueri(e.target.value)}
            onKeyDown={tombol}
            placeholder="Cari halaman, daerah irigasi, atau kode bangunan"
            autoComplete="off"
            spellCheck={false}
            className="h-16 min-w-0 flex-1 bg-transparent text-[1.02rem] text-jt-tinta outline-none placeholder:text-jt-kabut [&::-webkit-search-cancel-button]:hidden"
          />
          <kbd className="hidden shrink-0 rounded-md bg-jt-salju px-1.5 py-0.5 font-sans text-xs font-semibold text-jt-kabut ring-1 ring-jt-garis sm:block">
            Esc
          </kbd>
          <button
            type="button"
            onClick={(e) => tutup(e.currentTarget)}
            aria-label="Tutup pencarian"
            className="-mr-2 grid size-10 shrink-0 place-items-center rounded-full text-jt-kabut hover:bg-jt-salju sm:hidden"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <div id={idDaftar} role="listbox" aria-label="Hasil pencarian" className="jt-gulir max-h-[min(64vh,32rem)] overflow-y-auto p-2">
          {opsiHalaman.length > 0 && (
            <Kelompok judul={q ? "Halaman" : "Pintasan"}>
              {opsiHalaman.map((o) => barisOpsi(o, <IsiHalaman halaman={(o as Extract<Opsi, { jenis: "halaman" }>).halaman} />))}
            </Kelompok>
          )}

          {q && (
            <Kelompok judul="Di Peta Interaktif">
              {peta === null ? (
                <p className="flex items-center gap-2 px-3 py-3 text-sm text-jt-kabut" role="status">
                  {gagal ? (
                    "Data peta belum bisa dimuat. Periksa koneksi internet."
                  ) : (
                    <>
                      <Loader2 className="size-4 animate-spin text-jt-kobalt" aria-hidden />
                      Memuat data peta
                    </>
                  )}
                </p>
              ) : opsiPeta.length === 0 ? (
                <p className="px-3 py-3 text-sm text-jt-kabut">
                  Tidak ada daerah irigasi, bangunan, atau saluran yang cocok. Coba kata lain, mis. nama D.I. atau kode
                  seperti Sd.Blk.
                </p>
              ) : (
                opsiPeta.map((o) => barisOpsi(o, <IsiPeta entri={(o as Extract<Opsi, { jenis: "peta" }>).entri} />))
              )}
            </Kelompok>
          )}

          {opsiSemua &&
            barisOpsi(
              opsiSemua,
              <>
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-jt-kobalt text-white">
                  <MapPinned className="size-5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-jt-kobalt">
                    {hasilPeta && hasilPeta.total > BATAS_PETA
                      ? `Lihat Semua ${new Intl.NumberFormat("id-ID").format(hasilPeta.total)} Hasil di Peta`
                      : `Cari "${q}" di Peta Interaktif`}
                  </span>
                  <span className="block truncate text-xs text-jt-kabut">Buka Peta Interaktif dengan pencarian ini</span>
                </span>
              </>,
            )}
        </div>

        <p className="hidden items-center gap-4 border-t border-jt-garis bg-jt-salju/60 px-5 py-2.5 text-xs text-jt-kabut sm:flex">
          <span>
            <Kbd>↑</Kbd> <Kbd>↓</Kbd> pilih
          </span>
          <span>
            <Kbd>Enter</Kbd> buka
          </span>
          <span>
            <Kbd>Esc</Kbd> tutup
          </span>
        </p>
      </div>
    </dialog>
  );
}

function Kelompok({ judul, children }: { judul: string; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="pb-1 [&+&]:mt-1">
      <p id={id} className="px-3 pb-1 pt-2 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-jt-kabut">
        {judul}
      </p>
      {children}
    </div>
  );
}

function IsiHalaman({ halaman: h }: { halaman: Halaman }) {
  const Ikon = h.Ikon ?? ChevronRight;
  return (
    <>
      {h.gambar ? (
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white ring-1 ring-jt-garis">
          <Image src={h.gambar} alt="" width={40} height={30} className="h-7 w-9 object-contain" />
        </span>
      ) : (
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-jt-embun text-jt-kobalt">
          <Ikon className="size-5" />
        </span>
      )}
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-jt-tinta">
          {h.label}
          {h.eksternal && <span className="sr-only"> (membuka tab baru)</span>}
        </span>
        <span className="block truncate text-xs text-jt-kabut">{h.konteks}</span>
      </span>
    </>
  );
}

function IsiPeta({ entri: { properti: p } }: { entri: EntriPeta }) {
  return (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-jt-salju ring-1 ring-jt-garis">
        <SimbolLapisan kunci={p.l} className="size-7" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-jt-tinta">{judulFitur(p)}</span>
        <span className="block truncate text-xs text-jt-kabut">
          {subjudulFitur(p)}
          {p.di && p.l !== "daerah-irigasi" ? ` · ${p.di}` : ""}
        </span>
      </span>
    </>
  );
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded-md bg-white px-1.5 py-0.5 font-sans font-semibold text-jt-tinta ring-1 ring-jt-garis">{children}</kbd>
  );
}
