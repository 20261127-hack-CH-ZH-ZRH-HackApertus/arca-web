import assert from "node:assert/strict";
import test from "node:test";
import { proxyRequest } from "./proxy.ts";

const publicOrigin = "https://catalogue.example";
const upstream = new URL("http://backend.internal");
const config = { publicOrigin, upstream };
const session = "a".repeat(64);
const reviewId = "f159e677-9051-44dd-baee-4247458b6792";

function request(path, options) {
  return new Request(new URL(path, publicOrigin), {
    ...options,
    headers: { cookie: `arca_session=${session}`, ...options?.headers },
  });
}

function mutation(method, headers = {}, body) {
  return { method, headers: { origin: publicOrigin, ...headers }, body };
}

function currentSession() {
  return Response.json({
    role: "demo",
    expires_at: Math.floor(Date.now() / 1000) + 3600,
  });
}

function isSessionCheck(input, init) {
  const req = new Request(input, init);
  if (req.method !== "GET" || new URL(req.url).pathname !== "/api/session")
    return false;
  assert.equal(req.headers.get("cookie"), `arca_session=${session}`);
  assert.equal(req.body, null);
  return true;
}

async function expectLocalRejection(req, status, allowSessionCheck = false) {
  let calls = 0;
  const res = await proxyRequest(req, config, async (input, init) => {
    if (allowSessionCheck && isSessionCheck(input, init))
      return currentSession();
    calls++;
    return Response.json({});
  });
  if (status) assert.equal(res.status, status);
  else assert.ok(res.status >= 400 && res.status < 500);
  assert.equal(calls, 0);
}

test("only the catalogue session cookie reaches the configured API", async () => {
  let observed;
  const original = request("/api/evidence", {
    headers: {
      cookie: `preferences=dark; arca_session=${session}; language=de`,
      authorization: "Bearer example-only",
    },
  });
  const result = await proxyRequest(original, config, async (input, init) => {
    observed = new Request(input, init);
    return Response.json({ dataset: null, training: null, benchmark: null });
  });
  assert.equal(observed.url, new URL("/api/evidence", upstream).href);
  assert.equal(observed.method, "GET");
  assert.equal(observed.headers.get("cookie"), `arca_session=${session}`);
  assert.equal(observed.headers.get("authorization"), null);
  assert.equal(result.status, 200);
  assert.match(result.headers.get("cache-control") ?? "", /no-store/);
  assert.deepEqual(await result.json(), {
    dataset: null,
    training: null,
    benchmark: null,
  });
});

test("training status is a private, read-only endpoint", async () => {
  const path = "/api/training/status";
  const receipt = { training: { status: "running", epoch: 2 } };
  const response = await proxyRequest(
    request(path),
    config,
    async (input, init) => {
      const upstreamRequest = new Request(input, init);
      assert.equal(upstreamRequest.url, new URL(path, upstream).href);
      assert.equal(upstreamRequest.method, "GET");
      assert.equal(
        upstreamRequest.headers.get("cookie"),
        `arca_session=${session}`,
      );
      return Response.json(receipt);
    },
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), receipt);
  await expectLocalRejection(new Request(new URL(path, publicOrigin)), 401);
  await expectLocalRejection(request(path, mutation("POST")), 405);
  await expectLocalRejection(request("/api/training"), 404);
});

test("a fresh demo gets a new session without sending unrelated browser cookies", async () => {
  for (const headers of [{}, { cookie: "language=fr" }]) {
    const req = new Request(
      new URL("/api/session/demo", publicOrigin),
      mutation("POST", headers),
    );
    const res = await proxyRequest(req, config, async (input, init) => {
      assert.equal(new Request(input, init).headers.get("cookie"), null);
      const headers = new Headers();
      headers.append(
        "set-cookie",
        `arca_session=${session}; Path=/; HttpOnly; Secure; SameSite=Strict`,
      );
      headers.append("set-cookie", "preferences=test; Path=/");
      return Response.json({ role: "demo" }, { status: 201, headers });
    });
    assert.equal(res.status, 201);
    const cookies = res.headers.getSetCookie();
    assert.equal(cookies.length, 1);
    assert.ok(cookies[0].startsWith(`arca_session=${session};`));
    assert.match(cookies[0], /httponly/i);
    assert.doesNotMatch(cookies[0], /preferences/i);
  }
});

