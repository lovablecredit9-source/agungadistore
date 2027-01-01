import { ImageOff } from "lucide-react";
import type { Kind } from "./api";

/** Lazy preview of one asset; Unicode emoji render as text. */
export default function AssetThumb({ url, emoji, kind, name, className = "" }: { url: string | null; emoji?: string; kind: Kind; name: string; className?: string }) {
  if (kind === "unicode") return <span className={`flex items-center justify-center text-3xl ${className}`} role="img" aria-label={name}>{emoji}</span>;
  if (!url) return <span className={`flex items-center justify-center text-muted-foreground ${className}`}><ImageOff className="w-5 h-5" aria-label="Tanpa pratinjau" /></span>;
  return <img src={url} alt={name} loading="lazy" decoding="async" className={`object-contain ${className}`} />;
}
