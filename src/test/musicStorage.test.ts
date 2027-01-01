import { describe, it, expect } from "vitest";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { formatRupiah, formatMb, pickBadges, capacities, durationsFor, pricePerGb, pricePer30Days, storageSummary, toStoragePkg, type StoragePkg } from "@/components/music/musicStorageLogic";

const pkg = (id: string, storage_mb: number, price: number, duration_days = 30, extra: Partial<StoragePkg> = {}): StoragePkg => ({ id, name: id, storage_mb, price, duration_days, ...extra });
/** Harga awal dari pemilik toko. */
const OWNER: StoragePkg[] = [
  pkg("10-30", 10240, 10000, 30), pkg("10-60", 10240, 19000, 60), pkg("10-90", 10240, 27000, 90), pkg("10-180", 10240, 52000, 180), pkg("10-365", 10240, 99000, 365),
  pkg("100-30", 102400, 100000, 30), pkg("100-60", 102400, 190000, 60), pkg("100-90", 102400, 270000, 90), pkg("100-180", 102400, 520000, 180), pkg("100-365", 102400, 990000, 365),
];

describe("music storage helpers", () => {
  it("format rupiah tanpa spasi", () => {
    expect(formatRupiah(10000)).toBe("Rp10.000");
    expect(formatRupiah(100000)).toBe("Rp100.000");
  });
  it("format kapasitas", () => {
    expect(formatMb(10240)).toBe("10 GB");
    expect(formatMb(512)).toBe("512 MB");
  });
  it("badge hanya bila >1 paket", () => {
    expect(pickBadges([pkg("a", 1024, 1)]).recommendedId).toBeNull();
    const b = pickBadges([pkg("a", 1024, 10000), pkg("b", 5120, 30000), pkg("c", 10240, 80000)]);
    expect(b.recommendedId).toBe("b");
    expect(b.bestValueId).toBe("b");
  });
  it("badge dari admin mengalahkan hitungan otomatis", () => {
    const list = OWNER.map((p) => ({ ...p, is_recommended: p.id === "10-90", is_best_value: p.id === "100-365" }));
    expect(pickBadges(list)).toEqual({ recommendedId: "10-90", bestValueId: "100-365" });
  });
  it("paket lama tanpa durasi dianggap 30 hari", () => {
    expect(toStoragePkg({ id: "x", name: "Pro", storage_mb: 10240, price: 10000 }).duration_days).toBe(30);
    expect(toStoragePkg({ id: "x", name: "Pro", storage_mb: 10240, price: 19000, duration_days: 60 }).duration_days).toBe(60);
  });
});

describe("pilihan kapasitas dan durasi", () => {
  it("dua kapasitas, masing-masing 30/60/90/180/365 hari dengan harga pemilik", () => {
    expect(capacities(OWNER)).toEqual([10240, 102400]);
    expect(durationsFor(OWNER, 10240).map((p) => [p.duration_days, p.price])).toEqual([[30, 10000], [60, 19000], [90, 27000], [180, 52000], [365, 99000]]);
    expect(durationsFor(OWNER, 102400).map((p) => [p.duration_days, p.price])).toEqual([[30, 100000], [60, 190000], [90, 270000], [180, 520000], [365, 990000]]);
  });
  it("harga per GB dan per 30 hari", () => {
    expect(pricePerGb(pkg("a", 10240, 27000, 90))).toBe(2700);
    expect(pricePer30Days(pkg("a", 10240, 27000, 90))).toBe(9000);
    expect(pricePer30Days(pkg("a", 10240, 99000, 365))).toBe(8137);
  });
});

describe("kapasitas aktif akun", () => {
  const now = Date.parse("2027-01-01T06:00:00Z");
  const rows = [
    { id: "a", storage_mb: 10240, expires_at: "2027-03-02T06:00:00Z" },
    { id: "b", storage_mb: 102400, expires_at: "2027-01-31T06:00:00Z" },
    { id: "c", storage_mb: 5120, expires_at: "2026-12-31T06:00:00Z" },
    { id: "d", storage_mb: 1024, expires_at: null },
  ];
  it("yang kedaluwarsa tidak dihitung, yang aktif dijumlahkan, masa aktif terdekat ditunjukkan", () => {
    const s = storageSummary(rows, now);
    expect(s.activeMb).toBe(10240 + 102400 + 1024);
    expect(s.expired.map((r) => r.id)).toEqual(["c"]);
    expect(s.nearestExpiry).toBe("2027-01-31T06:00:00Z");
  });
});

describe("durasi storage berasal dari paket di server", () => {
  it("fungsi database tidak lagi memakai 30 hari tetap", async () => {
    const sql = await readFile(resolve(process.cwd(), "drizzle/migrations/0055_music_storage_durations.sql"), "utf8");
    expect(sql).toContain("make_interval(days => dur)");
    expect(sql).not.toMatch(/now\(\)\s*\+\s*interval '30 days'/);
    expect(sql).toContain("'duration_days', greatest(1, coalesce(pkg.duration_days, 30))");
  });
  it("layar pembelian tidak menulis 30 hari tetap dan tidak punya kotak PIN sendiri", async () => {
    const src = await readFile(resolve(process.cwd(), "src/components/music/MusicStoragePurchase.tsx"), "utf8");
    expect(src).not.toMatch(/v="30 hari"|berlaku 30 hari/i);
    expect(src).not.toMatch(/type="password"/);
    expect(src).toContain("payWithPin");
  });
});
