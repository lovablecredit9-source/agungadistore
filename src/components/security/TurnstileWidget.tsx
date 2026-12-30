import { useEffect, useRef, useState } from "react";
import { RefreshCw, ShieldCheck } from "lucide-react";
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
      s.onerror = () => { scriptPromise = null; s.remove(); reject(new Error("turnstile_script")); };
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

type Props = {
  siteKey: string;
  onToken: (token: string | null) => void;
  /** Naikkan angka ini untuk meminta token baru (token hanya sah sekali). */
  resetSignal?: number;
  /** Nama tindakan yang ikut dicatat Cloudflare (mis. "login", "google"). */
  action?: string;
};

/** Widget resmi Cloudflare Turnstile (mode managed). Token diperiksa di server; layar ini tidak memutuskan apa pun. */
export default function TurnstileWidget({ siteKey, onToken, resetSignal = 0, action }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const cb = useRef(onToken);
  cb.current = onToken;
  const [status, setStatus] = useState<"loading" | "ready" | "ok" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    loadScript().then(() => {
      if (!alive || !box.current || !window.turnstile) return;
      widgetId.current = window.turnstile.render(box.current, {
        sitekey: siteKey, theme: "auto", appearance: "always", language: "id", size: "flexible",
        ...(action ? { action } : {}),
        callback: (t: string) => { setStatus("ok"); cb.current(t); },
        "expired-callback": () => { setStatus("ready"); cb.current(null); },
        "timeout-callback": () => { setStatus("ready"); cb.current(null); },
        "error-callback": () => { setStatus("error"); cb.current(null); return true; },
      });
      setStatus("ready");
    }).catch(() => { if (alive) setStatus("error"); });
    return () => { alive = false; if (widgetId.current && window.turnstile) { try { window.turnstile.remove(widgetId.current); } catch { /* sudah dilepas */ } } widgetId.current = null; };
  }, [siteKey, action, attempt]);

  useEffect(() => {
    if (!resetSignal || !widgetId.current || !window.turnstile) return;
    try { window.turnstile.reset(widgetId.current); } catch { /* abaikan */ }
    setStatus("ready"); cb.current(null);
  }, [resetSignal]);

  return (
    <section aria-label="Verifikasi Keamanan" className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11px] font-bold text-foreground"><ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden /> Verifikasi Keamanan</p>
        <p className={`text-[11px] font-semibold ${status === "ok" ? "text-success" : status === "error" ? "text-destructive" : "text-muted-foreground"}`} role="status">
          {status === "ok" ? "Berhasil ✓" : status === "error" ? "Gagal dimuat" : status === "loading" ? "Memuat..." : "Belum selesai"}
        </p>
      </div>
      <div ref={box} className="flex min-h-[65px] w-full justify-center overflow-hidden rounded-xl" />
      {status === "error" && (
        <button type="button" onClick={() => { cb.current(null); setAttempt((n) => n + 1); }} className="flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-border text-xs font-bold text-primary hover:bg-muted">
          <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Coba verifikasi lagi
        </button>
      )}
    </section>
  );
}
