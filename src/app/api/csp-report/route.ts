import { publicOrigin } from "@/lib/api-server/config";

const directives = new Set([
  "base-uri",
  "child-src",
  "connect-src",
  "default-src",
  "font-src",
  "form-action",
  "frame-ancestors",
  "frame-src",
  "img-src",
  "manifest-src",
  "media-src",
  "object-src",
  "script-src",
  "script-src-attr",
  "script-src-elem",
  "style-src",
  "style-src-attr",
  "style-src-elem",
  "worker-src",
]);
const minute = 60_000;
const maxBytes = 16_384;
const counts = new Map<string, number>();
let flush: ReturnType<typeof setTimeout> | undefined;
let windowStart = 0;
let admitted = 0;
let reading = 0;

function count(names: string[]) {
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  if (!flush) {
    flush = setTimeout(() => {
      console.info(
        JSON.stringify({
          event: "csp_violations",
          counts: Object.fromEntries(counts),
        }),
      );
      counts.clear();
      flush = undefined;
    }, minute);
    flush.unref();
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function sameOrigin(value: unknown, origin: string) {
  if (typeof value !== "string") return false;
  const url = URL.parse(value);
  return url?.origin === origin && !url.username && !url.password;
}

function directive(report: unknown, origin: string, legacy: boolean) {
  if (!record(report)) return null;
  const documentUrl = legacy ? report["document-uri"] : report.documentURL;
  const name = legacy
    ? report["effective-directive"]
    : report.effectiveDirective;
  if (
    !sameOrigin(documentUrl, origin) ||
    typeof name !== "string" ||
    !directives.has(name)
  )
    return null;
  return name;
}

function parseReports(json: unknown, origin: string, legacy: boolean) {
  if (legacy) {
    const name = record(json) && directive(json["csp-report"], origin, true);
    return name ? [name] : null;
  }
  if (!Array.isArray(json) || json.length === 0 || json.length > 16)
    return null;
  const names: string[] = [];
  for (const report of json) {
    if (
      !record(report) ||
      report.type !== "csp-violation" ||
      !sameOrigin(report.url, origin)
    )
      return null;
    const name = directive(report.body, origin, false);
    if (!name) return null;
    names.push(name);
  }
  return names;
}

function reply(status: number) {
  return new Response(null, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  const origin = publicOrigin(request.url);
  const sender = request.headers.get("origin");
  // Legacy browser reports can omit Origin or send an opaque Origin.
  if (!origin || (sender && sender !== "null" && sender !== origin))
    return reply(403);
  if (request.headers.get("sec-fetch-site") === "cross-site") return reply(403);
  const mime = request.headers
    .get("content-type")
    ?.split(";", 1)[0]
    .trim()
    .toLowerCase();
  const legacy = mime === "application/csp-report";
  if (!legacy && mime !== "application/reports+json") return reply(415);
  const length = request.headers.get("content-length");
  if (length !== null && !/^\d+$/.test(length)) return reply(400);
  if (Number(length) > maxBytes) return reply(413);
  if (!request.body) return reply(400);

  const now = Date.now();
  if (now - windowStart >= minute) {
    windowStart = now;
    admitted = 0;
  }
  if (admitted >= 120 || reading >= 4) return reply(429);
  const reader = request.body.getReader();
  admitted++;
  reading++;
  let timedOut = false;
  const deadline = setTimeout(() => {
    timedOut = true;
    void reader.cancel().catch(() => {});
  }, 5_000);
  try {
    const bytes = new Uint8Array(maxBytes);
    let size = 0;
    while (true) {
      const chunk = await reader.read();
      if (timedOut) return reply(408);
      if (chunk.done) break;
      if (size + chunk.value.length > maxBytes) {
        void reader.cancel().catch(() => {});
        return reply(413);
      }
      bytes.set(chunk.value, size);
      size += chunk.value.length;
    }
    const text = new TextDecoder("utf-8", { fatal: true }).decode(
      bytes.subarray(0, size),
    );
    const names = parseReports(JSON.parse(text), origin, legacy);
    if (!names) return reply(400);
    count(names);
    return reply(204);
  } catch {
    return reply(400);
  } finally {
    clearTimeout(deadline);
    reader.releaseLock();
    reading--;
  }
}
