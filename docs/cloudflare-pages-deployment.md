# Cloudflare Pages frontend and backend hosting plan

## Frontend deployment

This project builds only a static Pages artifact. It does not include Express, Baileys, databases, session stores, WhatsApp auth state, environment files, or backups. The build copies exactly `public/index.html`, `public/bot/index.html`, and `public/api-config.js`, then generates the Pages header and redirect files. Do not point Cloudflare Pages at the repository root as an unbuilt static directory.

### Cloudflare Pages Git integration settings

- Project name: `king-israr-reigns-cybery` (Cloudflare may add a suffix if unavailable).
- Git provider/repository: this repository, production branch `main`.
- Root directory: `/`.
- Framework preset: None.
- Build command: `node scripts/build-pages.js`.
- Build output directory: `pages-dist`.
- Build environment variable `SKIP_DEPENDENCY_INSTALL`: `1` (the script uses Node built-ins only; do not install the backend's Baileys dependencies in the Pages build).
- Build environment variable `KING_ISRAR_API_BASE_URL`: the real stable HTTPS backend origin, set separately for Preview and Production. It is public browser configuration, not a secret. The build rejects missing values and URLs containing credentials, paths, queries, or fragments.

With Pages Git integration, Cloudflare deploys the selected production branch on each push and creates previews for other branches. Git integration must be chosen when creating the project; Cloudflare documents that Direct Upload projects cannot later be converted to Git integration. Connect the GitHub App only to this repository. The current local branch has uncommitted changes, so a Git-integrated deployment will not contain this workspace state until those changes are reviewed and intentionally committed/pushed. No changes have been pushed by this preparation.

Cloudflare Pages can provide a stable `*.pages.dev` URL independent of this phone and Termux. That gives the static frontend a stable address; it does not keep the API backend alive. Cloudflare account login and GitHub App authorization are required to create the Pages project and connect the repository. See [Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/), [build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/), and [Pages limits](https://developers.cloudflare.com/pages/platform/limits/).

### Local artifact check

For a local build check, set the variable to a currently reachable HTTPS backend origin, then run:

```sh
node scripts/build-pages.js
```

Inspect only `pages-dist/`. It must contain the three reviewed frontend assets, `_headers`, and `_redirects`. The build rejects missing, non-HTTPS, reserved placeholder, local, path-bearing, credential-bearing, query-bearing, or fragment-bearing values. Never use a temporary Quick Tunnel URL as the Pages Production API origin. `pages-dist/` is Git-ignored; the build refuses to overwrite an existing artifact.

## Browser-to-backend security

The browser calls the backend through credentialed `fetch` requests using `window.kingIsrarApiUrl`; there is no browser WebSocket/EventSource endpoint. Baileys' WhatsApp WebSocket stays on the Node backend. For the Pages origin, the backend must allow only the exact `https://<project>.pages.dev` origin in `FRONTEND_ORIGINS`, use its exact HTTPS URL as `PUBLIC_ORIGIN`, and keep the existing origin guards, rate limits, HttpOnly/Secure cookies, and authentication checks. Do not use wildcard CORS. Test login, logout, account-scoped session reads/actions, and preflight from the deployed origin before declaring the UI functional.

Pages' default domain and an unrelated backend hostname are cross-site. Browser third-party cookie policies can block session cookies in that arrangement even when CORS is correct. Reliable cross-origin login should use hostnames under the same registrable domain, or a reviewed same-origin proxy design. Adding/changing production environment settings or DNS requires a separate approved action; this plan does not do it.

### Current connection check

At the time of this preparation, the local backend and the active Quick Tunnel both returned HTTP 200 from `/api/status`, and TLS validation for the tunnel succeeded. A credentialed CORS preflight using the intended `https://king-israr-reigns-cybery.pages.dev` origin returned no `Access-Control-Allow-Origin` header. Therefore the future Pages frontend's login and cross-origin API calls are not verified and must be treated as blocked until the currently running backend is safely updated/configured and the exact-origin preflight is rechecked. The backend and tunnel were left running and unchanged.

## Backend options reviewed

No no-card option reviewed here can be called production-reliable with a continuous Baileys connection, durable private storage, and a service-level uptime guarantee.

| Option | Card and storage | Sleep/uptime behavior | Fit |
|---|---|---|---|
| Current Termux phone + Quick Tunnel | Existing local database and sessions persist on the phone. No cloud disk. | Services are currently running and local `/api/status` returns 200. Android process lifetime, battery/network availability, and boot startup are not verified; the Quick Tunnel URL changes when the temporary tunnel is recreated. | Keep as the current source. It does not meet the restart-independent uptime goal. Do not move live data. |
| Railway Free | No card; $1 monthly resource allowance; at most 0.5 GB RAM and one 0.5 GB volume. | Services sleep after 5–10 minutes without outbound traffic. A continuously active bot/WebSocket stays awake, consuming usage; when the monthly grant is exhausted, services stop. | Useful for synthetic-data testing, not reliable always-on production. [Official limits](https://docs.railway.com/pricing/free-plan), [volume limits](https://docs.railway.com/volumes/reference). |
| NeoHeberg Free VPS | Advertises no-card signup, 512 MB RAM, 5 GB SSD, 25% vCPU, IPv6, and an advertised automatic backup. | Free service can require manual renewal/sign-in and may stop for inactivity or infrastructure load. Its terms provide no availability or data-retention guarantee and make backups the owner's responsibility. | Candidate for isolated rehearsal only. Verify acceptable use and IPv6 reachability first; do not store live customer sessions there. [Offer](https://neoheberg.fr/pages/prices?lang=en), [terms](https://neoheberg.fr/en/conditions). |
| Render Free web service | No paid plan needed for free instance, but no persistent local disk. | Sleeps after 15 minutes without inbound HTTP/WebSocket traffic; files are lost on restart, redeploy, or sleep. | Not suitable for this file-backed backend. [Official limits](https://render.com/docs/free). |
| Oracle Cloud Always Free | Persistent VM/disk options, but signup requires card verification. | Can run a persistent process, with provider reclaim/availability caveats. | Excluded by the no-card requirement. [Signup FAQ](https://www.oracle.com/cloud/free/faq/). |

The best zero-hosting-cost possibility for durable sessions is a dedicated Linux machine you control, kept powered with a durable disk and tested off-host encrypted backups. That still depends on its power, internet connection, and maintenance. A no-card VPS may be suitable for a synthetic-data restore rehearsal, but its provider terms, resources, and service reliability do not support moving live WhatsApp sessions without a separate risk decision.

## Migration and recovery gate

Keep the present backend, database, and WhatsApp sessions unchanged until all of these are complete on a separate isolated target:

1. The target host is approved and its persistent private storage, TLS, outbound WebSocket support, process supervisor, and recovery access are verified.
2. Create an encrypted, verified snapshot of the database, web sessions, and entire WhatsApp auth tree using the existing protected snapshot procedure. Keep the encryption key separate. Never place these files in the Pages repository artifact or Pages variables.
3. Restore to an empty synthetic or sanitized test volume, prove file hashes and modes, and validate database/login/API behavior with WhatsApp socket startup and pairing disabled.
4. Test backup restore and provider restart behavior. No production cutover until a separate explicit approval, maintenance window, and rollback plan.

No backend account, host, project, token, data migration, DNS change, or production setting was created or changed during preparation.
