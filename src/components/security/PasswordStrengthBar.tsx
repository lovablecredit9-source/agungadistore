import { passwordStrength } from "@/lib/passwordStrength";

const TONE = ["bg-destructive", "bg-destructive", "bg-amber-500", "bg-emerald-500", "bg-emerald-600"];

export default function PasswordStrengthBar({ password, minLength = 8 }: { password: string; minLength?: number }) {
  if (!password) return null;
  const s = passwordStrength(password, minLength);
  return (
    <div className="space-y-1" aria-live="polite">
      <div className="grid grid-cols-4 gap-1" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={`h-1.5 rounded-full ${i <= Math.max(s.score, 1) ? TONE[s.score] : "bg-muted"}`} />
        ))}
      </div>
      <p className="text-[11px] text-muted-foreground">Kekuatan sandi: <span className="font-bold text-foreground">{s.label}</span>{s.score === 0 ? ` (minimal ${minLength} karakter)` : ""}</p>
    </div>
  );
}
