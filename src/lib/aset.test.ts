import { describe, expect, it } from "vitest";

import {
  keteranganDesa,
  koordinatAset,
  letakAset,
  namaDiBerbeda,
  penandaKembar,
  pengenalAset,
  rincianAset,
  ruasAset,
  nomorAset,
  sebutanAset,
  terapkanGolongan,
  terapkanWilayah,
  ukuranRingkas,
  uraikanKode,
} from "./aset";

/**
 * Identitas bangunan saat mengisi penilaian.
 *
 * Penilaian dikerjakan per bangunan, jadi salah mengenali baris berarti nilai
 * masuk ke bangunan yang keliru — dan tidak ada satu pun mekanisme lain yang
 * akan menangkapnya. Berkas ini menguji keping-keping yang dipakai penilai
 * untuk memastikan baris di layar adalah bangunan yang sedang ia periksa.
 *
 * Contoh datanya diambil apa adanya dari database, bukan dikarang.
 */

const SALURAN_SIRANDU = {
  id: 1,
  nomenklatur: "SAL.04022",
  nama: "Saluran Sekunder",
  kode: "33.23.010306.0538.02001.2002",
  desa: "Watukumpul",
  kecamatan: "Parakan",
  bangunan_hulu: "Buang",
  bangunan_hilir: "Sadap Alam",
};

describe("ruasAset", () => {
  it("menyusun ruas dari bangunan hulu dan hilir", () => {
    expect(ruasAset(SALURAN_SIRANDU)).toBe("Buang → Sadap Alam");
  });

  it("menandai sisi yang kosong, bukan menyembunyikan ruasnya", () => {
    expect(ruasAset({ bangunan_hulu: "Bendung", bangunan_hilir: null })).toBe("Bendung → ?");
    expect(ruasAset({ bangunan_hulu: null, bangunan_hilir: "Corong" })).toBe("? → Corong");
  });

  it("tidak mengarang ruas untuk bangunan yang memang tidak punya", () => {
    expect(ruasAset({ bangunan_hulu: null, bangunan_hilir: null })).toBeNull();
  });
});

describe("letakAset", () => {
  it("menggabungkan desa dan kecamatan", () => {
    expect(letakAset(SALURAN_SIRANDU)).toBe("Watukumpul, Kec. Parakan");
  });

  it("tetap memberi letak walau hanya salah satunya ada", () => {
    expect(letakAset({ desa: "Jamusan", kecamatan: null })).toBe("Jamusan");
    expect(letakAset({ desa: null, kecamatan: "Kedu" })).toBe("Kec. Kedu");
  });

  it("mengembalikan null bila desa dan kecamatannya sama-sama kosong", () => {
    // 556 gorong-gorong di register tidak punya desa maupun kecamatan.
    expect(letakAset({ desa: null, kecamatan: null })).toBeNull();
  });
});

describe("rincianAset", () => {
  it("memuat seluruh keping identitas sebuah saluran", () => {
    const r = rincianAset(SALURAN_SIRANDU, "saluran");
    expect(r.map((x) => x.label)).toEqual([
      "Jenis",
      "Nomenklatur",
      "Ruas",
      "Panjang",
      "Desa",
      "Nomor aset",
    ]);
    expect(r.find((x) => x.label === "Ruas")?.nilai).toBe("Buang → Sadap Alam");
    expect(r.find((x) => x.label === "Nomor aset")?.nilai).toBe(SALURAN_SIRANDU.kode);
  });

  it("menampilkan panjang saluran dipotong dua angka, tidak dibulatkan", () => {
    const r = rincianAset({ ...SALURAN_SIRANDU, panjang: 408.753658239 }, "saluran");
    expect(r.find((x) => x.label === "Panjang")?.nilai).toBe("408,75 m");
  });

  it("menandai panjang yang belum terdata, bukan menghilangkan barisnya", () => {
    const r = rincianAset({ ...SALURAN_SIRANDU, panjang: null }, "saluran");
    const panjang = r.find((x) => x.label === "Panjang");
    expect(panjang?.nilai).toBe("belum terdata");
    expect(panjang?.kosong).toBe(true);
  });

  it("membedakan panjang 0 dari panjang yang belum terdata", () => {
    // 43 saluran tercatat 0 di berkas GIS; itu keterangan, bukan data kosong.
    const r = rincianAset({ ...SALURAN_SIRANDU, panjang: 0 }, "saluran");
    expect(r.find((x) => x.label === "Panjang")?.nilai).toBe("0,00 m");
  });

  it("tidak menyebut panjang pada jenis selain saluran", () => {
    const r = rincianAset(SALURAN_SIRANDU, "bendung");
    expect(r.map((x) => x.label)).not.toContain("Panjang");
  });

  it("menampilkan keping yang kosong sebagai peringatan, bukan menghilangkannya", () => {
    const r = rincianAset(
      {
        nomenklatur: null,
        nama: "Gorong-Gorong Di Saluran Pembawa",
        kode: null,
        desa: null,
        kecamatan: null,
        bangunan_hulu: null,
        bangunan_hilir: null,
      },
      "gorong_gorong",
    );
    const desa = r.find((x) => x.label === "Desa");
    expect(desa?.kosong).toBe(true);
    expect(desa?.nilai).toBe("belum ada");
    expect(r.find((x) => x.label === "Nomor aset")?.kosong).toBe(true);
  });

  it("tidak menanyakan nomenklatur pada jenis yang memang tidak memakainya", () => {
    const r = rincianAset(
      {
        nomenklatur: null,
        nama: "Bangunan pengaman Saluran",
        kode: "33.23.010306.0062.08002.2002",
        desa: null,
        kecamatan: null,
        bangunan_hulu: null,
        bangunan_hilir: null,
      },
      "bangunan_pengaman",
    );
    expect(r.map((x) => x.label)).not.toContain("Nomenklatur");
  });
});

