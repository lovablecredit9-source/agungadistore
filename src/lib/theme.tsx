import { createContext, useContext, useEffect, useRef, useState, useCallback, type ReactNode } from "react";
import { themeAllowed, themeRequiredTier, type MemberTier, type PaidTier } from "@/lib/memberTier";

/** Akun yang sedang login: tier dari server, dan cara menyimpan pilihan tema ke akun. */
export interface ThemeAccount { tier: MemberTier; /** true bila tier sudah benar-benar terbaca dari server. */ known: boolean; save?: (theme: Theme) => void }
/** Panel admin memakai tema apa pun; kunci tema hanya berlaku di halaman toko. */
const isAdminPage = () => typeof window !== "undefined" && (window.location.pathname === "/admin" || window.location.pathname.startsWith("/admin/"));

export type Theme = "light" | "dark" | "gold" | "diamond" | "silver" | "platinum" | "purple" | "custom" | "system";

interface ThemeContextType {
  theme: Theme;
  /** false bila tema itu khusus tier Membership yang belum dimiliki (tema tidak berubah). */
  setTheme: (t: Theme) => boolean;
  /** Tier yang dibutuhkan untuk tema ini, atau null bila sudah terbuka untuk akun sekarang. */
  lockedFor: (t: Theme) => PaidTier | null;
  setAccount: (a: ThemeAccount | null) => void;
  /** Terapkan tema yang tersimpan di akun (tanpa menyimpannya lagi). */
  applyAccountTheme: (t: string | null | undefined) => void;
  resolvedTheme: "light" | "dark" | "gold" | "diamond" | "silver" | "platinum" | "purple" | "custom";
  customBgUrl: string;
  setCustomBgUrl: (url: string) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "light",
  setTheme: () => true,
  lockedFor: () => null,
  setAccount: () => {},
  applyAccountTheme: () => {},
  resolvedTheme: "light",
  customBgUrl: "",
  setCustomBgUrl: () => {},
});

const VALID_THEMES: Theme[] = ["light", "dark", "gold", "diamond", "silver", "platinum", "purple", "custom", "system"];

function getSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("light");
  const [customBgUrl, setCustomBgUrlState] = useState<string>("");
  const [loaded, setLoaded] = useState(false);
  const [account, setAccountState] = useState<ThemeAccount | null>(null);
  const accountRef = useRef<ThemeAccount | null>(null);

  // Read saved preferences only in the browser (after hydration)
  useEffect(() => {
    try {
      const stored = localStorage.getItem("app_theme") as Theme | null;
      if (stored && VALID_THEMES.includes(stored)) setThemeState(stored);
      setCustomBgUrlState(localStorage.getItem("app_custom_bg") || "");
    } catch {}
    setLoaded(true);
  }, []);

  const resolvedTheme: "light" | "dark" | "gold" | "diamond" | "silver" | "platinum" | "purple" | "custom" =
    theme === "system" ? getSystemTheme() : theme;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("dark", "gold", "diamond", "silver", "platinum", "purple", "custom-bg");
    if (resolvedTheme === "dark") root.classList.add("dark");
    else if (resolvedTheme === "gold") root.classList.add("gold");
    else if (resolvedTheme === "diamond") root.classList.add("diamond");
    else if (resolvedTheme === "silver") root.classList.add("silver");
    else if (resolvedTheme === "platinum") root.classList.add("platinum");
    else if (resolvedTheme === "purple") root.classList.add("purple");
    else if (resolvedTheme === "custom") root.classList.add("custom-bg");
    if (loaded) {
      try { localStorage.setItem("app_theme", theme); } catch {}
    }
  }, [theme, resolvedTheme, loaded]);

  // Apply custom background image
  useEffect(() => {
    const body = document.body;
    if (resolvedTheme === "custom" && customBgUrl) {
      body.style.backgroundImage = `
        linear-gradient(to bottom, hsla(0,0%,0%,0.3), hsla(0,0%,0%,0.15)),
        url(${customBgUrl})`;
      body.style.backgroundSize = "cover";
      body.style.backgroundPosition = "center";
      body.style.backgroundAttachment = "fixed";
    } else {
      body.style.backgroundImage = "";
      body.style.backgroundSize = "";
      body.style.backgroundPosition = "";
      body.style.backgroundAttachment = "";
    }
  }, [resolvedTheme, customBgUrl]);

  // Listen for system theme changes
  useEffect(() => {
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => setThemeState("system");
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [theme]);

  const setAccount = useCallback((a: ThemeAccount | null) => { accountRef.current = a; setAccountState(a); }, []);
  const lockedFor = useCallback((t: Theme): PaidTier | null => {
    const a = accountRef.current;
    if (isAdminPage() || !a?.known) return null; // tier belum diketahui: jangan mengunci berdasarkan dugaan
    return themeRequiredTier(t, a.tier);
  }, []);
  const setTheme = useCallback((t: Theme) => {
    const need = lockedFor(t);
    if (need) {
      window.dispatchEvent(new CustomEvent("theme-locked", { detail: { theme: t, required: need } }));
      return false;
    }
    setThemeState(t);
    if (!isAdminPage()) accountRef.current?.save?.(t);
    return true;
  }, [lockedFor]);
  const applyAccountTheme = useCallback((t: string | null | undefined) => {
    const a = accountRef.current;
    if (!t || !VALID_THEMES.includes(t as Theme) || isAdminPage() || !a?.known || !themeAllowed(t, a.tier)) return;
    setThemeState(t as Theme);
  }, []);

  // Membership berakhir atau akun berganti: tema khusus member kembali ke tema dasar. Hanya setelah tier benar-benar terbaca.
  useEffect(() => {
    if (!loaded || !account?.known || isAdminPage()) return;
    if (!themeAllowed(theme, account.tier)) setThemeState("system");
  }, [loaded, account, theme]);
  
  const setCustomBgUrl = useCallback((url: string) => {
    setCustomBgUrlState(url);
    localStorage.setItem("app_custom_bg", url);
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, lockedFor, setAccount, applyAccountTheme, resolvedTheme, customBgUrl, setCustomBgUrl }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
