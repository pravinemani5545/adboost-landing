---
created: 2026-07-24
updated: 2026-12-02
---

# AdBoost Health: Landing + Blog (Astro 5, static, Vercel)

Marketing site for a health/telehealth growth agency. Conversion goal: booked strategy calls. Every CTA links to `/book/` (`BOOK_PATH` in `src/lib/site.ts`), which embeds Pira's Google Calendar appointment schedule (`BOOKING_EMBED_URL`; bookings get a Google Meet link). Bookings are recorded by `adboost-admin` `/api/booking-webhook` (see its TRACKING.md).

**Live at `https://www.adboost.media/health/` since 2026-12-02** (main = production). `www.adboost.media` rewrites `/health/*` to this project's production domain `adboost-landing.vercel.app`, which answers `/health/*` and sends any other path to the new address. `www.adboost.health` and `adboost.health` 301 page to page to `www.adboost.media/health/<same path>` (`vercel.json`; keep the domain registered for good: links, email). The source still uses `https://www.adboost.health` as `site` in `astro.config.mjs`; the build's `relocate` step rewrites it. Never hardcode either address in canonicals, schema or sitemap references.

**How the relocation works.** The site is still authored as if it sat at the root of `www.adboost.health` (write links as `/blog/x/`, never `/health/blog/x/`; `pnpm dev` serves it at `/`). The `relocate` integration at the end of `astro.config.mjs` then moves the build into `dist/health/` (`404.html` stays at the root), swaps the address to `www.adboost.media/health` and prefixes every root-relative URL, and fails the build on any URL it left outside `/health/` or that does not resolve. `pnpm preview` serves the published layout. `vercel.json` holds published paths (`/health/...`). A root-relative path inside a script is not rewritten (the build warns): use a relative URL or `location` there. Runbook and launch log: `redesign/one-site/GO-LIVE.md` in the adboost project folder.

## Copy & content style

- **No em-dashes anywhere** (the em-dash character U+2014, or its `mdash` / `#8212` HTML entities). Not in page copy, UI text, emails (`api/subscribe.js`), blog content, meta descriptions, alt text, comments, or these docs. Use a comma, colon, period, or parentheses instead. They read as an "AI tell" and are banned across AdBoost.
- Applies to everything user-facing and to internal docs. When adding content, sweep for them before committing (a ripgrep for U+2014 or the `mdash` entity).

## SEO/GEO invariants: check on EVERY change

Any page or content change must keep these true:

1. **Every page** has: `<link rel="canonical">`, unique `<title>`/description, og:/twitter: tags with an og:image, and JSON-LD.
   - Home (`src/pages/index.astro`): Organization + WebSite + FAQPage schema. If the FAQ section copy changes, update the FAQPage JSON-LD in the frontmatter to match; they must stay in sync.
   - Posts (`src/layouts/BlogLayout.astro`): BlogPosting + BreadcrumbList schema, article og tags.
