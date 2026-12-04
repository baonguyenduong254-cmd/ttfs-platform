import assert from "node:assert/strict";
import { test } from "node:test";
import worker from "../../worker/index.js";

const ORIGIN = "https://ttfs.example";
const AUDIO_PATH = "/assets/sample.mp3";
const IMAGE_PATH = "/assets/cover.jpg";
const ASSET_BODY = "abcdefghij";
const ETAG = '"fixture-etag"';
const CACHE_CONTROL =
  "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400";

function createHarness(t) {
  const body = new TextEncoder().encode(ASSET_BODY);
  const metadata = { size: body.byteLength, httpEtag: ETAG };
  const objects = new Map([
    ["sample.mp3", metadata],
    ["cover.jpg", metadata],
  ]);
  const calls = { static: [], head: [], get: [], cacheMatch: [], cachePut: [] };
  const entries = new Map();
  const pending = [];

  const cache = {
    async match(request) {
      calls.cacheMatch.push(request.url);
      return entries.get(request.url)?.clone();
    },
    async put(request, response) {
      calls.cachePut.push(request.url);
      entries.set(request.url, response);
    },
  };

  const previousCaches = Object.getOwnPropertyDescriptor(globalThis, "caches");
  Object.defineProperty(globalThis, "caches", {
    configurable: true,
    value: { default: cache },
  });
  t.after(() => {
    if (previousCaches) {
      Object.defineProperty(globalThis, "caches", previousCaches);
    } else {
      delete globalThis.caches;
    }
  });

  const env = {
    ASSETS: {
      async fetch(request) {
        calls.static.push(request);
        return new Response("Static site");
      },
    },
    TTFS_ASSETS: {
      async head(key) {
        calls.head.push(key);
        return objects.get(key) ?? null;
      },
      async get(key, options) {
        calls.get.push({ key, options });
        const object = objects.get(key);
        if (!object) return null;

        const range = options?.range;
        const responseBody = range
          ? body.slice(range.offset, range.offset + range.length)
          : body.slice();

        return { ...object, body: responseBody };
      },
    },
  };

  return {
    calls,
    async fetch(path, init) {
      const ctx = {
        waitUntil(promise) {
          pending.push(promise);
        },
      };
      const response = await worker.fetch(new Request(`${ORIGIN}${path}`, init), env, ctx);
      await Promise.all(pending.splice(0));
      return response;
    },
  };
}

test("delegates requests outside /assets/ to the static site binding", async (t) => {
  const { fetch, calls } = createHarness(t);
  const response = await fetch("/reader/?chapter=1");

  assert.equal(response.status, 200);
  assert.equal(await response.text(), "Static site");
  assert.equal(calls.static.length, 1);
  assert.equal(calls.static[0].url, `${ORIGIN}/reader/?chapter=1`);
  assert.deepEqual(calls.get, []);
  assert.deepEqual(calls.head, []);
});

test("rejects unsupported asset methods", async (t) => {
  const { fetch, calls } = createHarness(t);
  const response = await fetch(IMAGE_PATH, { method: "POST" });

  assert.equal(response.status, 405);
  assert.equal(response.headers.get("Allow"), "GET, HEAD");
  assert.deepEqual(calls.get, []);
  assert.deepEqual(calls.head, []);
});

test("rejects malformed paths and encoded traversal", async (t) => {
  const { fetch, calls } = createHarness(t);

  for (const path of [
    "/assets/",
    "/assets/%",
    "/assets/%2Fcover.jpg",
    "/assets/%2e%2e%2Fcover.jpg",
    "/assets/sub%5Ccover.jpg",
    "/assets/%00",
  ]) {
    const response = await fetch(path);
    assert.equal(response.status, 400, path);
  }

  assert.deepEqual(calls.get, []);
  assert.deepEqual(calls.head, []);
  assert.deepEqual(calls.cacheMatch, []);
});

test("returns 404 for missing GET and HEAD assets", async (t) => {
  const { fetch } = createHarness(t);
  const get = await fetch("/assets/missing.jpg");
  const head = await fetch("/assets/missing.jpg", { method: "HEAD" });

  assert.equal(get.status, 404);
  assert.equal(await get.text(), "Asset not found");
  assert.equal(head.status, 404);
  assert.equal(head.body, null);
});

