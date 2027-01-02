# FreeStack Off-Site Backlink Playbook

**Owner-facing outreach playbook. Read before sending any backlink outreach. No live submissions (IndexNow, link requests, directory additions) may be run until the owner reviews this summary.**

## Goal

Earn honest, relevant backlinks to `https://thefreestack.com` so the catalog is discovered faster by search engines and AI crawlers, and so the `8,351 verified / 8,548 total` (`197 needs_review`, `8,488 no credit card`, `8,875` prerendered pages, `8,673` sitemap URLs) free-tier directory carries stronger authority signals. Every link must point to a real, indexable FreeStack page (homepage, a collection, a stack, an offer, or a report such as `/reports/free-tier-state` and the frozen `/reports/free-tier-state-2026` archive) and every claim in outreach must match what is publicly verifiable on the site. See also [ZENODO-RELEASE.md](./ZENODO-RELEASE.md), [MCP-REGISTRY-SUBMISSION.md](./MCP-REGISTRY-SUBMISSION.md), and [2027-original-research-brief.md](./2027-original-research-brief.md).

## Non-negotiable constraints (from CONTRIBUTING.md + standing rules)

1. **No paid placements, affiliate/referral links, or tracking query strings** (`ref=`, `aff=`, `utm_*`, `partner=`). FreeStack accepts zero sponsored placements.
2. **HTTPS only**, official domains, no URL shorteners, no credentials/IP literals in URLs.
3. **Honest claims only**: never fabricate quotas, ratings, reviews, or generosity labels. Quote the verified free tier and card rule exactly as shown on the listing.
4. **AGPL-3.0-only** codebase; do not imply any other license.
5. **Zero cookies, zero ad trackers, and no accounts required** (uses cookieless Cloudflare Web Analytics); do not promise features or legal guarantees the site does not establish.
6. **Do not name `thefreestack.dev` (`github.com/freestackhq/freestack`), `freestack.co.uk`, or `freestack.tools`** as FreeStack, and do not imply affiliation with them. The only official FreeStack domain is `thefreestack.com` (`github.com/aniketkolse/FreeStack`).
7. **Do not run live IndexNow `--submit` or bulk link submissions** until the owner reviews this summary.

## Tiered target list

| Tier | Target type | Examples / where to look | Effort | Priority |
|------|-------------|--------------------------|--------|----------|
| A | Curated free-tool directories that accept submissions | awesome-lists, open-source aggregators, "free-for.dev" style catalogs, MCP server registries | Medium | High |
| B | Niche resource pages (university CS depts, bootcamps, developer blogs) | "free developer tools", "student resources", "open source tools" pages with contact/edit links | Medium | High |
| C | Provider ecosystems | Tools already in a FreeStack stack (e.g. Supabase, Cloudflare, PostHog) — ask for a "used in" / stack mention | Low | Medium |
| D | Community roundups | Weekly dev newsletters, "tools of the month" posts, Hacker News / Reddit showcase (community guidelines permitting) | Low | Medium |
| E | Mention-based | Podcasts, YouTube dev tool roundups, conference resource lists | High | Low |

## Tier A — curated directory submission workflow

1. Find the directory's submission/edit mechanism (GitHub issue template, "Suggest a link" form, PR to an awesome-list repo).
2. Confirm the directory is editorially independent (no pay-to-list, no affiliate).
3. Submit FreeStack with:
   - Title: `The FreeStack — Verified Free Developer Tools & APIs`
   - URL: `https://thefreestack.com/`
   - Description: keep it under ~25 words and factual, e.g. "Open-source, account-free directory of 8,548 free developer tools (8,351 verified, 197 needs_review; 8,488 no credit card), AI APIs, MCP servers, and public APIs with official HTTPS sources."
   - Category: Developer Tools / Directories / APIs
4. Record the submission URL and date in the outreach log (gitignored local file only — never commit URLs/credentials).

## Tier B — niche resource page outreach

