import { createHash } from 'node:crypto';
import { createReadStream, promises as fs } from 'node:fs';
import path from 'node:path';

const BYTES_PER_MB = 1_000_000;
const FREE_TIER_MB = 10_000;
const ACCOUNT_LIMIT_MB = 9_500;
const CONCURRENCY = 6;
const MAX_RETRIES = 3;

const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
const token = process.env.CLOUDFLARE_API_TOKEN?.trim();

const mimeTypes = new Map([
  ['.avif', 'image/avif'],
  ['.css', 'text/css'],
  ['.gif', 'image/gif'],
  ['.glb', 'model/gltf-binary'],
  ['.gltf', 'model/gltf+json'],
  ['.html', 'text/html'],
  ['.ico', 'image/x-icon'],
  ['.jpeg', 'image/jpeg'],
  ['.jpg', 'image/jpeg'],
  ['.js', 'text/javascript'],
  ['.json', 'application/json'],
  ['.m4a', 'audio/mp4'],
  ['.mjs', 'text/javascript'],
  ['.mp3', 'audio/mpeg'],
  ['.mp4', 'video/mp4'],
  ['.ogg', 'audio/ogg'],
  ['.ogv', 'video/ogg'],
  ['.otf', 'font/otf'],
  ['.pdf', 'application/pdf'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.ttf', 'font/ttf'],
  ['.txt', 'text/plain'],
  ['.vtt', 'text/vtt'],
  ['.wasm', 'application/wasm'],
  ['.wav', 'audio/wav'],
  ['.webm', 'video/webm'],
  ['.webp', 'image/webp'],
  ['.woff', 'font/woff'],
  ['.woff2', 'font/woff2'],
  ['.xml', 'application/xml'],
]);

function redact(message) {
  return token ? message.replaceAll(token, '[REDACTED]') : message;
}

function parseArgs(args) {
  const options = {
    dryRun: false,
    bucket: process.env.R2_BUCKET || 'ttfs-assets',
    source: 'site/assets',
    maxMB: 5000,
    force: false,
    help: false,
  };

  for (let index = 0; index < args.length; index += 1) {
    const flag = args[index];
    switch (flag) {
      case '--dry-run':
        options.dryRun = true;
        break;
      case '--force':
        options.force = true;
        break;
      case '--help':
        options.help = true;
        break;
      case '--bucket':
      case '--source':
      case '--max-mb': {
        const value = args[index + 1];
        if (!value?.trim() || value.startsWith('--')) {
          throw new Error(`${flag} requires a value.`);
        }
        index += 1;
        if (flag === '--bucket') options.bucket = value;
        if (flag === '--source') options.source = value;
        if (flag === '--max-mb') {
          options.maxMB = Number(value);
          if (!Number.isFinite(options.maxMB) || options.maxMB < 0) {
            throw new Error('--max-mb requires a finite, non-negative number.');
          }
        }
        break;
      }
      default:
        throw new Error(`Unknown option ${flag}. Run with --help for usage.`);
    }
  }

  return options;
}

async function scanAssets(source) {
  const assets = [];
  const root = path.resolve(source);

  async function scanDirectory(directory) {
    const entries = await fs.readdir(directory, { withFileTypes: true });
    entries.sort((left, right) => left.name.localeCompare(right.name));

    for (const entry of entries) {
      const filename = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        await scanDirectory(filename);
        continue;
      }
      if (!entry.isFile()) continue;

      const key = path.relative(root, filename).split(path.sep).join('/');
      const hash = createHash('md5');
      let size = 0;
      for await (const chunk of createReadStream(filename)) {
        hash.update(chunk);
        size += chunk.length;
      }

      assets.push({
        filename,
        key,
        size,
        md5: hash.digest('hex'),
        mime: mimeTypes.get(path.extname(key).toLowerCase()) ?? 'application/octet-stream',
      });
    }
  }

  await scanDirectory(root);
  return assets;
}

