import { describe, expect, it } from "vitest";

import { apakahBot, keRingkasanKunjungan, tanggalWib, teksTanggal } from "./kunjungan";

describe("tanggalWib", () => {
  it("berganti hari pada tengah malam WIB, bukan UTC", () => {
    expect(tanggalWib(new Date("2026-12-07T16:59:59Z"))).toBe("2026-12-07"); // 23.59.59 WIB
    expect(tanggalWib(new Date("2026-12-07T17:00:00Z"))).toBe("2026-12-08"); // 00.00 WIB
  });

  it("berbentuk YYYY-MM-DD, sama dengan tanggal di database", () => {
    expect(tanggalWib(new Date("2027-01-05T03:00:00Z"))).toBe("2027-01-05");
  });
});

describe("teksTanggal", () => {
  it("menulis tanggal lengkap berbahasa Indonesia tanpa bergeser hari", () => {
    expect(teksTanggal("2026-12-08")).toBe("8 Desember 2026");
    expect(teksTanggal("2027-01-01")).toBe("1 Januari 2027");
  });
});

describe("apakahBot", () => {
  it.each([
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
    "Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)",
    "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
    "WhatsApp/2.23.20.0",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/120.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse",
    "curl/8.4.0",
    "python-requests/2.31.0",
    "",
    "   ",
  ])("menyaring %s", (ua) => {
    expect(apakahBot(ua)).toBe(true);
  });

  it("tanpa user agent sama sekali dianggap bot", () => {
    expect(apakahBot(null)).toBe(true);
    expect(apakahBot(undefined)).toBe(true);
  });

  it.each([
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (Linux; Android 14; SM-A155F) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36",
    // Merek ponsel CUBOT berakhiran "bot", tetapi pengunjung sungguhan.
    "Mozilla/5.0 (Linux; Android 10; CUBOT X30) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
    // Peramban di dalam aplikasi Facebook.
    "Mozilla/5.0 (Linux; Android 13; Redmi Note 12) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/490.0.0.0;]",
  ])("menghitung peramban sungguhan: %s", (ua) => {
    expect(apakahBot(ua)).toBe(false);
  });
});

describe("keRingkasanKunjungan", () => {
  it("mengubah angka bigint yang tiba sebagai teks menjadi angka", () => {
    expect(
      keRingkasanKunjungan({
        pengunjung_hari_ini: 12,
        tayangan_hari_ini: "40",
        pengunjung_7_hari: "96",
        total_pengunjung: "1205",
        total_tayangan: "3480",
        sejak: "2026-12-08",
      }),
    ).toEqual({
      pengunjungHariIni: 12,
      tayanganHariIni: 40,
      pengunjung7Hari: 96,
      totalPengunjung: 1205,
      totalTayangan: 3480,
      sejak: "2026-12-08",
    });
  });

  it("belum ada kunjungan: semua nol, tanpa tanggal mulai", () => {
    expect(
      keRingkasanKunjungan({
        pengunjung_hari_ini: 0,
        tayangan_hari_ini: 0,
        pengunjung_7_hari: 0,
        total_pengunjung: 0,
        total_tayangan: 0,
        sejak: null,
      }).sejak,
    ).toBeNull();
  });
});