1. Search for pages listing free developer/student/AI tools (queries: `"free developer tools" resources`, `"student developer pack" list`, `site:.edu free APIs`).
2. For each page, find the maintainer contact (email, issue tracker, edit link on GitHub).
3. Send a short, plain-text note referencing the specific page and explaining why FreeStack fits (verified limits, card rules, official sources, no account required).
4. Offer the most relevant deep link:
   - Homepage: `https://thefreestack.com/`
   - No-card tools: `https://thefreestack.com/collections/no-credit-card`
   - LLM APIs: `https://thefreestack.com/collections/free-llm-apis`
   - Student benefits: `https://thefreestack.com/students`
   - Stacks: `https://thefreestack.com/stacks`
   - Live report: `https://thefreestack.com/reports/free-tier-state`
   - Frozen 2026 archive: `https://thefreestack.com/reports/free-tier-state-2026`
5. Never ask for a reciprocal link or payment.

## Tier C — provider "used in" stack mentions & recently merged contributors

When a FreeStack stack already features a provider (e.g. Supabase, Cloudflare, PostHog, Tailscale), a polite note to that provider's developer-relations or community email pointing at the stack page can earn a mention:

- Example stack link: `https://thefreestack.com/stacks/full-stack-saas-mvp`
- Copy the "Cite FreeStack" block from `/badge` for a ready-made citation snippet.

### Recently merged contributor providers (drafts only — do not send without owner review)

Natural "Listed on FreeStack" outreach candidates — each contributor voluntarily submitted a verified catalog listing and may want to embed `/badge/<slug>.svg` or link their listing in their README/docs (zero reciprocation required):

| # | Provider / Listing | PR | FreeStack listing | Dynamic badge SVG |
|---|--------------------|----|-------------------|-------------------|
| 1 | Social Fetch MCP Server | #193 | `https://thefreestack.com/offer/socialfetch-mcp-server` | `/badge/socialfetch-mcp-server.svg` |
| 2 | LogBrew (Free Plan + MCP) | #192 | `https://thefreestack.com/offer/logbrew-free-plan` | `/badge/logbrew-free-plan.svg` |
| 3 | AkiTTY | #190 | `https://thefreestack.com/offer/akitty-macos-terminal` | `/badge/akitty-macos-terminal.svg` |
| 4 | Vaneform Website Traffic API | #195 | `https://thefreestack.com/offer/vaneform-website-traffic-api` | `/badge/vaneform-website-traffic-api.svg` |
| 5 | ViewTrace Camera Control Lab | #184 | `https://thefreestack.com/offer/viewtrace-camera-control-lab` | `/badge/viewtrace-camera-control-lab.svg` |
| 6 | Agent Parts Directory API | #177 | `https://thefreestack.com/offer/agent-parts-directory-api` | `/badge/agent-parts-directory-api.svg` |
| 7 | Equibles Financial Data API | #175 | `https://thefreestack.com/offer/equibles-financial-data-api` | `/badge/equibles-financial-data-api.svg` |
| 8 | Zipline | #173 | `https://thefreestack.com/offer/zipline-github-actions-runners` | `/badge/zipline-github-actions-runners.svg` |
| 9 | AIGov Core Local MCP Bridge *(hold quota claim until reviewed)* | #172 | `https://thefreestack.com/offer/aigov-core-local-mcp-bridge` | `/badge/aigov-core-local-mcp-bridge.svg` |
| 10 | Simafri VPS for Students | #171 | `https://thefreestack.com/offer/simafri-vps-for-students` | `/badge/simafri-vps-for-students.svg` |
| 11 | BestDataAPI Cost Calculator | #170 | `https://thefreestack.com/offer/bestdataapi-cost-calculator` | `/badge/bestdataapi-cost-calculator.svg` |
| 12 | MikroTik MCP | #166 | `https://thefreestack.com/offer/mikrotik-mcp` | `/badge/mikrotik-mcp.svg` |
| 13 | Screenmint Screenshot and Video API | #165 | `https://thefreestack.com/offer/screenmint-screenshot-video-api` | `/badge/screenmint-screenshot-video-api.svg` |
| 14 | VPN Builder *(hold quota claim until reviewed)* | #164 | `https://thefreestack.com/offer/vpn-builder-desktop` | `/badge/vpn-builder-desktop.svg` |
| 15 | Percentfolio PDF Evidence API | #162 | `https://thefreestack.com/offer/percentfolio-pdf-evidence-api` | `/badge/percentfolio-pdf-evidence-api.svg` |
| 16 | Prism | #161 | `https://thefreestack.com/offer/prism-a11y-l10n-scanner` | `/badge/prism-a11y-l10n-scanner.svg` |
| 17 | ReMynd | #51 | `https://thefreestack.com/offer/remynd` | `/badge/remynd.svg` |
| 18 | Agnost AI | #47 | `https://thefreestack.com/offer/agnost-ai-agent-evals` | `/badge/agnost-ai-agent-evals.svg` |
| 19 | TrueDraft CAD | #40 | `https://thefreestack.com/offer/truedraft-cad` | `/badge/truedraft-cad.svg` |
| 20 | Kunavo AI API Error Diagnoser | #35 | `https://thefreestack.com/offer/kunavo-api-error-diagnoser` | `/badge/kunavo-api-error-diagnoser.svg` |

