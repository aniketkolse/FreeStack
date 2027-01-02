# FreeStack 2027 Growth Scorecard (Phase 7 — Day 0 Captured, Future Checkpoints Pending)

- **Deploy Day 0:** `2027-01-02` (commit `5f6df8a` — Phases 1–3 live on `https://thefreestack.com`)
- **Primary outcome:** Google **non-brand** organic clicks worldwide (`$0` budget, no paid ads/tools)
- **Automated runner:** `npm run scorecard` ([growth-scorecard.ts](../../scripts/growth-scorecard.ts))
- **Baseline file (outside Git):** `Documents/FreeStack-2027-Audit/gsc-baseline-2027-01-02.json`

> Future Day 28, Day 56, and Day 90 results **cannot** be populated on Day 0 (`2027-01-02`). No numbers are projected or fabricated.

---

## Checkpoint Table

| Checkpoint | Target Date | Window | Total Clicks | Total Impr | CTR | Avg Pos | Non-Brand Clicks / Impr | Watchlist Indexed | Status |
|---|---|---|---:|---:|---:|---:|---:|---:|---|
| **Day 0 (Baseline)** | `2027-01-02` | `2026-12-05`–`2027-01-02` | `57` | `2,284` | `2.50%` | `17.69` | `3 / 892` (`0.34%` CTR)* | `38 / 145` | **Captured** |
| **Day 28** | `2027-01-30` | Equal 28d post-deploy | — | — | — | — | — | — | Pending |
| **Day 56** | `2027-02-27` | Equal 28d/56d | — | — | — | — | — | — | Pending |
| **Day 90** | `2027-04-02` | Equal 28d/90d | — | — | — | — | — | — | Pending |

*\*Strict brand regex `freestack|thefreestack|free\s*stack` across 408 visible query rows (`5` brand queries = `32` clicks / `109` impr; `403` non-brand queries = `3` clicks / `892` impr; `22` clicks / `1,283` impr anonymized by GSC). Note: `growth-scorecard.ts` includes word-boundary matching; verify brand split consistency when comparing checkpoints.*

---

## Day-0 Geographic Breakdown (Top 10 of 115 Countries)

| Country | Clicks | Impressions | CTR | Avg Pos |
|---|---:|---:|---:|---:|
| `usa` | `2` | `891` | `0.22%` | `25.05` |
| `ind` | `39` | `275` | `14.18%` | `10.63` |
| `gbr` | `0` | `92` | `0.00%` | `26.01` |
| `bra` | `0` | `64` | `0.00%` | `12.84` |
| `idn` | `1` | `48` | `2.08%` | `6.56` |
| `hkg` | `0` | `47` | `0.00%` | `7.04` |
| `pak` | `1` | `45` | `2.22%` | `8.13` |
| `can` | `0` | `45` | `0.00%` | `17.51` |
| `rus` | `0` | `35` | `0.00%` | `13.31` |
| `col` | `0` | `33` | `0.00%` | `15.12` |

---

## How to Run Each Checkpoint ($0)

1. Run `npm run gsc:daily` to refresh `docs/seo/gsc-inspection-log.jsonl` and submit the sitemap.
2. Save a fresh GSC API snapshot JSON (same schema as Day 0) outside Git.
3. Run:
   ```powershell
   npm run scorecard -- --current C:\Users\Asus\Documents\FreeStack-2027-Audit\gsc-day28-2027-01-30.json
   ```
4. Re-run the 15-prompt AI panel from [AI-CITATION-METHODOLOGY.md](./AI-CITATION-METHODOLOGY.md) and update this table.
5. Do not add a `"2027"` year to ongoing guides unless actual query data shows demand **and** the guide has been freshly re-verified.
