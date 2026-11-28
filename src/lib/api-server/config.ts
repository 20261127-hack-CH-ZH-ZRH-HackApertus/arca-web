function configuredOrigin(value: string | undefined): URL | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== "/"
    )
      return null;
    return url;
  } catch {
    return null;
  }
}

export function publicOrigin(requestUrl: string): string | null {
  if (
    process.env.PUBLIC_ORIGIN !== undefined ||
    process.env.NODE_ENV === "production"
  ) {
    return configuredOrigin(process.env.PUBLIC_ORIGIN)?.origin ?? null;
  }
  return configuredOrigin(new URL(requestUrl).origin)?.origin ?? null;
}

export function apiConfig(requestUrl: string) {
  const upstream = configuredOrigin(process.env.ARCA_API_URL);
  const origin = publicOrigin(requestUrl);
  return upstream && origin ? { upstream, publicOrigin: origin } : null;
}

export function observeCsp(): boolean {
  return (
    process.env.NODE_ENV === "development" ||
    process.env.ARCA_CSP_REPORT_ONLY === "true"
  );
}