test("a returning demo sends just its valid session for reuse", async () => {
  const req = request(
    "/api/session/demo",
    mutation("POST", {
      cookie: `language=fr; arca_session=${session}; theme=dark`,
    }),
  );
  const res = await proxyRequest(req, config, async (input, init) => {
    assert.equal(
      new Request(input, init).headers.get("cookie"),
      `arca_session=${session}`,
    );
    return currentSession();
  });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).role, "demo");
  assert.equal(res.headers.getSetCookie().length, 0);
});

test("a malformed or ambiguous demo cookie is rejected before creating a session", async () => {
  for (const cookie of [
    "arca_session=short",
    `arca_session=${session}; arca_session=${session}`,
    `arca_session=${session}, arca_session=${session}`,
  ]) {
    await expectLocalRejection(
      request("/api/session/demo", mutation("POST", { cookie })),
      401,
    );
  }
});

test("writes require the public origin and methods match the route", async () => {
  await expectLocalRejection(request("/api/session/demo", { method: "POST" }));
  await expectLocalRejection(
    request(
      "/api/session/demo",
      mutation("POST", { origin: "https://other.example" }),
    ),
  );
  await expectLocalRejection(request("/api/evidence", mutation("DELETE")));
  await expectLocalRejection(request("/api/unknown"));
});

test("oversized uploads and decisions are rejected before dispatch", async () => {
  const largeImage = new Uint8Array(5 * 1024 * 1024 + 1);
  largeImage.set([0xff, 0xd8, 0xff]);
  await expectLocalRejection(
    request(
      "/api/reviews",
      mutation("POST", { "content-type": "image/jpeg" }, largeImage),
    ),
    413,
    true,
  );
  const decision = JSON.stringify({
    decision: "rejected",
    revision: 2,
    note: "a".repeat(16 * 1024),
  });
  await expectLocalRejection(
    request(
      `/api/reviews/${reviewId}/decision`,
      mutation("POST", { "content-type": "application/json" }, decision),
    ),
    413,
  );
});

test("upstream redirect cannot change the target or redirect the visitor", async () => {
  let redirect;
  const res = await proxyRequest(
    request("/api/taxonomy"),
    config,
    async (input, init) => {
      redirect = new Request(input, init).redirect;
      return Response.redirect("https://other.example/", 307);
    },
  );
  assert.equal(redirect, "manual");
  assert.ok(res.status >= 400);
  assert.equal(res.headers.get("location"), null);
});

test(
  "chat can emit the first NDJSON result while its upstream remains open",
  { timeout: 3000 },
  async () => {
    const firstEvent = '{"type":"trace"}\n';
    const encoder = new TextEncoder();
    let controller;
    const stream = new ReadableStream({
      start(source) {
        controller = source;
        source.enqueue(encoder.encode(firstEvent));
      },
    });
    const req = request(
      "/api/chat/turn",
      mutation(
        "POST",
        { "content-type": "application/json" },
        JSON.stringify({ message: "Review", locale: "en" }),
      ),
    );
    try {
      const res = await proxyRequest(
        req,
        config,
        async () =>
          new Response(stream, {
            headers: { "content-type": "application/x-ndjson" },
          }),
      );
      assert.equal(res.status, 200);
      assert.match(
        res.headers.get("content-type") ?? "",
        /application\/x-ndjson/,
      );
      const reader = res.body.getReader();
      assert.equal(
        new TextDecoder().decode((await reader.read()).value),
        firstEvent,
      );
      controller.close();
      assert.equal((await reader.read()).done, true);
      reader.releaseLock();
    } finally {
      if (!stream.locked) await stream.cancel();
    }
  },
);

