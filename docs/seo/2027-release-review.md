# FreeStack release review, 2 January 2027

**Status updated 2 January 2027 (post-fix): READY TO DEPLOY (Phases 1–3 code & build complete).** All high- and medium-priority engineering blockers identified below were fixed and re-verified locally on `dist-pages` (`verify:pages`, `221/221` tests, `perf:pages`, `check:internal-links`, `check:seo-gates`, `check:og` `276` images, `test:e2e`, `build-bootstrap --check`, and Chromium at `390px` & `1366px`). Remember to include the untracked `data/state-report-2026.json` and `public/og/report/free-tier-state.png` in your release commit; post-launch growth items (Phases 4–7) and ongoing provider-by-provider claims checks remain separate follow-ups after deployment.

---

*(Original pre-fix review retained below for audit trail.)*

**Hold publication.** The archive numbers are reproducible and the evergreen titles work. Fix contradictory verification claims, privacy wording and the MCP page’s unnecessary catalog download before publishing.

This review compares the local rollover changes with Git revision `66d8079`, [the rollout plan](2027-rollover-plan.md), [the 45-page queue](2027-page-review.md), [contribution rules](../../CONTRIBUTING.md) and [SEO decisions](DECISIONS.md). Findings include existing issues on the affected pages. No production changes, submissions, new analytics or outreach were made.

## Standards

### 1. High priority · Four collections count pending listings as verified

