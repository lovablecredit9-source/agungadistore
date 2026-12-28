import { describe, it, expect, vi } from "vitest";
import {
  memberStateFromResult, checkMember, checkMemberFollowMigration, evaluateAccess, isCacheFresh, isOwnerUser,
  readForceJoinConfig, isConfigComplete, welcomeText, incompleteText, welcomeKeyboard, type MemberCheck,
} from "../../supabase/functions/_shared/force-join";

const J: MemberCheck = { state: "joined", status: "member" };
const N: MemberCheck = { state: "not_joined", status: "left" };
const E: MemberCheck = { state: "error", error: "Timeout" };

const fetchReturning = (body: unknown, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe("Force Join — status keanggotaan", () => {
  it("member, administrator dan creator dianggap sudah bergabung", () => {
    for (const status of ["member", "administrator", "creator"]) expect(memberStateFromResult({ status })).toBe("joined");
  });
  it("left dan kicked dianggap belum bergabung", () => {
    expect(memberStateFromResult({ status: "left" })).toBe("not_joined");
    expect(memberStateFromResult({ status: "kicked" })).toBe("not_joined");
  });
});

describe("Force Join — akses", () => {
  it("harus bergabung dengan Channel DAN Grup", () => {
    expect(evaluateAccess(J, J)).toBe("granted");
    expect(evaluateAccess(J, N)).toBe("incomplete"); // hanya channel
    expect(evaluateAccess(N, J)).toBe("incomplete"); // hanya grup
    expect(evaluateAccess(N, N)).toBe("incomplete");
  });
  it("pemeriksaan gagal tidak pernah memberi akses", () => {
    expect(evaluateAccess(E, J)).toBe("error");
    expect(evaluateAccess(J, E)).toBe("error");
  });
  it("pesan belum lengkap menyebut bagian yang belum terpenuhi", () => {
    const t = incompleteText(J, N);
    expect(t).toContain("Channel : ✅ Verified");
    expect(t).toContain("Group : ❌ Belum Bergabung");
  });
});

describe("Force Join — getChatMember", () => {
  it("memakai status nyata dari Telegram", async () => {
    const f = fetchReturning({ ok: true, result: { status: "creator" } });
    expect(await checkMember("T", "-100", "42", f)).toMatchObject({ state: "joined", status: "creator" });
    const left = fetchReturning({ ok: true, result: { status: "left" } });
    expect((await checkMember("T", "-100", "42", left)).state).toBe("not_joined");
  });
  it("error API (mis. bot bukan admin) = error, bukan lolos", async () => {
    const f = fetchReturning({ ok: false, description: "Bad Request: chat not found" }, 400);
    expect((await checkMember("T", "-100", "42", f)).state).toBe("error");
  });
  it("timeout = error", async () => {
    const hang = vi.fn((_u: string, init: RequestInit) => new Promise((_r, rej) => {
      init.signal?.addEventListener("abort", () => rej(Object.assign(new Error("aborted"), { name: "AbortError" })));
    })) as unknown as typeof fetch;
    const r = await checkMember("T", "-100", "42", hang, 20);
    expect(r.state).toBe("error");
    expect(r.error).toMatch(/Timeout/);
  });
});

describe("Force Join — cache verifikasi", () => {
  const now = Date.parse("2026-12-28T16:00:00Z");
  it("hasil lolos dipakai ulang hanya sebentar, lalu dicek ulang", () => {
    const row = { fj_channel_status: "joined", fj_group_status: "joined", fj_checked_at: new Date(now - 30_000).toISOString() };
    expect(isCacheFresh(row, now)).toBe(true);
    expect(isCacheFresh({ ...row, fj_checked_at: new Date(now - 61_000).toISOString() }, now)).toBe(false);
  });
  it("hasil belum lengkap tidak pernah dipakai ulang", () => {
    expect(isCacheFresh({ fj_channel_status: "joined", fj_group_status: "not_joined", fj_checked_at: new Date(now).toISOString() }, now)).toBe(false);
  });
});

describe("Force Join — owner dan konfigurasi", () => {
  it("owner dikenali dari Telegram User ID, bukan username", () => {
    expect(isOwnerUser("7624064971", 7624064971)).toBe(true);
    expect(isOwnerUser("7624064971", "Agungadi80")).toBe(false);
    expect(isOwnerUser("", "123")).toBe(false);
  });
  it("konfigurasi wajib punya ID dan link t.me untuk keduanya", () => {
    const full = readForceJoinConfig({ force_join_enabled: true, force_join_channel_id: "-1", force_join_channel_url: "https://t.me/agungadistore", force_join_group_id: "-2", force_join_group_url: "https://t.me/+H47AOixBVBY1MGY1" });
    expect(isConfigComplete(full)).toBe(true);
    expect(isConfigComplete({ ...full, groupId: "" })).toBe(false);
    const kb = welcomeKeyboard(full).inline_keyboard.flat();
    expect(kb.map((b: any) => b.url || b.callback_data)).toEqual(["https://t.me/agungadistore", "https://t.me/+H47AOixBVBY1MGY1", "fj_verify"]);
  });
  it("nama pengguna di sambutan di-escape", () => {
    expect(welcomeText("<b>x</b>")).toContain("&lt;b&gt;x&lt;/b&gt;");
  });
});

describe("Force Join — grup di-upgrade jadi supergrup", () => {
  const migrated = { ok: false, description: "Bad Request: group chat was upgraded to a supergroup chat", parameters: { migrate_to_chat_id: -1005893517827 } };
  it("mengikuti ID baru dan memberi ID itu untuk disimpan", async () => {
    const f = vi.fn(async (_u: string, init: RequestInit) => {
      const id = JSON.parse(String(init.body)).chat_id;
      const body = String(id) === "-5513019682" ? migrated : { ok: true, result: { status: "member" } };
      return { status: 200, json: async () => body } as Response;
    }) as unknown as typeof fetch;
    const r = await checkMemberFollowMigration("T", "-5513019682", "42", f);
    expect(r).toMatchObject({ state: "joined", newChatId: "-1005893517827" });
  });
  it("pengguna yang belum gabung tetap terkunci setelah pindah ID", async () => {
    const f = vi.fn(async (_u: string, init: RequestInit) => {
      const id = JSON.parse(String(init.body)).chat_id;
      const body = String(id) === "-5513019682" ? migrated : { ok: true, result: { status: "left" } };
      return { status: 200, json: async () => body } as Response;
    }) as unknown as typeof fetch;
    const r = await checkMemberFollowMigration("T", "-5513019682", "42", f);
    expect(r.state).toBe("not_joined");
  });
  it("tanpa migrasi tidak mengubah apa pun", async () => {
    const f = fetchReturning({ ok: true, result: { status: "member" } });
    const r = await checkMemberFollowMigration("T", "-100", "42", f);
    expect(r.newChatId).toBeUndefined();
  });
});
