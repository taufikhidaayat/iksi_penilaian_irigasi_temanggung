import { cn } from "@/lib/utils";

/** Judul bagian beranda: label kecil bergaris, judul besar, dan deskripsi. */
export function JudulBagian({
  label,
  judul,
  deskripsi,
  idJudul,
  tengah = false,
  gelap = false,
  kelasDeskripsi,
  className,
}: {
  label: string;
  judul: string;
  deskripsi?: string;
  idJudul?: string;
  tengah?: boolean;
  gelap?: boolean;
  /** Kelas tambahan untuk deskripsi, mis. warna teks yang lebih gelap di latar berwarna. */
  kelasDeskripsi?: string;
  /** Kelas tambahan untuk pembungkus, mis. `max-w-none` supaya judul muat satu baris. */
  className?: string;
}) {
  // Di latar gelap, label memakai kuning muda (#ffd27a), bukan kuning padi:
  // kuning padi hanya 3,6 : 1 di atas biru kobalt, jadi tidak aman kalau
  // label ini dipakai di bagian berlatar biru yang lebih terang.
  const garis = <span aria-hidden className={cn("h-px w-8", gelap ? "bg-[#ffd27a]/70" : "bg-jt-kobalt/50")} />;
  return (
    <div className={cn("jt-muncul max-w-2xl", tengah && "mx-auto text-center", className)}>
      <p
        className={cn(
          "flex items-center gap-3 text-sm font-bold uppercase tracking-[0.16em]",
          tengah && "justify-center",
          gelap ? "text-[#ffd27a]" : "text-jt-kobalt",
        )}
      >
        {garis}
        {label}
        {tengah && garis}
      </p>
      <h2
        id={idJudul}
        className={cn(
          "mt-4 text-3xl font-extrabold leading-[1.15] tracking-[-0.015em] sm:text-[2.6rem]",
          gelap ? "text-white" : "text-jt-tinta",
        )}
      >
        {judul}
      </h2>
      {deskripsi && (
        <p className={cn("mt-4 text-lg leading-relaxed", gelap ? "text-white/85" : "text-jt-kabut", kelasDeskripsi)}>
          {deskripsi}
        </p>
      )}
    </div>
  );
}
