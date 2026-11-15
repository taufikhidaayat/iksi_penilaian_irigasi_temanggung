import { TabelDaerahIrigasi } from "@/components/daerah-irigasi/tabel-di";
import { KepalaHalaman } from "@/components/layout/kepala-halaman";
import { ambilSesi } from "@/lib/auth";
import { cabangKolom } from "@/lib/cari";
import { type BarisDi, KOLOM_URUT_DI, URUTAN_BAKU_DI } from "@/lib/daerah-irigasi";
import { bacaPerHalaman } from "@/lib/paginasi";
import { createClient } from "@/lib/supabase/server";
import { bacaUrutan } from "@/lib/urutan";

function satu(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

export default async function HalamanDaerahIrigasi({
  searchParams,
}: PageProps<"/daerah-irigasi">) {
  const sesi = await ambilSesi();
  const sp = await searchParams;
  const cari = satu(sp.cari).trim();
  const uptParam = satu(sp.upt);
  const halaman = Math.max(1, Math.trunc(Number(satu(sp.hal))) || 1);
  const perHalaman = bacaPerHalaman(satu(sp.per));
  const urutan = bacaUrutan(satu(sp.urut), KOLOM_URUT_DI, URUTAN_BAKU_DI);

  const uptId = sesi.isAdmin ? (uptParam ? Number(uptParam) : null) : sesi.profil.upt_id;

  const supabase = await createClient();

  let q = supabase
    .from("daerah_irigasi")
    .select("id, kode, nama, kecamatan, desa, luas_baku, luas_potensial, luas_fungsional, upt_id", {
      count: "exact",
    })
    .eq("aktif", true);
  if (uptId !== null) q = q.eq("upt_id", uptId);
  if (cari) {
    // Dikutip lewat `cabangKolom`, sama seperti menu Aset: tanpa kutip, kurung
    // pada kata kunci seperti "Sirancah (MA)" dibaca sebagai sintaks filter
    // dan hasilnya kosong tanpa galat apa pun.
    q = q.or(["nama", "kode", "kecamatan", "desa"].map((k) => cabangKolom(k, cari)).join(","));
  }

  const dari = (halaman - 1) * perHalaman;
  const [{ data: daftar, count }, { data: daftarUpt }] = await Promise.all([
    q
      .order(urutan.kolom, { ascending: urutan.naik, nullsFirst: false })
      // Pengurut kedua supaya urutan baris yang nilainya sama tetap sama di
      // setiap halaman; tanpa itu satu D.I. bisa muncul di dua halaman.
      .order("kode")
      .range(dari, dari + perHalaman - 1),
    supabase.from("upt").select("id, nama").order("urutan"),
  ]);

  const uptMap = new Map((daftarUpt ?? []).map((u) => [u.id, u.nama]));
  const baris: BarisDi[] = (daftar ?? []).map((d) => ({
    id: d.id,
    kode: d.kode,
    nama: d.nama,
    kecamatan: d.kecamatan,
    desa: d.desa,
    luasBaku: d.luas_baku,
    luasPotensial: d.luas_potensial,
    luasFungsional: d.luas_fungsional,
    uptNama: d.upt_id ? (uptMap.get(d.upt_id) ?? null) : null,
  }));

  return (
    <>
      <KepalaHalaman
        judul="Daerah Irigasi"
        deskripsi={
          sesi.isAdmin
            ? "Master data daerah irigasi kewenangan Kabupaten Temanggung (Permen PUPR 14/2015)."
            : `Daerah irigasi wilayah ${sesi.upt?.nama ?? ""}.`
        }
      />

      <TabelDaerahIrigasi
        baris={baris}
        total={count ?? 0}
        halaman={halaman}
        perHalaman={perHalaman}
        cari={cari}
        uptId={uptParam}
        urutan={urutan}
        daftarUpt={sesi.isAdmin ? (daftarUpt ?? undefined) : undefined}
      />
    </>
  );
}