describe("penandaKembar", () => {
  it("menandai nomenklatur yang dipakai bersama, walau nomor asetnya berbeda", () => {
    // D.I. Sandong punya 11 ruas bernomenklatur SAL.03783, sama ruasnya dan
    // sama desanya. Pembedanya hanya empat digit di tengah nomor aset, jadi
    // daftarnya menyesatkan kalau tidak ditandai.
    const daftar = Array.from({ length: 3 }, (_, i) => ({
      ...SALURAN_SIRANDU,
      id: 10 + i,
      nomenklatur: "SAL.03783",
      kode: `33.23.010306.0397.0200${8 + i}.2002`,
    }));

    const tanda = penandaKembar(daftar);
    expect(tanda.get(10)).toEqual({ urutan: 1, total: 3, takTerbedakan: false });
    expect(tanda.get(12)).toEqual({ urutan: 3, total: 3, takTerbedakan: false });
  });

  it("memberi tanda lebih keras bila nomor asetnya pun kembar", () => {
    const tanda = penandaKembar([
      { ...SALURAN_SIRANDU, id: 1 },
      { ...SALURAN_SIRANDU, id: 2 },
    ]);
    expect(tanda.get(1)?.takTerbedakan).toBe(true);
    expect(tanda.get(2)?.takTerbedakan).toBe(true);
  });

  it("mengelompokkan jenis tanpa nomenklatur lewat seluruh keping identitasnya", () => {
    // D.I. K. Pacar punya 8 bangunan pengaman tanpa nomenklatur dan tanpa desa.
    const kosong = {
      nomenklatur: null,
      nama: "Bangunan pengaman Saluran",
      desa: null,
      kecamatan: null,
      bangunan_hulu: null,
      bangunan_hilir: null,
    };
    // Nomor aset yang berbeda sudah cukup membedakan keduanya.
    expect(
      penandaKembar([
        { ...kosong, id: 1, kode: "33.23.010306.0062.08002.2002" },
        { ...kosong, id: 2, kode: "33.23.010306.0062.08003.2002" },
      ]).size,
    ).toBe(0);
    // Tanpa nomor aset pun, keduanya benar-benar tidak terbedakan.
    expect(
      penandaKembar([
        { ...kosong, id: 1, kode: null },
        { ...kosong, id: 2, kode: null },
      ]).get(1),
    ).toEqual({ urutan: 1, total: 2, takTerbedakan: true });
  });

  it("tidak menandai apa pun bila seluruh bangunan sudah unik", () => {
    const tanda = penandaKembar([
      { ...SALURAN_SIRANDU, id: 1 },
      { ...SALURAN_SIRANDU, id: 2, nomenklatur: "SAL.04023" },
    ]);
    expect(tanda.size).toBe(0);
  });
});

