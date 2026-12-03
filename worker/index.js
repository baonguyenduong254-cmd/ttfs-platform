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

function assetHeaders(etag) {
  const headers = new Headers({
    "Cache-Control": CACHE_CONTROL,
    "Access-Control-Allow-Origin": "*",
    "X-TTFS-Asset-Source": "r2",
  });
  if (etag) headers.set("ETag", etag);
  return headers;
}

function notModified(etag) {
  return new Response(null, { status: 304, headers: assetHeaders(etag) });
}

export default {
  async fetch(request, env, ctx) {
    // Validate the path as delivered. Request construction or upstream URL
    // normalization can erase dot segments or backslashes before fetch runs.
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
    const cache = typeof caches !== "undefined" && caches.default;
    let cacheKey;

    if (method === "GET" && cache) {
      const url = new URL(request.url);
      cacheKey = new Request(url.toString(), { method: "GET" });
      const cached = await cache.match(cacheKey);

      if (cached) {
        const etag = cached.headers.get("ETag");
        return matchesIfNoneMatch(ifNoneMatch, etag) ? notModified(etag) : cached;
      }
    }

    const object = method === "HEAD"
      ? await env.TTFS_ASSETS.head(key)
      : await env.TTFS_ASSETS.get(key);

    if (!object) {
      return new Response(method === "HEAD" ? null : "Asset not found", {
        status: 404,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    const etag = object.httpEtag ||
      (object.etag ? `"${object.etag.replace(/^"+|"+$/g, "")}"` : undefined);

    if (matchesIfNoneMatch(ifNoneMatch, etag)) return notModified(etag);

    const extension = key.match(/\.[^./]+$/)?.[0].toLowerCase();
    const contentType = object.httpMetadata?.contentType ||
      CONTENT_TYPES.get(extension) ||
      "application/octet-stream";

    const headers = assetHeaders(etag);
    headers.set("Content-Type", contentType);
    headers.set("Content-Length", String(object.size));
    headers.set("X-Content-Type-Options", "nosniff");

    if (method === "HEAD") {
      return new Response(null, { status: 200, headers });
    }

    const response = new Response(object.body, { status: 200, headers });
    if (cacheKey) ctx?.waitUntil?.(cache.put(cacheKey, response.clone()));
    return response;
  },
};
