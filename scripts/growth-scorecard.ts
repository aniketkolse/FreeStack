/**
 * FreeStack 2027 Growth Scorecard (strictly $0, local-only, zero fabricated metrics).
 *
 * Compares a future GSC API snapshot JSON against the Day-0 baseline saved
 * outside Git, and summarizes indexing progress from docs/seo/gsc-inspection-log.jsonl.
 *
 * Usage:
 *   npx tsx scripts/growth-scorecard.ts
 *   npx tsx scripts/growth-scorecard.ts --baseline <path> --current <path>
 *   npx tsx scripts/growth-scorecard.ts --json
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

interface GscRow {
  keys?: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

interface GscSection {
  rows?: GscRow[];
}

interface GscBaselineFile {
  capturedAt?: string;
  startDate?: string;
  endDate?: string;
  deployCommit?: string;
  totals?: GscSection;
  byQuery?: GscSection;
  byPage?: GscSection;
  byCountry?: GscSection;
  byDate?: GscSection;
}

interface InspectionEntry {
  ts?: string;
  url?: string;
  coverageState?: string;
  indexed?: boolean;
}

const BRAND_RE = /\b(?:the\s*)?free\s*stacks?\b|thefreestack|freestack/i;
const DEFAULT_BASELINE = path.join(
  os.homedir(),
  'Documents',
  'FreeStack-2027-Audit',
  'gsc-baseline-2027-01-02.json'
);
const DEFAULT_INSPECTION_LOG = path.join(process.cwd(), 'docs', 'seo', 'gsc-inspection-log.jsonl');

function readArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && idx + 1 < process.argv.length) return process.argv[idx + 1];
  const prefix = `${flag}=`;
  const match = process.argv.find((a) => a.startsWith(prefix));
  return match ? match.slice(prefix.length) : undefined;
}

function summarizeQueries(rows: GscRow[]) {
  const brand = { queries: 0, clicks: 0, impressions: 0 };
  const nonBrand = { queries: 0, clicks: 0, impressions: 0 };
  for (const r of rows) {
    const q = r.keys?.[0] ?? '';
    const bucket = BRAND_RE.test(q) ? brand : nonBrand;
    bucket.queries += 1;
    bucket.clicks += r.clicks ?? 0;
    bucket.impressions += r.impressions ?? 0;
  }
  return {
    brand: {
      ...brand,
      ctrPct: brand.impressions > 0 ? Number(((brand.clicks / brand.impressions) * 100).toFixed(2)) : 0,
    },
    nonBrand: {
      ...nonBrand,
      ctrPct:
        nonBrand.impressions > 0
          ? Number(((nonBrand.clicks / nonBrand.impressions) * 100).toFixed(2))
          : 0,
    },
  };
}

function summarizeSnapshot(filePath: string) {
  const data = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as GscBaselineFile;
  const total = data.totals?.rows?.[0] ?? { clicks: 0, impressions: 0, ctr: 0, position: 0 };
  const queryRows = data.byQuery?.rows ?? [];
  const pageRows = data.byPage?.rows ?? [];
  const countryRows = data.byCountry?.rows ?? [];
  const split = summarizeQueries(queryRows);
  return {
    file: filePath,
    capturedAt: data.capturedAt ?? 'unknown',
    window: `${data.startDate ?? '?'} to ${data.endDate ?? '?'}`,
    deployCommit: data.deployCommit ?? 'unknown',
    clicks: total.clicks,
    impressions: total.impressions,
    ctrPct: Number(((total.ctr ?? 0) * 100).toFixed(2)),
    avgPosition: Number((total.position ?? 0).toFixed(2)),
    queryCount: queryRows.length,
    pageCount: pageRows.length,
    countryCount: countryRows.length,
    querySplit: split,
    caveat:
      'GSC API aggregates can omit anonymized low-volume queries; brand + non-brand query sums may differ from total clicks/impressions.',
  };
}

function summarizeLatestInspections(logPath: string) {
  if (!fs.existsSync(logPath)) {
    return null;
  }
  const latestByUrl = new Map<string, InspectionEntry>();
  const lines = fs.readFileSync(logPath, 'utf-8').split(/\r?\n/).filter(Boolean);
  for (const line of lines) {
    try {
      const row = JSON.parse(line) as InspectionEntry;
      if (!row.url) continue;
      const prev = latestByUrl.get(row.url);
      if (!prev || (row.ts ?? '') >= (prev.ts ?? '')) {
        latestByUrl.set(row.url, row);
      }
    } catch {
      // Skip malformed historical line
    }
  }
  let indexed = 0;
  let unknownToGoogle = 0;
  let discoveredNotIndexed = 0;
  for (const row of latestByUrl.values()) {
    if (row.indexed) indexed += 1;
    else if (row.coverageState?.includes('unknown to Google')) unknownToGoogle += 1;
    else if (row.coverageState?.includes('Discovered')) discoveredNotIndexed += 1;
  }
  return {
    uniqueUrls: latestByUrl.size,
    indexed,
    notIndexed: latestByUrl.size - indexed,
    unknownToGoogle,
    discoveredNotIndexed,
  };
}

function delta(current: number, base: number): string {
  const diff = current - base;
  return `${diff >= 0 ? '+' : ''}${Number(diff.toFixed(2))}`;
}

function main() {
  const baselinePath = readArg('--baseline') ?? DEFAULT_BASELINE;
  const currentPath = readArg('--current');
  const inspectionPath = readArg('--inspections') ?? DEFAULT_INSPECTION_LOG;
  const asJson = process.argv.includes('--json');

  if (!fs.existsSync(baselinePath)) {
    console.error(`[scorecard] Baseline file not found: ${baselinePath}`);
    console.error('[scorecard] Pass --baseline <path-to-gsc-baseline.json>.');
    process.exit(1);
  }

  const base = summarizeSnapshot(baselinePath);
  const current = currentPath && fs.existsSync(currentPath) ? summarizeSnapshot(currentPath) : null;
  const inspections = summarizeLatestInspections(inspectionPath);

  if (asJson) {
    console.log(JSON.stringify({ baseline: base, current, inspections }, null, 2));
    return;
  }

  console.log('=== FreeStack 2027 Growth Scorecard ($0 local report) ===');
  console.log(`Day-0 baseline: ${base.window} (commit ${base.deployCommit})`);
  console.log(
    `  Totals:    clicks=${base.clicks}, impressions=${base.impressions}, CTR=${base.ctrPct}%, avgPos=${base.avgPosition}`
  );
  console.log(
    `  Brand:     queries=${base.querySplit.brand.queries}, clicks=${base.querySplit.brand.clicks}, impressions=${base.querySplit.brand.impressions}, CTR=${base.querySplit.brand.ctrPct}%`
  );
  console.log(
    `  Non-brand: queries=${base.querySplit.nonBrand.queries}, clicks=${base.querySplit.nonBrand.clicks}, impressions=${base.querySplit.nonBrand.impressions}, CTR=${base.querySplit.nonBrand.ctrPct}%`
  );
  console.log(
    `  Coverage:  queries=${base.queryCount}, pages=${base.pageCount}, countries=${base.countryCount}`
  );

  if (current) {
    console.log(`\nCurrent snapshot: ${current.window} (commit ${current.deployCommit})`);
    console.log(
      `  Totals:    clicks=${current.clicks} (${delta(current.clicks, base.clicks)}), impressions=${current.impressions} (${delta(current.impressions, base.impressions)}), CTR=${current.ctrPct}% (${delta(current.ctrPct, base.ctrPct)} pp), avgPos=${current.avgPosition} (${delta(current.avgPosition, base.avgPosition)})`
    );
    console.log(
      `  Non-brand: clicks=${current.querySplit.nonBrand.clicks} (${delta(current.querySplit.nonBrand.clicks, base.querySplit.nonBrand.clicks)}), impressions=${current.querySplit.nonBrand.impressions} (${delta(current.querySplit.nonBrand.impressions, base.querySplit.nonBrand.impressions)}), CTR=${current.querySplit.nonBrand.ctrPct}%`
    );
  } else {
    console.log(
      '\nCurrent snapshot: pending future checkpoints (Day 28 = 2027-01-30, Day 56 = 2027-02-27, Day 90 = 2027-04-02).'
    );
  }

  if (inspections) {
    console.log(
      `\nWatchlist inspections (latest per URL, sample only — not sitewide): ${inspections.indexed}/${inspections.uniqueUrls} indexed, ${inspections.notIndexed} not-indexed (${inspections.discoveredNotIndexed} discovered-not-indexed, ${inspections.unknownToGoogle} unknown-to-Google).`
    );
  }
  console.log(`\nNote: ${base.caveat}`);
}

main();