describe("namaDiBerbeda", () => {
  it("menganggap sama walau ejaan dan tanda bacanya beda", () => {
    expect(namaDiBerbeda("DI SIRANDU", "D.I. Sirandu")).toBe(false);
    expect(namaDiBerbeda("DI SI ENCES", "D.I. Siences")).toBe(false);
  });

  it("menganggap sama bila salah satunya sekadar penyebutan yang lebih panjang", () => {
    // Buku sering menambahkan nama kecamatan atau keterangan sumber air.
    expect(namaDiBerbeda("DI SEWIYU TEMANGGUNG", "D.I. Sewiyu")).toBe(false);
    expect(namaDiBerbeda("DI KRINCING", "D.I. Krincing (MA)")).toBe(false);
  });

  it("memergoki aset yang tertaut ke D.I. yang benar-benar lain", () => {
    // 176 aset bertuliskan "DI SILUMUT KARANGTEJO" di buku tertaut ke
    // D.I. Aji Bangkong, karena penautan dibuat dari kode, bukan dari nama.
    expect(namaDiBerbeda("DI SILUMUT KARANGTEJO", "D.I. Aji Bangkong")).toBe(true);
    expect(namaDiBerbeda("DI NDUREN", "D.I. Sandong")).toBe(true);
  });

  it("diam saja bila bukunya memang tidak mencatat nama D.I.", () => {
    expect(namaDiBerbeda(null, "D.I. Sirandu")).toBe(false);
  });
});

describe("terapkanGolongan", () => {
  it("membiarkan nomor bangunan apa adanya", () => {
    const kode = "33.23.010306.0538.01001.2002";
    expect(terapkanGolongan(kode, "bendung")).toBe(kode);
    expect(terapkanGolongan(kode, "saluran")).toBe(kode);
    expect(terapkanGolongan(kode, "bangunan_pengaman")).toBe(kode);
  });

  it("menjadikan seluruh aset tanah bergolongan 02", () => {
    // Buku menulis 010306 untuk semuanya, termasuk 1.615 aset tanah.
    const buku = "33.23.010306.0287.12001.2002";
    for (const jenis of [
      "tanah_saluran",
      "tanah_bangunan_saluran",
      "tanah_saluran_ma",
      "tanah_lambiran_sungai",
      "tanah_lambiran_saluran",
      "tanah_rumah",
      "tanah_tidak_tersedia_kib",
      "jalan_inspeksi",
    ] as const) {
      expect(terapkanGolongan(buku, jenis), jenis).toBe("33.23.020306.0287.12001.2002");
    }
  });

  it("hanya menyentuh segmen ke-3, tidak menyusun ulang nomornya", () => {
    // 13 nomor di buku segmen ke-4 dan ke-5-nya tertulis menyatu. Bagian itu
    // harus lewat apa adanya, supaya tetap terlihat sebagai perapian.
    expect(terapkanGolongan("33.23.010306.0010501001.2002", "tanah_bangunan_saluran")).toBe(
      "33.23.020306.0010501001.2002",
    );
  });

  it("aman dipanggil berulang", () => {
    const sekali = terapkanGolongan("33.23.010306.0287.12001.2002", "tanah_saluran");
    expect(terapkanGolongan(sekali, "tanah_saluran")).toBe(sekali);
  });

  it("tidak menyentuh nomor kosong atau yang kurang dari tiga ruas", () => {
    expect(terapkanGolongan(null, "tanah_saluran")).toBeNull();
    expect(terapkanGolongan("33.23", "tanah_saluran")).toBe("33.23");
  });
});

describe("terapkanWilayah & nomorAset", () => {
  const BUKU = "33.23.010306.0287.01001.2002";
  const DI_287_R1 = { uptId: 1, kodeDi: "33230287" };

  it("memasang 2 digit UPT di depan 3 digit nomor D.I.", () => {
    expect(terapkanWilayah(BUKU, DI_287_R1)).toBe("33.23.010306.01287.01001.2002");
    expect(terapkanWilayah(BUKU, { uptId: 2, kodeDi: "33230287" })).toBe(
      "33.23.010306.02287.01001.2002",
    );
    expect(terapkanWilayah(BUKU, { uptId: 3, kodeDi: "33230287" })).toBe(
      "33.23.010306.03287.01001.2002",
    );
  });

  it("membiarkan nomor aset yang belum tertaut D.I.", () => {
    // 193 aset belum punya D.I.; menebak UPT-nya justru menyembunyikan
    // pekerjaan perapian yang memang harus dilakukan petugas.
    expect(terapkanWilayah(BUKU, { uptId: null, kodeDi: null })).toBe(BUKU);
    expect(nomorAset(BUKU, "bendung", null)).toBe(BUKU);
  });

  it("membiarkan nomor yang segmen ke-4 dan ke-5-nya menyatu", () => {
    const menyatu = "33.23.010306.0010501001.2002";
    expect(terapkanWilayah(menyatu, DI_287_R1)).toBe(menyatu);
  });

  it("memasang golongan dan wilayah sekaligus", () => {
    expect(nomorAset(BUKU, "bendung", DI_287_R1)).toBe("33.23.010306.01287.01001.2002");
    expect(nomorAset("33.23.010306.0287.12001.2002", "tanah_saluran", DI_287_R1)).toBe(
      "33.23.020306.01287.12001.2002",
    );
  });

  it("aman dipanggil berulang", () => {
    const sekali = nomorAset(BUKU, "tanah_saluran", DI_287_R1);
    expect(nomorAset(sekali, "tanah_saluran", DI_287_R1)).toBe(sekali);
  });
});

