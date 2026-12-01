import type { ApkFeaturePublic } from "./api";

export const YOUTUBE_ENGINES = {
  mp3: [
    { id: "downloader.play", label: "YouTube Play" },
    { id: "downloader.ytmp3", label: "MP3 utama" },
    { id: "downloader.ytmp3v2", label: "MP3 v2" },
  ],
  mp4: [
    { id: "downloader.ytmp4", label: "MP4 multi-mesin" },
    { id: "downloader.ytmp4v2", label: "MP4 v2" },
  ],
};

/** Keep a URL input and history context even though Play calls its documented parameter `q`. */
export function youtubeEngineFeature(f: ApkFeaturePublic): ApkFeaturePublic {
  if (f.id !== "downloader.play") return f;
  return { ...f, params: f.params.map((p) => p.key === "q" ? { ...p, key: "url", type: "url", required: true } : p) };
}

export function youtubeEngineParams(id: string, values: Record<string, string>): Record<string, string> {
  if (id !== "downloader.play" || !("url" in values)) return values;
  const { url, ...rest } = values;
  return { ...rest, q: url };
}

export const isYoutubeConversion = (id: string) => /^downloader\.(?:ytmp|cnvmp|play$|savetube$|ssyoutube|y2mate)/.test(id);

type ProbeElement = Pick<HTMLMediaElement, "src" | "preload" | "onloadedmetadata" | "onerror" | "load" | "removeAttribute">;

/** A provider may return HTTP 200 with a CDN URL that returns 403/404 to the user's browser. */
export function probeYoutubeMedia(url: string, kind: "audio" | "video", signal?: AbortSignal, create: (kind: "audio" | "video") => ProbeElement = (k) => document.createElement(k)): Promise<boolean> {
  if (signal?.aborted) return Promise.resolve(false);
  return new Promise((resolve) => {
    const media = create(kind);
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
      media.onloadedmetadata = null;
      media.onerror = null;
      media.removeAttribute("src");
      media.load();
      resolve(ok);
    };
    const cancel = () => finish(false);
    const timer = setTimeout(cancel, 12_000);
    signal?.addEventListener("abort", cancel, { once: true });
    media.onloadedmetadata = () => finish(true);
    media.onerror = () => finish(false);
    media.preload = "metadata";
    media.src = url;
    media.load();
  });
}