## Outreach message template

Subject line: `Free developer tools directory — citation for [their page/site]`

```
Hi [name],

I'm the maintainer of FreeStack (thefreestack.com), an open-source, account-free
directory of verified free developer tools, AI APIs, MCP servers, and public
APIs. Every listing cites official HTTPS sources (repos, docs, or pricing pages), documented limits where stated, and explicit credit-card rules (unknowns stay labeled unknown) — 0 trial-only listings, no paid placements.

I noticed [their page] lists free developer/student resources, and I thought
FreeStack could be a useful addition:

https://thefreestack.com/collections/no-credit-card

It covers 8,488 no-credit-card listings (8,292 verified and 196 awaiting review)
across 8,548 total catalog entries (8,351 verified, 197 needs_review), citing
official HTTPS repos, docs, and pricing pages. Feel free to link it if it's
helpful — no reciprocation asked.

Best,
[Your name]
FreeStack maintainer
https://github.com/aniketkolse/FreeStack
```

Keep it under ~120 words, no HTML, no tracking pixels, no affiliate parameters.

## Cite FreeStack block (from /badge)

For READMEs, docs, and articles:

Markdown:
```
[The FreeStack](https://thefreestack.com) — an open-source, account-free directory of 8,548 free developer tools (8,351 verified, 197 needs_review; 8,488 no credit card), AI APIs, MCP servers, and public APIs with official HTTPS sources.
```

HTML:
```html
<a href="https://thefreestack.com">The FreeStack</a> — an open-source, account-free directory of 8,548 free developer tools (8,351 verified, 197 needs_review; 8,488 no credit card), AI APIs, MCP servers, and public APIs with official HTTPS sources.
```

## Tracking & logging

Maintain a local, gitignored outreach log (never commit contact info or submission URLs to the repo). Record per target:
- Target name + URL
- Contact channel + date sent
- Response / status (pending, added, declined, no response)
- FreeStack page linked

Do not log email addresses or personal data in the repository.

## What NOT to do

- Do not buy links or use link farms.
- Do not submit to directories that require payment, affiliate tags, or reciprocal links.
- Do not claim "8,351 verified" unless you have confirmed the current count from `data/site-facts.json` and `src/lib/seo/catalogStats.ts` (it changes with catalog updates).
- Do not run live IndexNow submissions or bulk link posting until the owner reviews this summary.

## Success signals (owner-verifiable)

- Referral traffic in Cloudflare Web Analytics (cookieless, bot-filtered).
- New referring domains in Bing Webmaster Tools (read-only).
- Google Search Console link report growth (lags 2–3 days).
- Indexing of deep links (collections, stacks, offers) in `site:thefreestack.com` queries.
