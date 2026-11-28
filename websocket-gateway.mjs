import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const socketPaths = new Set(["/api/events", "/api/chat/ws"]);
const hopHeaders = [
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "proxy-connection",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
];

function checkedOrigin(value, name) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`Set ${name} to an absolute HTTP(S) origin`);
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      `Set ${name} to an HTTP(S) origin without credentials, path or query`,
    );
  }
  return url;
}

function endToEndHeaders(headers) {
  const copy = { ...headers };
  const declared = String(headers.connection ?? "")
    .toLowerCase()
    .split(",");
  for (const name of [...hopHeaders, ...declared]) delete copy[name.trim()];
  return copy;
}

function sendStatus(socket, status) {
  if (!socket.destroyed && socket.writable) {
    socket.end(
      `HTTP/1.1 ${status} ${http.STATUS_CODES[status]}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`,
    );
  }
}

function forwardHttp(request, response, next, external) {
  if (!request.url?.startsWith("/") || request.url.startsWith("//")) {
    response.writeHead(400).end();
    return;
  }
  const headers = endToEndHeaders(request.headers);
  for (const name of Object.keys(headers)) {
    if (
      name === "forwarded" ||
      name === "x-real-ip" ||
      name.startsWith("x-forwarded-") ||
      name.startsWith("x-arca-") ||
      name.startsWith("x-middleware-")
    ) {
      delete headers[name];
    }
  }
  headers.host = external.host;
  headers["x-forwarded-host"] = external.host;
  headers["x-forwarded-proto"] = external.protocol.slice(0, -1);
  const proxy = http.request(
    next,
    { method: request.method, path: request.url, headers },
    (upstream) => {
      response.writeHead(
        upstream.statusCode,
        endToEndHeaders(upstream.headers),
      );
      upstream.once("error", () => response.destroy());
      upstream.pipe(response);
    },
  );
  proxy.setTimeout(120_000, () => proxy.destroy());
  proxy.on("error", () => {
    if (response.destroyed) return;
    if (response.headersSent) response.destroy();
    else response.writeHead(502, { "cache-control": "no-store" }).end();
  });
  response.once("close", () => {
    if (!response.writableFinished) proxy.destroy();
  });
  request.once("error", () => proxy.destroy());
  request.pipe(proxy);
}

function sessionCookie(header = "") {
  const values = header
    .split(";")
    .map((value) => value.trim())
    .filter((value) => value.startsWith("arca_session="));
  return values.length === 1 &&
    /^arca_session=[\x21\x23-\x2b\x2d-\x3a\x3c-\x5b\x5d-\x7e]{1,4096}$/.test(
      values[0],
    )
    ? values[0]
    : undefined;
}

function forwardSocket(request, client, head, api, external) {
  client.on("error", () => client.destroy());
  // Match the raw target so query tokens, encoded paths and absolute URLs never reach a service.
  if (!socketPaths.has(request.url)) return sendStatus(client, 404);
  if (request.headers.origin !== external.origin)
    return sendStatus(client, 403);
  const cookie = sessionCookie(request.headers.cookie);
  if (!cookie) return sendStatus(client, 401);
  const key = request.headers["sec-websocket-key"];
  if (
    request.method !== "GET" ||
    request.headers.upgrade?.toLowerCase() !== "websocket" ||
    request.headers["sec-websocket-version"] !== "13" ||
    typeof key !== "string" ||
    !/^[A-Za-z0-9+/]{22}==$/.test(key)
  )
    return sendStatus(client, 400);

  const headers = {
    connection: "Upgrade",
    upgrade: "websocket",
    origin: external.origin,
    cookie,
    "sec-websocket-version": "13",
    "sec-websocket-key": key,
  };
  for (const name of ["sec-websocket-protocol", "sec-websocket-extensions"]) {
    if (request.headers[name]) headers[name] = request.headers[name];
  }
  const transport = api.protocol === "https:" ? https : http;
  const proxy = transport.request(api, {
    path: request.url,
    method: "GET",
    headers,
  });
  const timer = setTimeout(() => proxy.destroy(), 10_000);
  timer.unref();
  client.once("close", () => proxy.destroy());
  proxy.once("close", () => clearTimeout(timer));
  proxy.once("error", () => sendStatus(client, 502));
  proxy.once("response", (upstream) => {
    // Upstream redirects, headers and error payloads may contain private addresses or tokens.
    const status = upstream.statusCode;
    sendStatus(client, status >= 400 && status <= 599 ? status : 502);
    upstream.destroy();
  });
  proxy.once("upgrade", (response, upstream, remainder) => {
    clearTimeout(timer);
    const accept = createHash("sha1")
      .update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
      .digest("base64");
    if (
      client.destroyed ||
      response.statusCode !== 101 ||
      response.headers.upgrade?.toLowerCase() !== "websocket" ||
      response.headers["sec-websocket-accept"] !== accept
    ) {
      upstream.destroy();
      sendStatus(client, 502);
      return;
    }
    let handshake = `HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Accept: ${accept}\r\n`;
    for (const name of ["sec-websocket-protocol", "sec-websocket-extensions"]) {
      if (response.headers[name])
        handshake += `${name}: ${response.headers[name]}\r\n`;
    }
    upstream.on("error", () => client.destroy());
    upstream.once("close", () => client.destroy());
    client.once("close", () => upstream.destroy());
    client.write(`${handshake}\r\n`);
    if (remainder.length) client.write(remainder);
    if (head.length) upstream.write(head);
    client.pipe(upstream).pipe(client);
  });
  proxy.end();
}

