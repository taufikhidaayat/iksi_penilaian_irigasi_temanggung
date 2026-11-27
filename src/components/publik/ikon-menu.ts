import type { ComponentType } from "react";

import { ClipboardCheck, FileText, Images, LandPlot, MapPinned, Scale } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";

import type { KunciIkonPublik } from "@/lib/publik/tautan";

/**
 * Ikon tiap kunci menu publik, dipakai navbar dan kotak cari situs. Kuncinya
 * string di `tautan.ts` karena berkas itu juga dibaca komponen server.
 */
export const IKON_MENU: Record<KunciIkonPublik, ComponentType<{ className?: string }>> = {
  peta: MapPinned,
  wilayah: LandPlot,
  iksi: ClipboardCheck,
  wa: FaWhatsapp,
  dokumen: FileText,
  peraturan: Scale,
  google: MapPinned,
  galeri: Images,
};
