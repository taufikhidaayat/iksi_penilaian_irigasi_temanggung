import { cookies } from "next/headers";

import { PenyediaPemberitahuan } from "@/components/layout/pemberitahuan";
import { Shell } from "@/components/layout/shell";
import { ambilSesi } from "@/lib/auth";
import { ambilPemberitahuan } from "@/lib/data/pemberitahuan";
import { KUNCI_SIDEBAR, menuUntuk } from "@/lib/nav";

import { keluar } from "../masuk/actions";

export default async function LayoutAplikasi({ children }: LayoutProps<"/">) {
  // Pemberitahuan diambil BERSAMAAN dengan sesi: isinya disaring RLS, jadi
  // tidak perlu menunggu peran pengguna diketahui lebih dulu. Kalau gagal,
  // halaman tetap tampil dan browser mencoba mengambilnya sendiri.
  const [sesi, kuki, pemberitahuan] = await Promise.all([
    ambilSesi(),
    cookies(),
    ambilPemberitahuan().catch((e: unknown) => {
      console.error("Pemberitahuan gagal dimuat di layout:", e);
      return null;
    }),
  ]);

  return (
    <PenyediaPemberitahuan awal={pemberitahuan} isAdmin={sesi.isAdmin} idPengguna={sesi.id}>
      <Shell
        menu={menuUntuk(sesi.isAdmin)}
        nama={sesi.profil.nama}
        peran={sesi.isAdmin ? "Administrator" : "UPT"}
        namaUpt={sesi.isAdmin ? "Semua UPT" : (sesi.upt?.nama ?? "–")}
        kodeUpt={sesi.isAdmin ? null : (sesi.upt?.kode ?? null)}
        isAdmin={sesi.isAdmin}
        ciutAwal={kuki.get(KUNCI_SIDEBAR)?.value === "1"}
        onKeluar={keluar}
      >
        {children}
      </Shell>
    </PenyediaPemberitahuan>
  );
}
