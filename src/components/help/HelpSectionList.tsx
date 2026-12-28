import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { filterHelpSections, HELP_SECTIONS } from "./helpSections";

/** Daftar panduan Pusat Bantuan dengan kotak cari. */
export default function HelpSectionList() {
  const [q, setQ] = useState("");
  const shown = useMemo(() => filterHelpSections(HELP_SECTIONS, q), [q]);
  return (
    <div className="space-y-3">
      <label className="relative block">
        <span className="sr-only">Cari panduan</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari panduan (mis. diskon, telegram, mp3)…"
          className="h-11 w-full rounded-xl border border-border bg-card pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-primary/40"
        />
      </label>
      {shown.length === 0 && <p className="rounded-xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">Tidak ada panduan yang cocok. Coba kata lain atau buat tiket.</p>}
      {shown.map((section) => (
        <div key={section.title} className="space-y-1.5 rounded-xl border border-border bg-card p-3">
          <p className="text-xs font-bold uppercase tracking-wider text-foreground">{section.title}</p>
          <ul className="list-inside list-disc space-y-0.5 text-[13px] text-muted-foreground">
            {section.items.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
      ))}
    </div>
  );
}