test("a visitor can upload a titled image and submit its review decision", async () => {
  const title = "Écouteurs – Zürich";
  const png = Uint8Array.from(
    Buffer.from(
      "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000b49444154789c636000020000050001a5f645400000000049454e44ae426082",
      "hex",
    ),
  );
  const sent = [];
  let sessionChecks = 0;
  async function forward(input, init) {
    if (isSessionCheck(input, init)) {
      sessionChecks++;
      return currentSession();
    }
    const req = new Request(input, init);
    sent.push({
      path: new URL(req.url).pathname,
      method: req.method,
      headers: req.headers,
      body: new Uint8Array(await req.arrayBuffer()),
    });
    return Response.json(
      { id: reviewId, revision: sent.length },
      { status: sent.length === 1 ? 201 : 200 },
    );
  }

  const uploaded = await proxyRequest(
    request(
      "/api/reviews",
      mutation(
        "POST",
        {
          "content-type": "image/png",
          "x-product-title": encodeURIComponent(title).replace(
            /%[0-9A-F]{2}/g,
            (byte) => byte.toLowerCase(),
          ),
        },
        png,
      ),
    ),
    config,
    forward,
  );
  assert.equal(sessionChecks, 1);
  assert.equal(uploaded.status, 201);
  const first = await uploaded.json();
  assert.equal(first.id, reviewId);
  assert.equal(sent[0].method, "POST");
  assert.equal(sent[0].path, "/api/reviews");
  assert.equal(sent[0].headers.get("origin"), publicOrigin);
  assert.equal(
    sent[0].headers.get("x-product-title"),
    encodeURIComponent(title),
  );
  assert.equal(sent[0].headers.get("content-type"), "image/png");
  assert.deepEqual(sent[0].body, png);

  const decision = JSON.stringify({
    decision: "approved",
    revision: first.revision,
  });
  const path = `/api/reviews/${first.id}/decision`;
  const decided = await proxyRequest(
    request(
      path,
      mutation("POST", { "content-type": "application/json" }, decision),
    ),
    config,
    forward,
  );
  assert.deepEqual(await decided.json(), { id: reviewId, revision: 2 });
  assert.equal(sent[1].method, "POST");
  assert.equal(sent[1].path, path);
  assert.equal(sent[1].headers.get("origin"), publicOrigin);
  assert.equal(sent[1].headers.get("content-type"), "application/json");
  assert.equal(new TextDecoder().decode(sent[1].body), decision);
});

test("logout expires the session on both public HTTPS and local HTTP", async () => {
  for (const origin of [publicOrigin, "http://localhost"]) {
    const req = new Request(new URL("/api/session", origin), {
      method: "DELETE",
      headers: { origin, cookie: `arca_session=${session}` },
    });
    const res = await proxyRequest(
      req,
      { upstream, publicOrigin: origin },
      async () =>
        new Response(null, {
          status: 204,
          headers: {
            "set-cookie":
              "arca_session=; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/",
          },
        }),
    );
    assert.equal(res.status, 204);
    const cookies = res.headers.getSetCookie();
    assert.equal(cookies.length, 1);
    const attrs = cookies[0]
      .toLowerCase()
      .split(";")
      .map((item) => item.trim());
    for (const attr of [
      "arca_session=",
      "path=/",
      "httponly",
      "samesite=strict",
      "max-age=0",
    ])
      assert.ok(attrs.includes(attr), attr);
    assert.equal(attrs.includes("secure"), origin.startsWith("https:"));
  }
});

test("a non-image upload with an image MIME is rejected locally", async () => {
  await expectLocalRejection(
    request(
      "/api/reviews",
      mutation("POST", { "content-type": "image/png" }, "Sample note"),
    ),
    415,
    true,
  );
});

