"use client";

import * as React from "react";
import { createPortal } from "react-dom";

import { Check, ChevronDown, Search, X } from "lucide-react";

import { cocokSemua, pecahKata, seragam } from "@/lib/teks";
import { cn } from "@/lib/utils";

/**
 * Kotak cari di puncak daftar muncul sendiri begitu opsinya lebih dari angka
 * ini. Daftar pendek seperti UPT (7) atau triwulan (4) terbaca sekali lirik,
 * dan kotak cari di situ cuma menambah satu langkah. Daftar D.I. (577 opsi)
 * sebaliknya mustahil disisir dengan menggulir.
 */
const AMBANG_CARI = 10;

/** Tinggi maksimal panel; daftar yang lebih panjang digulir di dalamnya. */
const TINGGI_PANEL = 320;

/** Jarak panel dari tombolnya, dan jarak aman dari tepi layar. */
const CELAH = 6;
const TEPI = 8;

interface OpsiPilihan {
  nilai: string;
  label: string;
  disabled: boolean;
  /** Label yang sudah diseragamkan, untuk dicocokkan dengan kata kunci. */
  teks: string;
}

/**
 * Merangkai isi sebuah <option> menjadi teks.
 *
 * Isi option kerap tersusun dari beberapa potong, mis.
 * `<option>{d.nama} ({d.kode})</option>` yang bagi React adalah array
 * `["D.I. Aji Bandunggede", " (", "33230287", ")"]`, bukan satu string.
 *
 * Versi sebelumnya hanya menerima string atau angka dan selebihnya jatuh ke
 * NILAI option. Akibatnya dropdown Daerah Irigasi di dialog Aset menampilkan
 * "287", id barisnya, padahal seharusnya "D.I. Aji Bandunggede (33230287)".
 * Select aslinya tetap benar, jadi datanya tersimpan dengan betul; yang salah
 * hanya yang dibaca petugas, dan itu justru yang dipakai untuk memutuskan.
 */
function teksAnak(anak: React.ReactNode): string {
  if (anak == null || typeof anak === "boolean") return "";
  if (typeof anak === "string" || typeof anak === "number") return String(anak);
  if (Array.isArray(anak)) return anak.map(teksAnak).join("");
  if (React.isValidElement(anak)) {
    return teksAnak((anak.props as { children?: React.ReactNode }).children);
  }
  return "";
}

/** Membaca elemen <option> anak jadi data polos, termasuk yang datang dari .map() atau kondisi (&&). */
function opsiDariAnak(children: React.ReactNode): OpsiPilihan[] {
  const hasil: OpsiPilihan[] = [];
  React.Children.forEach(children, (anak) => {
    if (!React.isValidElement(anak) || anak.type !== "option") return;
    const p = anak.props as React.OptionHTMLAttributes<HTMLOptionElement>;
    const nilai = p.value == null ? "" : String(p.value);
    // Nilai hanya dipakai sebagai jaring terakhir, bila option memang kosong.
    const label = teksAnak(p.children).trim() || nilai;
    hasil.push({ nilai, label, disabled: Boolean(p.disabled), teks: seragam(label) });
  });
  return hasil;
}

/**
 * Set nilai lewat setter native lalu picu event `change` sungguhan, supaya listener
 * `onChange` React yang terpasang di <select> asli tetap jalan, persis seperti
 * pengguna memilih opsi secara langsung, tanpa perlu memalsukan objek event.
 */
function setNilaiSelectAsli(el: HTMLSelectElement, nilai: string) {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, "value")?.set;
  setter?.call(el, nilai);
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

function gabungRef<T>(...refs: Array<React.Ref<T> | undefined>) {
  return (nilai: T | null) => {
    for (const r of refs) {
      if (!r) continue;
      if (typeof r === "function") r(nilai);
      else (r as React.RefObject<T | null>).current = nilai;
    }
  };
}

interface Posisi {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
  fontSize: string;
}

