"use client";

import { useEffect, useState } from "react";

/** Tinggi pita baca, px. Kira-kira tiga baris teks bacaan. */
const TINGGI = 112;

/**
 * Panduan baca (pengaturan Aksesibilitas): pita terang selebar layar yang
 * mengikuti kursor, sementara bagian atas dan bawahnya diredupkan. Membantu
 * pembaca dengan ADHD atau disleksia tetap di baris yang sedang dibaca.
 *
 * Seluruh lapisannya `pointer-events: none`, jadi klik dan gulir tetap
 * sampai ke halaman di bawahnya. Posisinya diperbarui paling sering sekali
 * per bingkai (requestAnimationFrame).
 */
export function PanduanBaca() {
  // Komponen ini baru dipasang di peramban (setelah pengaturan dinyalakan),
  // jadi aman membaca window di sini untuk posisi awal di tengah layar.
  const [y, setY] = useState(() => (typeof window === "undefined" ? 0 : window.innerHeight / 2));

  useEffect(() => {
    let rangka = 0;
    let terakhir = 0;
    const gerak = (e: PointerEvent) => {
      terakhir = e.clientY;
      if (rangka) return;
      rangka = requestAnimationFrame(() => {
        rangka = 0;
        setY(terakhir);
      });
    };
    window.addEventListener("pointermove", gerak, { passive: true });
    return () => {
      window.removeEventListener("pointermove", gerak);
      cancelAnimationFrame(rangka);
    };
  }, []);

  const atas = Math.max(0, y - TINGGI / 2);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-65">
      <div className="absolute inset-x-0 top-0 bg-jt-malam/55" style={{ height: atas }} />
      <div
        className="absolute inset-x-0 border-y-2 border-jt-padi shadow-[0_0_0_1px_rgba(255,255,255,0.4)]"
        style={{ top: atas, height: TINGGI }}
      />
      <div className="absolute inset-x-0 bottom-0 bg-jt-malam/55" style={{ top: atas + TINGGI }} />
    </div>
  );
}
