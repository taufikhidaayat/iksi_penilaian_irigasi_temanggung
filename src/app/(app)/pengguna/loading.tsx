import { KerangkaHalaman, KerangkaKepala, KerangkaTabel } from "@/components/ui/kerangka";

/** Kerangka Pengguna: daftar akun. */
export default function MemuatPengguna() {
  return (
    <KerangkaHalaman>
      <KerangkaKepala aksi={1} />
      <KerangkaTabel baris={8} kolom={5} />
    </KerangkaHalaman>
  );
}
