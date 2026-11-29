import { type NextRequest, NextResponse } from "next/server";

import { createServerClient } from "@supabase/ssr";

import { RUTE_DASBOR } from "@/lib/nav";

import type { Database } from "./types";

/**
 * Rute yang boleh diakses tanpa login, beserta sub-rutenya. `/beranda`
 * hanya dialihkan ke `/` (lihat next.config.ts).
 *
 * Beranda publik jagaTeman ada di `/` dan sengaja TIDAK masuk daftar ini:
 * semua path diawali "/", jadi pencocokan awalan akan membuka seluruh
 * aplikasi IKSI tanpa login. `/` dicocokkan persis di `rutePublik()`.
 * Gambar peta `/sebaran.svg` tidak melewati proxy sama sekali (matcher di
 * src/proxy.ts melewatkan berkas .svg).
 */
const RUTE_PUBLIK = ["/masuk", "/auth", "/beranda", "/peta", "/galeri", "/iksi"];

function rutePublik(pathname: string): boolean {
  if (pathname === "/") return true;
  return RUTE_PUBLIK.some((r) => pathname === r || pathname.startsWith(`${r}/`));
}

export async function perbaruiSesi(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  // Jangan sisipkan logika apa pun antara createServerClient dan getClaims():
  // sesi bisa gagal disegarkan dan pengguna acak ter-logout.
  //
  // `getClaims()`, bukan `getUser()`: proxy ini berjalan di SETIAP permintaan,
  // termasuk tiap perpindahan halaman. Dengan kunci JWT asimetris, token
  // diperiksa di sini tanpa bolak-balik ke server Auth di Singapura. Token
  // yang hampir kedaluwarsa tetap disegarkan lebih dulu, sama seperti getUser().
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims.sub ? data.claims : null;

  const { pathname } = request.nextUrl;
  const publik = rutePublik(pathname);

  if (!user && !publik) {
    const url = request.nextUrl.clone();
    url.pathname = "/masuk";
    url.searchParams.set("lanjut", pathname);
    return NextResponse.redirect(url);
  }

  if (user && pathname === "/masuk") {
    const url = request.nextUrl.clone();
    url.pathname = RUTE_DASBOR;
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}
