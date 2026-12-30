import { useEffect, useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { loadCaptchaConfig, type CaptchaConfig } from "@/lib/accountSecurity";

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id?: string) => void;
  remove: (id?: string) => void;
};
declare global { interface Window { turnstile?: TurnstileApi } }

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let scriptPromise: Promise<void> | null = null;
function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise<void>((resolve, reject) => {
      const s = document.createElement("script");
      s.src = SCRIPT_SRC; s.async = true; s.defer = true;
      s.onload = () => resolve();
      s.onerror = () => { scriptPromise = null; reject(new Error("turnstile_script")); };
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
}

/** Konfigurasi Turnstile dari server. enabled = false berarti kunci Cloudflare belum dipasang. */
export function useCaptchaConfig(): CaptchaConfig | null {
  const [cfg, setCfg] = useState<CaptchaConfig | null>(null);
  useEffect(() => { let alive = true; void loadCaptchaConfig().then((c) => { if (alive) setCfg(c); }); return () => { alive = false; }; }, []);
  return cfg;
}

type Props = { siteKey: string; onToken: (token: string | null) => void; /** Naikkan angka ini untuk meminta token baru (token hanya sah sekali). */ resetSignal?: number };

/** Widget resmi Cloudflare Turnstile (mode managed). Token diperiksa di server; layar ini tidak memutuskan apa pun. */
export default function TurnstileWidget({ siteKey, onToken, resetSignal = 0 }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const cb = useRef(onToken);
  cb.current = onToken;
  const [status, setStatus] = useState<"loading" | "ready" | "ok" | "error">("loading");

  useEffect(() => {
    let alive = true;
    loadScript().then(() => {
      if (!alive || !box.current || !window.turnstile) return;
      widgetId.current = window.turnstile.render(box.current, {
        sitekey: siteKey, theme: "auto", appearance: "always", language: "id",
        callback: (t: string) => { setStatus("ok"); cb.current(t); },
        "expired-callback": () => { setStatus("ready"); cb.current(null); },
        "error-callback": () => { setStatus("error"); cb.current(null); },
      });
      setStatus("ready");
    }).catch(() => { if (alive) setStatus("error"); });
    return () => { alive = false; if (widgetId.current && window.turnstile) { try { window.turnstile.remove(widgetId.current); } catch { /* sudah dilepas */ } } widgetId.current = null; };
  }, [siteKey]);

  useEffect(() => {
    if (!resetSignal || !widgetId.current || !window.turnstile) return;
    try { window.turnstile.reset(widgetId.current); } catch { /* abaikan */ }
    setStatus("ready"); cb.current(null);
  }, [resetSignal]);

  return (
    <section aria-label="Verifikasi Keamanan" className="rounded-2xl border border-border bg-secondary/40 p-3">
      <p className="flex items-center gap-1.5 text-xs font-bold text-foreground"><ShieldCheck className="h-4 w-4 text-primary" aria-hidden /> Verifikasi Keamanan</p>
      <p className="mt-0.5 text-[11px] text-muted-foreground">Pastikan kamu manusia untuk melanjutkan.</p>
      <div ref={box} className="mt-2 flex min-h-[65px] justify-center overflow-hidden" />
      <p className={`mt-1 text-center text-[11px] font-semibold ${status === "ok" ? "text-success" : status === "error" ? "text-destructive" : "text-muted-foreground"}`} role="status">
        {status === "ok" ? "Verifikasi berhasil ✓" : status === "error" ? "Verifikasi gagal dimuat. Periksa koneksi lalu muat ulang halaman." : status === "loading" ? "Memuat verifikasi..." : "Selesaikan verifikasi di atas."}
      </p>
    </section>
  );
}