export function createGateway({ nextOrigin, apiOrigin, publicOrigin }) {
  const next = checkedOrigin(nextOrigin, "nextOrigin");
  const api = checkedOrigin(apiOrigin, "ARCA_API_URL");
  const external = checkedOrigin(publicOrigin, "PUBLIC_ORIGIN");
  if (next.protocol !== "http:")
    throw new Error("The internal Next listener uses HTTP");
  const server = http.createServer((req, res) =>
    forwardHttp(req, res, next, external),
  );
  server.on("upgrade", (req, socket, head) =>
    forwardSocket(req, socket, head, api, external),
  );
  return server;
}

function listenPort(value, name) {
  if (!/^[0-9]+$/.test(value) || Number(value) < 1 || Number(value) > 65535) {
    throw new Error(`Set ${name} to a TCP port (1–65535)`);
  }
  return Number(value);
}

function run() {
  const port = listenPort(process.env.PORT ?? "3000", "PORT");
  const internal = listenPort(
    process.env.NEXT_INTERNAL_PORT ?? "3001",
    "NEXT_INTERNAL_PORT",
  );
  if (internal === port)
    throw new Error("PORT and NEXT_INTERNAL_PORT must differ");
  const gateway = createGateway({
    apiOrigin: process.env.ARCA_API_URL,
    publicOrigin: process.env.PUBLIC_ORIGIN,
    nextOrigin: `http://127.0.0.1:${internal}`,
  });
  const root = dirname(fileURLToPath(import.meta.url));
  const entry = [
    join(root, "server.js"),
    join(root, ".next/standalone/server.js"),
  ].find(existsSync);
  if (!entry)
    throw new Error("Build Next standalone before starting the gateway");
  const child = spawn(process.execPath, [entry], {
    stdio: "inherit",
    env: { ...process.env, HOSTNAME: "127.0.0.1", PORT: String(internal) },
  });
  let stopping = false;
  const connections = new Set();
  gateway.on("connection", (socket) => {
    connections.add(socket);
    socket.once("close", () => connections.delete(socket));
  });
  function stop(code) {
    if (stopping) return;
    stopping = true;
    gateway.close();
    for (const socket of connections) socket.destroy();
    child.kill("SIGTERM");
    const timer = setTimeout(() => child.kill("SIGKILL"), 8_000);
    timer.unref();
    process.exitCode = code;
  }
  child.once("error", () => stop(1));
  child.once("exit", (code) => stop(code ?? 1));
  gateway.once("error", () => stop(1));
  process.once("SIGTERM", () => stop(0));
  process.once("SIGINT", () => stop(0));
  gateway.listen(port, process.env.HOSTNAME || "0.0.0.0");
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  run();