/**
 * Letak panel, dihitung dari letak tombolnya di layar.
 *
 * Panel diletakkan `position: fixed`, bukan `absolute` di bawah tombolnya.
 * Panel absolut tetap dihitung sebagai isi oleh leluhur yang bisa digulir:
 * di dalam `Dialog` (yang `overflow-y-auto`), membuka dropdown dulu membuat
 * dialognya ikut memanjang, scrollbar muncul, dan ujung panelnya terpotong
 * di tepi dialog (gotcha 28). Panel fixed tidak ikut terpotong maupun
 * memanjangkan apa pun.
 *
 * Bila ruang di bawah tombol tidak cukup, misalnya pemilih jumlah baris di
 * kaki tabel, panel dibuka ke atas.
 */
function hitungPosisi(tombol: HTMLElement, lebarMin: number): Posisi {
  const r = tombol.getBoundingClientRect();
  const vv = window.visualViewport;
  // Papan ketik di ponsel menyempitkan visual viewport, bukan layout viewport.
  const bawahLayar = vv ? vv.offsetTop + vv.height : window.innerHeight;
  const lebarLayar = document.documentElement.clientWidth;

  const ruangBawah = bawahLayar - r.bottom - CELAH - TEPI;
  const ruangAtas = r.top - CELAH - TEPI;
  const keAtas = ruangBawah < Math.min(TINGGI_PANEL, 200) && ruangAtas > ruangBawah;

  const width = Math.min(Math.max(r.width, lebarMin), lebarLayar - 2 * TEPI);
  const left = Math.max(TEPI, Math.min(r.left, lebarLayar - width - TEPI));
  const maxHeight = Math.max(120, Math.min(TINGGI_PANEL, keAtas ? ruangAtas : ruangBawah));
  const fontSize = getComputedStyle(tombol).fontSize;

  return keAtas
    ? { bottom: window.innerHeight - r.top + CELAH, left, width, maxHeight, fontSize }
    : { top: r.bottom + CELAH, left, width, maxHeight, fontSize };
}

/** Menebalkan bagian label yang cocok dengan kata kunci. */
function Sorot({ teks, kata }: { teks: string; kata: string[] }) {
  if (kata.length === 0) return <>{teks}</>;

  const kecil = teks.toLowerCase();
  const rentang: [number, number][] = [];
  for (const k of kata) {
    const i = kecil.indexOf(k);
    if (i >= 0) rentang.push([i, i + k.length]);
  }
  if (rentang.length === 0) return <>{teks}</>;

  rentang.sort((a, b) => a[0] - b[0]);
  const gabung: [number, number][] = [];
  for (const r of rentang) {
    const akhir = gabung[gabung.length - 1];
    if (akhir && r[0] <= akhir[1]) akhir[1] = Math.max(akhir[1], r[1]);
    else gabung.push([r[0], r[1]]);
  }

  const potong: React.ReactNode[] = [];
  let posisi = 0;
  gabung.forEach(([a, b], i) => {
    if (a > posisi) potong.push(teks.slice(posisi, a));
    potong.push(
      <mark key={i} className="bg-transparent font-semibold text-brand-700 dark:text-brand-300">
        {teks.slice(a, b)}
      </mark>,
    );
    posisi = b;
  });
  if (posisi < teks.length) potong.push(teks.slice(posisi));
  return <>{potong}</>;
}

export interface PilihanProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  /**
   * Kotak cari di puncak daftar. Dibiarkan kosong, kotak ini muncul sendiri
   * bila opsinya lebih dari sepuluh.
   */
  cari?: boolean;
  /** Teks bantu di kotak cari. Bawaannya menyebut jumlah pilihan. */
  placeholderCari?: string;
}

/**
 * Dropdown gaya kustom (panel melayang, opsi terpilih disorot warna brand), bukan
 * <select> bawaan, karena tampilan popup native tidak bisa diberi gaya lintas-browser.
 *
 * Tetap ada <select> asli di baliknya (disembunyikan via `sr-only`, bukan dilepas),
 * jadi `name`/`required`/FormData/validasi form berjalan seperti biasa; panel yang
 * terlihat hanya lapisan tampilan yang menulis ke situ lewat `setNilaiSelectAsli`.
 * Prop-nya sengaja tetap sama seperti <select> supaya semua pemanggil tidak perlu diubah.
 *
 * Ukuran tombol diatur lewat `className` (mis. `h-9 text-xs`), dan panelnya
 * ikut memakai ukuran huruf yang sama.
 */
