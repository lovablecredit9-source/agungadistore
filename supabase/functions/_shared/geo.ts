// Lokasi PERKIRAAN dari alamat IP (bukan GPS). Bila layanan tidak menjawab, hasilnya null dan email menulis "Tidak diketahui".
export type IpLocation = { text: string; timezone: string | null };

const isPrivateIp = (ip: string) => /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|f[cd])/i.test(ip);

export function formatLocation(city?: string | null, region?: string | null, country?: string | null): string | null {
  const parts = [city, region, country].map((p) => String(p ?? "").trim()).filter(Boolean);
  const uniq = parts.filter((p, i) => parts.indexOf(p) === i);
  return uniq.length ? uniq.join(", ").slice(0, 120) : null;
}

export async function lookupIpLocation(ip: string | null, fetcher: typeof fetch = fetch): Promise<IpLocation | null> {
  if (!ip || isPrivateIp(ip)) return null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3000);
    const res = await fetcher(`https://ipwho.is/${encodeURIComponent(ip)}?fields=success,city,region,country,timezone`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const d = await res.json() as { success?: boolean; city?: string; region?: string; country?: string; timezone?: { id?: string } };
    if (!d?.success) return null;
    const text = formatLocation(d.city, d.region, d.country);
    return text ? { text, timezone: d.timezone?.id ?? null } : null;
  } catch {
    return null;
  }
}
