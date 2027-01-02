# FreeStack 2027 Original Research Brief & Earned-Link Prospects (Phase 5)

**Generated:** `2027-01-02` (from commit `5f6df8a` / `data/state-report-summary.json` & `data/state-report-2026.json`).
**Status:** Published as a reproducible research artifact inside the repo. **Zero outreach sent** — all prospects below are review-only and await explicit owner approval.

---

## 1. Reproducible Data Finding: Disclosure Gaps in Developer Free Tiers

Computed strictly from [state-report-summary.json](../../data/state-report-summary.json) (`edition: "live"`, `latestVerifiedAt: "2026-12-31"`). Archive comparison: [state-report-2026.json](../../data/state-report-2026.json) (`cutoffDate: "2026-12-31"`, `sourceRevision: "66d8079"`).

| Metric | Count | Share | Source field |
|---|---:|---:|---|
| Total catalog listings | `8,548` | `100.00%` | `totalOffers` |
| Documentation-verified (`verified`) | `8,351` | `97.70%` | `verifiedCount` |
| Awaiting review (`needs_review`) | `197` | `2.30%` | `needsReviewCount` (`196` in `apis-integrations`, `1` in `ai-ml`) |
| Trial-only listings | `0` | `0.00%` | `trialOnlyOffers` |
| Credit card `not_required` | `8,488` | `99.30%` | `cardRequiredCounts.not_required` (`8,292` verified + `196` `needs_review`) |
| Credit card `required` / `unknown` | `27` / `33` | `0.32%` / `0.39%` | `cardRequiredCounts` |
| Phone verification `unknown` / `required` | `8,546` / `2` | `99.98%` / `0.02%` | `phoneCounts` (`0` explicitly `not_required`) |
| KYC / ID verification `unknown` / `required` | `8,540` / `8` | `99.91%` / `0.09%` | `kycCounts` (`0` explicitly `not_required`) |

**Key story angle:** Across `8,548` cataloged developer free tiers, **credit-card rules are resolved on `99.61%` (`8,515/8,548`) of records**, yet **phone verification is unstated on `99.98%` (`8,546/8,548`)** and **ID/KYC is unstated on `99.91%` (`8,540/8,548`)**. Meanwhile, `5,011` (`58.62%`) listings are MCP servers, `2,435` (`28.49%`) are public APIs, and `1,102` (`12.89%`) cover the remaining 9 developer categories.

### Evidence Source Breakdown (`n = 8,548`)
- `github_repo`: `7,255` (`84.87%`)
- `docs`: `1,042` (`12.19%`; 2026 archive: `1,041`)
- `pricing_doc`: `197` (`2.30%`)
- `other`: `54` (`0.63%`; 2026 archive: `55`)

### AI & LLM API Quota Sample (`category = ai-ml`, `n = 116`)
- **Context window:** `n=105` (`90.5%`), min `8,000`, median `256,000`, max `10,000,000` tokens
- **RPM:** `n=45` (`38.8%`), min `12`, median `20`, max `400` req/min
- **RPD:** `n=12` (`10.3%`), min `50`, median `1,500`, max `2,000` req/day
- **TPM:** `n=1` (`0.9%`), `180,000` tok/min

### Method & Honest Limitations
- Reproducible via `npx tsx scripts/build-bootstrap.ts --check` and `src/lib/seo/stateReportStats.ts`.
- `verified` reflects catalog verification policy (official HTTPS URLs checked), not an independent re-read of every quota today.
- `unknown` in phone/KYC means unstated in the catalog record, **not** confirmed absent.
- `llmStats.tpm` (`n=1`) and `rpd` (`n=12`) are too sparse to generalize across the wider market.
- Separate historical `needs_review` audit (`2026-12-15`, `n=196`: `155` fetch failed, `38` no statement, `3` promote) is a distinct population from the `197` pending records on `2026-12-31`.
- `8,488` no-card listings include `196` `needs_review` entries (`8,292` verified).

---

## 2. Five Specific `$0` Earned-Link Prospects (Draft Only — Awaits Owner Approval)

| # | Target | Reader need | FreeStack asset | Submission path ($0) | Status |
|---|---|---|---|---|---|
| 1 | **Zenodo** (`zenodo.org`) | Permanent citable DOI for the open dataset | `CITATION.cff`, `/reports/free-tier-state`, `/reports/free-tier-state-2026` | GitHub→Zenodo toggle + tagged GitHub Release per [ZENODO-RELEASE.md](./ZENODO-RELEASE.md) | `draft only — awaits owner approval` |
| 2 | **`awesome-remote-mcp-servers`** (GitHub) | Curated list of hosted zero-install MCP endpoints | `com.thefreestack/catalog-search` + `/.well-known/mcp/server-card.json` | Fork + alphabetical README table PR (verify canonical repo first) | `draft only — awaits owner approval` |
| 3 | **Smithery** (`smithery.ai`) | Developers discovering remote MCP servers for Claude/Cursor | `server.json` + `/.well-known/mcp/server-card.json` | Free GitHub-authenticated submission per [MCP-REGISTRY-SUBMISSION.md](./MCP-REGISTRY-SUBMISSION.md) | `draft only — awaits owner approval` |
| 4 | **MCP.so** (`mcp.so/submit`) — free queue only | Developers browsing copy-ready MCP server configs | GitHub repo + `/.well-known/mcp/server-card.json` | Standard **free** review queue (skip any paid boost) | `draft only — awaits owner approval` |
| 5 | **18 verified Tier C contributor projects** (excl. #9 `aigov-core-local-mcp-bridge` & #14 `vpn-builder-desktop` until claim review) | Tool maintainers who may want an optional README verification badge | `/offer/<slug>` + `/badge/<slug>.svg` | Polite plain-text note via public contact/issue tracker; zero reciprocation asked | `draft only — awaits owner approval` |

**Already live (do not resubmit):** Official MCP Registry (`com.thefreestack/catalog-search`), Glama, DuoM, MCP Harbor.
**Excluded:** `ripienaar/free-for-dev` (bans generic directories & AI-generated PRs); local-only `punkpeye/awesome-mcp-servers` (remote MCPs belong in `awesome-remote-mcp-servers`); Console.dev (GA hold).
