# Jeno Apps

A lightweight static website for Jeno Apps, built with plain HTML, CSS and JavaScript. Screenshot discovery uses a dependency-free Node build script.

## Run locally

From the project directory, regenerate the screenshot manifest, then start Python's static file server:

```powershell
node scripts/generate-screenshots.js
py -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000). If `py` is not available, use `python -m http.server 8000`.

The app detail pages are available at:

- `/apps/jeno-music/`
- `/apps/swara/`

## App screenshots

Drop JPG, JPEG, PNG or WEBP images into the matching folder:

- `assets/images/screenshots/jeno-music/`
- `assets/images/screenshots/swara/`

Filenames can be anything; they are preserved, URL-encoded for browser paths, and sorted by name in the gallery. No code or manual gallery entries are needed. Re-run `node scripts/generate-screenshots.js` after adding or removing images. The build script scans both folders, writes `gallery-data.js`, and treats missing or empty folders as galleries with no screenshots.

## App information and downloads

The independent MediaFire download URLs are configured at the top of `apps.js`:

```js
const appDownloads = {
  jenoMusic: null,
  swara: "https://www.mediafire.com/file/iluu2s9w0e1mobe/Swara+0.9.9+(Beta).apk/file"
};
```

Swara uses its supplied MediaFire URL. Jeno Music is unreleased, so its URL remains `null` and its card shows a disabled “Coming Soon” button. When Jeno Music is ready, replace `null` with its own `https://www.mediafire.com/...` link. Jeno Music uses `appDownloads.jenoMusic`; Swara uses `appDownloads.swara`. Each configured link opens in a new tab.

Other app metadata, release information and download URLs are centralized in `apps.js`. Do not commit large APK files to this static website.

Screenshot galleries are generated from the folders above; do not edit `gallery-data.js` manually. Edit app features, confirmed release notes, and other metadata in `apps.js`. Each app's `featureHighlights` populate its catalog card and detail-page highlights; its `features` entries define the categorized feature showcase. Keep capabilities specific to their app. Jeno Music's capabilities are presented as planned while it remains Coming Soon. When release dates are added, the updates list sorts newest first. APK size is shown only when supplied in the metadata.

## Deploy to Cloudflare Workers

The Worker entry point and D1 binding are configured in `wrangler.jsonc`. Static files are served from the repository root through the `ASSETS` binding. `.assetsignore` excludes Worker source, dependencies, migrations, and local/build tooling while keeping the public website, including `/ask/` and the owner-protected `/admin/` dashboard.

Validate the build and Wrangler configuration without deploying:

```powershell
npm install
npm run build
npx wrangler deploy --dry-run
```

Deploy with:

```powershell
npm run deploy
```

Before deploying, configure the D1 database ID and the Worker environment values/secrets required by the question system in Cloudflare. Apply the remote database migration with `npm run db:migrate:remote` after the D1 database is configured. The migration changes that remote database; `npm run deploy` deploys the Worker. Neither command creates the D1 database or configures Cloudflare Access and Worker secrets for you.
