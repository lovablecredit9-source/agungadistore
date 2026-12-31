import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, render, screen } from "@testing-library/react";

const EVENT = { id: "new-year-2027", title: "Diskon Tahun Baru 2027", percent: 99, starts_at: "2026-12-31T17:00:00Z", ends_at: "2027-01-01T17:00:00Z", enabled: true, max_cut: 100000 };
const DAY2 = { id: "new-year-2027-d2", title: "Hari 2", percent: 50, starts_at: "2027-01-01T17:00:00Z", ends_at: "2027-01-02T17:00:00Z", enabled: true, max_cut: 100000 };
const DAY3 = { id: "new-year-2027-d3", title: "Hari 3", percent: 20, starts_at: "2027-01-02T17:00:00Z", ends_at: "2027-01-03T17:00:00Z", enabled: true, max_cut: 100000 };

vi.mock("@/integrations/supabase/client", () => {
  const chain: any = {};
  for (const m of ["select", "eq", "order", "limit"]) chain[m] = () => chain;
  chain.maybeSingle = () => Promise.resolve({ data: EVENT, error: null });
  chain.then = (ok: (v: unknown) => unknown) => Promise.resolve({ data: [EVENT, DAY2, DAY3], error: null }).then(ok);
  return { supabase: { from: () => chain, rpc: () => Promise.resolve({ data: null, error: null }) } };
});

import NewYearCountdown from "@/components/home/NewYearCountdown";
import EventDiscountStrip from "@/components/EventDiscountStrip";
import { countdownParts, eventPhase, eventPrice, pickEvent } from "@/lib/discountEvent";
import { MemoryRouter } from "react-router-dom";
import { claimStatus, type NewYearState } from "@/lib/newYearEvent";
import { filterHelpSections, HELP_SECTIONS } from "@/components/help/helpSections";

describe("Event Tahun Baru — logika tampilan", () => {
  it("fase berganti tepat 00:00 WIB 1 Januari 2027 dan 00:00 WIB 2 Januari 2027", () => {
    const t = (iso: string) => Date.parse(iso);
    expect(eventPhase(EVENT, t("2026-12-31T23:59:59+07:00"))).toBe("upcoming");
    expect(eventPhase(EVENT, t("2027-01-01T00:00:00+07:00"))).toBe("active");
    expect(eventPhase(EVENT, t("2027-01-02T00:00:00+07:00"))).toBe("ended");
    expect(eventPhase({ ...EVENT, enabled: false }, t("2027-01-01T12:00:00+07:00"))).toBe("off");
  });
  it("hitung mundur dan harga 50%", () => {
    expect(countdownParts(Date.parse("2027-01-01T00:00:00+07:00"), Date.parse("2026-12-30T22:58:57+07:00"))).toMatchObject({ days: 1, hours: 1, minutes: 1, seconds: 3 });
    expect(eventPrice(25000, 50)).toBe(12500);
  });
  it("jadwal tiga hari WIB: 99% (1 Jan), 50% (2 Jan), 20% (3 Jan), lalu selesai", () => {
    const at = (s: string) => pickEvent([EVENT, DAY2, DAY3], Date.parse(s));
    const pct = (s: string) => { const e = at(s); return e && eventPhase(e, Date.parse(s)) === "active" ? e.percent : 0; };
    expect(pct("2026-12-31T23:59:59+07:00")).toBe(0);
    expect(at("2026-12-31T23:59:59+07:00")?.id).toBe("new-year-2027");
    expect(pct("2027-01-01T00:00:00+07:00")).toBe(99);
    expect(pct("2027-01-01T23:59:59+07:00")).toBe(99);
    expect(pct("2027-01-02T00:00:00+07:00")).toBe(50);
    expect(pct("2027-01-03T00:00:00+07:00")).toBe(20);
    expect(pct("2027-01-03T23:59:59+07:00")).toBe(20);
    expect(pct("2027-01-04T00:00:00+07:00")).toBe(0);
  });
  it("harga 99% tidak pernah negatif dan mengikuti batas potongan admin", () => {
    expect(eventPrice(20000, 99)).toBe(200);
    expect(eventPrice(1, 99)).toBe(1);
    expect(eventPrice(499900, 99, 100000)).toBe(399900);
    expect(eventPrice(499900, 150)).toBe(4999);
  });
  it("tombol klaim hadiah: hanya 1 Januari, sekali per akun, kuota 10 penerima", () => {
    const cfg = { enabled: true, date: "2027-01-01", voucher_amount: 2000, voucher_min_purchase: 0, voucher_valid_days: 7, storage_mb: 20480, storage_days: 30, free_plus_slots: 10, free_plus_days: 30 };
    const base: NewYearState = { config: cfg, today: "2027-01-01", claim_open: true, free_taken: 0, winners: [], claims: [] };
    expect(claimStatus("storage", base, true).canClaim).toBe(true);
    expect(claimStatus("storage", base, false).canClaim).toBe(false);
    expect(claimStatus("storage", { ...base, today: "2026-12-31", claim_open: false }, true).label).toMatch(/1 Januari 2027/);
    expect(claimStatus("storage", { ...base, today: "2027-01-02", claim_open: false }, true).label).toMatch(/berakhir/);
    expect(claimStatus("free_plus", { ...base, free_taken: 10 }, true)).toMatchObject({ canClaim: false, label: "Kuota penerima sudah habis" });
    expect(claimStatus("free_plus", { ...base, free_taken: 9 }, true).canClaim).toBe(true);
    expect(claimStatus("voucher", { ...base, claims: [{ kind: "voucher", summary: "x", at: "", items: { voucher: "NY27-AB" } }] }, true)).toMatchObject({ claimed: true, canClaim: false });
  });
});

