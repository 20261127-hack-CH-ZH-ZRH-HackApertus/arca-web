import { randomBytes } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { demoMedia } from "@/features/demo/media";
import { observeCsp, publicOrigin } from "@/lib/api-server/config";

export function proxy(request: NextRequest) {
  const nonce = randomBytes(24).toString("base64");
  const configuredOrigin = publicOrigin(request.url);
  const origin = configuredOrigin ? new URL(configuredOrigin) : null;
  const socketOrigin = origin
    ? `${origin.protocol === "https:" ? "wss:" : "ws:"}//${origin.host}`
    : "";
  const demoOrigin = /^\/demo\/?$/.test(request.nextUrl.pathname)
    ? demoMedia()?.origin
    : null;
  const externalMedia =
    demoOrigin && demoOrigin !== configuredOrigin ? ` ${demoOrigin}` : "";
  const policy = [
    "default-src 'none'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    `style-src 'self' 'nonce-${nonce}'`,
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self' ${socketOrigin}`.trim(),
    `media-src 'self' blob:${externalMedia}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    ...(origin?.protocol === "https:" ? ["upgrade-insecure-requests"] : []),
    "report-uri /api/csp-report",
    ...(origin ? ["report-to arca-csp"] : []),
  ].join("; ");

  // Next reads the CSP on the forwarded request when rendering framework scripts.
  const headers = new Headers(request.headers);
  headers.delete("content-security-policy-report-only");
  headers.set("content-security-policy", policy);
  headers.set("x-nonce", nonce);
  const response = NextResponse.next({ request: { headers } });
  const deliveryHeader = observeCsp()
    ? "Content-Security-Policy-Report-Only"
    : "Content-Security-Policy";
  response.headers.set(deliveryHeader, policy);
  if (origin) {
    response.headers.set(
      "Reporting-Endpoints",
      `arca-csp="${origin.origin}/api/csp-report"`,
    );
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: [
    "/((?!api(?:/|$)|_next(?:/|$)|catalogue(?:/|$)|fonts(?:/|$)|pwa(?:/|$)|favicon\\.ico$|manifest\\.webmanifest$|sw\\.js$|arca-capture-worklet\\.js$).*)",
  ],
};
