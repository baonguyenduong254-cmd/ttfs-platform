# Cloudflare deploy and handover

## Architecture

Workers Static Assets serves the TTFS site shell. The Worker handles `/assets/*`
and checks `caches.default` before reading from the R2 bucket `ttfs-assets`.
Asset responses use `s-maxage=3600` for a one-hour edge cache window. Use a new
asset filename and update its reference when a replacement must appear immediately.

GitHub Actions tests the site, syncs R2 assets, and deploys the Worker with
Wrangler 4. A matching push to `main` starts a deploy. The workflow can also be
run manually from the Actions tab.

## Free Tier and billing

- The storage baseline is `567.74 MB` in `tfam-assets` plus `15.92 MB` in
  `ttfs-assets`, or approximately `583.66 MB` of `10 GB` (5.84%). R2 Standard
  includes 10 GB-month of storage, 1 million Class A operations, and 10 million
  Class B operations per month. [R2 pricing](https://developers.cloudflare.com/r2/pricing/)
- Workers Static Assets requests are free and unlimited. Requests that invoke
  the Worker, including `/assets/*`, count toward Workers usage. An edge cache
  hit avoids an R2 read. [Static Assets billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)
- Standard GitHub-hosted Actions runners are free and unlimited for public
  repositories. [GitHub-hosted runners](https://docs.github.com/en/actions/how-tos/write-workflows/choose-where-workflows-run/choose-the-runner-for-a-job)
- The sync script defaults to a `5000 MB` local cap and blocks uploads when
  account payload plus planned storage growth exceeds `9500 MB`. Shrinking
  replacements do not offset concurrent growth in this estimate. Account
  metrics can lag. An HTTP 403 emits a warning, leaves the account estimate
  unavailable, and allows the sync to continue. Check R2 usage in the Cloudflare
  dashboard when the account estimate is unavailable. The storage check covers
  payload only. Review operation usage separately. [R2 account metrics](https://developers.cloudflare.com/api/resources/r2/subresources/buckets/subresources/metrics/methods/list/)

## Required GitHub secrets

In the repository, open **Settings → Secrets and variables → Actions** and add
these repository secrets.

| Secret | Value |
| --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` | The Cloudflare account ID that owns the Worker and `ttfs-assets` |
| `CLOUDFLARE_API_TOKEN` | A token scoped to that account with `Workers Scripts: Edit`, `Workers R2 Storage: Edit`, and `Account Settings: Read` |

Store the token in GitHub Secrets and in the client's credential manager.

## Update assets directly

From the repository root, add or replace files in `site/assets/`. With Node 22+
and both Cloudflare credentials set in your local environment, run:

```sh
node tools/sync-r2-assets.mjs --dry-run
node tools/sync-r2-assets.mjs
```

Without credentials, the first command checks the local files and size only.
With credentials, it previews new and changed objects. The sync preserves paths
relative to `site/assets/`, skips objects with matching MD5 and byte size, and
keeps remote-only objects. Commit asset changes through the usual GitHub
workflow so the repository reflects what was uploaded.

Use the following command to re-upload all local objects, including objects
with matching hashes:

```sh
node tools/sync-r2-assets.mjs --force
```

For a forced sync followed by a Worker deployment, open **Actions → Deploy TTFS
to Cloudflare Workers & R2 → Run workflow**, select `main`, and enable
`force_r2_sync`.

## Five-minute client handover

- [ ] **Minute 1.** Confirm the client can access the GitHub repository and the
  Cloudflare account that owns the Worker and `ttfs-assets`.
- [ ] **Minute 2.** Confirm the two GitHub secrets are configured and the client
  knows where to rotate the Cloudflare token.
- [ ] **Minute 3.** Run the deployment workflow from `main` with `force_r2_sync`
  off and confirm that the tests, R2 sync, and Wrangler deploy pass.
- [ ] **Minute 4.** Open the live site and a known `/assets/` URL. Confirm both
  load and the asset response includes `s-maxage=3600`.
- [ ] **Minute 5.** Show the client where to check R2 storage and operation
  usage, preview an asset update, and find the latest deploy logs.