export const Pilihan = React.forwardRef<HTMLSelectElement, PilihanProps>(function Pilihan(
  {
    className,
    children,
    value,
    defaultValue,
    onChange,
    disabled,
    required,
    id,
    name,
    cari,
    placeholderCari,
    "aria-label": ariaLabel,
    ...rest
  },
  ref,
) {
  const opsi = React.useMemo(() => opsiDariAnak(children), [children]);
  const denganCari = cari ?? opsi.length > AMBANG_CARI;

  const terkendali = value !== undefined;
  const [nilaiSendiri, setNilaiSendiri] = React.useState(() =>
    defaultValue != null ? String(defaultValue) : (opsi[0]?.nilai ?? ""),
  );
  const nilaiSekarang = terkendali ? String(value) : nilaiSendiri;
  const labelSekarang = opsi.find((o) => o.nilai === nilaiSekarang)?.label ?? "";

  const [terbuka, setTerbuka] = React.useState(false);
  const [posisi, setPosisi] = React.useState<Posisi | null>(null);
  const [wadah, setWadah] = React.useState<HTMLElement | null>(null);
  const [kata, setKata] = React.useState("");
  const [aktifIndeks, setAktifIndeks] = React.useState(0);

  const kotakRef = React.useRef<HTMLDivElement>(null);
  const tombolRef = React.useRef<HTMLButtonElement>(null);
  const aslinyaRef = React.useRef<HTMLSelectElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const daftarRef = React.useRef<HTMLUListElement>(null);
  const cariRef = React.useRef<HTMLInputElement>(null);
  const ketikRef = React.useRef({ teks: "", waktu: 0 });
  const listboxId = React.useId();

  const potongKata = React.useMemo(() => pecahKata(kata), [kata]);
  const tersaring = React.useMemo(
    () => (potongKata.length === 0 ? opsi : opsi.filter((o) => cocokSemua(o.teks, potongKata))),
    [opsi, potongKata],
  );
  const indeksAman = Math.min(aktifIndeks, Math.max(0, tersaring.length - 1));
  const idAktif = tersaring.length > 0 ? `${listboxId}-opt-${indeksAman}` : undefined;
  const lebarMin = denganCari ? 256 : 0;

  /* ------------------------------------------------ buka & tutup */

  function bukaKotak(kataAwal = "") {
    if (disabled || opsi.length === 0 || !tombolRef.current || !kotakRef.current) return;
    const dipilih = opsi.findIndex((o) => o.nilai === nilaiSekarang);
    setKata(kataAwal);
    setAktifIndeks(kataAwal ? 0 : Math.max(0, dipilih));
    // Di dalam <dialog> modal, apa pun di luar dialog tidak bisa disentuh,
    // jadi panelnya dititipkan ke dialog itu sendiri, bukan ke <body>.
    setWadah(kotakRef.current.closest("dialog") ?? document.body);
    setPosisi(hitungPosisi(tombolRef.current, lebarMin));
    setTerbuka(true);
  }

  function tutupKotak(kembalikanFokus: boolean) {
    setTerbuka(false);
    if (kembalikanFokus) tombolRef.current?.focus({ preventScroll: true });
  }

  function pilih(nilai: string) {
    if (!terkendali) setNilaiSendiri(nilai);
    if (aslinyaRef.current && aslinyaRef.current.value !== nilai) {
      setNilaiSelectAsli(aslinyaRef.current, nilai);
    }
    tutupKotak(true);
  }

  // Klik di luar tombol maupun panel menutup panel.
  React.useEffect(() => {
    if (!terbuka) return;
    function tutupJikaLuar(e: PointerEvent) {
      const t = e.target as Node;
      if (kotakRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      setTerbuka(false);
    }
    document.addEventListener("pointerdown", tutupJikaLuar);
    return () => document.removeEventListener("pointerdown", tutupJikaLuar);
  }, [terbuka]);

  // Panel mengikuti tombolnya saat halaman atau dialog digulir dan saat layar
  // berubah ukuran, dan menutup sendiri begitu tombolnya hilang dari layar.
  React.useEffect(() => {
    if (!terbuka) return;
    let bingkai = 0;
    function jadwalkan(e?: Event) {
      if (e?.target instanceof Node && panelRef.current?.contains(e.target)) return;
      cancelAnimationFrame(bingkai);
      bingkai = requestAnimationFrame(() => {
        const tombol = tombolRef.current;
        if (!tombol) return;
        const r = tombol.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) {
          setTerbuka(false);
          return;
        }
        setPosisi(hitungPosisi(tombol, lebarMin));
      });
    }
    const vv = window.visualViewport;
    window.addEventListener("scroll", jadwalkan, true);
    window.addEventListener("resize", jadwalkan);
    vv?.addEventListener("resize", jadwalkan);
    vv?.addEventListener("scroll", jadwalkan);
    return () => {
      cancelAnimationFrame(bingkai);
      window.removeEventListener("scroll", jadwalkan, true);
      window.removeEventListener("resize", jadwalkan);
      vv?.removeEventListener("resize", jadwalkan);
      vv?.removeEventListener("scroll", jadwalkan);
    };
  }, [terbuka, lebarMin]);

  // Kotak cari langsung siap diketik begitu panel terbuka. Kursornya ditaruh
  // di ujung, karena huruf pertama mungkin sudah terketik lewat tombolnya.
  React.useEffect(() => {
    const el = cariRef.current;
    if (!terbuka || !denganCari || !el) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
  }, [terbuka, denganCari]);

  // Opsi yang disorot papan ketik selalu terlihat di dalam daftar. Daftar
  // digulir sendiri, bukan lewat scrollIntoView, supaya halaman di belakang
  // panel tidak ikut bergeser.
  React.useEffect(() => {
    const daftar = daftarRef.current;
    if (!terbuka || !daftar) return;
    const el = daftar.querySelector<HTMLElement>(`[data-idx="${indeksAman}"]`);
    if (!el) return;
    if (el.offsetTop < daftar.scrollTop) {
      daftar.scrollTop = el.offsetTop - 6;
    } else if (el.offsetTop + el.offsetHeight > daftar.scrollTop + daftar.clientHeight) {
      daftar.scrollTop = el.offsetTop + el.offsetHeight - daftar.clientHeight + 6;
    }
  }, [terbuka, indeksAman, posisi]);

  // Form yang dikosongkan (mis. setelah form action React selesai) hanya
  // mengembalikan <select> asli. Tampilan tombol diselaraskan ulang di sini,
  // kalau tidak ia tetap menampilkan pilihan lama.
  React.useEffect(() => {
    const form = aslinyaRef.current?.form;
    if (!form || terkendali) return;
    function saatReset() {
      // Nilai select baru kembali setelah event `reset` selesai diproses.
      setTimeout(() => {
        if (aslinyaRef.current) setNilaiSendiri(aslinyaRef.current.value);
      });
    }
    form.addEventListener("reset", saatReset);
    return () => form.removeEventListener("reset", saatReset);
  }, [terkendali]);

  /* ------------------------------------------------ papan ketik */

  function geser(arah: 1 | -1, langkah = 1) {
    if (tersaring.length === 0) return;
    let i = indeksAman;
    for (let n = 0; n < langkah; n++) {
      let j = i + arah;
      while (j >= 0 && j < tersaring.length && tersaring[j].disabled) j += arah;
      if (j < 0 || j >= tersaring.length) break;
      i = j;
    }
    setAktifIndeks(i);
  }

  /**
   * Ketik-lompat pada daftar tanpa kotak cari: mengetik "ka" menyorot opsi
   * pertama yang berawalan "ka", seperti <select> bawaan. Mengetik huruf yang
   * sama berulang kali berpindah antar-opsi berawalan huruf itu.
   */
  function ketikLompat(huruf: string) {
    const kini = Date.now();
    const k = ketikRef.current;
    k.teks = kini - k.waktu > 700 ? huruf : k.teks + huruf;
    k.waktu = kini;

    const dicari = seragam(k.teks);
    if (!dicari) return;
    const mulai = k.teks.length === 1 ? indeksAman + 1 : indeksAman;
    for (let n = 0; n < tersaring.length; n++) {
      const i = (mulai + n) % tersaring.length;
      if (!tersaring[i].disabled && tersaring[i].teks.startsWith(dicari)) {
        setAktifIndeks(i);
        return;
      }
    }
  }

  function padaKeyDown(e: React.KeyboardEvent) {
    if (disabled) return;
    const dariKotakCari = e.currentTarget === cariRef.current;
    const hurufBiasa = e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;

    if (!terbuka) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        bukaKotak();
      } else if (hurufBiasa) {
        e.preventDefault();
        if (denganCari) {
          bukaKotak(e.key);
        } else {
          bukaKotak();
          ketikLompat(e.key);
        }
      }
      return;
    }

    switch (e.key) {
      case "Escape":
        // stopPropagation + preventDefault: Esc cukup menutup panel, jangan
        // sampai ikut menutup dialog tempat dropdown ini berada.
        e.preventDefault();
        e.stopPropagation();
        tutupKotak(true);
        return;
      case "Tab":
        // Kotak cari tinggal di ujung dokumen (dititipkan lewat portal), jadi
        // Tab dari sana akan melompat entah ke mana. Fokusnya dikembalikan
        // ke tombol; dari tombol sendiri Tab dibiarkan berjalan biasa.
        if (dariKotakCari) {
          e.preventDefault();
          tutupKotak(true);
        } else {
          tutupKotak(false);
        }
        return;
      case "ArrowDown":
        e.preventDefault();
        geser(1);
        return;
      case "ArrowUp":
        e.preventDefault();
        geser(-1);
        return;
      case "PageDown":
        e.preventDefault();
        geser(1, 8);
        return;
      case "PageUp":
        e.preventDefault();
        geser(-1, 8);
        return;
      case "Enter": {
        e.preventDefault();
        const o = tersaring[indeksAman];
        if (o && !o.disabled) pilih(o.nilai);
        return;
      }
    }

    if (dariKotakCari) return;

    if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      setAktifIndeks(e.key === "Home" ? 0 : tersaring.length - 1);
    } else if (e.key === " ") {
      e.preventDefault();
      const o = tersaring[indeksAman];
      if (o && !o.disabled) pilih(o.nilai);
    } else if (hurufBiasa) {
      e.preventDefault();
      ketikLompat(e.key);
    }
  }

  /* ------------------------------------------------ tampilan */

  const panel =
    terbuka && posisi && wadah
      ? createPortal(
          <div
            ref={panelRef}
            // Klik di panel tidak boleh mencuri fokus dari tombol atau kotak cari.
            onMouseDown={(e) => {
              if (e.target !== cariRef.current) e.preventDefault();
            }}
            className={cn(
              // z-40: di atas header aplikasi (30) dan bilah tab form (20),
              // di bawah laci sidebar (50) dan toast (100).
              "fixed z-40 flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg",
              "text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200",
            )}
            style={{
              top: posisi.top,
              bottom: posisi.bottom,
              left: posisi.left,
              width: posisi.width,
              maxHeight: posisi.maxHeight,
              fontSize: posisi.fontSize,
            }}
          >
            {denganCari ? (
              <div className="relative shrink-0 border-b border-slate-100 p-1.5 dark:border-slate-800">
                <Search
                  className="pointer-events-none absolute top-1/2 left-4 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden
                />
                <input
                  ref={cariRef}
                  type="text"
                  role="combobox"
                  aria-expanded
                  aria-controls={listboxId}
                  aria-activedescendant={idAktif}
                  aria-autocomplete="list"
                  aria-label={ariaLabel ? `Cari ${ariaLabel.toLowerCase()}` : "Cari pilihan"}
                  autoComplete="off"
                  spellCheck={false}
                  value={kata}
                  onChange={(e) => {
                    setKata(e.target.value);
                    setAktifIndeks(0);
                  }}
                  onKeyDown={padaKeyDown}
                  placeholder={placeholderCari ?? `Cari di ${opsi.length} pilihan…`}
                  className={cn(
                    "h-8 w-full rounded-lg bg-slate-50 pr-8 pl-7.5 text-slate-900 placeholder:text-slate-400",
                    "focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:outline-none",
                    "dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800",
                  )}
                />
                {kata ? (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => {
                      setKata("");
                      setAktifIndeks(0);
                      cariRef.current?.focus();
                    }}
                    aria-label="Kosongkan pencarian"
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-600 dark:hover:bg-slate-700"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                ) : null}
              </div>
            ) : null}

            <ul
              ref={daftarRef}
              role="listbox"
              id={listboxId}
              aria-label={ariaLabel}
              className="scroll-halus relative min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5"
            >
              {tersaring.map((o, i) => {
                const dipilih = o.nilai === nilaiSekarang;
                const aktif = i === indeksAman;
                return (
                  <li
                    key={o.nilai || `_kosong_${i}`}
                    data-idx={i}
                    role="option"
                    id={`${listboxId}-opt-${i}`}
                    aria-selected={dipilih}
                    aria-disabled={o.disabled || undefined}
                    // onMouseMove, bukan onMouseEnter: saat daftar digulir papan
                    // ketik, opsi yang lewat di bawah kursor diam tidak boleh
                    // merebut sorotan.
                    onMouseMove={() => {
                      if (!aktif) setAktifIndeks(i);
                    }}
                    onClick={() => !o.disabled && pilih(o.nilai)}
                    className={cn(
                      "flex cursor-pointer items-start gap-2 rounded-lg px-3 py-2 transition-colors",
                      dipilih
                        ? "bg-brand-50 font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300"
                        : aktif
                          ? "bg-slate-100 dark:bg-slate-800"
                          : "",
                      dipilih && aktif && "bg-brand-100 dark:bg-brand-500/25",
                      o.disabled && "cursor-not-allowed text-slate-300 dark:text-slate-600",
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <Sorot teks={o.label} kata={potongKata} />
                    </span>
                    {dipilih ? (
                      <Check className="mt-[0.2em] h-[1.1em] w-[1.1em] shrink-0" aria-hidden />
                    ) : null}
                  </li>
                );
              })}
              {tersaring.length === 0 ? (
                <li className="px-3 py-6 text-center text-slate-400" aria-live="polite">
                  Tidak ada yang cocok dengan &ldquo;{kata.trim()}&rdquo;.
                </li>
              ) : null}
            </ul>

            {denganCari && potongKata.length > 0 && tersaring.length > 0 ? (
              <p className="shrink-0 border-t border-slate-100 px-3 py-1.5 text-[0.85em] text-slate-400 dark:border-slate-800">
                {tersaring.length} dari {opsi.length} pilihan
              </p>
            ) : null}
          </div>,
          wadah,
        )
      : null;

  return (
    <div ref={kotakRef} className={cn("relative h-10 w-full text-sm", className)}>
      <select
        ref={gabungRef(ref, aslinyaRef)}
        name={name}
        required={required}
        disabled={disabled}
        value={terkendali ? value : undefined}
        defaultValue={terkendali ? undefined : defaultValue}
        onChange={onChange}
        tabIndex={-1}
        aria-hidden
        className="sr-only pointer-events-none"
        {...rest}
      >
        {children}
      </select>

      <button
        ref={tombolRef}
        type="button"
        role="combobox"
        id={id}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={terbuka}
        aria-controls={terbuka ? listboxId : undefined}
        aria-activedescendant={terbuka && !denganCari ? idAktif : undefined}
        aria-label={ariaLabel}
        // Label panjang (mis. nama D.I. beserta kodenya) terpotong di tombol
        // yang sempit; tooltip ini jalan untuk membacanya utuh.
        title={labelSekarang.length > 24 ? labelSekarang : undefined}
        onClick={() => (terbuka ? tutupKotak(false) : bukaKotak())}
        onKeyDown={padaKeyDown}
        className={cn(
          // Tinggi dan ukuran huruf mengikuti pembungkusnya, jadi `className`
          // seperti "h-9 text-xs" benar-benar mengecilkan tombolnya. Dulu
          // tombolnya terpatok h-10 text-sm, sehingga di bilah penyaring
          // dropdown tampil lebih tinggi daripada kotak cari di sebelahnya.
          "flex h-full w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 transition-colors",
          "text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100",
          terbuka
            ? "border-brand-500 ring-2 ring-brand-500/20"
            : "border-slate-300 hover:border-slate-400 focus-visible:border-brand-500 focus-visible:ring-2 focus-visible:ring-brand-500/20 dark:hover:border-slate-600",
          "focus:outline-none",
          "disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 dark:disabled:bg-slate-800",
        )}
      >
        <span className="truncate">{labelSekarang}</span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-slate-400 transition-transform",
            terbuka && "rotate-180 text-brand-600 dark:text-brand-400",
          )}
          aria-hidden
        />
      </button>

      {panel}
    </div>
  );
});
