export type DemoMedia = {
  src: string;
  origin: string | null;
  captions: { lang: "en" | "es"; src: string }[];
};

function publicAsset(value: string | undefined, extension: string) {
  if (
    !value ||
    value.trim() !== value ||
    /[\\\s]/.test(value) ||
    Array.from(value).some(
      (ch) => ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127,
    )
  )
    return null;
  const relative = value.startsWith("/") && !value.startsWith("//");
  if (!relative && !value.startsWith("https://")) return null;
  // URL parsing normalizes a rooted path. The synthetic base is never returned.
  const url = URL.parse(value, relative ? "https://arca.invalid" : undefined);
  if (!url || url.username || url.password || url.search || url.hash)
    return null;
  if (
    url.hostname.includes("*") ||
    !url.pathname.toLowerCase().endsWith(extension)
  )
    return null;
  const pathname = url.pathname;
  if (
    pathname.startsWith("//") ||
    /%(?:2f|5c|0[0-9a-f]|1[0-9a-f]|7f)/i.test(pathname)
  )
    return null;
  if (relative && /^\/(?:api|_next)(?:\/|$)/.test(pathname)) return null;
  return {
    src: relative ? pathname : url.href,
    origin: relative ? null : url.origin,
  };
}

export function demoMedia(
  config: Record<string, string | undefined> = process.env,
): DemoMedia | null {
  const video = publicAsset(config.ARCA_DEMO_VIDEO_URL, ".mp4");
  if (!video) return null;
  const captions: DemoMedia["captions"] = [];
  for (const [lang, url] of [
    ["en", config.ARCA_DEMO_CAPTIONS_EN_URL],
    ["es", config.ARCA_DEMO_CAPTIONS_ES_URL],
  ] as const) {
    const track = publicAsset(url, ".vtt");
    if (track && (!track.origin || track.origin === video.origin)) {
      captions.push({ lang, src: track.src });
    }
  }
  return { ...video, captions };
}
