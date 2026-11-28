export type DemoLanguage = "en" | "es";
export type DemoMedia = {
  src: string;
  origin: string | null;
  captions: { lang: DemoLanguage; src: string }[];
};
export type DemoRelease = Record<DemoLanguage, DemoMedia | null>;

// Archived cuts from the earlier caption-only and instrumental releases.
const nonNarratedReleases = [
  "eac015b687e0bd567096bfef83a3c432e2379900b43486622a243fcb4cb72e48",
  "19e4b0fb0025a59ccef3e694e8ced3c864548a596bbeb84685a056e24295dd57",
];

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
  // The synthetic base normalizes rooted paths without exporting a host.
  const url = URL.parse(value, relative ? "https://arca.invalid" : undefined);
  if (
    !url ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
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
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (
    nonNarratedReleases.some((digest) =>
      decoded.toLowerCase().includes(digest),
    ) ||
    (relative && /^\/(?:api|_next)(?:\/|$)/.test(decoded))
  )
    return null;
  return {
    src: relative ? pathname : url.href,
    origin: relative ? null : url.origin,
  };
}

function recording(
  lang: DemoLanguage,
  videoUrl: string | undefined,
  captionUrl: string | undefined,
): DemoMedia | null {
  const video = publicAsset(videoUrl, ".mp4");
  if (!video) return null;
  const caption = publicAsset(captionUrl, ".vtt");
  const captions =
    caption && (!caption.origin || caption.origin === video.origin)
      ? [{ lang, src: caption.src }]
      : [];
  return { ...video, captions };
}

export function demoMedia(
  config: Record<string, string | undefined> = process.env,
): DemoRelease {
  const en = recording(
    "en",
    config.ARCA_DEMO_VIDEO_EN_URL,
    config.ARCA_DEMO_CAPTIONS_EN_URL,
  );
  const es = recording(
    "es",
    config.ARCA_DEMO_VIDEO_ES_URL,
    config.ARCA_DEMO_CAPTIONS_ES_URL,
  );
  if (en && es) {
    const origin = URL.parse(config.PUBLIC_ORIGIN ?? "");
    const publicHost =
      origin && (origin.protocol === "https:" || origin.protocol === "http:")
        ? origin.origin
        : "https://arca.invalid";
    if (new URL(en.src, publicHost).href === new URL(es.src, publicHost).href)
      return { en: null, es: null };
  }
  return { en, es };
}

export function selectDemoAudio(
  audio: unknown,
  locale: unknown,
  storedLocale?: unknown,
): DemoLanguage {
  if (audio === "en" || audio === "es") return audio;
  if (locale === "es") return "es";
  if (locale === "en" || locale === "de" || locale === "fr") return "en";
  return storedLocale === "es" ? "es" : "en";
}

export function demoMediaOrigins(
  pathname: string,
  release: DemoRelease,
  selfOrigin: string | null,
): string[] {
  if (pathname !== "/demo" && pathname !== "/demo/") return [];
  const origins = new Set<string>();
  for (const video of Object.values(release)) {
    if (video?.origin && video.origin !== selfOrigin) origins.add(video.origin);
  }
  return Array.from(origins);
}