function cloudflareRequest(url, options = {}) {
  return fetch(url, {
    ...options,
    redirect: 'error',
    headers: {
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
}

async function readCloudflareResponse(response, operation) {
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(`${operation} failed with HTTP ${response.status}.`);
  }

  const json = await response.json().catch(() => null);
  if (json?.success !== true) {
    throw new Error(`${operation} did not return a successful Cloudflare API response.`);
  }
  return json;
}

async function getAccountPayloadBytes(r2Url) {
  const response = await cloudflareRequest(`${r2Url}/metrics`);
  if (response.status === 403) {
    await response.body?.cancel();
    console.warn('Warning: R2 metrics returned HTTP 403. Account-wide storage could not be verified.');
    return null;
  }

  const { result } = await readCloudflareResponse(response, 'Reading R2 metrics');
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new Error('R2 metrics did not return account storage data.');
  }

  let bytes = 0;
  for (const storageClass of ['standard', 'infrequentAccess']) {
    for (const state of ['published', 'uploaded']) {
      const payloadSize = result[storageClass]?.[state]?.payloadSize ?? 0;
      if (!Number.isSafeInteger(payloadSize) || payloadSize < 0) {
        throw new Error('R2 metrics returned an invalid payload size.');
      }
      bytes += payloadSize;
    }
  }
  return bytes;
}

async function listObjects(objectsUrl) {
  const objects = new Map();
  const seenCursors = new Set();
  let cursor;

  do {
    const url = new URL(objectsUrl);
    url.searchParams.set('per_page', '1000');
    if (cursor) url.searchParams.set('cursor', cursor);

    const response = await cloudflareRequest(url);
    const json = await readCloudflareResponse(response, 'Listing R2 objects');
    const page = Array.isArray(json.result) ? json.result : (json.result?.objects ?? []);

    for (const object of page) {
      if (typeof object.key !== 'string' || !Number.isSafeInteger(object.size) || object.size < 0) {
        throw new Error('R2 returned invalid object metadata.');
      }
      objects.set(object.key, object);
    }

    if (!json.result_info?.is_truncated) break;
    cursor = json.result_info?.cursor;
    if (typeof cursor !== 'string' || !cursor || seenCursors.has(cursor)) {
      throw new Error('R2 returned a missing or repeated pagination cursor.');
    }
    seenCursors.add(cursor);
  } while (cursor);

  return objects;
}

async function uploadAsset(objectsUrl, asset) {
  const { key, filename, size, md5, mime } = asset;
  const body = await fs.readFile(filename);
  if (body.length !== size || createHash('md5').update(body).digest('hex') !== md5) {
    throw new Error(`Local file changed after scanning: ${JSON.stringify(key)}.`);
  }

  const encodedKey = key.split('/').map(encodeURIComponent).join('/');
  const operation = `Uploading ${JSON.stringify(key)}`;

  for (let attempt = 0; ; attempt += 1) {
    const response = await cloudflareRequest(`${objectsUrl}/${encodedKey}`, {
      method: 'PUT',
      headers: { 'Content-Type': mime },
      body,
    });

    const retryable = response.status === 429 || response.status >= 500;
    if (!retryable || attempt === MAX_RETRIES) {
      await readCloudflareResponse(response, operation);
      return;
    }

    const retryAfter = response.headers.get('retry-after');
    const seconds = retryAfter === null ? NaN : Number(retryAfter);
    const serverDelay = Number.isFinite(seconds)
      ? seconds * 1000
      : Date.parse(retryAfter ?? '') - Date.now();
    const delay = Math.max(1000 * 2 ** attempt, Math.min(serverDelay || 0, 60_000));

    await response.body?.cancel();
    await new Promise(resolve => setTimeout(resolve, delay));
  }
}

async function uploadChanges(objectsUrl, changes, summary) {
  let next = 0;
  let failure;

  async function uploadNext() {
    while (!failure && next < changes.length) {
      const { asset } = changes[next++];
      try {
        await uploadAsset(objectsUrl, asset);
        summary.uploaded += 1;
      } catch (error) {
        failure ??= error;
      }
    }
  }

  const workers = Math.min(CONCURRENCY, changes.length);
  await Promise.all(Array.from({ length: workers }, uploadNext));
  if (failure) throw failure;
}

function round(value) {
  return Number(value.toFixed(2));
}

function printSummary(summary) {
  console.log(redact(JSON.stringify(summary, null, 2)));
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(`Usage: node tools/sync-r2-assets.mjs [options]

  --dry-run        Scan and, with credentials, preview the remote diff
  --bucket <name>  R2 bucket (default: R2_BUCKET or ttfs-assets)
  --source <dir>   Local directory (default: site/assets)
  --max-mb <num>   Maximum local size in decimal MB (default: 5000)
  --force          Include unchanged files in the upload plan
  --help           Show this help`);
    return;
  }

  const credentialsAvailable = Boolean(accountId && token);
  if (!options.dryRun && !credentialsAvailable) {
    throw new Error('Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN before uploading.');
  }

  const assets = await scanAssets(options.source);
  const localBytes = assets.reduce((total, asset) => total + asset.size, 0);
  const totalLocalMB = localBytes / BYTES_PER_MB;
  if (totalLocalMB > options.maxMB) {
    throw new Error(`Local assets total ${totalLocalMB.toFixed(2)} MB and exceed --max-mb ${options.maxMB}.`);
  }

  const summary = {
    scanned: assets.length,
    uploaded: 0,
    skipped: 0,
    totalLocalMB: round(totalLocalMB),
    estimatedAccountR2PercentOf10GBFreeTier: null,
  };

  if (!credentialsAvailable) {
    console.log('Dry run (local scan only; Cloudflare credentials are incomplete or missing).');
    printSummary(summary);
    return;
  }

  const r2Url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/r2`;
  const objectsUrl = `${r2Url}/buckets/${encodeURIComponent(options.bucket)}/objects`;
  const [accountBytes, remoteObjects] = await Promise.all([
    getAccountPayloadBytes(r2Url),
    listObjects(objectsUrl),
  ]);

  const changes = [];
  let growthBytes = 0;
  for (const asset of assets) {
    const remote = remoteObjects.get(asset.key);
    const etag = remote?.etag?.replace(/^"(.*)"$/, '$1').toLowerCase();
    const unchanged = remote?.size === asset.size && etag === asset.md5;
    if (unchanged && !options.force) {
      summary.skipped += 1;
      continue;
    }

    const change = unchanged ? 'force' : remote ? 'update' : 'new';
    changes.push({ asset, change });
    // A concurrent upload can grow storage before a smaller replacement finishes.
    growthBytes += Math.max(0, asset.size - (remote?.size ?? 0));
  }

  if (accountBytes !== null) {
    const listedBucketBytes = [...remoteObjects.values()]
      .reduce((total, object) => total + object.size, 0);
    const projectedMB = (Math.max(accountBytes, listedBucketBytes) + growthBytes) / BYTES_PER_MB;
    if (projectedMB > ACCOUNT_LIMIT_MB) {
      throw new Error(`Estimated account R2 payload is ${projectedMB.toFixed(2)} MB and exceeds the ${ACCOUNT_LIMIT_MB} MB limit.`);
    }
    summary.estimatedAccountR2PercentOf10GBFreeTier = round(projectedMB / FREE_TIER_MB * 100);
  }

  if (options.dryRun) {
    console.log(`Dry run (${changes.length} planned uploads).`);
    for (const { asset, change } of changes) {
      console.log(redact(`${change} ${JSON.stringify(asset.key)} (${asset.size} bytes)`));
    }
    printSummary(summary);
    return;
  }

  try {
    await uploadChanges(objectsUrl, changes, summary);
  } finally {
    printSummary(summary);
  }
}

main().catch(error => {
  console.error(redact(`Error: ${error.message}`));
  process.exitCode = 1;
});
