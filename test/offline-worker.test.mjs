import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const source = await readFile(
  new URL("../public/sw.js", import.meta.url),
  "utf8",
);
const origin = "https://arca.example";

function worker(fetch) {
  const listeners = new Map();
  const publicAssets = new Map();
  const removed = [];
  const cache = {
    async addAll(requests) {
      for (const request of requests) {
        assert.equal(request.credentials, "omit");
        assert.equal(request.redirect, "error");
        const pathname = new URL(request.url).pathname;
        publicAssets.set(pathname, pathname);
      }
    },
    match(path) {
      return publicAssets.get(new URL(path, origin).pathname);
    },
  };
  runInNewContext(source, {
    self: {
      location: { origin },
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
      addEventListener: (type, callback) => listeners.set(type, callback),
    },
    caches: {
      open: () => Promise.resolve(cache),
      keys: () => ["unrelated-storage", "arca-offline-old"],
      delete: (key) => removed.push(key),
    },
    fetch,
    URL,
    Request,
    Response,
  });
  return {
    publicAssets,
    removed,
    async cycle(type) {
      let completion;
      listeners.get(type)({
        waitUntil: (promise) => {
          completion = promise;
        },
      });
      return completion;
    },
    dispatch(path, mode = "navigate", method = "GET") {
      let intercepted;
      listeners.get("fetch")({
        request: { url: new URL(path, origin).href, mode, method },
        respondWith(promise) {
          intercepted = promise;
        },
      });
      return intercepted;
    },
  };
}

test("offline storage contains only credential-free public assets and leaves other caches intact", async () => {
  const fixture = worker(() => Promise.reject(new Error("offline")));
  await fixture.cycle("install");
  await fixture.cycle("activate");
  assert.deepEqual([...fixture.publicAssets.keys()].sort(), [
    "/pwa/icon-192.png",
    "/pwa/offline.css",
    "/pwa/offline.html",
    "/pwa/offline.js",
  ]);
  assert.deepEqual(fixture.removed, ["arca-offline-old"]);
  assert.equal(await fixture.dispatch("/review?lang=es"), "/pwa/offline.html");
  assert.equal(
    await fixture.dispatch("/pwa/offline.css", "cors"),
    "/pwa/offline.css",
  );
  for (const [path, mode, method] of [
    ["/api/reviews", "navigate", "GET"],
    ["/api/events", "cors", "GET"],
    ["/api/login", "navigate", "POST"],
    ["/api", "navigate", "GET"],
    ["/_next/data", "navigate", "GET"],
    ["https://example.net", "navigate", "GET"],
    ["/photo/private", "cors", "GET"],
  ])
    assert.equal(fixture.dispatch(path, mode, method), undefined);
});

test("online navigation preserves server errors and never adds an authenticated response to storage", async () => {
  const privateResponse = new Response("private", { status: 403 });
  const fixture = worker(async (_request, options) => {
    assert.equal(options.cache, "no-store");
    return privateResponse;
  });
  await fixture.cycle("install");
  assert.equal(await fixture.dispatch("/review"), privateResponse);
  assert.equal(fixture.publicAssets.has("/review"), false);
});