describe("uraikanKode", () => {
  it("menguraikan nomor asli dari buku", () => {
    const u = uraikanKode("33.23.010306.0538.01001.2002");
    expect(u?.map((x) => x.segmen)).toEqual(["33", "23", "010306", "0538", "01001", "2002"]);
    expect(u?.[2].arti).toBe("Golongan bangunan irigasi");
    expect(u?.[3].arti).toBe("Kode Daerah Irigasi");
  });

  it("masih mengenali nomor bentukan sistem, supaya data lama tetap terbaca", () => {
    const u = uraikanKode("33.23.020306.02538.12001.2002");
    expect(u?.[2].arti).toBe("Golongan aset tanah");
    expect(u?.[3].arti).toBe("UPT Regional 2 · D.I. 538");
  });

  it("tidak mengarang UPT dari nomor buku yang salah ketik", () => {
    // 94 nomor di buku segmen ke-4-nya 5 digit karena salah ketik.
    expect(uraikanKode("33.23.010306.00172.01001.2002")?.[3].arti).toBe(
      "Kode Daerah Irigasi (tidak baku)",
    );
    expect(uraikanKode("33.23.010306.90000.01001.2002")?.[3].arti).toBe(
      "Kode Daerah Irigasi (tidak baku)",
    );
  });

  it("menolak nomor yang bukan 6 segmen", () => {
    expect(uraikanKode("33.23.010306")).toBeNull();
    expect(uraikanKode(null)).toBeNull();
  });
});

/*
 * Register yang diisi dari berkas GIS terbaru (migrasi 0025, `ganti-aset-gis`).
 *
 * Contohnya baris berkas Excel Dinas apa adanya: sadap Sd.Abk.01, pelimpah
 * Pp.Abr.01 yang X dan Y-nya sama-sama lintang, dan dua gorong-gorong
 * Gr.Abr.01 di D.I. Aji Barang yang titiknya berbeda.
 */
const TANPA_BUKU = {
  nomenklatur: null,
  kode: null,
  desa: null,
  kecamatan: null,
  bangunan_hulu: null,
  bangunan_hilir: null,
};

const SADAP_GIS = {
  ...TANPA_BUKU,
  id: 10,
  nama: "Sadap",
  nama_bang: "Sd.Abk.01",
  atribut: { X: 110.018812498, Y: -7.20196843593, jml_pintu: 1, L_pintu: 1, T_pintu: 1, bhn_pintu: "Besi" },
};

const PELIMPAH_TERTUKAR = {
  ...TANPA_BUKU,
  id: 11,
  nama: "Pelimpah",
  nama_bang: "Pp.Abr.01",
  atribut: { X: -7.23459798845, Y: -7.23459798845, T_Jatuh: 2, L_plmph: 1, tjnn_b_olk: 2, bhn_bngnan: "Pasangan Batu" },
};

describe("keteranganDesa", () => {
  it("memakai desa dan kecamatan bila tercatat", () => {
    expect(keteranganDesa(SALURAN_SIRANDU)).toEqual({
      teks: "Watukumpul, Kec. Parakan",
      ada: true,
      peringatan: false,
    });
  });

  it("menyebut desanya yang kosong, bukan letak atau koordinat", () => {
    expect(keteranganDesa(SADAP_GIS)).toMatchObject({ teks: "desa belum ada", ada: false });
    expect(keteranganDesa(TANPA_BUKU)).toMatchObject({ teks: "desa belum ada", ada: false });
  });

  it("hanya memperingatkan bangunan buku; berkas GIS memang tidak membawa desa", () => {
    expect(keteranganDesa(SADAP_GIS).peringatan).toBe(false);
    expect(keteranganDesa(TANPA_BUKU).peringatan).toBe(true);
  });
});

