"use client";

import { useEffect } from "react";

import { type LevelSaturasi, type PrefAksesibilitas, SKALA_TEKS } from "./aksesibilitas-store";

/** Saklar nyala/mati yang dipasang sebagai kelas di <html>; aturannya di globals.css. */
const SAKLAR_KELAS: [keyof PrefAksesibilitas, string][] = [
  ["tebal", "jt-a11y-tebal"],
  ["tautan", "jt-a11y-tautan"],
  ["disleksia", "jt-a11y-disleksia"],
  ["tanpaGambar", "jt-a11y-tanpa-gambar"],
  ["kursor", "jt-a11y-kursor"],
  ["fokus", "jt-a11y-fokus"],
  ["diam", "jt-a11y-diam"],
];

const FILTER_SATURASI: Record<LevelSaturasi, string> = {
  0: "",
  1: "saturate(0.45)",
  2: "grayscale(1)",
  3: "saturate(1.8)",
};

/** Kontras gelap: warna dibalik, rona dikembalikan supaya biru tetap biru. */
const FILTER_GELAP = "invert(1) hue-rotate(180deg)";

/** Semua kelas pengaturan yang berlaku untuk `pref`, termasuk yang bertingkat. */
function kelasUntuk(pref: PrefAksesibilitas): string[] {
  const kelas = SAKLAR_KELAS.filter(([kunci]) => pref[kunci] === true).map(([, k]) => k);
  if (pref.kontras === 1) kelas.push("jt-a11y-kontras-tinggi");
  if (pref.kontras === 2) kelas.push("jt-a11y-kontras-gelap");
  if (pref.baris) kelas.push(`jt-a11y-baris-${pref.baris}`);
  if (pref.spasi) kelas.push(`jt-a11y-spasi-${pref.spasi}`);
  if (pref.rata !== "normal") kelas.push(`jt-a11y-rata-${pref.rata}`);
  return kelas;
}

/** Lepas semua kelas pengaturan dari <html>. Kelas `jt-a11y-dibaca` ada di elemen lain. */
function lepasKelas(html: HTMLElement) {
  for (const k of [...html.classList]) if (k.startsWith("jt-a11y-")) html.classList.remove(k);
}

/**
 * Menerapkan pengaturan aksesibilitas ke halaman, dan melepasnya lagi saat
 * komponen pemakainya hilang (pengunjung pindah ke aplikasi IKSI).
 *
 * Ukuran teks dan filter dipasang sebagai gaya langsung di <html>:
 *   - ukuran huruf akar menskalakan semua ukuran ber-rem di situs;
 *   - kontras gelap dan saturasi harus digabung dalam SATU nilai `filter`,
 *     dan filter sengaja di <html> karena hanya elemen akar yang tidak menjadi
 *     wadah bagi turunan `position: fixed` (navbar, tombol mengambang).
 * Kontras tinggi TIDAK memakai filter: `contrast()` mendorong abu-abu muda
 * menjadi putih, sehingga garis tepi kartu malah hilang. Kontras tinggi
 * dibuat dengan menimpa token warna jagaTeman (lihat globals.css).
 * React tidak mengatur atribut style <html>, jadi aman diubah di sini.
 */
export function useTerapkanAksesibilitas(pref: PrefAksesibilitas) {
  useEffect(() => {
    const html = document.documentElement;
    lepasKelas(html);
    html.classList.add(...kelasUntuk(pref));
    html.style.fontSize = pref.teks === 0 ? "" : `${SKALA_TEKS[pref.teks]}%`;
    html.style.filter = [pref.kontras === 2 ? FILTER_GELAP : "", FILTER_SATURASI[pref.saturasi]]
      .filter(Boolean)
      .join(" ");
    return () => {
      lepasKelas(html);
      html.style.fontSize = "";
      html.style.filter = "";
    };
  }, [pref]);

  useBacaSuara(pref.suara);
}

/* ------------------------------------------------------------------ */
/* Mode baca suara                                                     */
/* ------------------------------------------------------------------ */

/** Elemen yang dibacakan saat disorot atau difokus. */
const BISA_DIBACA =
  "p, h1, h2, h3, h4, li, a, button, dt, dd, figcaption, label, [role='switch'], [role='button']";

export function suaraDidukung(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/**
 * Ucapan berbahasa Indonesia. Suara Indonesia dipakai bila peramban punya
 * (Chrome dan Edge di Windows umumnya punya); bila tidak, suara bawaan.
 * Dipotong 500 karakter: Chrome cenderung berhenti sendiri pada ucapan panjang.
 */
function buatUcapan(teks: string): SpeechSynthesisUtterance {
  const u = new SpeechSynthesisUtterance(teks.slice(0, 500));
  u.lang = "id-ID";
  const suara = window.speechSynthesis
    .getVoices()
    .find((v) => v.lang.toLowerCase().replace("_", "-").startsWith("id"));
  if (suara) u.voice = suara;
  return u;
}

export function ucapkan(teks: string) {
  if (!suaraDidukung()) return;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(buatUcapan(teks));
}

function teksElemen(el: Element): string {
  const label = el.getAttribute("aria-label");
  const isi = label ?? (el as HTMLElement).innerText ?? el.textContent ?? "";
  return isi.replace(/\s+/g, " ").trim();
}

/**
 * Saat aktif: teks yang disorot kursor (jeda 350 ms, supaya kursor yang
 * sekadar lewat tidak membuat semuanya terbaca) atau difokus keyboard
 * dibacakan, dan diberi bingkai selama dibacakan.
 */
function useBacaSuara(aktif: boolean) {
  useEffect(() => {
    if (!aktif || !suaraDidukung()) return;
    const s = window.speechSynthesis;
    let timer = 0;
    let terakhir: Element | null = null;
    let disorot: Element | null = null;

    const lepasSorot = () => {
      disorot?.classList.remove("jt-a11y-dibaca");
      disorot = null;
    };

    const bacakan = (el: Element) => {
      const teks = teksElemen(el);
      if (!teks) return;
      lepasSorot();
      s.cancel();
      const u = buatUcapan(teks);
      u.onend = () => el.classList.remove("jt-a11y-dibaca");
      u.onerror = () => el.classList.remove("jt-a11y-dibaca");
      el.classList.add("jt-a11y-dibaca");
      disorot = el;
      s.speak(u);
    };

    const cari = (t: EventTarget | null) => (t instanceof Element ? t.closest(BISA_DIBACA) : null);

    const saatSorot = (e: PointerEvent) => {
      const el = cari(e.target);
      if (!el || el === terakhir || !el.closest(".situs-publik")) return;
      terakhir = el;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => bacakan(el), 350);
    };
    const saatFokus = (e: FocusEvent) => {
      const el = cari(e.target);
      if (!el || el === terakhir) return;
      terakhir = el;
      window.clearTimeout(timer);
      bacakan(el);
    };

    document.addEventListener("pointerover", saatSorot);
    document.addEventListener("focusin", saatFokus);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerover", saatSorot);
      document.removeEventListener("focusin", saatFokus);
      s.cancel();
      lepasSorot();
    };
  }, [aktif]);
}
