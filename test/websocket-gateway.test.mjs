import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { once } from "node:events";
import { copyFile, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { createServer, request } from "node:http";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { createGateway } from "../websocket-gateway.mjs";

const publicOrigin = "https://catalogue.example";
const session = "arca_session=review-session-test";
const clientMessage = Buffer.from([
  0x81, 0x82, 0x11, 0x22, 0x33, 0x44, 0x7e, 0x49,
]); // "ok", masked
const serverMessage = Buffer.concat([
  Buffer.from([0x81, 0x05]),
  Buffer.from("saved"),
]);

async function listen(t, server) {
  const sockets = new Set();
  server.on("connection", (socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    for (const socket of sockets) socket.destroy();
    await new Promise((resolve) => server.close(resolve));
  });
  return `http://127.0.0.1:${server.address().port}`;
}

async function fixture(t, { page, upgrade } = {}) {
  const api = createServer();
  const forwarded = [];
  api.on("upgrade", (req, socket) => {
    forwarded.push({ url: req.url, headers: req.headers });
    if (upgrade) upgrade(req, socket);
    else socket.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
  });
  const apiOrigin = await listen(t, api);
  const nextOrigin = await listen(t, createServer(page));
  const gateway = createGateway({ apiOrigin, nextOrigin, publicOrigin });
  return { origin: await listen(t, gateway), forwarded };
}

function handshake(origin, path, overrides = {}) {
  const headers = {
    host: new URL(publicOrigin).host,
    origin: publicOrigin,
    cookie: `unrelated=first; ${session}; preferences=last`,
    upgrade: "websocket",
    connection: "Upgrade",
    "sec-websocket-version": "13",
    "sec-websocket-key": randomBytes(16).toString("base64"),
    ...overrides,
  };
  return new Promise((resolve, reject) => {
    const req = request(new URL(origin), { path, headers });
    req.on("error", reject);
    req.on("upgrade", (res, socket, head) => resolve({ res, socket, head }));
    req.on("response", async (res) => {
      try {
        const chunks = [];
        for await (const chunk of res) chunks.push(chunk);
        resolve({ res, body: Buffer.concat(chunks).toString() });
      } catch (error) {
        reject(error);
      }
    });
    req.setTimeout(3000, () =>
      req.destroy(new Error("Timed out waiting for a handshake")),
    );
    req.end();
  });
}

function acceptEcho(req, socket) {
  const accept = createHash("sha1")
    .update(
      `${req.headers["sec-websocket-key"]}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`,
    )
    .digest("base64");
  socket.write(
    [
      "HTTP/1.1 101 Switching Protocols",
      "Upgrade: websocket",
      "Connection: Upgrade",
      `Sec-WebSocket-Accept: ${accept}`,
      "",
      "",
    ].join("\r\n"),
  );
  let frame = Buffer.alloc(0);
  socket.on("data", (chunk) => {
    frame = Buffer.concat([frame, chunk]);
    if (frame.length >= clientMessage.length) {
      assert.deepEqual(frame, clientMessage);
      socket.write(serverMessage);
    }
  });
}

test("HTTP proxy preserves a POST, streaming body, status and independent Set-Cookie headers", async (t) => {
  const cookieHeaders = [
    "arca_session=new; HttpOnly; Path=/",
    "preference=compact; Path=/",
  ];
  let observed;
  const { origin } = await fixture(t, {
    page: async (req, res) => {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      observed = [req.method, req.url, Buffer.concat(chunks).toString()];
      res.writeHead(201, { "Set-Cookie": cookieHeaders });
      res.end("created");
    },
  });
  const res = await fetch(`${origin}/api/session?lang=fr`, {
    method: "POST",
    body: "catalogue",
    headers: { origin: publicOrigin },
  });
  assert.equal(await res.text(), "created");
  assert.equal(res.status, 201);
  assert.deepEqual(res.headers.getSetCookie(), cookieHeaders);
  assert.deepEqual(observed, ["POST", "/api/session?lang=fr", "catalogue"]);
});

for (const path of ["/api/events", "/api/chat/ws"]) {
  test(
    `forwards authenticated frames in both directions on ${path}`,
    { timeout: 5000 },
    async (t) => {
      const { origin, forwarded } = await fixture(t, { upgrade: acceptEcho });
      const { res, socket, head } = await handshake(origin, path);
      assert.equal(res.statusCode, 101);
      t.after(() => socket.destroy());
      socket.write(clientMessage);
      let reply = head;
      for await (const chunk of socket) {
        reply = Buffer.concat([reply, chunk]);
        if (reply.length >= serverMessage.length) break;
      }
      assert.deepEqual(reply, serverMessage);
      assert.equal(forwarded.length, 1);
      assert.equal(forwarded[0].url, path);
      assert.equal(forwarded[0].headers.origin, publicOrigin);
      assert.equal(forwarded[0].headers.cookie, session);
    },
  );
}

test("rejects unknown and parameterized routes, unrelated cookies and disallowed origins before upstream", async (t) => {
  const { origin, forwarded } = await fixture(t);
  const cases = [
    ["/api/events/status", {}],
    ["/api/chat/ws?token=test", {}],
    ["/api/events", { cookie: "unrelated=only" }],
    ["/api/chat/ws", { origin: "null" }],
    [
      "/api/events",
      { origin: "https://other.example", "x-forwarded-host": "other.example" },
    ],
  ];
  for (const [path, headers] of cases) {
    const { res } = await handshake(origin, path, headers);
    assert.ok(
      res.statusCode >= 400 && res.statusCode < 500,
      `Expected client rejection for ${path}`,
    );
  }
  assert.equal(forwarded.length, 0);
});

test("upstream authorization failures preserve status without disclosing upstream body or headers", async (t) => {
  const { origin } = await fixture(t, {
    upgrade: (_req, socket) => {
      socket.end(
        [
          "HTTP/1.1 403 Forbidden",
          "Connection: close",
          "Location: /private-info",
          "X-Internal: private-info",
          "",
          "private-info",
        ].join("\r\n"),
      );
    },
  });
  const { res, body } = await handshake(origin, "/api/chat/ws");
  assert.equal(res.statusCode, 403);
  assert.equal(res.headers.location, undefined);
  assert.equal(res.headers["x-internal"], undefined);
  assert.doesNotMatch(body, /private-info/);
});

test("container entrypoint serves the standalone child and reaps it on SIGTERM", async (t) => {
  const ports = [createServer(), createServer()];
  const addresses = await Promise.all(ports.map((server) => listen(t, server)));
  await Promise.all(
    ports.map((server) => new Promise((done) => server.close(done))),
  );
  const [publicUrl, internalUrl] = addresses.map((address) => new URL(address));
  const root = await realpath(fileURLToPath(new URL("../", import.meta.url)));
  const dir = await mkdtemp(join(root, ".gateway-smoke-"));
  let child;
  try {
    await copyFile(
      join(root, "websocket-gateway.mjs"),
      join(dir, "websocket-gateway.mjs"),
    );
    await writeFile(
      join(dir, "server.js"),
      `
      const { createServer } = require("node:http");
      const server = createServer((req, res) => res.end(JSON.stringify({
        pid: process.pid, url: req.url, host: process.env.HOSTNAME, port: server.address().port,
      })));
      server.listen(Number(process.env.PORT), process.env.HOSTNAME, () => console.log("ready"));
    `,
    );
    child = spawn(process.execPath, ["websocket-gateway.mjs"], {
      cwd: dir,
      detached: true,
      stdio: ["ignore", "pipe", "ignore"],
      env: {
        PORT: publicUrl.port,
        HOSTNAME: "127.0.0.1",
        NEXT_INTERNAL_PORT: internalUrl.port,
        PUBLIC_ORIGIN: publicUrl.origin,
        ARCA_API_URL: publicUrl.origin,
      },
    });
    const [ready] = await once(child.stdout, "data", {
      signal: AbortSignal.timeout(5000),
    });
    assert.match(ready.toString(), /ready/);
    const response = await fetch(new URL("/deck/demo", publicUrl), {
      signal: AbortSignal.timeout(3000),
    });
    assert.equal(response.status, 200);
    const served = await response.json();
    assert.equal(served.url, "/deck/demo");
    assert.equal(served.host, "127.0.0.1");
    assert.equal(served.port, Number(internalUrl.port));
    assert.ok(
      Number.isInteger(served.pid) &&
        served.pid > 1 &&
        served.pid !== child.pid,
    );
    const exit = once(child, "exit", { signal: AbortSignal.timeout(5000) });
    child.kill("SIGTERM");
    assert.deepEqual(await exit, [0, null]);
    assert.throws(() => process.kill(served.pid, 0), { code: "ESRCH" });
  } finally {
    await rm(dir, { recursive: true, force: true });
    // The gateway and fixture share a test-owned process group even when shutdown breaks.
    if (child?.pid) {
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch (error) {
        assert.equal(error.code, "ESRCH");
      }
    }
  }
});
