import { describe, expect, it, vi } from "vitest";
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { normalizeResponse, providerHttpError, validateParams } from "../../supabase/functions/_shared/apk-premium-core";
import { APK_FEATURES } from "../../supabase/functions/_shared/apk-premium-catalog";
import { probeYoutubeMedia, youtubeEngineFeature, youtubeEngineParams, YOUTUBE_ENGINES } from "../components/apkpremium/youtubeEngines";

describe("APK Premium recovery: real provider response shapes", () => {
  it("recognizes an extensionless MP4 download as video, but never its thumbnail or source URL", () => {
    const n = normalizeResponse({ status: true, title: "Me at the zoo", result: { url: "https://www.youtube.com/watch?v=jNQXAC9IVRw", downloadUrl: "https://cdn.example/download?id=123", thumbnail: "https://cdn.example/thumb.jpg", quality: "240p" } }, "video");
    expect(n.media).toEqual([
      { url: "https://cdn.example/download?id=123", kind: "video", label: "240p" },
      { url: "https://cdn.example/thumb.jpg", kind: "image", label: "240p" },
    ]);
    expect(n.quality).toBe("240p");
  });
  it("recognizes extensionless audio returned by YouTube Play", () => {
    const n = normalizeResponse({ status: true, result: { download: "https://cdn.example/download?id=1" } }, "audio");
    expect(n.media[0]?.kind).toBe("audio");
  });
  it("keeps MP4 v2 download arrays playable rather than stripping them as search results", () => {
    const n = normalizeResponse({ status: true, result: [{ quality: "360p", type: "mp4", url: "https://cdn.example/download?id=123" }] }, "video");
    expect(n.ok).toBe(true);
    expect(n.media[0]).toMatchObject({ kind: "video", url: "https://cdn.example/download?id=123" });
  });
  it("accepts direct media URLs but rejects plain conversion messages", () => {
    expect(normalizeResponse("https://cdn.example/download?id=1", "audio").media[0]?.kind).toBe("audio");
    expect(normalizeResponse("Sedang diproses", "audio").ok).toBe(false);
  });
  it("never marks a conversion with only a message and thumbnail as successful", () => {
    expect(normalizeResponse({ status: true, message: "OK", thumbnail: "https://cdn.example/thumb.jpg" }, "video").ok).toBe(false);
  });
  it.each(["tools.cekaxis", "tools.cekkartutri"])("normalizes %s numbers to the provider's 62 format and rejects invalid input", (id) => {
    const f = APK_FEATURES.find((x) => x.id === id);
    if (!f) throw new Error("Missing SIM endpoint");
    expect(validateParams(f, { nomor: "0812 0000 0000" })).toEqual({ ok: true, values: { nomor: "6281200000000" } });
    expect(validateParams(f, { nomor: "+6281200000000" })).toEqual({ ok: true, values: { nomor: "6281200000000" } });
    expect(validateParams(f, { nomor: "abc" }).ok).toBe(false);
  });
  it("does not claim a requested quality that the provider never confirmed", () => {
    expect(normalizeResponse({ status: true, downloadUrl: "https://cdn.example/file" }, "video").quality).toBeUndefined();
  });
  it("prefers the real message over boolean error flags", () => {
    expect(normalizeResponse({ status: false, error: true, message: "Kredit provider habis" })).toMatchObject({ ok: false, error: "Kredit provider habis" });
  });
  it("rejects numeric API errors and HTML shields instead of displaying success", () => {
    expect(normalizeResponse({ statusCode: 404, message: "Not found" }).ok).toBe(false);
    expect(normalizeResponse("<!DOCTYPE html><html>403 Forbidden</html>").ok).toBe(false);
  });
  it("identifies upstream 402 wrapped in the XL endpoint's HTTP 400 without blaming user balance", () => {
    expect(providerHttpError(400, "Request failed with status code 402").code).toBe("UPSTREAM_PAYMENT_REQUIRED");
    expect(providerHttpError(404).code).toBe("ENDPOINT_NOT_FOUND");
    expect(providerHttpError(500, "Gagal mengunduh audio YouTube").code).toBe("PROVIDER_ERROR");
  });
});

