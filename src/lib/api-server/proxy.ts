type BodyKind = "none" | "image" | "decision" | "chat";
type Route = {
  pattern: RegExp;
  methods: Partial<Record<string, BodyKind>>;
  imageResponse?: boolean;
  sessionCookie?: boolean;
  public?: boolean;
};

// The backend creates UUID review IDs. A path is forwarded only after the entire
// original pathname matches a catalogue route and its declared HTTP method.
const reviewId =
  "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";
const routes: Route[] = [
  {
    pattern: /^\/api\/session$/,
    methods: { GET: "none", DELETE: "none" },
    sessionCookie: true,
  },
  {
    pattern: /^\/api\/session\/demo$/,
    methods: { POST: "none" },
    sessionCookie: true,
    public: true,
  },
  { pattern: /^\/api\/(evidence|taxonomy)$/, methods: { GET: "none" } },
  { pattern: /^\/api\/training\/status$/, methods: { GET: "none" } },
  { pattern: /^\/api\/reviews$/, methods: { GET: "none", POST: "image" } },
  {
    pattern: new RegExp(`^/api/reviews/${reviewId}$`),
    methods: { GET: "none" },
  },
  {
    pattern: new RegExp(`^/api/reviews/${reviewId}/image$`),
    methods: { GET: "none" },
    imageResponse: true,
  },
  {
    pattern: new RegExp(`^/api/reviews/${reviewId}/decision$`),
    methods: { POST: "decision" },
  },
  { pattern: /^\/api\/chat\/turn$/, methods: { POST: "chat" } },
];

const limits = {
  none: 0,
  image: 5 * 1024 * 1024,
  decision: 16 * 1024,
  chat: 64 * 1024,
};
const privateHeaders = {
  "cache-control": "private, no-store",
  "x-content-type-options": "nosniff",
  "cross-origin-resource-policy": "same-origin",
};
const sessionPair = /^arca_session=[0-9a-fA-F]{64}$/;
const uploadLimit = 4;
let activeUploads = 0;

function problem(status: number, code: string): Response {
  return Response.json({ error: code }, { status, headers: privateHeaders });
}

export function serviceUnavailable(): Response {
  return problem(503, "service_unavailable");
}

function outboundHeaders(
  request: Request,
  origin: string,
  kind: BodyKind,
  needsSession: boolean,
): Headers | Response {
  const headers = new Headers();
  const cookieHeader = request.headers.get("cookie") ?? "";
  // Fetch may join duplicate Cookie header fields with commas. An RFC 6265
  // cookie pair cannot contain a comma, so such a field is ambiguous.
  if (cookieHeader.includes(",")) return problem(401, "unauthorized");
  const candidates = cookieHeader
    .split(";")
    .map((value) => value.trim())
    .filter((value) => /^arca_session(?:\s*=|$)/.test(value));
  const [cookie] = candidates;
  if (
    candidates.length > 1 ||
    (cookie ? !sessionPair.test(cookie) : needsSession)
  ) {
    return problem(401, "unauthorized");
  }
  if (cookie) headers.set("cookie", cookie);

  if (request.method !== "GET") {
    if (request.headers.get("origin") !== origin)
      return problem(403, "origin_denied");
    headers.set("origin", origin);
  }
  if (kind === "none") return headers;
  const mime = request.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  const accepted =
    kind === "image" ? ["image/png", "image/jpeg"] : ["application/json"];
  if (
    !mime ||
    !accepted.includes(mime) ||
    request.headers.has("content-encoding")
  ) {
    return problem(415, "unsupported_media_type");
  }
  headers.set("content-type", mime);
  const title = request.headers.get("x-product-title");
  if (kind === "image" && title) {
    // The public contract carries a URL-encoded title to preserve all four
    // interface languages in an HTTP header without exposing other metadata.
    if (title.length > 1920) return problem(400, "invalid_title");
    try {
      const decoded = decodeURIComponent(title);
      if (Array.from(decoded).length > 160 || /\p{Cc}/u.test(decoded)) {
        return problem(400, "invalid_title");
      }
      headers.set("x-product-title", encodeURIComponent(decoded));
    } catch {
      return problem(400, "invalid_title");
    }
  }
  return headers;
}

async function readBody(
  request: Request,
  kind: BodyKind,
  signal: AbortSignal,
): Promise<Uint8Array<ArrayBuffer> | null | Response> {
  const limit = limits[kind];
  const declared = request.headers.get("content-length");
  if (declared !== null && !/^\d+$/.test(declared))
    return problem(400, "invalid_length");
  if (declared !== null && Number(declared) > limit)
    return problem(413, "body_too_large");
  if (!request.body) return kind === "none" ? null : problem(400, "empty_body");

  const reader = request.body.getReader();
  const cancel = () => {
    void reader.cancel().catch(() => undefined);
  };
  signal.addEventListener("abort", cancel, { once: true });
  if (signal.aborted) cancel();
  // Keep one growing buffer so tiny uploaded chunks cannot exhaust memory with metadata.
  let bytes = new Uint8Array(0);
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (signal.aborted) return problem(408, "upload_timeout");
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        cancel();
        return problem(413, "body_too_large");
      }
      if (size > bytes.length) {
        const capacity = Math.min(
          limit,
          Math.max(size, 4096, bytes.length * 2),
        );
        const larger = new Uint8Array(capacity);
        larger.set(bytes);
        bytes = larger;
      }
      bytes.set(value, size - value.byteLength);
    }
  } catch {
    return problem(400, "invalid_body");
  } finally {
    signal.removeEventListener("abort", cancel);
    reader.releaseLock();
  }

  if (kind === "none") return null;
  if (!size) return problem(400, "empty_body");
  const body = bytes.subarray(0, size);
  if (kind === "image") {
    const png = [137, 80, 78, 71, 13, 10, 26, 10];
    const signature = request.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith("image/png")
      ? png
      : [255, 216, 255];
    if (!signature.every((byte, index) => body[index] === byte))
      return problem(415, "invalid_image");
  }
  return body;
}

