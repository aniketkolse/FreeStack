# FreeStack 2027 site and search review

Help developers find accurate free offers in 2027 and grow worldwide search visits at zero cost. Start with factual errors and archive integrity, then improve recommendations and test which pages bring in new readers.

## Decisions at a glance

| Decision | What readers will see |
|---|---|
| Preserve useful dates | Ongoing guides have stable titles and honest review dates. Reports and historical events retain their years. |
| Separate live and historical figures | A live report for current numbers and fixed annual editions for citations. Existing 2026 links keep working. |
| Explain recommendations | Curated picks give reasons and limitations above the complete verified directory. |
| Grow organically | Useful comparisons, source-backed data and relevant links. No paid promotion or new billing. |

**Primary outcome.** Increase Google clicks from queries that do not mention FreeStack. Track visits separately where measured. Preserve access to existing URLs and avoid inaccurate claims about cost, privacy or availability. No ranking or traffic increase is guaranteed.

**Review materials.** Use the [45-page metadata review](2027-page-review.md) for individual changes and the [90-day schedule](#proposed-90-day-growth-roadmap) for sequencing. The audit section distinguishes local checks from live coverage.

**Audience.** Reach developers worldwide. Give no single country priority. Measure search results globally and check country breakdowns for gaps. Make regional restrictions on offers easy to spot.

**Operator.** The owner runs FreeStack personally from India and has no formal business registration for the project. Start with Indian requirements. Check whether other countries' rules apply based on who the site serves and what data it handles.

## Budget decision

**The entire growth plan must cost $0.** Use local checks, existing free tools, organic search, original research and earned links. Exclude paid ads, subscriptions, paid directories, trials requiring billing details, upgrades and metered overages.

- Before running hosted builds, large audits or AI queries, verify free capacity and billing behavior. Prefer local runs. If a charge is possible or pricing is unclear, skip the paid route and record any coverage gap. Wait for a free quota reset where appropriate.
- Use available Search Console and Bing Webmaster data, local tests and free browser tools. Run citation checks only on services available at no charge. No paid API keys or new tracking purchases.
- Use official government publications and any available free qualified advice. Record unresolved legal questions and avoid claims of guaranteed compliance.
- Check for $0 incremental cost at each milestone. Existing expenses such as domain renewal are outside this plan. No purchase, renewal or billing change is authorized.

## In scope

- Build a 90-day worldwide growth roadmap covering organic discovery, earned links, AI citations, content, regulatory readiness and release checks. Day 1 begins after approval.
- Visit every public page. Record live results, local checks and any gaps separately. Include pages outside the sitemap.
- Identify where 2026 appears in page content, search previews, structured data, images and downloads. Explain which dates to update, preserve or investigate and why.
- Plan fixes for the AkiTTY display test, Simafri evidence warning, stale build, incomplete quota data and outdated documentation.
- Check Google Search guidance and propose improvements to search visibility and traffic. Define how to measure results.
- Review browser storage, Cloudflare analytics, GitHub submissions, email and claims about free offers. Check the [Legal Center](../../src/pages/LegalCenterPage.tsx) against actual practices. It currently claims alignment with laws in India, the US, Europe, Brazil and Canada. Flag claims that need evidence or legal advice.
- Order the work by priority and dependencies. Include checks for each step and wait for approval before implementation.

## Collection decision

**Show curated recommendations above the full directory on “Best Free” pages.** Start with [Best Free MCP Servers](https://thefreestack.com/collections/best-free-mcp-servers), the only one of the 16 collections using that label in its title. Keep the other collections focused on the promises in their titles.

### Proposed reader experience

1. A developer choosing an MCP server sees a short list by task, such as working with local files or connecting to a repository. Each pick explains why it fits, one meaningful limitation, setup, supported clients, credentials, card rules, source and last review. Separate the cost of the server from the cost of the underlying service.
2. A “Browse all verified servers” link skips to the full list. Users keep search, sorting, pagination and export. Searching hides the introductory picks so unrelated recommendations cannot look like matches.
3. Explain why each pick was selected. Link to the existing official servers collection. Omit a pick if it disappears, loses verification or no longer fits the task. Preserve the full list even if no pick qualifies.

### Proposed implementation checks

Store editorial reasons and offer references in [collection definitions](../../src/lib/seo/collections.ts). Resolve volatile facts from the catalog. Check all picks against the full collection so a result outside the first page can still qualify. Share the result across [initial HTML](../../src/lib/server/ssrSnapshot.ts#L982), the [interactive page](../../src/pages/CollectionDetailPage.tsx#L269) and [structured data](../../src/lib/server/htmlMeta.ts#L924).

Compare the full result count and order before and after adding picks. Test a removed entry, missing evidence, unknown card requirements, a query with no matches and the mobile skip link. Fix the missing space in [summary text](../../src/lib/seo/tierGenerosity.ts#L265). Keep editorial selections separate from the first 20 results in the Markdown export.

## Report decision

**Publish a live report and keep annual archives.** Readers can check current totals or cite a fixed edition. Keep existing 2026 links usable. Close the 2027 edition after the year ends.

### Proposed report design

| Reader goal | Address | Data source |
|---|---|---|
| See current figures | `/reports/free-tier-state` | Most recent published catalog, including a clear data cutoff and matching JSON and CSV |
| Cite 2026 | `/reports/free-tier-state-2026` | Fixed snapshot with the two existing download URLs |
| Compare later years | `/reports/free-tier-state-YYYY` | A separate snapshot for each completed year with documented methods |

The [2026 report](../../src/pages/StateReportPage.tsx) uses current counts. The [Pages build](../../scripts/build-pages.ts#L488) regenerates both downloads from the latest offers. Separate those inputs before the next catalog update can change the 2026 figures.

1. Compare the published report and downloads with the last December commit, `66d8079` (8,548 offers, 8,351 verified). Identify any discrepancy and label a reconstructed year-end snapshot explicitly. Record the cutoff, source revision and method. Preserve the original release data.
2. Generate each edition’s charts, summary, citations, metadata, social image and exports from the same input. Keep the live report useful with changes since the last archive. Give the live and historical pages their own canonical URLs and link them both ways.
3. Point current navigation and the [legacy /data redirect](../../src/lib/server/legacyRedirects.ts#L28) to the live report. Preserve dated references. Update route handling, prefetch, sitemaps, AI discovery, monitoring and [regression tests](../../src/lib/server/seoAndAiVisibility.test.ts#L3105) together.
4. Test with a newer listing. Only the live totals and downloads should change. Confirm old bookmarks and file links still return the correct edition. Check both initial HTML and the page after JavaScript runs. Verify the short link redirects in one step.

## Live audit completed on January 2, 2027

**All 8,869 target URLs returned HTTP 200.** The sitemap matched the saved inventory. The 197 offers awaiting review were absent from the sitemap and carried the expected noindex instruction. The main opportunity is to improve the accuracy and usefulness of the pages. These checks cannot establish which pages Google indexed.

| Check | Coverage | Findings |
|---|---|---|
| Local HTML, December 30 build | 8,873 app pages and one Google verification file | 8,671 sitemap pages, 197 review offers and five other noindex pages |
| [Live sitemap](https://thefreestack.com/sitemap.xml) | 8,672 URLs across four files | 321 general, 5,011 MCP, 2,239 API and 1,101 other offer pages. PermitCore accounts for the difference. |
| Initial live checks | 90 sitemap pages and five review offers | The 90 sitemap pages had the expected canonical URL, indexable metadata, title, description, main heading and structured data. All five review offers carried noindex. These 95 records were reconstructed from first-pass observations. |
| Follow-up live checks | 8,582 sitemap pages and 192 review offers | All 8,774 records had the expected robots directive, a matching canonical URL, a title, a description, one main heading and a structured data block. Five timeouts cleared on retry. |
| Controls outside the inventory | 12 paths | Four utility pages, the direct error page and a search query returned 200 with noindex. Four redirects reached their intended pages. A fabricated missing URL returned 404 with noindex. The verification file was accessible. |

The full sweep checked the HTML returned by the server. Five pages also received browser checks after JavaScript ran. These were the homepage, privacy notice, 2026 report, Best Free MCP Servers and AkiTTY. Recheck each affected template on mobile and desktop during implementation. The checks did not independently verify every provider’s terms or all possible filtered URLs.

## Date policy for organic growth

**Use evergreen titles by default.** The owner delegated the choice to prioritize search visits. Keep existing URLs. Reserve years for annual reports, named events and content where the year changes the answer. Consider a dated guide only if actual search queries show demand and the guide has received a substantive review. No query-level evidence reviewed so far supports retitling all 26 guides for 2027.

See the [45-page review list](2027-page-review.md) for the affected URLs, dated fields and proposed checks for each.

Use titles without a year for ongoing collections such as [Best Free MCP Servers](../../src/lib/seo/collections.ts). Show a review date when the recommendations and limits have been checked. Preserve the dates of real events, citations and previous releases. [Google’s guidance](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) warns against changing dates to make unchanged material look new.

| Where 2026 appears in the local build | Proposed action |
|---|---|
| 16 stack titles, six comparisons, three alternatives and one MCP collection | Check prices, availability, eligibility and alternatives in [hub definitions](../../src/lib/seo/seoHubs.ts) and collection definitions. Align titles, headings, descriptions, FAQs and social previews. Preserve URLs. |
| Two provider handles and one annual report title | Keep the original names and year. |
| 19 descriptions including 12 offers | Review each claim in context. All 45 distinct pages with dated titles or descriptions also carried those dates live. |
| Report links on all 8,873 app pages | Point generic links to the live report. Label archive links explicitly. On 1,417 pages this was the only visible 2026 reference. |
| 475 pages with other text after excluding report links and ISO dates | Follow the [body text checklist](2027-page-review.md#body-text-and-shared-components). Start with shared descriptions. A single correction can update many related cards. |
| 8,550 pages with 2026 in structured data | Preserve authentic timestamps. Check the date source in each template. A build or a footer update alone must not reset review dates. |

### Prevent the same problem next January

At year end, list year references in titles, descriptions, FAQs, social images and downloads. Compare the results with the previous list. Flag new editorial references for review. Preserve provider names, historical releases, original citations and dated terms. Test the January 1 build with an unchanged catalog. A calendar change alone must leave verification dates, report figures and sitemap modification dates untouched.

## Defect fixes and acceptance checks

| Finding | Proposed fix | Check before release |
|---|---|---|
| AkiTTY’s compact card displays only “8” | Show “8 panes per workspace” based on its [source record](../../data/offers/developer-tools/akitty-macos-terminal.json). Add both omitted utility suites to the main test command. | All catalog cards pass length and meaning checks. The original regression test stays intact. |
| Simafri evidence type differs from the source mapping | Check the source and [type mapping](../../src/lib/seo/offerStructuredFacts.ts) before updating the record. | No evidence mismatch warning. |
| Old local output | Build from the reviewed commit and compare expected routes, statuses, links, canonicals and index rules with deployed results. | No unexplained route differences. Count verification files separately. |
| Only 107 of 8,548 records have structured quota bounds | Begin with APIs, where just two of 2,435 have bounds. Check five parser candidates manually and inspect empty limits for AIGov Core and VPN Builder. Separate unknown from inapplicable. | Every new value has a source, unit and period where relevant. Report coverage by category. |
| Documentation drift | Check the README, deployment notes, [keyword map](KEYWORD-MAP.md) and [growth plan](30-60-90-DAY-PLAN.md). Move search targets away from noindex Explore to relevant public pages. | Current guidance matches the build. Preserve dated audits and dataset citations. |

## Priority checks for the proposed rollout

### Correct misleading information first

1. **Privacy controls.** The [clear data action](../../src/pages/LegalCenterPage.tsx#L161) currently displays success after a storage error. Plan separate checks for saved items, session data and legacy keys. Test successful deletion, blocked access and partial failure. Tell the visitor what was cleared and what could not be confirmed. Keep remote records outside this promise.
2. **MCP recommendations.** The [Best Free MCP Servers collection](../../src/lib/seo/collections.ts#L269) promises official, no-card results ranked by verification. Its query selects verified MCP listings by relevance. Keep the broad directory accessible. Describe the real selection, mark unknown card status and explain the order. Check the first results and the full list against the promises in the heading, search description, FAQ and structured data.
3. **Report dates.** The [report metadata](../../src/lib/server/htmlMeta.ts#L813) uses the editorial policy review date for both publication and modification. Trace the original release and major revisions separately. Make the visible dates, structured data, citation and downloads agree. Omit unsupported dates.

### Check privacy and legal statements

The [India notice](../../src/pages/LegalCenterPage.tsx#L435) describes sections 11–14 as current statutory rights. [India’s implementation schedule](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2336151&lang=1&reg=3) places key rights and duties on **13 May 2027**. Recheck the schedule before release. Distinguish voluntary controls available today from legal duties that apply to this operator.

- Trace browser storage, search URLs, optional AI queries, hosting logs, analytics, GitHub submissions and email. Record who receives each field, why, how long it stays and how to make a private request. Verify live provider settings separately.
- Compare the Legal Center, footer, server-rendered text, PDF and README. Replace unsupported guarantees with testable descriptions. Check whether a control affects only this browser, the hosting provider or both.
- Review Indian applicability, grievance handling and incident duties using official sources and free qualified advice where available. Check [intermediary rules](https://www.meity.gov.in/static/uploads/2026/03/0b576f2071694b52e4cd6bb1b6dfab1e.pdf) before promising deadlines. Assess other markets based on actual targeting, storage, monitoring and applicable thresholds. [EU territorial scope guidance](https://www.edpb.europa.eu/our-work-tools/our-documents/guidelines/guidelines-32018-territorial-scope-gdpr-article-3-version_en) is one starting point.

| What the source shows | Release check |
|---|---|
| Bookmarks use local storage and store up to 500 offer slugs. Session storage keeps the reload guard, intro state and aggregate funnel counts. | Confirm which keys the privacy controls list and clear. Test a blocked store, normal deletion and a retry. Confirm the intro behavior separately. |
| The in-browser funnel counter skips recording when Do Not Track or Global Privacy Control is enabled. The code does not transmit these counters. | Check the separately configured hosting and analytics services before extending this statement to all traffic. |
| The feedback builder prepares email content. The project also points to GitHub for public issues. | Check what the draft includes. Confirm private email works and keep sensitive reports out of the public issue flow. |
| The host processes URLs to deliver pages and API responses. Links can open external services. | Establish provider logging, retention and access before publishing those details. |

### Measure search quality

- Audit titles, dates, canonical URLs and crawl rules by page family. Flag a blocked URL when Google needs to crawl it to see [noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing). Test sitemap membership after removals and verification changes.
- Follow [Google’s sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap). Use meaningful changes for last modification dates. Exclude copyright-only edits. Check both child sitemaps and their index.
- Save a baseline before release. Compare clicks, impressions, click-through rate and indexed coverage after 28, 56 and 90 days by page type and country. Use equal periods and separate newly published URLs. Identify which data comes from sampled inspections. Search position and indexing remain outcomes to measure.

## Proposed release sequence

**Implementation started locally on January 2.** The first batch fixes the AkiTTY card, Simafri evidence category, storage-clearing feedback and collection summary punctuation. It also adds an archived 2026 dataset, a live report, an MCP recommendations pilot and evergreen guide titles. The Stack Exchange API entry now carries its documented default daily quota. The API collections now use a tested JSONPlaceholder endpoint in their example. Search-term selection and later growth work still depend on measured demand and release dates.

**Initial measurement.** The local January 2 inspection log reports 38 indexed and 106 unindexed URLs in its 144-URL watchlist. Recorded December 20–28 traffic included 26 Google and 39 Bing referrals out of 1,005 visits. Those referrals are a separate measure from Search Console clicks and cannot identify non-brand searches. Save a query export before comparing non-brand click changes.

**Release verification.** The working source passed TypeScript, catalog validation, 217 tests and the HTTP smoke test. All 8,548 offers have an internal link in server-rendered HTML. A fresh Pages build produced 8,875 app pages and 8,673 sitemap URLs. Its SEO, image and performance checks passed. The HTTP search timing check passed on the retry after the build finished, with an average of 52 ms.

**Remaining work.** Review each provider claim in the page inventory against its source, verify privacy settings and legal applicability, and check the affected templates in a browser. The later content, earned-link and AI citation work depends on search data and the approved release. The 28-, 56- and 90-day checks require measured time after publication.

1. Use the completed audit as the baseline. Before editing, compare the current revision with `66d8079`, capture the report and downloads, and save available Search Console data. Mark the short baseline since launch. Keep inspection results separate from search traffic.
2. Protect the archive, fix incorrect claims and privacy controls, repair the two catalog defects and include the omitted tests. Verify the public copy and downloads before changing navigation.
3. Publish the live report and update links. Pilot the MCP guide with curated picks. Review the other 25 editorial titles in groups. Keep a release log so each change can be traced to affected URLs.
4. Expand quota coverage from official sources. Improve high-impression pages with low clicks first, comparing similar positions and devices. Add useful links from guides to relevant comparisons, stacks and offers.
5. For each release run TypeScript, all tests, data validation, the Pages build, internal link checks, SEO checks and performance budgets. Test mobile browsing and keyboard navigation. Compare the deployment with the expected route list. Restore the previous deployment if public URLs break, indexing rules regress or archive files drift.
6. Measure Google clicks from searches excluding the FreeStack brand as the primary growth signal. Compare changed pages with similar untouched pages at 28, 56 and 90 days. Check impressions, positions, click-through rate and country mix before attributing a change to titles. Use the first complete 28 days as a baseline if history is too short.

## Proposed 90-day growth roadmap

Use the [page review list](2027-page-review.md) as the work queue. The owner approves publication and external outreach. Keep a dated record of changes and outcomes in project memory. The schedule assumes one maintainer. If time runs short, protect data accuracy and working links before expanding content.

| Timing | Work | Evidence of completion |
|---|---|---|
| Days 1–7 | Save the current report, downloads and search baseline. Fix privacy feedback, the AkiTTY card, the Simafri evidence mismatch and omitted tests. | A reproducible snapshot, route inventory, passing tests and a list of unresolved legal questions. |
| Days 8–14 | Separate live statistics from the archive. Test the original URLs, citations and exports. Correct legal wording supported by the data inventory. | Old links work, new figures agree and controls show failures accurately. |
| Days 15–30 | Pilot MCP recommendations. Review the 26 editorial titles, 19 descriptions and remaining body references. Check current prices and dated claims. | Every flagged URL has a disposition. Hold unsupported claims for review. Compare initial and rendered content. Record day 28 results. |
| Days 31–45 | Select three search topics from query data. Start with no-key APIs, no-card AI tools and free databases if data is sparse. Improve one existing destination per topic with a tested example, useful limits and alternatives. | Each page resolves a distinct developer task. Check related links, mobile usability and evidence. Avoid competing pages for the same question. |
| Days 46–60 | Publish a reproducible finding from the live report if the data supports it. Prepare a small list of relevant resource curators and developer educators. Review performance at day 56. | Document the calculation, limitations and source. Record referral visits and confirmed links separately from proposed contacts. |
| Days 61–75 | Expand the strongest topic and inspect weak pages. Check whether losses come from indexing, demand, position or clicks. Repeat the AI citation checks. | Record one decision per tested topic. Expand, revise or leave it alone based on evidence. |
| Days 76–90 | Run another route and link audit, verify report stability, review regulatory readiness and compare traffic with the baseline. | Deliver a 90-day scorecard, outstanding risks and a prioritized next-quarter list. |

### Earn links through useful resources

Use the [backlink playbook](BACKLINK-PLAYBOOK.md) after refreshing its figures. Prioritize a source-backed chart from the report, a documented dataset and a practical developer guide. Check existing links and prior contacts first. Prepare up to five relevant prospects for the first round. For each, identify the specific reader need, useful resource and preferred submission process. Send or submit only after explicit approval. Avoid paid links, mass submissions, forced badge links and reciprocal arrangements.

### AI discovery and accuracy

Use the existing [15-prompt methodology](AI-CITATION-METHODOLOGY.md) before changes and at days 30, 60 and 90. Record the date, product, prompt, cited URL and whether the quoted claim matches the underlying offer. Keep untested services separate from zero citations. Check HTML, Markdown, structured data, catalog feeds, MCP results and discovery files against the same sample. Correct stale limits at the source.

### Scorecard and decisions

| Signal | Action |
|---|---|
| Non-brand Google clicks and search visits | Compare equal periods globally and by country. Report clicks and visits separately. State when query filtering hides data. |
| Impressions rise but click rate falls | Check query mix, device and position. Test a clearer title on one group before expanding. |
| Important pages remain outside the index | Check status, robots, canonical choice, internal links and distinct value. Track the full sitemap and monitored sample separately. |
| Traffic grows but recommendations see little use | Test the path to an official source. Use only available aggregate measures. Browser-only counters cannot establish sitewide usage. |
| Referring sites and AI citations | Verify each link or citation. Count domains, accurate citations and referral visits separately. |

No traffic forecast is assumed. Compare each release with its baseline and record other changes that may explain movement. Treat the first month as directional because the site launched in December.

## Release conditions

- Before changing the site, obtain explicit implementation approval. Publishing, external outreach and new analytics require separate authorization.
- Before deploying, record the commit, test results, expected route changes, deployment to restore and archive checks. Run the existing verification commands including `npm run verify:pages`, `npm run check:internal-links`, `npm run check:seo-gates` and `npm run check:og`. Review warnings individually.
- After deployment, verify representative pages on mobile and desktop, check the full sitemap and compare response codes and indexing directives against the baseline. If a release breaks public routes, exposes review-only offers to indexing or changes archived figures, restore the last working deployment and verify recovery.
- After every approved change, update local project memory with the date, affected counts, removals, replacements, test results and unresolved issues. Keep private notes and credentials outside Git.

## Evidence and limits

The private audit files include the summary, URL manifests, first-pass reconstruction, individual response records and retry events. The 95 first-pass URLs and 8,774 follow-up URLs are disjoint. Their union matches the 8,672 sitemap URLs and the 197 review records. All 45 URLs listed for metadata review match the dated inventory. No paid service was initiated. Cloudflare traffic estimates cannot establish an exact bill.

The growth plan assumes one maintainer. Baseline search demand, individual legal obligations and provider settings need confirmation during the first phase. This plan authorizes no deployment, outreach or new tracking.
