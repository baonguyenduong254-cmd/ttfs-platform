import test from "node:test";
import assert from "node:assert/strict";
import worker from "../../worker/index.js";

const ORIGIN = "https://ttfs.example";
const KEY = "entry-wallpaper.jpg";
const ASSET_URL = `${ORIGIN}/assets/${KEY}`;
const BODY = "wallpaper";
const ETAG = '"wallpaper-v1"';
const CACHE_CONTROL =
  "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400";

function createMocks() {
  const calls = [];
  const metadata = { etag: "wallpaper-v1", size: BODY.length };
  const env = {
    TTFS_ASSETS: {
      async get(key) {
        calls.push(["get", key]);
        return key === KEY ? { ...metadata, body: BODY } : null;
      },
      async head(key) {
        calls.push(["head", key]);
        return key === KEY ? metadata : null;
      },
    },
    ASSETS: {
      async fetch(request) {
        calls.push(["fetch", request]);
        return new Response("Static site");
      },
    },
  };
  const ctx = {
    waitUntil(promise) {
      calls.push(["waitUntil", promise]);
    },
  };
  return { env, ctx, calls };
}

test("GET serves the R2 body and asset headers", async () => {
  const { env, ctx, calls } = createMocks();
  const response = await worker.fetch(new Request(ASSET_URL), env, ctx);

  assert.equal(response.status, 200);
  assert.equal(await response.text(), BODY);
  assert.equal(response.headers.get("Content-Type"), "image/jpeg");
  assert.equal(response.headers.get("Content-Length"), String(BODY.length));
  assert.equal(response.headers.get("ETag"), ETAG);
  assert.equal(response.headers.get("Cache-Control"), CACHE_CONTROL);
  assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(response.headers.get("X-TTFS-Asset-Source"), "r2");
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), "*");
  assert.deepEqual(calls, [["get", KEY]]);
});

test("If-None-Match returns an empty 304 for exact, weak, listed, and wildcard matches", async () => {
  const { env, ctx } = createMocks();

  for (const value of [ETAG, `W/${ETAG}`, `"other", W/${ETAG}`, "*"]) {
    const request = new Request(ASSET_URL, {
      headers: { "If-None-Match": value },
    });
    const response = await worker.fetch(request, env, ctx);

    assert.equal(response.status, 304, value);
    assert.equal(response.body, null);
    assert.equal(await response.text(), "");
    assert.equal(response.headers.get("ETag"), ETAG);
    assert.equal(response.headers.get("Cache-Control"), CACHE_CONTROL);
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), "*");
    assert.equal(response.headers.get("X-TTFS-Asset-Source"), "r2");
  }
});

test("HEAD fetches only R2 metadata and returns headers with an empty body", async () => {
  const { env, ctx, calls } = createMocks();
  const request = new Request(ASSET_URL, { method: "HEAD" });
  const response = await worker.fetch(request, env, ctx);

  assert.equal(response.status, 200);
  assert.equal(response.body, null);
  assert.equal(await response.text(), "");
  assert.equal(response.headers.get("Content-Type"), "image/jpeg");
  assert.equal(response.headers.get("Content-Length"), String(BODY.length));
  assert.equal(response.headers.get("ETag"), ETAG);
  assert.equal(response.headers.get("Cache-Control"), CACHE_CONTROL);
  assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(response.headers.get("X-TTFS-Asset-Source"), "r2");
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), "*");
  assert.deepEqual(calls, [["head", KEY]]);
});

test("a missing R2 key returns 404 with a plain-text response", async () => {
  const { env, ctx, calls } = createMocks();
  const response = await worker.fetch(
    new Request(`${ORIGIN}/assets/missing.jpg`),
    env,
    ctx,
  );

  assert.equal(response.status, 404);
  assert.equal(response.headers.get("Content-Type"), "text/plain; charset=utf-8");
  assert.equal(await response.text(), "Asset not found");
  assert.deepEqual(calls, [["get", "missing.jpg"]]);
});

test("traversal and invalid asset paths return 400 before accessing a binding", async () => {
  const { env, ctx, calls } = createMocks();
  const paths = [
    "/assets/../secret",
    "/assets/%2e%2e/secret",
    "/assets/a\\b",
    "/assets/a%5Cb",
    "/assets/%2E%2E%2Fsecret",
    "/assets/",
    "/assets/%2Fsecret",
    "/assets/a%00b",
    "/assets/%ZZ",
  ];

  for (const path of paths) {
    // Preserve the input string so Request construction cannot normalize it.
    const request = { url: `${ORIGIN}${path}`, method: "GET", headers: new Headers() };
    const response = await worker.fetch(request, env, ctx);
    assert.equal(response.status, 400, path);
  }

  assert.deepEqual(calls, []);
});

test("POST to an asset returns 405 and lists the allowed methods", async () => {
  const { env, ctx, calls } = createMocks();
  const request = new Request(`${ORIGIN}/assets/x.jpg`, { method: "POST" });
  const response = await worker.fetch(request, env, ctx);

  assert.equal(response.status, 405);
  assert.equal(response.headers.get("Allow"), "GET, HEAD");
  assert.deepEqual(calls, []);
});

test("non-asset requests delegate to ASSETS with the original request", async () => {
  const { env, ctx, calls } = createMocks();
  const request = new Request(`${ORIGIN}/index.html`);
  const response = await worker.fetch(request, env, ctx);

  assert.equal(response.status, 200);
  assert.equal(await response.text(), "Static site");
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "fetch");
  assert.strictEqual(calls[0][1], request);
});
