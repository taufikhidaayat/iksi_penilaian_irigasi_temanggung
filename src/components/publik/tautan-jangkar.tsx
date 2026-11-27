"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

import { klikTautanHalamanSama } from "./gulir-jangkar";

/**
 * Link biasa yang tetap menggulir saat menuju halaman yang sedang dibuka
 * (lihat gulir-jangkar.ts). Untuk komponen server, mis. footer, yang tidak
 * bisa memasang onClick sendiri.
 */
export function TautanJangkar({ onClick, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      onClick={(e) => {
        onClick?.(e);
        klikTautanHalamanSama(e);
      }}
    />
  );
}
