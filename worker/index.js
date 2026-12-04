const ASSET_PREFIX = "/assets/";
const CACHE_CONTROL =
  "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400";

const CONTENT_TYPES = new Map([
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".png", "image/png"],
  [".webp", "image/webp"],
  [".svg", "image/svg+xml"],
  [".avif", "image/avif"],
  [".gif", "image/gif"],
  [".mp4", "video/mp4"],
  [".mp3", "audio/mpeg"],
  [".m4a", "audio/mp4"],
  [".ogg", "audio/ogg"],
  [".wav", "audio/wav"],
  [".json", "application/json; charset=utf-8"],
]);

function matchesIfNoneMatch(value, etag) {
  if (!value) return false;
  if (value.trim() === "*") return true;
  if (!etag) return false;

  const strongTag = etag.replace(/^W\//, "");
  const tags = value.match(/(?:W\/)?"[^"]*"|[^,"]+/g) ?? [];
  return tags.some((tag) => tag.trim().replace(/^W\//, "") === strongTag);
}

function objectEtag(object) {
  return object.httpEtag ||
    (object.etag ? `"${object.etag.replace(/^"+|"+$/g, "")}"` : undefined);
}

function assetHeaders(etag) {
  const headers = new Headers({
    "Cache-Control": CACHE_CONTROL,
    "Access-Control-Allow-Origin": "*",
    "X-TTFS-Asset-Source": "r2",
  });
  if (etag) headers.set("ETag", etag);
  return headers;
}

function contentHeaders(key, object, etag, length = object.size) {
  const extension = key.match(/\.[^./]+$/)?.[0].toLowerCase();
  const contentType = object.httpMetadata?.contentType ||
    CONTENT_TYPES.get(extension) ||
    "application/octet-stream";

  const headers = assetHeaders(etag);
  headers.set("Content-Type", contentType);
  headers.set("Content-Length", String(length));
  headers.set("Accept-Ranges", "bytes");
  headers.set("X-Content-Type-Options", "nosniff");
  return headers;
}

function notModified(etag) {
  return new Response(null, { status: 304, headers: assetHeaders(etag) });
}

function assetNotFound(method) {
  return new Response(method === "HEAD" ? null : "Asset not found", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

function parseRange(value) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(value?.trim() ?? "");
  if (!match || (!match[1] && !match[2])) return null;

  return {
    start: match[1] ? BigInt(match[1]) : null,
    end: match[2] ? BigInt(match[2]) : null,
  };
}

function resolveRange(range, size) {
  if (size === 0) return null;

  const total = BigInt(size);
  const last = total - 1n;

  if (range.start === null) {
    if (range.end === 0n) return null;

    const length = range.end < total ? range.end : total;
    return { offset: Number(total - length), length: Number(length) };
  }

  if (range.start >= total || (range.end !== null && range.start > range.end)) {
    return null;
  }

  const end = range.end === null || range.end > last ? last : range.end;
  return { offset: Number(range.start), length: Number(end - range.start + 1n) };
}

export default {
  async fetch(request, env, ctx) {
    const pathname = request.url.match(/^https?:\/\/[^/?#]+([^?#]*)/i)?.[1] ?? "";
    if (!pathname.startsWith(ASSET_PREFIX)) {
      return env.ASSETS.fetch(request);
    }

    const { method } = request;
    if (method !== "GET" && method !== "HEAD") {
      return new Response("Method Not Allowed", {
        status: 405,
        headers: { Allow: "GET, HEAD" },
      });
    }

    let key;
    try {
      key = decodeURIComponent(pathname.slice(ASSET_PREFIX.length));
    } catch {
      return new Response("Invalid asset path", { status: 400 });
    }

    if (
      !key ||
      key.startsWith("/") ||
      key.includes("\\") ||
      key.includes("\0") ||
      key.split("/").includes("..")
    ) {
      return new Response("Invalid asset path", { status: 400 });
    }

    const ifNoneMatch = request.headers.get("If-None-Match");
    const range = method === "GET" ? parseRange(request.headers.get("Range")) : null;

    if (range) {
      const metadata = await env.TTFS_ASSETS.head(key);
      if (!metadata) return assetNotFound(method);

      const etag = objectEtag(metadata);
      if (matchesIfNoneMatch(ifNoneMatch, etag)) return notModified(etag);

      const byteRange = resolveRange(range, metadata.size);
      if (!byteRange) {
        const headers = assetHeaders(etag);
        headers.set("Accept-Ranges", "bytes");
        headers.set("Content-Range", `bytes */${metadata.size}`);
        return new Response(null, { status: 416, headers });
      }

      const partial = await env.TTFS_ASSETS.get(key, { range: byteRange });
      if (!partial) return assetNotFound(method);

      const partialEtag = objectEtag(partial);
      if (
        (partial.size === undefined || partial.size === metadata.size) &&
        (!partialEtag || partialEtag === etag)
      ) {
        const { offset, length } = byteRange;
        const headers = contentHeaders(key, metadata, etag, length);
        headers.set("Content-Range", `bytes ${offset}-${offset + length - 1}/${metadata.size}`);
        return new Response(partial.body, { status: 206, headers });
      }

      await partial.body?.cancel?.();
    }

    const cache = !range && typeof caches !== "undefined" && caches.default;
    let cacheKey;

    if (method === "GET" && cache) {
      const url = new URL(request.url);
      cacheKey = new Request(url.toString(), { method: "GET" });
      const cached = await cache.match(cacheKey);

      if (cached) {
        const etag = cached.headers.get("ETag");
        if (matchesIfNoneMatch(ifNoneMatch, etag)) return notModified(etag);
        if (cached.headers.get("Accept-Ranges") === "bytes") return cached;

        const headers = new Headers(cached.headers);
        headers.set("Accept-Ranges", "bytes");
        return new Response(cached.body, {
          status: cached.status,
          statusText: cached.statusText,
          headers,
        });
      }
    }

    const object = method === "HEAD"
      ? await env.TTFS_ASSETS.head(key)
      : await env.TTFS_ASSETS.get(key);

    if (!object) return assetNotFound(method);

    const etag = objectEtag(object);
    if (matchesIfNoneMatch(ifNoneMatch, etag)) return notModified(etag);

    const headers = contentHeaders(key, object, etag);

    if (method === "HEAD") {
      return new Response(null, { status: 200, headers });
    }

    const response = new Response(object.body, { status: 200, headers });
    if (cacheKey) ctx?.waitUntil?.(cache.put(cacheKey, response.clone()));
    return response;
  },
};