2. **og:image is always JPEG/PNG, never WebP** (Facebook's scraper won't render WebP). Post og images live at `public/blog/og/<slug>.jpg` (1200w); display heroes at `public/blog/<slug>.webp` (1600w). Both must exist for every post.
3. **Publish-date gate**: all post surfaces (blog index, `[slug]` routes, RSS, llms.txt, sitemap) must go through `getPublishedPosts()` in `src/lib/blog.ts`. Never call `getCollection('blog')` directly in a page; it would leak future-dated or `draft: true` posts. Non-blog pages are gated by `src/data/pages.json` (`publish`, `draft`) through `isLive()` in `src/lib/live.ts`; the data modules (`AD_POLICIES`, `GLOSSARY`, `VERTICALS`, `COMPARES`, `SERVICES`, `PLATFORM_HUBS`) export live records only. Links to anything unbuilt are unwrapped to text at build time. `PREVIEW_ALL=1 pnpm build` builds everything gated (refused on a Vercel production build).
4. **GEO files**: `public/robots.txt` (AI crawlers explicitly allowed, sitemap pointer) and `src/pages/llms.txt.ts` (dynamic, regenerates from the collection, don't create a static llms.txt). New site sections should be added to llms.txt.ts's Pages list.
5. After changes run `pnpm build` and confirm: no schema errors, `dist/sitemap-index.xml` exists, future posts absent from `dist/blog/`. The build fails on an internal link to an unbuilt URL or an em-dash anywhere in `dist/`; `SEO_STRICT=1 pnpm build` also fails on the SEO warnings (missing or out-of-range `metaDescription`, links to redirected URLs, pages shadowed by a redirect, sitemap URLs with no content date). See `docs/WRITING-GUIDE.md` and `docs/META-TODO.md`.
6. **Sitemap `lastmod` is a content date, never the build date.** Posts: `updatedDate ?? pubDate`. Other pages: `updated` in `src/data/pages.json`, which also drives the visible "Updated" label and `dateModified` on `/advertising/*`. Change it only when the page's own content changes (not for a title, description or link-only edit). `/` and `/blog/` follow the newest post; other hubs their newest child.

## Blog publishing pipeline (don't break)

- Posts: `src/content/blog/<slug>.md`, schema in `src/content.config.ts`. Author: Amir Salihovic (photo `public/people/amir.webp`).
- **Scheduled publish (Tue + Thu 12:00 UTC)**: GH Actions `friday-publish.yml` (old file name, no Friday run) hits a Vercel deploy hook (repo secret `VERCEL_DEPLOY_HOOK_URL`) → the rebuild picks up posts whose `pubDate` has arrived and pages whose `pages.json` `publish` date has arrived. Hold a post with `draft: true`.
  - **The timer lives in adboost-admin, not GitHub** (since 2026-11-15): a Vercel cron calls admin `/api/cron/publish` at 12:00 UTC Tue/Thu, which starts `friday-publish.yml` through `workflow_dispatch`. GitHub was starting its own `schedule` runs 4 to 7 hours late. The `schedule` in the workflow is only a fallback and skips itself when the day's dispatched run already succeeded.
- **IndexNow (changed URLs only, one key `70b8bdc9...`)**: `indexnow-on-push.yml` (every content push to `main`) and the scheduled publish wait until `/build.txt` shows the new build (no fixed sleep), then `scripts/indexnow.sh` submits sitemap URLs whose `lastmod` is today plus redirect sources the push added or changed in `vercel.json`. A full-sitemap submission is never sent. To catch up a missed day: run `indexnow-on-push.yml` by hand with a `since` date.
- New post checklist: markdown file with full frontmatter (incl. `heroImage`/`heroAlt`) → hero webp + og jpg generated via the skill-based hero system below (`_heroes/`) → build check.

## Hero image system: brand graphics via the social skills (since 2026-08-21)

Heroes are on-brand HTML brand graphics reproducing the `adboost-health-social` skill's design system (Geist 800 headline, ONE Instrument Serif `#0057ff` italic accent, mono eyebrow, white product-UI proof card, wordmark + blue pill footer). The old AI-generated Higgsfield "operator-premium" heroes are retired; do not generate heroes with Higgsfield/GPT Image.

Workflow (all 19 existing heroes were made this way):

1. `_heroes/genheroes.mjs`: add a POSTS entry per new post: `slug`, `eyebrow` (CATEGORY · TOPIC), headline `l1` + `accent` (the one serif-italic phrase), short `sub`, and a proof-card variant (`metric | ltv | list | test | ugc | cite | funnel | rejected | compliance`). Run `node genheroes.mjs`.
2. `_heroes/render-heroes.sh`: renders each `hero-<slug>.html` at 1600x900 @2x via headless Chrome.
3. Convert (Pillow via uv): 3200x1800 PNG → resize 1600x900 webp q84 → `public/blog/<slug>.webp`; resize 1200x675 jpg q86 → `public/blog/og/<slug>.jpg`.

Rules:
- **Hero HTML is self-contained. NEVER link the skill's `adboost.css`** into it: its class names (`.hero`, `.metric`, `.pill`, `.eyebrow`) collide and mangle the text (this bug shipped once).
- Keep heroes exactly 16:9: the blog index cards, related cards, and post hero all display 16:9 (`height: auto; aspect-ratio: 16/9`).
- **Cache-busting**: hero URLs carry `?v=N` in `src/pages/blog/index.astro` and `src/layouts/BlogLayout.astro` (cards, post hero, og:image). `/blog/*` images ship `max-age=604800`, so bump N whenever images are replaced under the same filenames (currently `?v=2`).
- Same no-em-dash rule applies to hero copy.
- For adboost.media blog posts (when that blog exists), use the same pattern with the `adboost-media-social` skill's cyan system instead.

## Design system

Read `src/kit/KIT.md` before touching styles: it is the contract for the kit (tokens, cards, chrome, motion, diagrams) and for the foundation shared with the other sections of www.adboost.media.

- **Foundation:** `src/styles/globals.css` is Tailwind v4 (no preflight) + shadcn/ui, the same entry as adboost-media. shadcn components are in `src/components/ui` (copied unchanged from adboost-media; keep them identical) and render to HTML at build time: no `client:` directives, no React in the browser.
- **Colours:** `src/styles/site-tokens.css` (`--k-*`) is the one source of truth. Blue `#0057ff` (accent), ink `#0a0a0f`, surfaces `#f6f7f9`/`#eceef3`, green `#16a34a`. `globals.css` aliases those to shadcn's names and to the section names Media uses (`--brand`, ...); `<body data-section="health">` selects the Health accent. Fonts: Geist + Instrument Serif (italic accents).
- **Cascade layers:** `properties, theme, base, legacy, components, utilities`. All of this site's own CSS is put in `legacy` at build time, so utilities and shadcn components always win over it.
- **Never name a class after a Tailwind utility** (`container`, `grid`, `flex`, `hidden`, `underline`, `table`, `border`, ...). The build fails on one. `container` is the site's own (Tailwind's is switched off).

