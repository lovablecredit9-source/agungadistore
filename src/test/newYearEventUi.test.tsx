import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, render, screen } from "@testing-library/react";

const EVENT = { id: "new-year-2027", title: "Diskon Tahun Baru 2027", percent: 50, starts_at: "2026-12-31T17:00:00Z", ends_at: "2027-01-01T17:00:00Z", enabled: true };

vi.mock("@/integrations/supabase/client", () => {
  const chain: any = {};
  for (const m of ["select", "eq", "order", "limit"]) chain[m] = () => chain;
  chain.maybeSingle = () => Promise.resolve({ data: EVENT, error: null });
  return { supabase: { from: () => chain, rpc: () => Promise.resolve({ data: null, error: null }) } };
});

import NewYearCountdown from "@/components/home/NewYearCountdown";
import EventDiscountStrip from "@/components/EventDiscountStrip";
import { countdownParts, eventPhase, eventPrice } from "@/lib/discountEvent";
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

  it("menghitung mundur lalu otomatis menjadi DISKON 50% AKTIF pukul 00:00 WIB", async () => {
    vi.setSystemTime(new Date("2026-12-31T23:59:58+07:00"));
    render(<><NewYearCountdown /><EventDiscountStrip /></>);
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    expect(screen.getByText("Selamat Tahun Baru 2027", { exact: false })).toBeTruthy();
    expect(screen.getByTestId("ny-Detik").textContent).toBe("02");
    expect(screen.queryByText(/DISKON 50% TAHUN BARU AKTIF/)).toBeNull();

    await act(async () => { vi.setSystemTime(new Date("2027-01-01T00:00:00+07:00")); vi.advanceTimersByTime(1000); });
    expect(screen.getAllByText(/Diskon 50% Tahun Baru Aktif/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/DISKON 50% TAHUN BARU AKTIF/)).toBeTruthy();
  });

  it("tidak tampil lagi setelah event selesai", async () => {
    vi.setSystemTime(new Date("2027-01-02T00:00:01+07:00"));
    const { container } = render(<NewYearCountdown />);
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    expect(container.querySelector("section")).toBeNull();
  });
});
