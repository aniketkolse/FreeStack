# Screaming Frog fixes — 2026-12-24 crawl (500-URL sample)

Source exports: `Y:\Yolo.com\*\_all.csv` (crawl 2026-12-24 20:24 UTC+5:30, apex,
raw HTML, JS rendering off, 447+30 = 500-URL cap: 444 HTML pages in sample).
Site total is 8,850 prerendered pages, so every fix below is template/data-level
and verified on the full build, not page-by-page edits.

## Fixed in code

| SF issue (sample count) | Fix |
|---|---|
| Security: Missing HSTS / X-Content-Type-Options / Secure Referrer-Policy (1 each) | The 1 URL is `/.webmcp/bridge.js`, a Cloudflare-injected asset that bypasses Pages `_headers` (the repo `_headers` block for `/.webmcp/*` was already correct). Added a zone Response Headers Transform rule (`freestack_webmcp_headers`) in ruleset `2fefac0d…` setting the three headers; verified live with curl. |
| Canonicals: Canonicalised (4, High) + URL: Parameters (4) + part of Directives: Noindex (19) | `/compare?a=<slug>` hrefs were emitted by every offer card. Hrefs now point at clean `/compare`; the JS click handler still navigates to the preselected builder state. Manual `?a=` URLs remain canonical→`/compare` + edge `X-Robots-Tag: noindex` by design. |
| Page Titles: Over 60c (19) / Over 561px (26) | `buildOfferTitle` (`src/lib/seo/faqs.ts`): candidates must fit 60 chars **and** an estimated 538px budget (pixel estimator calibrated on the SF sample, MAE ~3.5px). Long names fall back to middle-word dropping (no ellipsis — preserves the existing test invariant, keeps the distinguishing tail). |
| Meta Description: Over 155c (5) / Over 985px (60) | `clampDescription` now also fits an estimated 950px budget (MAE ~5.3px) at word boundaries. Five hand-written metas trimmed (vibe-coding stack, Postman + Docker alternatives, best-free-mcp-servers collection, Cloudflare-vs-Vercel compare). |
| H1: Over 70c (15) | New `buildOfferH1`: drops the parenthetical spec tail (word-truncates only if still >70). Used by SSR snapshot and `OfferDetailPage`. |
| H2: Duplicate (403) | Repeated template H2s parameterized with the page entity in `ssrSnapshot.ts` + React counterparts: offers ("{name}: Structured Access & Quota Facts", "{name}: Free Tier Summary & Rules", "Collections Featuring {name}", "Related … Alternatives to {name}", "Official Evidence & Sources for {name}"), alternatives ("Editorial Selection Notes for Free {target} Alternatives"), compares ("Quick Verdict: {heading}", matrix/overviews/more), collections ("{name}: Why This Stack Matters"), categories ("Subcategories Covered in Free {cat} Resources", "{cat}: Compare Limits…"). |
| Content: Low Content (3 indexable) | `/status`, `/contact`, `/for-providers` gained factual explainer sections (snapshot + React): what verified/needs-review mean, what to include in a correction report, what happens after a provider update. |
| Content: Readability Difficult/Very Difficult (168+10) | Alternatives template sentence simplified. Offer-page Flesch is floored by proper nouns/technical vocabulary (sentences already short) — see accepted list. |

Regression gates live in `src/lib/server/seoAndAiVisibility.test.ts`: every offer
title ≤60c/≤561px and meta ≤155c/≤985px (estimated), every `buildOfferH1` ≤70c,
and snapshot H2s for offer/alternatives/compare templates must be parameterized.

## Accepted / documented-intentional (SF will still flag these)

- **Directives: Noindex (15 of 19)** — 13 `needs_review` offers (excluded from
  sitemap/index by policy until human-verified) + `/explore` + `/design-system`
  utility pages. Never blanket-remove.
- **Response Codes: Blocked by Robots.txt (1, High)** — `/saved` is a local-first
  utility page, deliberately `Disallow`ed in robots.txt + `noindex`. Correct by design.
- **H2: Multiple (425)** — not an error; multiple H2s in logical hierarchy are valid.
- **Images: Missing Image Title (18)** — `title` attributes on images are tooltip
  junk and an accessibility anti-pattern; visible text is used instead.
- **Images: Missing Alt Text (11)** — empty `alt=""` on decorative logos inside
  `aria-hidden="true"` containers (adjacent visible text names the provider).
  Non-empty alt is used whenever the logo is standalone/linked. Adding redundant
  alt text next to visible names would harm screen-reader UX.
- **Links: High External Outlinks (4)** — alternatives pages link each listed
  alternative's official site by design; offer pages link official/pricing/docs
  for evidence transparency. Two external URLs (`pages.cloudflare.com` 301,
  `www.cursor.com/students` 308) are official evidence URLs that redirect once
  to their canonical pages; they are not rewritten without re-verifying quotes.
- **Readability on offer pages** — Flesch scores on `/offer/*` are driven by
  brand/proper nouns and quota vocabulary, not sentence length (avg ~4.6
  words/sentence on HARD pages). Mass-rewriting 8,524 listings is not honest or
  feasible; editorial templates (alternatives/collections/compare) were simplified.
- **Not measured by this crawl** (integrations off, exports empty): Accessibility
  (PSI), Analytics/Search Console columns, Link Metrics, JS-rendered DOM parity,
  near-duplicate/semantic/language-error analysis, structured-data types
  (SF reported 0 types; `ld+json` is present on every template — verified in
  `htmlMeta.ts` and live HTML). Baseline these separately (PSI/CrUX, axe,
  rendered spot-checks) before claiming pass/fail.

## Re-crawl protocol

Same scope/settings as the Dec 24 crawl (apex start URL, text mode, 500 cap).
Targets: Canonicalised 0, URL Parameters 0 (hrefs), Security headers 0,
Titles/Meta/H1 over-limit 0, H2 Duplicate ~0 for parameterized templates,
Low Content 0. Allow up to ~2 weeks for canonical changes to settle in Google.