function responseFromApi(
  response: Response,
  route: Route,
  kind: BodyKind,
  cookieOrigin: string | null,
): Response {
  if (response.status >= 300 && response.status < 400) {
    void response.body?.cancel().catch(() => undefined);
    return problem(502, "invalid_upstream_response");
  }
  const headers = new Headers(privateHeaders);
  const noBody = response.status === 204 || response.status === 205;
  if (!noBody) {
    const mime = response.headers
      .get("content-type")
      ?.split(";")[0]
      .trim()
      .toLowerCase();
    const permitted = ["application/json"];
    if (response.ok && kind === "chat")
      permitted.push("application/x-ndjson", "application/ndjson");
    if (response.ok && route.imageResponse)
      permitted.push("image/png", "image/jpeg");
    if (!mime || !permitted.includes(mime)) {
      void response.body?.cancel().catch(() => undefined);
      return problem(
        response.ok ? 502 : response.status,
        "upstream_request_failed",
      );
    }
    headers.set("content-type", mime);
  }
  if (route.sessionCookie && cookieOrigin && response.ok) {
    for (const cookie of response.headers.getSetCookie()) {
      const [pair, ...attributes] = cookie
        .split(";")
        .map((value) => value.trim());
      if (!sessionPair.test(pair) && pair !== "arca_session=") continue;
      const safe = [pair, "Path=/", "HttpOnly", "SameSite=Strict"];
      if (cookieOrigin.startsWith("https:")) safe.push("Secure");
      const maxAge = attributes.find((value) => /^max-age=-?\d+$/i.test(value));
      if (maxAge) safe.push(maxAge);
      // A clearing response must expire the cookie even if the API used Expires.
      else if (pair === "arca_session=") safe.push("Max-Age=0");
      headers.append("set-cookie", safe.join("; "));
    }
  }
  const retry = response.headers.get("retry-after");
  if (retry && /^\d+$/.test(retry)) headers.set("retry-after", retry);
  return new Response(noBody ? null : response.body, {
    status: response.status,
    headers,
  });
}

export async function proxyRequest(
  request: Request,
  config: { upstream: URL; publicOrigin: string },
  forward: typeof fetch = fetch,
): Promise<Response> {
  const url = new URL(request.url);
  const route = routes.find((route) => route.pattern.test(url.pathname));
  if (!route || url.search) return problem(404, "unknown_route");
  const kind = Object.hasOwn(route.methods, request.method)
    ? route.methods[request.method]
    : undefined;
  if (!kind) {
    const response = problem(405, "method_not_allowed");
    response.headers.set("allow", Object.keys(route.methods).join(", "));
    return response;
  }
  if (request.headers.get("sec-fetch-site") === "cross-site")
    return problem(403, "origin_denied");

  const headers = outboundHeaders(
    request,
    config.publicOrigin,
    kind,
    !route.public,
  );
  if (headers instanceof Response) return headers;
  const upload = kind === "image";
  if (upload && activeUploads >= uploadLimit) {
    const busy = problem(429, "upload_capacity");
    busy.headers.set("retry-after", "2");
    return busy;
  }
  const signal = AbortSignal.any([
    request.signal,
    AbortSignal.timeout(120_000),
  ]);
  if (upload) activeUploads++;
  try {
    if (upload) {
      // Rust owns session validity. Check it with a bodyless request before
      // retaining pixels, then Rust authorizes the upload again at write time.
      const checked = await forward(new URL("/api/session", config.upstream), {
        method: "GET",
        headers: { cookie: headers.get("cookie") ?? "" },
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(5_000)]),
        redirect: "manual",
        cache: "no-store",
      });
      void checked.body?.cancel().catch(() => undefined);
      if (checked.status === 401 || checked.status === 403)
        return problem(401, "unauthorized");
      if (checked.status !== 200) return serviceUnavailable();
    }
    const readSignal = AbortSignal.any([
      request.signal,
      AbortSignal.timeout(15_000),
    ]);
    const body = await readBody(request, kind, readSignal);
    if (body instanceof Response) return body;
    const response = await forward(new URL(url.pathname, config.upstream), {
      method: request.method,
      headers,
      body,
      signal,
      redirect: "manual",
      cache: "no-store",
    });
    return responseFromApi(
      response,
      route,
      kind,
      request.method !== "GET" ? config.publicOrigin : null,
    );
  } catch {
    return signal.aborted
      ? problem(504, "upstream_timeout")
      : serviceUnavailable();
  } finally {
    if (upload) activeUploads--;
  }
}
