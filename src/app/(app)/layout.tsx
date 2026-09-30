import { cookies } from "next/headers";

import { Shell } from "@/components/layout/shell";
import { ambilSesi } from "@/lib/auth";
import { KUNCI_SIDEBAR, menuUntuk } from "@/lib/nav";

import { keluar } from "../masuk/actions";

export default async function LayoutAplikasi({ children }: LayoutProps<"/">) {
  const [sesi, kuki] = await Promise.all([ambilSesi(), cookies()]);

  return (
    <Shell
      menu={menuUntuk(sesi.isAdmin)}
      nama={sesi.profil.nama}
      peran={sesi.isAdmin ? "Administrator" : "UPT"}
      namaUpt={sesi.isAdmin ? "Semua UPT" : (sesi.upt?.nama ?? "—")}
      kodeUpt={sesi.isAdmin ? null : (sesi.upt?.kode ?? null)}
      isAdmin={sesi.isAdmin}
      ciutAwal={kuki.get(KUNCI_SIDEBAR)?.value === "1"}
      onKeluar={keluar}
    >
      {children}
    </Shell>
  );
}
