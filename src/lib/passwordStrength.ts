// Penilaian kekuatan sandi untuk indikator di form (bukan aturan server: server hanya mewajibkan min. 8 karakter).
export type PasswordStrength = { score: 0 | 1 | 2 | 3 | 4; label: string };

const LABELS = ["Terlalu pendek", "Lemah", "Cukup", "Kuat", "Sangat kuat"] as const;

export function passwordStrength(pw: string, minLength = 8): PasswordStrength {
  if (!pw || pw.length < minLength) return { score: 0, label: LABELS[0] };
  let kinds = 0;
  if (/[a-z]/.test(pw)) kinds++;
  if (/[A-Z]/.test(pw)) kinds++;
  if (/\d/.test(pw)) kinds++;
  if (/[^A-Za-z0-9]/.test(pw)) kinds++;
  let score = 1;
  if (kinds >= 2) score = 2;
  if (kinds >= 3 && pw.length >= 10) score = 3;
  if (kinds >= 4 && pw.length >= 12) score = 4;
  if (/^(.)\1+$/.test(pw)) score = 1;
  return { score: score as PasswordStrength["score"], label: LABELS[score] };
}
