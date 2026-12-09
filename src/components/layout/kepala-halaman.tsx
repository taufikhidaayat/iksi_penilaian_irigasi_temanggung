export function KepalaHalaman({
  judul,
  deskripsi,
  aksi,
}: {
  judul: string;
  deskripsi?: string;
  aksi?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">{judul}</h1>
        {deskripsi ? <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{deskripsi}</p> : null}
      </div>
      {/* Boleh menyusut lalu turun baris: di layar sempit deretan aksi (mis.
          pemilih UPT, dua pemilih periode, dan Unduh Excel Rekapitulasi)
          lebih lebar dari layar dan dulu meluber ke samping. */}
      {aksi ? <div className="flex min-w-0 flex-wrap items-center gap-2">{aksi}</div> : null}
    </div>
  );
}