describe("YouTube engine routing", () => {
  it("does not report success until media metadata is available in this browser", async () => {
    const media = document.createElement("audio");
    vi.spyOn(media, "load").mockImplementation(() => {});
    const result = probeYoutubeMedia("https://cdn.example/test.mp3", "audio", undefined, () => media);
    media.dispatchEvent(new Event("loadedmetadata"));
    await expect(result).resolves.toBe(true);
    expect(media.getAttribute("src")).toBeNull();
  });
  it("rejects inaccessible media instead of saving a successful conversion", async () => {
    const media = document.createElement("video");
    vi.spyOn(media, "load").mockImplementation(() => {});
    const result = probeYoutubeMedia("https://cdn.example/expired.mp4", "video", undefined, () => media);
    media.dispatchEvent(new Event("error"));
    await expect(result).resolves.toBe(false);
  });
  it("cancels the media check when the user changes engine or leaves the page", async () => {
    const media = document.createElement("video");
    vi.spyOn(media, "load").mockImplementation(() => {});
    const ctl = new AbortController();
    const result = probeYoutubeMedia("https://cdn.example/video", "video", ctl.signal, () => media);
    ctl.abort();
    await expect(result).resolves.toBe(false);
  });
  it("defaults MP3 to the documented Play engine and maps the chosen video URL to q", () => {
    expect(YOUTUBE_ENGINES.mp3[0]?.id).toBe("downloader.play");
    expect(youtubeEngineParams("downloader.play", { url: "https://youtu.be/jNQXAC9IVRw" })).toEqual({ q: "https://youtu.be/jNQXAC9IVRw" });
    expect(youtubeEngineParams("downloader.play", { q: "lagu" })).toEqual({ q: "lagu" });
  });
  it("keeps MP3/MP4 existing URL inputs and manual engine alternatives", () => {
    expect(youtubeEngineParams("downloader.ytmp4", { url: "https://youtu.be/jNQXAC9IVRw", quality: "360" })).toEqual({ url: "https://youtu.be/jNQXAC9IVRw", quality: "360" });
    const play = APK_FEATURES.find((f) => f.id === "downloader.play");
    if (!play) throw new Error("Missing Play endpoint");
    const feature = youtubeEngineFeature({ ...play, available: true, reason: null });
    expect(feature.params[0]).toMatchObject({ key: "url", type: "url", required: true });
  });
});

describe("Current documentation transport and maintenance", () => {
  it("uses the documented method for every currently documented feature", () => {
    const docs = JSON.parse(readFileSync("scripts/apk-premium/jerexd-docs.json", "utf8"));
    const byPath = new Map<string, { post?: boolean }>(docs.items.map((i: { path: string; post?: boolean }) => [i.path.split("?")[0], i]));
    const mismatches = APK_FEATURES.filter((f) => byPath.has(f.path) && f.method !== (byPath.get(f.path)?.post ? "POST" : "GET")).map((f) => f.id);
    expect(mismatches).toEqual([]);
  });
  it("updates maintenance for source-derived entries and retains removed feature IDs", () => {
    const dir = mkdtempSync(join(tmpdir(), "apk-catalog-"));
    try {
      mkdirSync(join(dir, "scripts/apk-premium"), { recursive: true });
      mkdirSync(join(dir, "supabase/functions/_shared"), { recursive: true });
      const script = join(dir, "scripts/apk-premium/merge-docs.mjs");
      const catalog = join(dir, "supabase/functions/_shared/apk-premium-catalog.ts");
      writeFileSync(script, readFileSync("scripts/apk-premium/merge-docs.mjs"));
      writeFileSync(catalog, readFileSync("supabase/functions/_shared/apk-premium-catalog.ts"));
      const docs = { source: "https://api.jerexd.my.id/endpoint", items: [{ path: "/api/ai/aichat?prompt=&model=", post: true, maintenance: true }] };
      const run = () => { writeFileSync(join(dir, "scripts/apk-premium/jerexd-docs.json"), JSON.stringify(docs)); execFileSync(process.execPath, [script]); return JSON.parse(readFileSync(catalog, "utf8").match(/export const APK_FEATURES[^=]*= (.*);\n/)?.[1] ?? "[]") as typeof APK_FEATURES; };
      expect(run().find((f) => f.id === "ai.aichat")?.unsupported).toBe("Sedang maintenance di provider");
      docs.items[0].maintenance = false;
      const next = run();
      expect(next.find((f) => f.id === "ai.aichat")?.unsupported).toBeUndefined();
      expect(next.find((f) => f.id === "search.dafont")?.unsupported).toBe("Endpoint tidak lagi tercantum dalam dokumentasi provider");
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});