## Commands

- `pnpm dev` / `pnpm build` / `pnpm preview`
- Deploys: push to `main` → Vercel auto-deploy. Manual publish trigger: `gh workflow run friday-publish.yml`.

## Search Console

Live property: `sc-domain:adboost.media` (Health sitemap `https://www.adboost.media/health/sitemap-index.xml`). The old properties (`sc-domain:adboost.health`, `https://www.adboost.health/`, `https://adboost.health/`) stay verified: Change of Address to www.adboost.media is active on both URL-prefix ones since 2026-12-02.

### Programmatic GSC access (already set up , use it from any session)

Access is via a **service account (`gsc-bot@adboost-503106.iam.gserviceaccount.com`, siteOwner) impersonated with your machine's Application Default Credentials** , no key file. The ADC lives at `~/.config/gcloud/application_default_credentials.json` (machine-global, works from any dir). If a call fails with `Reauthentication`/`invalid_grant`, re-run once: `gcloud auth application-default login` (then `gcloud auth application-default set-quota-project adboost-503106`).

**Always run Python via `uv`** (system Python is broken). Ready-to-run:

```bash
uv run --python 3.12 --with google-api-python-client --with google-auth python - <<'PY'
from google.auth import default, impersonated_credentials
from googleapiclient.discovery import build
src,_=default()
creds=impersonated_credentials.Credentials(source_credentials=src,
  target_principal="gsc-bot@adboost-503106.iam.gserviceaccount.com",
  target_scopes=["https://www.googleapis.com/auth/webmasters"])
g=build("searchconsole","v1",credentials=creds)
print(g.sites().list().execute())                 # confirm access (siteOwner)
# g.searchanalytics().query(siteUrl="sc-domain:adboost.media", body={...})
# g.sitemaps().submit(siteUrl="sc-domain:adboost.media", feedpath="https://www.adboost.media/health/sitemap-index.xml")
# g.urlInspection().index().inspect(body={"inspectionUrl":"https://www.adboost.media/health/","siteUrl":"sc-domain:adboost.media"})
PY
```

Capabilities: Search Analytics, URL Inspection, Sitemaps (submit/get , owner-level). Request-Indexing is UI-only (not in the API).