describe("baris Desa dan Koordinat di rincian", () => {
  it("menaruh desa sebelum koordinat", () => {
    const label = rincianAset(SADAP_GIS, "sadap").map((x) => x.label);
    expect(label.indexOf("Desa")).toBeGreaterThan(-1);
    expect(label.indexOf("Desa")).toBe(label.indexOf("Koordinat") - 1);
  });

  it("menulis desa belum ada tanpa tanda kuning pada bangunan GIS", () => {
    const desa = rincianAset(SADAP_GIS, "sadap").find((x) => x.label === "Desa");
    expect(desa?.nilai).toBe("belum ada");
    expect(desa?.kosong).toBeFalsy();
  });

  it("menulis koordinat belum ada pada bangunan buku yang desanya tercatat", () => {
    const r = rincianAset({ ...SALURAN_SIRANDU, nama_bang: null, atribut: null }, "sadap");
    expect(r.find((x) => x.label === "Desa")?.nilai).toBe("Watukumpul, Kec. Parakan");
    const k = r.find((x) => x.label === "Koordinat");
    expect(k?.nilai).toBe("belum ada");
    expect(k?.kosong).toBeFalsy();
  });

  it("menandai koordinat kosong pada bangunan GIS, yang semestinya bertitik", () => {
    const k = rincianAset({ ...SADAP_GIS, atribut: { jml_pintu: 1 } }, "sadap").find(
      (x) => x.label === "Koordinat",
    );
    expect(k).toMatchObject({ nilai: "belum ada", kosong: true });
  });

  it("tidak memberi baris koordinat pada saluran", () => {
    expect(rincianAset(SALURAN_SIRANDU, "saluran").map((x) => x.label)).not.toContain("Koordinat");
  });
});

describe("identitas dari berkas GIS terbaru", () => {
  it("menampilkan Nama Bang sebagai kode bangunan, tepat setelah jenis", () => {
    const r = rincianAset(SADAP_GIS, "sadap");
    expect(r[0]).toMatchObject({ label: "Jenis" });
    expect(r[1]).toMatchObject({ label: "Kode bangunan", nilai: "Sd.Abk.01" });
  });

  it("menyebut bendung lewat namanya", () => {
    const r = rincianAset({ ...TANPA_BUKU, nama: "Bendung Tetap", nama_bang: "BD AJI BANGKONG" }, "bendung");
    expect(r[1]).toMatchObject({ label: "Nama bendung", nilai: "BD AJI BANGKONG" });
  });

  it("menampilkan ukuran dan bahan dengan satuannya, tanpa nol di ujung", () => {
    const r = rincianAset(SADAP_GIS, "sadap");
    const nilai = (label: string) => r.find((x) => x.label === label)?.nilai;
    expect(nilai("Jumlah pintu")).toBe("1 buah");
    expect(nilai("Lebar pintu")).toBe("1 m");
    expect(nilai("Bahan pintu")).toBe("Besi");

    const bendung = rincianAset(
      { ...TANPA_BUKU, nama: "Bendung", nama_bang: "BD AJI BANGKONG", atribut: { T_Bend: 0.7, L_mercu: 10.3 } },
      "bendung",
    );
    expect(bendung.find((x) => x.label === "Tinggi bendung")?.nilai).toBe("0,7 m");
    expect(bendung.find((x) => x.label === "Lebar mercu")?.nilai).toBe("10,3 m");
  });

  it("menyebut kolom asal di berkas GIS, supaya angkanya bisa dicocokkan", () => {
    const r = rincianAset(SADAP_GIS, "sadap");
    expect(r.find((x) => x.label === "Lebar pintu")?.judul).toBe('Kolom "L_pintu" di berkas GIS');
  });

  it("melewati kolom yang di berkasnya berisi tanda pisah", () => {
    const r = rincianAset({ ...SADAP_GIS, atribut: { ...SADAP_GIS.atribut, bhn_pintu: "-" } }, "sadap");
    expect(r.find((x) => x.label === "Bahan pintu")).toBeUndefined();
  });

  it("memberi tautan peta untuk koordinat yang wajar", () => {
    const k = rincianAset(SADAP_GIS, "sadap").find((x) => x.label === "Koordinat");
    expect(k?.nilai).toBe("-7.201968, 110.018812");
    expect(k?.tautan).toContain("query=-7.20196843593,110.018812498");
    expect(k?.kosong).toBeFalsy();
  });

  it("menandai koordinat yang jatuh di luar kabupaten, tanpa tautan yang menyesatkan", () => {
    expect(koordinatAset(PELIMPAH_TERTUKAR)?.wajar).toBe(false);
    const k = rincianAset(PELIMPAH_TERTUKAR, "saluran_pelimpah").find((x) => x.label === "Koordinat");
    expect(k?.kosong).toBe(true);
    expect(k?.tautan).toBeUndefined();
  });

  it("tidak menganggap nomor aset kosong sebagai kekurangan bila bangunannya ber-Nama Bang", () => {
    // Sistem sengaja tidak membuatkan nomor untuk bangunan yang hanya ada di
    // berkas GIS. Bangunan buku tanpa nomor tetap ditandai seperti dulu.
    const gis = rincianAset(SADAP_GIS, "sadap").find((x) => x.label === "Nomor aset");
    expect(gis).toMatchObject({ nilai: "belum ada", kosong: false });
    const buku = rincianAset({ ...SADAP_GIS, nama_bang: null, atribut: null }, "sadap").find(
      (x) => x.label === "Nomor aset",
    );
    expect(buku?.kosong).toBe(true);
  });

  it("tidak menanyakan nomenklatur pada bangunan yang hanya ada di berkas GIS", () => {
    expect(rincianAset(SADAP_GIS, "sadap").find((x) => x.label === "Nomenklatur")).toBeUndefined();
    const keduanya = rincianAset({ ...SADAP_GIS, nomenklatur: "SdpBg.S.003" }, "sadap");
    expect(keduanya.find((x) => x.label === "Nomenklatur")?.nilai).toBe("SdpBg.S.003");
  });

  it("mendahulukan Nama Bang di sebutan dan lencana daftar", () => {
    expect(pengenalAset({ ...SADAP_GIS, nomenklatur: "SdpBg.S.003" })).toBe("Sd.Abk.01");
    expect(sebutanAset(SADAP_GIS)).toBe("Sd.Abk.01 · Sadap");
    expect(pengenalAset({ nomenklatur: "SAL.04022", nama_bang: null })).toBe("SAL.04022");
  });
});

