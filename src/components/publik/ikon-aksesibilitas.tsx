/**
 * Ikon aksesibilitas: simbol kursi roda dinamis (gaya "Accessible Icon").
 *
 * Geometrinya sama dengan ikon `accessibility` lucide, tetapi digambar lebih
 * tegas supaya mirip simbol aslinya yang padat: kepala berupa lingkaran
 * penuh, garis lebih tebal, dan ujung garis terpotong rata. Warna mengikuti
 * `currentColor`.
 */
export function IkonAksesibilitas({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.8}
      strokeLinecap="butt"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <circle cx="16" cy="4" r="2.2" fill="currentColor" stroke="none" />
      <path d="m18 19 1-7-6 1" />
      <path d="m5 8 3-3 5.5 3-2.36 3.5" />
      <path d="M4.24 14.5a5 5 0 0 0 6.88 6" />
      <path d="M13.76 17.5a5 5 0 0 0-6.88-6" />
    </svg>
  );
}