describe("Pusat Bantuan", () => {
  it("memuat panduan baru dan pencarian bekerja", () => {
    expect(HELP_SECTIONS.length).toBeGreaterThanOrEqual(20);
    expect(filterHelpSections(HELP_SECTIONS, "tahun baru").some((s) => s.title.includes("Tahun Baru"))).toBe(true);
    expect(filterHelpSections(HELP_SECTIONS, "force join").length).toBeGreaterThan(0);
    expect(filterHelpSections(HELP_SECTIONS, "zzzz-tidak-ada")).toHaveLength(0);
    expect(filterHelpSections(HELP_SECTIONS, "  ")).toHaveLength(HELP_SECTIONS.length);
  });
});

describe("Kartu Beranda saat pergantian tahun", () => {
  beforeEach(() => { vi.useFakeTimers({ shouldAdvanceTime: false }); });
  afterEach(() => { vi.useRealTimers(); });

  it("menghitung mundur lalu otomatis menjadi DISKON 99% AKTIF pukul 00:00 WIB, lalu 50% esok harinya", async () => {
    vi.setSystemTime(new Date("2026-12-31T23:59:58+07:00"));
    render(<MemoryRouter><NewYearCountdown /><EventDiscountStrip /></MemoryRouter>);
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    expect(screen.getByText("Selamat Tahun Baru 2027", { exact: false })).toBeTruthy();
    expect(screen.getByTestId("ny-Detik").textContent).toBe("02");
    expect(screen.queryByText(/DISKON 99% TAHUN BARU AKTIF/)).toBeNull();

    await act(async () => { vi.setSystemTime(new Date("2027-01-01T00:00:00+07:00")); vi.advanceTimersByTime(1000); });
    expect(screen.getAllByText(/Diskon 99% Tahun Baru Aktif/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/DISKON 99% TAHUN BARU AKTIF/)).toBeTruthy();
    await act(async () => { vi.setSystemTime(new Date("2027-01-02T00:00:00+07:00")); vi.advanceTimersByTime(1000); });
    expect(screen.getByText(/DISKON 50% TAHUN BARU AKTIF/)).toBeTruthy();
  });

  it("tidak tampil lagi setelah event selesai", async () => {
    vi.setSystemTime(new Date("2027-01-04T00:00:01+07:00"));
    const { container } = render(<MemoryRouter><NewYearCountdown /></MemoryRouter>);
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    expect(container.querySelector("section")).toBeNull();
  });
});