describe("ukuranRingkas", () => {
  it("meringkas ukuran yang paling membedakan untuk daftar bangunan", () => {
    expect(ukuranRingkas(SADAP_GIS, "sadap")).toBe("1 pintu · 1 × 1 m");
    expect(ukuranRingkas({ atribut: { Lebr_grng: 0.8, T_grng: 1, P_grng: 3 } }, "gorong_gorong")).toBe(
      "0,8 × 1 × 3 m",
    );
    expect(ukuranRingkas({ atribut: { T_Bend: 0.7, L_mercu: 10.3 } }, "bendung")).toBe(
      "tinggi 0,7 m · mercu 10,3 m",
    );
  });

  it("menandai sisi yang tidak terdata, bukan membuangnya", () => {
    expect(ukuranRingkas({ atribut: { L_tlng: 0.4, T_tlng: null, P_tlng: 4.5 } }, "talang")).toBe(
      "0,4 × ? × 4,5 m",
    );
  });

  it("diam untuk saluran dan untuk aset tanpa data GIS", () => {
    expect(ukuranRingkas({ atribut: { panjang: 1329.2 } }, "saluran")).toBeNull();
    expect(ukuranRingkas({ atribut: null }, "sadap")).toBeNull();
  });
});

describe("penandaKembar pada Nama Bang", () => {
  it("menandai Nama Bang kembar, tetapi tidak menyebutnya tak terbedakan bila titiknya berbeda", () => {
    const dua = [
      { ...TANPA_BUKU, id: 20, nama: "Gorong-gorong", nama_bang: "Gr.Abr.01", atribut: { X: 110.081622032, Y: -7.23450402731 } },
      { ...TANPA_BUKU, id: 21, nama: "Gorong-gorong", nama_bang: "Gr.Abr.01", atribut: { X: 110.081851026, Y: -7.23406003791 } },
    ];
    const tanda = penandaKembar(dua);
    expect(tanda.get(20)).toMatchObject({ urutan: 1, total: 2, takTerbedakan: false });
    expect(tanda.get(21)).toMatchObject({ urutan: 2, total: 2, takTerbedakan: false });
  });
});