test("serves and caches a full asset and honors If-None-Match on a cache hit", async (t) => {
  const { fetch, calls } = createHarness(t);
  const first = await fetch(IMAGE_PATH);

  assert.equal(first.status, 200);
  assert.equal(await first.text(), ASSET_BODY);
  assert.equal(first.headers.get("Content-Type"), "image/jpeg");
  assert.equal(first.headers.get("Content-Length"), "10");
  assert.equal(first.headers.get("ETag"), ETAG);
  assert.equal(first.headers.get("Cache-Control"), CACHE_CONTROL);
  assert.equal(first.headers.get("X-TTFS-Asset-Source"), "r2");
  assert.equal(first.headers.get("Access-Control-Allow-Origin"), "*");
  assert.equal(first.headers.get("X-Content-Type-Options"), "nosniff");

  const cached = await fetch(IMAGE_PATH);
  assert.equal(cached.status, 200);
  assert.equal(cached.headers.get("Accept-Ranges"), "bytes");
  assert.equal(await cached.text(), ASSET_BODY);

  const conditional = await fetch(IMAGE_PATH, {
    headers: { "If-None-Match": `"another-tag", W/${ETAG}` },
  });
  assert.equal(conditional.status, 304);
  assert.equal(conditional.body, null);
  assert.equal(conditional.headers.get("ETag"), ETAG);
  assert.deepEqual(calls.get, [{ key: "cover.jpg", options: undefined }]);
  assert.deepEqual(calls.cachePut, [`${ORIGIN}${IMAGE_PATH}`]);
});

test("honors If-None-Match on an asset cache miss", async (t) => {
  const { fetch, calls } = createHarness(t);
  const response = await fetch(IMAGE_PATH, {
    headers: { "If-None-Match": "*" },
  });

  assert.equal(response.status, 304);
  assert.equal(response.body, null);
  assert.equal(response.headers.get("ETag"), ETAG);
  assert.deepEqual(calls.get, [{ key: "cover.jpg", options: undefined }]);
  assert.deepEqual(calls.cachePut, []);
});

test("returns HEAD metadata without fetching or caching a body", async (t) => {
  const { fetch, calls } = createHarness(t);
  const response = await fetch(IMAGE_PATH, {
    method: "HEAD",
    headers: { Range: "bytes=0-3" },
  });

  assert.equal(response.status, 200);
  assert.equal(response.body, null);
  assert.equal(response.headers.get("Content-Type"), "image/jpeg");
  assert.equal(response.headers.get("Content-Length"), "10");
  assert.equal(response.headers.get("Accept-Ranges"), "bytes");
  assert.equal(response.headers.get("ETag"), ETAG);
  assert.equal(response.headers.get("Content-Range"), null);
  assert.deepEqual(calls.head, ["cover.jpg"]);
  assert.deepEqual(calls.get, []);
  assert.deepEqual(calls.cacheMatch, []);
  assert.deepEqual(calls.cachePut, []);
});

test("serves MP3 assets with the audio MIME type and byte-range support", async (t) => {
  const { fetch } = createHarness(t);
  const response = await fetch(AUDIO_PATH);

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Content-Type"), "audio/mpeg");
  assert.equal(response.headers.get("Accept-Ranges"), "bytes");
  assert.equal(await response.text(), ASSET_BODY);
});