The [HTML renderer](../../src/lib/server/ssrSnapshot.ts#L1083) passes every matching offer to the lead. The [client summary](../../src/lib/seo/collectionSummary.ts#L160) filters to verified offers first. These four rows overlap and should not be summed.

| Collection | Called verified in initial HTML | Verified in catalog and client summary | Awaiting review |
|---|---:|---:|---:|
| No credit card | 8,488 | 8,292 | 196 |
| No API key | 1,154 | 1,066 | 88 |
| CORS enabled | 1,101 | 1,042 | 59 |
| Free LLM APIs | 67 | 66 | 1 |

The [CORS introduction](../../src/lib/seo/collections.ts#L151) also says 1,099. Keep total matches and verified counts separately labeled. Generate both from the same selection for initial HTML, client text and exports. Test all 16 collections against disk records and one mixed-status fixture. Check the [homepage fallback](../../src/lib/server/ssrSnapshot.ts#L628) for the same use of total as verified.

### 2. High priority · Three recommendations trigger a full catalog download

On a fresh direct visit to Best Free MCP Servers, [the second query](../../src/pages/CollectionDetailPage.tsx#L93) has no entry in [the initial page data](../../src/lib/server/routeBootstrap.ts). The [static fallback](../../src/lib/data/staticCatalogFallback.ts#L20) downloads and parses 11,021,174 bytes of JSON. Local gzip at level 6 produced 1,241,557 bytes. Actual transfer size depends on delivery compression. The official MCP, no-key and CORS collections loaded their summaries without this request.

Include the three display records in the build output or route data. Keep search and pagination able to fetch the catalog on demand. Add a cold-load browser check that verifies the picks remain visible when the catalog request is blocked.

### 3. Medium priority · Clearing saved items leaves the header stale

With one saved tool in a new tab, [Erase](../../src/pages/LegalCenterPage.tsx#L161) removed the bookmark and session counter. The header still announced “Saved tools (1)” on mobile and desktop. The same tab receives no native storage event and the handler bypasses the [saved-tools notification](../../src/lib/saved/savedOffers.ts#L94). Notify subscribers after verifying removal, including when a different key fails. Assert the badge changes without reloading. Blocked and partial removal both correctly produced an incomplete notice, but neither identified which store failed.

### 4. Medium priority · MCP structured data describes a different list

The [metadata builder](../../src/lib/server/htmlMeta.ts#L961) slices the first 48 catalog matches in name order. Its first entry is 0CompactMem. The rendered picks begin with Playwright and the 24 initial directory results begin with GitHub. Use the same ordered directory query for HTML and JSON-LD and clearly distinguish editorial picks. Test URL order and count separately. [Google’s structured data policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies) call for markup that represents the visible content. On the report pages, [Dataset.name](../../src/lib/server/htmlMeta.ts#L835) and the [BreadcrumbList item](../../src/lib/server/htmlMeta.ts#L858) include the ` | FreeStack` title suffix, unlike `Article.headline` on line 823.

### 5. Medium priority · Verification depends on generated files

The Pages workflow now builds before testing. The ordinary test and verify commands still read [generated routes and redirects](../../src/lib/server/seoAndAiVisibility.test.ts#L3080) before creating them on a fresh checkout. The [bootstrap build](../../scripts/build-bootstrap.ts#L56) also rewrites tracked summary data before parity tests, which can conceal a stale committed file. Separate artifact tests from source tests and compare generated data with tracked inputs before overwriting. Include the new untracked [archive JSON](../../data/state-report-2026.json) in any eventual release commit. A tracked-files-only patch omits a required import.

## Spec

### 1. High priority · Privacy claims conflict across the page, terms and PDF

The [initial privacy notice](../../src/lib/server/ssrSnapshot.ts#L1329) describes request handling. The [interactive notice](../../src/pages/LegalCenterPage.tsx#L461) still asserts zero passive identifiers. The [GDPR/LGPD/PIPEDA section](../../src/pages/LegalCenterPage.tsx#L486) still asserts `GDPR Art. 6(1)(f)` and statutory rights without applicability scoping. The [PDF](../../src/lib/legal/privacyPdfExport.ts#L163) makes a blanket cookie-banner determination. [Terms](../../src/pages/LegalCenterPage.tsx#L1004) describe statutory escalation without the phase caveat, [privacyRequests.ts](../../src/lib/legal/privacyRequests.ts#L59) names the Data Protection Board of India without that caveat, and the [US Terms clause](../../src/pages/LegalCenterPage.tsx#L1010) names California/Delaware governing law despite FreeStack being an unregistered personal project in India. [Privacy Requests](../../src/pages/LegalCenterPage.tsx#L706) labels 24h/48h as targets while [Terms](../../src/pages/LegalCenterPage.tsx#L931) states “within 24 hours” unconditionally, and [copyright text](../../src/pages/LegalCenterPage.tsx#L872) still says `© 2026 FreeStack Team`. [llms.txt](../../src/lib/server/createApp.ts#L739) also retains `0 cookies, 0 ad trackers`. The changed notice still carries December 20 and includes literal question marks in “India?s”, “government?s” and “offer?s” (the shorter PIB link `PRID=2336151` also omits `&lang=1&reg=3`).

Use one factual notice for all outputs. Verify the actual analytics configuration, retention, private contact process and any legal obligations before promising them. Label voluntary response targets as such. The [Indian government schedule](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2336151&lang=1&reg=3) places key rights, duties and inquiry provisions on 13 May 2027. [UK regulator guidance](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-storage-and-access-technologies/) also covers browser storage. Cookie counts alone cannot settle applicability. This is a consistency review, not a legal determination.

### 2. High priority · The archive can still change and the MCP preview is stale

The [archive image generator](../../scripts/generate-og-images.ts#L955) still uses current catalog totals. The [interactive category count](../../src/pages/StateReportPage.tsx#L136) uses current categories, and the archived trial count is hard-coded. The live page uses the generic social image. The [MCP share image](../../public/og/collection/best-free-mcp-servers.png) still says 2026, official builds, no card and verification-recency ranking. The directory includes five unknown card rules and sorts by relevance.

Freeze the archive image and all figures with the snapshot. Create a live image and refresh the MCP image. Use a test catalog with another category and offer. Compare archived exports, figures and image against the baseline and verify only current outputs change. Review actual image text as well as dimensions and fingerprints.

### 3. Medium priority · The two reports lack independent edition dates and interactive links diverge

Both citations currently show 2026 because [the citation](../../src/pages/StateReportPage.tsx#L273) uses the latest listing verification year. The [archive description](../../src/lib/server/htmlMeta.ts#L269) calls it original live data, while the page describes reconstruction. The December 15 audit covered 196 listings and the December 31 catalog has 197 pending. Label these as separate populations. Record edition, source revision, cutoff and method independently. Show changes since the archive and keep the live quality feed explicitly labeled in both views. Also update interactive links that still point to `/reports/free-tier-state-2026` in [CategoryDetailPage.tsx](../../src/pages/CategoryDetailPage.tsx#L1245), [CollectionsIndexPage.tsx](../../src/pages/CollectionsIndexPage.tsx#L136) and [StatusPage.tsx](../../src/pages/StatusPage.tsx#L171) (SSR `/status` already points to `/reports/free-tier-state`). Minor alignment items: [StateReportPage.tsx](../../src/pages/StateReportPage.tsx#L139) labels `verified` as “Link-verified (HTTP 200)” rather than documentation-verified, [ssrSnapshot.ts](../../src/lib/server/ssrSnapshot.ts#L1456) omits the changelog note when archived/empty while [StateReportPage.tsx](../../src/pages/StateReportPage.tsx#L268) shows it, and Express [createApp.ts](../../src/lib/server/createApp.ts#L1648) serves `/_data/free-tier-state*.{json,csv}` without `X-Robots-Tag: noindex` (unlike static Pages `_headers`).

### 4. Medium priority · MCP keyboard navigation, link hygiene and editorial information are incomplete

In initial HTML the skip link targets results. In React [the target](../../src/pages/CollectionDetailPage.tsx#L256) is above the picks. Pressing Enter on “Browse all verified servers” and then Tab lands back on Playwright. Target a focusable results heading below the recommendations. A no-match search hid the picks and clearing it restored all three.

The new editorial-pick “Official source” anchors in [ssrSnapshot.ts](../../src/lib/server/ssrSnapshot.ts#L991) and [CollectionDetailPage.tsx](../../src/pages/CollectionDetailPage.tsx#L310) omit `rel="noopener noreferrer"`, and `ssrSnapshot.ts` does not guard `offer.links.official` with `isSafeExternalHttpsUrl`. Internal links in [CollectionDetailPage.tsx](../../src/pages/CollectionDetailPage.tsx#L308) and [StateReportPage.tsx](../../src/pages/StateReportPage.tsx#L276) also omit `onClick` SPA navigation handlers, triggering full-page reloads.

The [selector](../../src/lib/seo/collections.ts#L44) checks slug, category and verification status. It does not check supporting evidence or continued task suitability. Document setup, supported clients, credentials, limitations and upstream costs per pick. Test missing evidence, a removed pick, unknown card rules, no eligible picks and unchanged pagination and export order.

### 5. Follow-up · Evidence, monitoring and growth work remain open

The [Search Console watchlist](../../scripts/gsc-daily-check.ts#L67) and [Bing priorities](../../scripts/submit-bing-urls.ts#L111) name the archive alone. Add the live route before the next approved run. Refresh [deployment counts](../../DEPLOY.md#L11), [README navigation](../../README.md#L47) and stale outreach examples before use. Keep old dataset citations intact.

The title sweep does not establish current terms for each recommendation. Finish provider dispositions for the 45-page queue and shared excerpts on the earlier 475-page body inventory. Structured quota coverage is 108 of 8,548. Check the remaining parser candidates, AIGov Core and VPN Builder individually. Unknown limits should remain unknown. Capture a query-level baseline before publication. The 144-URL inspection sample cannot establish sitewide index coverage or non-brand traffic. Measure at days 28, 56 and 90 after release.

## Evidence and limits

- Recomputed the full 2026 statistics from a Git archive of revision `66d8079` and checked the audit input. All fields matched the new snapshot.
- Scanned all 8,876 HTML files in the fresh review build (`dist-pages`: 8,875 app pages + 1 Google verification file): 8,673 indexable pages matched all 8,673 sitemap URLs (`0` noindex leaks, `0` missing sitemap files, `0` indexable pages omitted), 202 noindex pages, 16 redirect rules, `0` duplicate titles or descriptions, `0` missing titles/descriptions, `1` missing canonical (`/404` only), `0` pages with `h1` count ≠ 1, `0` invalid JSON-LD blocks, `0` `\ufffd` replacement characters, `0` broken static internal `href`s, `0` missing `og:image` targets, and `0` generic SSR `/reports/free-tier-state-2026` links. Literal `?s` scan returned 8 hits: 4 benign URL query strings (`docs?s=public-apis` on `/offer/the-river-cryptocurrency-api`) and 4 privacy typos (`offer?s` and `India?s` on both `/privacy` and `/privacy-requests`).
- Chromium exercised all 45 dated routes at 390 and 1,366 CSS pixels using local static files. Initial and rendered titles agreed, each page had one main heading, and no page-level horizontal overflow or uncaught page error was observed. Only the two provider handles and annual report retained 2026 in titles.
- Additional interactions covered deletion, partial and blocked storage, keyboard focus, search and report citations. Browser tests used intercepted local assets without Cloudflare middleware, traffic or third-party scripts. They do not establish production headers, actual analytics behavior or field performance.
- [Simafri’s offer](https://www.simafri.com/en/free-vps-for-students/) supports the listed VPS allocation. [Stack Exchange’s throttling rules](https://api.stackexchange.com/docs/throttle) support the 10,000 default daily quota, with sharing and authentication conditions. No independent check of every provider is claimed.
