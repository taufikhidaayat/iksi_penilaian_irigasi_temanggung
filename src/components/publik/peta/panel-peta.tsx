"use client";

import Image from "next/image";
import { useState } from "react";

import { Check, ChevronLeft, Copy, Link2, Map as IkonPeta, Navigation, Satellite, Search, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";

import { bangunan, type KunciBangunan } from "@/lib/publik/bangunan";
import {
  INFO_DATA,
  infoLapisan,
  type InfoLapisan,
  type KunciLapisan,
  type KunciTitik,
  LAPISAN_BANGUNAN,
  LAPISAN_JARINGAN,
} from "@/lib/publik/lapisan-peta";
import { NOMOR_MATUR } from "@/lib/publik/tautan";
import { cn } from "@/lib/utils";

import { ContohLapisan, PenandaTitik } from "./ikon-peta";
import type { Dasar, FiturPeta, PropertiFitur } from "./jenis-peta";

const fmt = new Intl.NumberFormat("id-ID");
const fmtDesimal = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

/* ------------------------------------------------------------------ */
/* Pembantu                                                            */
/* ------------------------------------------------------------------ */

const nilaiRincian = (p: PropertiFitur, label: string) => p.d?.find(([l]) => l === label)?.[1];

/** Judul fitur: Nama Bang dari Dinas; kalau kosong, nomenklaturnya. Tidak pernah dikarang. */
export function judulFitur(p: PropertiFitur) {
  return p.n ?? nilaiRincian(p, "Nomenklatur") ?? "Tanpa nama";
}

export function subjudulFitur(p: PropertiFitur) {
  const nama = infoLapisan(p.l).nama;
  if (p.l === "saluran") return p.f && p.f !== "lainnya" ? `Saluran ${p.f}` : "Saluran irigasi";
  return p.s && p.s.toLowerCase() !== nama.toLowerCase() ? `${nama} · ${p.s}` : nama;
}

/** Titik wakil sebuah geometri: titiknya sendiri, titik tengah garis, atau tengah kotak batas area. */
export function titikWakil(g: GeoJSON.Geometry): [number, number] {
  if (g.type === "Point") return g.coordinates as [number, number];
  if (g.type === "LineString") return g.coordinates[Math.floor(g.coordinates.length / 2)] as [number, number];
  if (g.type === "MultiLineString") {
    const garis = g.coordinates[0];
    return garis[Math.floor(garis.length / 2)] as [number, number];
  }
  const k = kotakBatas(g);
  return [(k[0] + k[2]) / 2, (k[1] + k[3]) / 2];
}

export function kotakBatas(g: GeoJSON.Geometry): [number, number, number, number] {
  const k: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  const kunjungi = (c: unknown): void => {
    if (Array.isArray(c) && typeof c[0] === "number") {
      k[0] = Math.min(k[0], c[0]);
      k[1] = Math.min(k[1], c[1] as number);
      k[2] = Math.max(k[2], c[0]);
      k[3] = Math.max(k[3], c[1] as number);
    } else if (Array.isArray(c)) c.forEach(kunjungi);
  };
  if ("coordinates" in g) kunjungi(g.coordinates);
  return k;
}

/** Panjang garis dalam meter (rumus haversine). */
function panjangGaris(g: GeoJSON.Geometry) {
  const garis = g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : [];
  let m = 0;
  for (const g1 of garis) {
    for (let i = 1; i < g1.length; i++) {
      const [x1, y1] = g1[i - 1];
      const [x2, y2] = g1[i];
      const rad = Math.PI / 180;
      const a =
        Math.sin(((y2 - y1) * rad) / 2) ** 2 +
        Math.cos(y1 * rad) * Math.cos(y2 * rad) * Math.sin(((x2 - x1) * rad) / 2) ** 2;
      m += 2 * 6371008 * Math.asin(Math.sqrt(a));
    }
  }
  return m;
}

/* ------------------------------------------------------------------ */
/* Kotak cari dan hasilnya                                             */
/* ------------------------------------------------------------------ */

export function KotakCari({
  kueri,
  onUbah,
  onKirim,
  className,
  idHasil,
  latar = "abu",
}: {
  kueri: string;
  onUbah: (q: string) => void;
  onKirim: () => void;
  className?: string;
  idHasil: string;
  /** "putih" untuk kotak yang melayang di atas peta (ponsel). */
  latar?: "abu" | "putih";
}) {
  return (
    <form
      role="search"
      className={cn("relative", className)}
      onSubmit={(e) => {
        e.preventDefault();
        onKirim();
      }}
    >
      <label htmlFor="cari-peta" className="sr-only">
        Cari bangunan, kode, atau daerah irigasi
      </label>
      <Search className="pointer-events-none absolute left-4 top-1/2 size-4.5 -translate-y-1/2 text-jt-kabut" aria-hidden />
      <input
        id="cari-peta"
        type="search"
        value={kueri}
        onChange={(e) => onUbah(e.target.value)}
        placeholder="Cari nama, kode, atau D.I."
        autoComplete="off"
        aria-controls={idHasil}
        className={cn(
          "h-12 w-full rounded-full pl-11 pr-11 text-[0.95rem] text-jt-tinta outline-none ring-1 ring-jt-garis transition placeholder:text-jt-kabut focus:bg-white focus:ring-2 focus:ring-jt-kobalt/60 [&::-webkit-search-cancel-button]:hidden",
          latar === "putih" ? "bg-white shadow-[0_12px_30px_-12px_rgba(10,31,92,0.5)]" : "bg-jt-salju",
        )}
      />
      {kueri && (
        <button
          type="button"
          onClick={() => onUbah("")}
          aria-label="Kosongkan pencarian"
          className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-jt-kabut hover:bg-jt-embun hover:text-jt-tinta"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </form>
  );
}

export function HasilCari({
  id,
  hasil,
  total,
  onPilih,
}: {
  id: string;
  hasil: readonly { properti: PropertiFitur }[];
  total: number;
  onPilih: (i: number) => void;
}) {
  return (
    <div id={id}>
      <p className="px-2 pb-2 pt-1 text-xs font-semibold text-jt-kabut" aria-live="polite">
        {total === 0
          ? "Tidak ada yang cocok. Coba kata lain, mis. nama D.I. atau kode seperti Sd.Blk."
          : total > hasil.length
            ? `${fmt.format(total)} hasil, ${hasil.length} teratas ditampilkan`
            : `${fmt.format(total)} hasil`}
      </p>
      <ul className="space-y-0.5">
        {hasil.map(({ properti: p }) => (
          <li key={p.i}>
            <button
              type="button"
              onClick={() => onPilih(p.i)}
              className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-jt-salju focus-visible:bg-jt-salju"
            >
              <SimbolLapisan kunci={p.l} className="size-8 shrink-0" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-jt-tinta">{judulFitur(p)}</span>
                <span className="block truncate text-xs text-jt-kabut">
                  {subjudulFitur(p)}
                  {p.di && p.l !== "daerah-irigasi" ? ` · ${p.di}` : ""}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SimbolLapisan({ kunci, className }: { kunci: KunciLapisan; className?: string }) {
  const info = infoLapisan(kunci);
  return info.geometri === "titik" ? (
    <PenandaTitik kunci={kunci as KunciTitik} className={className} />
  ) : (
    <ContohLapisan kunci={kunci as "saluran" | "jembatan" | "pengaman" | "daerah-irigasi"} className={className} />
  );
}

/* ------------------------------------------------------------------ */
/* Daftar lapisan                                                      */
/* ------------------------------------------------------------------ */

export function DaftarLapisan({
  aktif,
  onUbah,
  onSemuaBangunan,
  dasar,
  onUbahDasar,
}: {
  aktif: Set<KunciLapisan>;
  onUbah: (kunci: KunciLapisan, nyala: boolean) => void;
  onSemuaBangunan: (nyala: boolean) => void;
  dasar: Dasar;
  onUbahDasar: (d: Dasar) => void;
}) {
  const semuaNyala = LAPISAN_BANGUNAN.every((l) => aktif.has(l.kunci));
  return (
    <div className="space-y-6">
      {/* Peta dasar paling atas: pilihan yang paling sering diganti, jangan sampai harus digulir dulu. */}
      <PilihDasar dasar={dasar} onUbah={onUbahDasar} />

      <section aria-labelledby="judul-lapisan-bangunan">
        <div className="flex items-center justify-between px-2">
          <h2 id="judul-lapisan-bangunan" className="text-[0.7rem] font-bold uppercase tracking-[0.12em] text-jt-kabut">
            Bangunan irigasi
          </h2>
          <button
            type="button"
            onClick={() => onSemuaBangunan(!semuaNyala)}
            className="rounded-full px-2.5 py-1 text-xs font-semibold text-jt-kobalt hover:bg-jt-embun/70"
          >
            {semuaNyala ? "Sembunyikan semua" : "Tampilkan semua"}
          </button>
        </div>
        <ul className="mt-1.5 space-y-0.5">
          {LAPISAN_BANGUNAN.map((l) => (
            <BarisLapisan key={l.kunci} lapisan={l} nyala={aktif.has(l.kunci)} onUbah={onUbah} />
          ))}
        </ul>
      </section>

      <section aria-labelledby="judul-lapisan-jaringan">
        <h2 id="judul-lapisan-jaringan" className="px-2 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-jt-kabut">
          Jaringan dan wilayah
        </h2>
        <ul className="mt-1.5 space-y-0.5">
          {LAPISAN_JARINGAN.map((l) => (
            <BarisLapisan key={l.kunci} lapisan={l} nyala={aktif.has(l.kunci)} onUbah={onUbah} />
          ))}
        </ul>
      </section>

      <CatatanSumber />
    </div>
  );
}

function BarisLapisan({ lapisan: l, nyala, onUbah }: { lapisan: InfoLapisan; nyala: boolean; onUbah: (k: KunciLapisan, n: boolean) => void }) {
  const keterangan =
    l.kunci === "daerah-irigasi"
      ? `${fmt.format(l.jumlah)} D.I. · ${fmt.format(INFO_DATA.luasDiHa)} ha`
      : `${fmt.format(l.jumlah)} ${l.satuan}`;
  return (
    <li>
      {/* `relative` wajib: kotak centang sr-only (position: absolute) harus
          menempel di barisnya sendiri. Tanpa itu kotaknya diletakkan relatif
          terhadap panel di posisi daftar yang BELUM digulir, dan saat diklik
          (fokus pindah ke kotak itu) browser menggulir seluruh panel supaya
          kotak itu terlihat: isi panel naik dan bagian bawahnya putih kosong. */}
      <label className="group relative flex cursor-pointer items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-jt-salju">
        <input
          type="checkbox"
          checked={nyala}
          onChange={(e) => onUbah(l.kunci, e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className="grid size-5 shrink-0 place-items-center rounded-md bg-white text-white ring-1 ring-jt-garis transition-colors peer-checked:bg-jt-kobalt peer-checked:ring-jt-kobalt peer-focus-visible:ring-2 peer-focus-visible:ring-jt-kobalt peer-focus-visible:ring-offset-2"
        >
          <Check className="size-3.5" strokeWidth={3} />
        </span>
        {l.gambar ? (
          <span className="relative size-11 shrink-0 overflow-hidden rounded-xl bg-[radial-gradient(80%_80%_at_50%_100%,#ddebff,#f7f9fd)] ring-1 ring-jt-garis">
            <Image src={l.gambar} alt="" fill sizes="44px" loading="eager" className="object-contain p-0.5" />
          </span>
        ) : (
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-jt-salju ring-1 ring-jt-garis">
            <SimbolLapisan kunci={l.kunci} className="size-8" />
          </span>
        )}
        <span className={cn("min-w-0 flex-1 transition-opacity", !nyala && "opacity-55")}>
          <span className="block text-sm font-semibold text-jt-tinta">{l.nama}</span>
          <span className="block text-xs text-jt-kabut">{keterangan}</span>
        </span>
        {/* Simbol di peta: penanda berwarna kelompok dengan glif jenisnya. */}
        <SimbolLapisan kunci={l.kunci} className={cn("size-7 shrink-0 transition-opacity", !nyala && "opacity-40")} />
      </label>
    </li>
  );
}

export function PilihDasar({ dasar, onUbah }: { dasar: Dasar; onUbah: (d: Dasar) => void }) {
  const pilihan = [
    { nilai: "peta" as const, label: "Peta jalan", Ikon: IkonPeta },
    { nilai: "satelit" as const, label: "Satelit", Ikon: Satellite },
  ];
  return (
    <section aria-labelledby="judul-peta-dasar">
      <h2 id="judul-peta-dasar" className="px-2 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-jt-kabut">
        Peta dasar
      </h2>
      <div role="radiogroup" aria-labelledby="judul-peta-dasar" className="mt-2 grid grid-cols-2 gap-1 rounded-2xl bg-jt-salju p-1 ring-1 ring-jt-garis">
        {pilihan.map(({ nilai, label, Ikon }) => (
          <button
            key={nilai}
            type="button"
            role="radio"
            aria-checked={dasar === nilai}
            onClick={() => onUbah(nilai)}
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
              dasar === nilai ? "bg-white text-jt-kobalt shadow-sm ring-1 ring-jt-garis" : "text-jt-kabut hover:text-jt-tinta",
            )}
          >
            <Ikon className="size-4" aria-hidden />
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}

function CatatanSumber() {
  const tanggal = new Date(`${INFO_DATA.diimpor}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  return (
    <p className="rounded-2xl bg-jt-salju px-4 py-3 text-xs leading-relaxed text-jt-kabut ring-1 ring-jt-garis">
      Sumber data: berkas GIS Bidang Sumber Daya Air DPUPR Kabupaten Temanggung, diperbarui {tanggal}. Ada data yang
      keliru? Kabari kami lewat{" "}
      <a href={`https://wa.me/${NOMOR_MATUR}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-jt-kobalt underline-offset-2 hover:underline">
        MATUR
        <span className="sr-only"> (WhatsApp, membuka tab baru)</span>
      </a>
      .
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Kartu rincian                                                       */
/* ------------------------------------------------------------------ */

export function KartuRincian({ fitur, onKembali, idJudul }: { fitur: FiturPeta; onKembali: () => void; idJudul: string }) {
  const p = fitur.properti;
  const info = infoLapisan(p.l);
  const judul = judulFitur(p);
  const [lng, lat] = titikWakil(fitur.geometri);
  const koordinat = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  const gambar = info.gambar ? bangunan(p.l as KunciBangunan).gambar.src : null;

  const baris: [string, string][] = [];
  if (p.di && p.l !== "daerah-irigasi") baris.push(["Daerah irigasi", p.di]);
  if (p.l === "daerah-irigasi") {
    if (p.luas) baris.push(["Luas baku", `${fmtDesimal.format(p.luas)} ha`]);
    if (p.kode) baris.push(["Kode D.I.", p.kode]);
    if (p.kepmen) baris.push(["Nomor Kepmen", p.kepmen]);
  }
  // Panjang dari berkas Dinas (ruas saluran) lebih tepat daripada hitungan garis yang sudah disederhanakan.
  if (info.geometri === "garis" && !nilaiRincian(p, "Panjang")) {
    const m = panjangGaris(fitur.geometri);
    baris.push(["Panjang (dari peta)", m >= 1000 ? `± ${fmtDesimal.format(m / 1000)} km` : `± ${fmt.format(Math.round(m))} m`]);
  }
  baris.push(...(p.d ?? []));

  const pesanMatur = `Halo MATUR Bidang SDA Temanggung, saya ingin melaporkan kondisi ${info.nama.toLowerCase()} ${judul}${p.di && p.l !== "daerah-irigasi" ? ` (${p.di})` : ""} di titik ${koordinat}. Keterangan: `;

  return (
    <article aria-labelledby={idJudul}>
      <button
        type="button"
        onClick={onKembali}
        className="mb-3 inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm font-semibold text-jt-kobalt hover:bg-jt-embun/70"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Semua lapisan
      </button>

      {gambar && (
        <div className="relative mb-4 h-36 overflow-hidden rounded-2xl bg-[radial-gradient(75%_85%_at_50%_100%,#ddebff_0%,#f7f9fd_60%,#ffffff_100%)] ring-1 ring-jt-garis">
          <Image
            src={gambar}
            alt={`Ilustrasi ${info.nama.toLowerCase()}`}
            fill
            sizes="340px"
            loading="eager"
            className="object-contain p-2"
          />
        </div>
      )}

      <p className="flex items-center gap-2 text-sm font-semibold text-jt-kabut">
        <SimbolLapisan kunci={p.l} className="size-6 shrink-0" />
        {subjudulFitur(p)}
      </p>
      <h2 id={idJudul} className="mt-2 text-2xl font-extrabold leading-tight tracking-[-0.01em] text-jt-tinta">
        {judul}
      </h2>

      <dl className="mt-4 divide-y divide-jt-garis rounded-2xl bg-jt-salju px-4 ring-1 ring-jt-garis">
        {baris.map(([label, nilai]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
            <dt className="shrink-0 text-jt-kabut">{label}</dt>
            <dd className="wrap-anywhere text-right font-semibold text-jt-tinta">{nilai}</dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-3 py-2.5 text-sm">
          <dt className="shrink-0 text-jt-kabut">{info.geometri === "titik" ? "Koordinat" : "Titik tengah"}</dt>
          <dd className="flex items-center gap-1.5 font-semibold tabular-nums text-jt-tinta">
            {koordinat}
            <TombolSalin teks={koordinat} label="Salin koordinat" />
          </dd>
        </div>
      </dl>

      <div className="mt-4 grid gap-2">
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-jt-kobalt px-5 py-3 text-sm font-bold text-white shadow-[0_12px_26px_-12px_rgba(30,80,230,0.7)] transition-colors hover:bg-jt-kobalt-tua"
        >
          <Navigation className="size-4" aria-hidden />
          Petunjuk arah ke sini
          <span className="sr-only"> (Google Maps, membuka tab baru)</span>
        </a>
        <div className="grid grid-cols-2 gap-2">
          <a
            href={`https://wa.me/${NOMOR_MATUR}?text=${encodeURIComponent(pesanMatur)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-jt-wa px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-jt-wa-tua"
          >
            <FaWhatsapp className="size-4" aria-hidden />
            Lapor kondisi
            <span className="sr-only"> lewat WhatsApp MATUR (membuka tab baru)</span>
          </a>
          <TombolSalinTautan i={p.i} />
        </div>
      </div>
    </article>
  );
}

function TombolSalin({ teks, label }: { teks: string; label: string }) {
  const [tersalin, setTersalin] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(teks);
          setTersalin(true);
          window.setTimeout(() => setTersalin(false), 1800);
        } catch {
          /* Izin papan klip ditolak: tidak apa-apa, teksnya tetap terlihat. */
        }
      }}
      aria-label={tersalin ? "Tersalin" : label}
      className="grid size-7 place-items-center rounded-full text-jt-kabut transition-colors hover:bg-jt-embun hover:text-jt-kobalt"
    >
      {tersalin ? <Check className="size-3.5 text-jt-daun" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
    </button>
  );
}

function TombolSalinTautan({ i }: { i: number }) {
  const [tersalin, setTersalin] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        const url = new URL(window.location.href);
        url.searchParams.set("pilih", String(i));
        try {
          await navigator.clipboard.writeText(url.toString());
          setTersalin(true);
          window.setTimeout(() => setTersalin(false), 1800);
        } catch {
          /* Abaikan: tautan tetap ada di bilah alamat. */
        }
      }}
      className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-jt-tinta ring-1 ring-jt-garis transition-colors hover:bg-jt-salju"
    >
      {tersalin ? <Check className="size-4 text-jt-daun" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
      {tersalin ? "Tersalin" : "Salin tautan"}
    </button>
  );
}