test("serves a bounded byte range from R2 even when the full asset is cached", async (t) => {
  const { fetch, calls } = createHarness(t);
  const full = await fetch(AUDIO_PATH);
  assert.equal(await full.text(), ASSET_BODY);

  const response = await fetch(AUDIO_PATH, {
    headers: { Range: "bytes=0-3" },
  });

  assert.equal(response.status, 206);
  assert.equal(await response.text(), "abcd");
  assert.equal(response.headers.get("Content-Range"), "bytes 0-3/10");
  assert.equal(response.headers.get("Content-Length"), "4");
  assert.equal(response.headers.get("Accept-Ranges"), "bytes");
  assert.equal(response.headers.get("Content-Type"), "audio/mpeg");
  assert.equal(response.headers.get("ETag"), ETAG);
  assert.equal(response.headers.get("Cache-Control"), CACHE_CONTROL);
  assert.equal(response.headers.get("X-TTFS-Asset-Source"), "r2");
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), "*");
  assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
  assert.deepEqual(calls.head, ["sample.mp3"]);
  assert.deepEqual(calls.get, [
    { key: "sample.mp3", options: undefined },
    { key: "sample.mp3", options: { range: { offset: 0, length: 4 } } },
  ]);
  assert.deepEqual(calls.cacheMatch, [`${ORIGIN}${AUDIO_PATH}`]);
  assert.deepEqual(calls.cachePut, [`${ORIGIN}${AUDIO_PATH}`]);
});

test("serves the final four bytes for a suffix range", async (t) => {
  const { fetch, calls } = createHarness(t);
  const response = await fetch(AUDIO_PATH, {
    headers: { Range: "bytes=-4" },
  });

  assert.equal(response.status, 206);
  assert.equal(await response.text(), "ghij");
  assert.equal(response.headers.get("Content-Range"), "bytes 6-9/10");
  assert.equal(response.headers.get("Content-Length"), "4");
  assert.deepEqual(calls.get, [
    { key: "sample.mp3", options: { range: { offset: 6, length: 4 } } },
  ]);
  assert.deepEqual(calls.cacheMatch, []);
  assert.deepEqual(calls.cachePut, []);
});

test("rejects out-of-bounds, reversed, and zero-length suffix ranges", async (t) => {
  const { fetch, calls } = createHarness(t);

  for (const range of ["bytes=99-120", "bytes=8-3", "bytes=-0"]) {
    const response = await fetch(AUDIO_PATH, { headers: { Range: range } });

    assert.equal(response.status, 416, range);
    assert.equal(response.headers.get("Content-Range"), "bytes */10");
    assert.equal(response.body, null);
  }

  assert.deepEqual(calls.head, ["sample.mp3", "sample.mp3", "sample.mp3"]);
  assert.deepEqual(calls.get, []);
  assert.deepEqual(calls.cacheMatch, []);
  assert.deepEqual(calls.cachePut, []);
});

test("serves open-ended ranges and clamps oversized end positions", async (t) => {
  const { fetch } = createHarness(t);

  for (const range of ["bytes=6-", "bytes=6-99999999999999999999"]) {
    const response = await fetch(AUDIO_PATH, { headers: { Range: range } });

    assert.equal(response.status, 206, range);
    assert.equal(response.headers.get("Content-Range"), "bytes 6-9/10");
    assert.equal(response.headers.get("Content-Length"), "4");
    assert.equal(await response.text(), "ghij");
  }
});

test("serves a full response for malformed or multiple ranges", async (t) => {
  const { fetch, calls } = createHarness(t);

  for (const range of ["bytes=0-1,4-5", "bytes=-", "bytes=one-four"]) {
    const response = await fetch(AUDIO_PATH, { headers: { Range: range } });

    assert.equal(response.status, 200, range);
    assert.equal(response.headers.get("Content-Range"), null);
    assert.equal(await response.text(), ASSET_BODY);
  }

  assert.deepEqual(calls.head, []);
  assert.deepEqual(calls.get, [{ key: "sample.mp3", options: undefined }]);
  assert.deepEqual(calls.cachePut, [`${ORIGIN}${AUDIO_PATH}`]);
});

test("returns 404 for a valid range on a missing asset without consulting the cache", async (t) => {
  const { fetch, calls } = createHarness(t);
  const response = await fetch("/assets/missing.mp3", {
    headers: { Range: "bytes=0-3" },
  });

  assert.equal(response.status, 404);
  assert.equal(await response.text(), "Asset not found");
  assert.deepEqual(calls.head, ["missing.mp3"]);
  assert.deepEqual(calls.get, []);
  assert.deepEqual(calls.cacheMatch, []);
  assert.deepEqual(calls.cachePut, []);
});