test("private routes require one well-formed session before inspecting an upload", async () => {
  for (const cookie of [
    null,
    "arca_session=short",
    `arca_session=${session}; arca_session=${session}`,
  ]) {
    const headers = new Headers({
      origin: publicOrigin,
      "content-type": "image/png",
    });
    if (cookie) headers.set("cookie", cookie);
    const req = new Request(new URL("/api/reviews", publicOrigin), {
      method: "POST",
      headers,
      body: "unused",
    });
    let inspected = false;
    Object.defineProperty(req, "body", {
      get() {
        inspected = true;
        return null;
      },
    });
    await expectLocalRejection(req, 401);
    assert.equal(inspected, false);
  }
  for (const path of [
    "/api/evidence",
    "/api/session",
    "/api/reviews",
    "/api/taxonomy",
  ]) {
    await expectLocalRejection(new Request(new URL(path, publicOrigin)), 401);
  }
});

test("an expired but well-formed session is rejected before reading the image", async () => {
  const req = request(
    "/api/reviews",
    mutation("POST", { "content-type": "image/png" }, "unused"),
  );
  let inspected = false;
  Object.defineProperty(req, "body", {
    get() {
      inspected = true;
      return null;
    },
  });
  let checks = 0;
  const res = await proxyRequest(req, config, async (input, init) => {
    assert.ok(isSessionCheck(input, init));
    checks++;
    return Response.json({ error: "unauthorized" }, { status: 401 });
  });
  assert.equal(res.status, 401);
  assert.equal(checks, 1);
  assert.equal(inspected, false);
});

function startPendingUpload(forward) {
  let controller;
  const stream = new ReadableStream({
    start(source) {
      controller = source;
    },
  });
  const req = request("/api/reviews", {
    ...mutation("POST", { "content-type": "image/png" }, stream),
    duplex: "half",
  });
  const response = proxyRequest(req, config, forward);
  return {
    response,
    finish() {
      controller.enqueue(Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10));
      controller.close();
    },
  };
}

test(
  "upload capacity returns after four controlled readers finish",
  { timeout: 3000 },
  async () => {
    const forward = async (input, init) =>
      isSessionCheck(input, init)
        ? currentSession()
        : Response.json({ id: reviewId }, { status: 201 });
    const pending = Array.from({ length: 4 }, () =>
      startPendingUpload(forward),
    );
    try {
      const fifth = await proxyRequest(
        request(
          "/api/reviews",
          mutation(
            "POST",
            { "content-type": "image/png" },
            Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10),
          ),
        ),
        config,
        forward,
      );
      assert.equal(fifth.status, 429);
      assert.match(fifth.headers.get("retry-after") ?? "", /^[1-9][0-9]*$/);
    } finally {
      for (const item of pending) item.finish();
      const completed = await Promise.all(pending.map((item) => item.response));
      assert.deepEqual(
        completed.map((res) => res.status),
        [201, 201, 201, 201],
      );
    }
    const next = startPendingUpload(forward);
    next.finish();
    assert.equal((await next.response).status, 201);
  },
);

test(
  "an upload reader has its own 15-second deadline",
  { timeout: 3000 },
  async () => {
    const original = AbortSignal.timeout;
    const timers = new Map();
    const dispatch = [];
    AbortSignal.timeout = (duration) => {
      const controller = new AbortController();
      timers.set(duration, controller);
      return controller.signal;
    };
    try {
      const pending = startPendingUpload(async (input, init) => {
        const req = new Request(input, init);
        dispatch.push(req.method);
        return isSessionCheck(input, init)
          ? currentSession()
          : Response.json({});
      });
      await new Promise((resolve) => setTimeout(resolve, 0));
      const deadline = timers.get(15_000);
      assert.ok(deadline);
      deadline.abort();
      assert.equal((await pending.response).status, 408);
      assert.deepEqual(dispatch, ["GET"]);
      assert.notEqual(timers.get(120_000)?.signal.aborted, true);
    } finally {
      AbortSignal.timeout = original;
    }
  },
);
