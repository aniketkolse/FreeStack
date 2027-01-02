import React from 'react';
import { ArrowRight, CheckCircle2, FileJson, ShieldCheck } from 'lucide-react';
import { CATEGORIES } from '../lib/data/resources';
import liveSummary from '../../data/state-report-summary.json';
import archive2026 from '../../data/state-report-2026.json';
import { formatQuotaNumber } from '../lib/seo/offerStructuredFacts';
import { getOfferHistoryMeta } from '../lib/seo/offerHistory';
import { getCategoryBgClass } from '../components/illustrations/TocaStickers';
import { HubBackButton } from '../components/offers/HubLogoTile';

interface StateReportPageProps {
  archived: boolean;
  onNavigate: (path: string) => void;
  onBack?: (fallbackPath?: string) => void;
}

interface BarItem {
  label: string;
  value: number;
  color: string;
}

function ReportBarChart({ title, bars }: { title: string; bars: BarItem[] }) {
  const width = 640;
  const barHeight = 22;
  const rowGap = 14;
  const topPad = 10;
  const labelWidth = 170;
  const rightPad = 76;
  const trackWidth = width - labelWidth - rightPad;
  const height = topPad * 2 + bars.length * (barHeight + rowGap) - rowGap;
  const maxVal = Math.max(1, ...bars.map((b) => b.value));

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={title}
      className="w-full max-w-[640px] h-auto block"
    >
      {bars.map((b, idx) => {
        const y = topPad + idx * (barHeight + rowGap);
        const w = Math.max(2, Math.round((b.value / maxVal) * trackWidth));
        return (
          <g key={b.label}>
            <text
              x={0}
              y={y + 15}
              fontSize={13}
              fontWeight={600}
              fill="#101014"
              fontFamily="Inter, Arial, sans-serif"
            >
              {b.label}
            </text>
            <rect x={labelWidth} y={y} width={trackWidth} height={barHeight} rx={6} fill="#eceae3" />
            <rect x={labelWidth} y={y} width={w} height={barHeight} rx={6} fill={b.color} />
            <text
              x={labelWidth + trackWidth + 10}
              y={y + 15}
              fontSize={12.5}
              fontWeight={700}
              fill="#101014"
              fontFamily="JetBrains Mono, monospace"
            >
              {b.value.toLocaleString('en-US')}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function StateReportPage({ archived, onNavigate, onBack }: StateReportPageProps) {
  const reportSummary = archived ? archive2026 : liveSummary;
  const { totalOffers, verifiedCount } = reportSummary;
  const noCard = reportSummary.cardRequiredCounts.not_required;
  const reportSlug = archived ? 'free-tier-state-2026' : 'free-tier-state';
  const otherReport = archived ? '/reports/free-tier-state' : '/reports/free-tier-state-2026';
  const needsReviewCount = Math.max(0, totalOffers - verifiedCount);
  const cardOrUnknownCount = Math.max(0, totalOffers - noCard);
  const trialOnlyCount = reportSummary.trialOnlyOffers ?? 0;
  const verifiedPct =
    totalOffers > 0 ? ((verifiedCount / totalOffers) * 100).toFixed(1) : '0';
  const noCardPct =
    totalOffers > 0 ? ((noCard / totalOffers) * 100).toFixed(1) : '0';
  const lastAudited = reportSummary.latestVerifiedAt ?? 'Unknown';
  const cutoffDate = archived ? (archive2026.cutoffDate ?? lastAudited) : lastAudited;
  const offerDelta = totalOffers - archive2026.totalOffers;
  const verifiedDelta = verifiedCount - archive2026.verifiedCount;
  const historyMeta = getOfferHistoryMeta();

  const go = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 pt-2 sm:pt-5 pb-8 sm:pb-12 flex flex-col gap-4 sm:gap-7">
      <section className="bg-sky-blue rounded-[16px] sm:rounded-[26px] p-3.5 sm:p-7 md:p-9">
        <div className="flex flex-col gap-2.5 sm:gap-3.5 max-w-3xl">
          <HubBackButton label="Back" fallbackHref="/" onBack={onBack} onNavigate={onNavigate} />
          <div className="flex items-start sm:items-center gap-3 sm:gap-4">
            <img
              src="/badges/state-report-logo.svg?v=5"
              alt=""
              width={52}
              height={52}
              className="w-10 h-10 sm:w-13 sm:h-13 rounded-[11px] sm:rounded-[13px] shrink-0"
            />
            <h1 className="font-[var(--font-wallop)] font-extrabold text-[22px] sm:text-[36px] lg:text-[44px] leading-[1.06] sm:leading-[1.04] tracking-[-0.03em] text-midnight-mouth">
              State of Free Developer Tiers {archived ? '(2026 Archive)' : '(Live Report)'}
            </h1>
          </div>
          <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[15px] leading-[1.45] sm:leading-[1.5] text-ink max-w-2xl">
            {archived
              ? `Year-end 2026 snapshot reconstructed from catalog revision ${archive2026.sourceRevision ?? '66d8079'} (cutoff ${cutoffDate}).`
              : `Current published catalog${offerDelta !== 0 || verifiedDelta !== 0 ? ` (${offerDelta >= 0 ? '+' : ''}${offerDelta} listings, ${verifiedDelta >= 0 ? '+' : ''}${verifiedDelta} verified vs 2026 archive)` : ' (no changes since the 2026 archive yet)'}.`}{' '}
            Coverage includes {totalOffers.toLocaleString('en-US')} developer tools, AI APIs, MCP servers, public APIs, cloud tiers, and student packs checked against official HTTPS docs.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11.5px] sm:text-[12.5px] font-[var(--font-wallop)] font-semibold text-midnight-mouth">
            <span className="inline-flex items-center gap-1 bg-paper/90 rounded-full px-2.5 py-1">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              {archived ? `Cutoff ${cutoffDate}` : `Latest offer verification ${lastAudited}`}
            </span>
            <span className="inline-flex items-center gap-1 bg-paper/90 rounded-full px-2.5 py-1">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              {trialOnlyCount === 0 ? '0 trial-only listings' : `${trialOnlyCount} trial-only listings`}
            </span>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4" aria-label="Headline catalog metrics">
        <div className="bg-daylight rounded-[16px] sm:rounded-[20px] p-3.5 sm:p-5 border border-midnight-mouth/8">
          <p className="font-[var(--font-inter)] text-[11.5px] sm:text-[12px] text-ink/70">Total catalog listings</p>
          <p className="font-[var(--font-wallop)] font-extrabold text-[24px] sm:text-[34px] text-midnight-mouth tabular-nums mt-0.5">
            {totalOffers.toLocaleString('en-US')}
          </p>
          <p className="font-[var(--font-inter)] text-[11px] sm:text-[11.5px] text-ink/65 tabular-nums">
            {reportSummary.categoryRows.length} stack categories
          </p>
        </div>
        <div className="bg-grass-green rounded-[16px] sm:rounded-[20px] p-3.5 sm:p-5">
          <p className="font-[var(--font-inter)] text-[11.5px] sm:text-[12px] text-midnight-mouth/80">Documentation-verified</p>
          <p className="font-[var(--font-wallop)] font-extrabold text-[24px] sm:text-[34px] text-midnight-mouth tabular-nums mt-0.5">
            {verifiedPct}%
          </p>
          <p className="font-[var(--font-inter)] text-[11px] sm:text-[11.5px] text-midnight-mouth/75 tabular-nums">
            {verifiedCount.toLocaleString('en-US')} verified · {needsReviewCount} review
          </p>
        </div>
        <div className="bg-sunshine-yellow rounded-[16px] sm:rounded-[20px] p-3.5 sm:p-5">
          <p className="font-[var(--font-inter)] text-[11.5px] sm:text-[12px] text-midnight-mouth/80">No credit card required</p>
          <p className="font-[var(--font-wallop)] font-extrabold text-[24px] sm:text-[34px] text-midnight-mouth tabular-nums mt-0.5">
            {noCardPct}%
          </p>
          <p className="font-[var(--font-inter)] text-[11px] sm:text-[11.5px] text-midnight-mouth/75 tabular-nums">
            {noCard.toLocaleString('en-US')} no-card · {cardOrUnknownCount} other
          </p>
        </div>
        <div className="bg-bubblegum-pink rounded-[16px] sm:rounded-[20px] p-3.5 sm:p-5">
          <p className="font-[var(--font-inter)] text-[11.5px] sm:text-[12px] text-midnight-mouth/80">Trial-only listings</p>
          <p className="font-[var(--font-wallop)] font-extrabold text-[24px] sm:text-[34px] text-midnight-mouth tabular-nums mt-0.5">
            {trialOnlyCount}
          </p>
          <p className="font-[var(--font-inter)] text-[11px] sm:text-[11.5px] text-midnight-mouth/75">
            Excluded by policy
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-5">
        <div className="bg-daylight rounded-[16px] sm:rounded-[24px] p-4 sm:p-6 border border-midnight-mouth/8 flex flex-col gap-3">
          <h2 className="font-[var(--font-wallop)] font-extrabold text-[17px] sm:text-[22px] text-midnight-mouth">
            Evidence source breakdown
          </h2>
          <ReportBarChart
            title="Offer count by evidence source type"
            bars={[
              { label: 'GitHub repo', value: reportSummary.evidenceTypeCounts.github_repo, color: '#2b6cb0' },
              { label: 'Official docs', value: reportSummary.evidenceTypeCounts.docs, color: '#2f855a' },
              { label: 'Pricing page', value: reportSummary.evidenceTypeCounts.pricing_doc, color: '#d69e2e' },
              { label: 'Other official link', value: reportSummary.evidenceTypeCounts.other, color: '#718096' },
            ]}
          />
          <p className="font-[var(--font-inter)] text-[11.5px] sm:text-[12px] text-ink/75">
            Covers all {reportSummary.totalOffers.toLocaleString('en-US')} listings: combines explicit <code>evidence_type</code> metadata with deterministic fallback derivation from official source URLs (<code>github.com</code> → repo, <code>/pricing</code> → pricing page, <code>/docs</code> or <code>docs.</code> → docs, else other).
          </p>
        </div>

        <div className="bg-daylight rounded-[16px] sm:rounded-[24px] p-4 sm:p-6 border border-midnight-mouth/8 flex flex-col gap-3">
          <h2 className="font-[var(--font-wallop)] font-extrabold text-[17px] sm:text-[22px] text-midnight-mouth">
            Payment card &amp; needs_review audit
          </h2>
          <ReportBarChart
            title="Offer count by credit card requirement"
            bars={[
              { label: 'No card required', value: reportSummary.cardRequiredCounts.not_required, color: '#2f855a' },
              { label: 'Card required', value: reportSummary.cardRequiredCounts.required, color: '#c53030' },
              { label: 'Unknown', value: reportSummary.cardRequiredCounts.unknown, color: '#718096' },
            ]}
          />
          <p className="font-[var(--font-inter)] text-[12px] sm:text-[13px] text-ink/80">
            Separate historical audit ({reportSummary.needsReviewAuditSummary.checkedDate}): {reportSummary.needsReviewAuditSummary.total} audited <code>needs_review</code> entries ({reportSummary.needsReviewAuditSummary.fetch_failed} fetch failed, {reportSummary.needsReviewAuditSummary.no_statement} no statement, {reportSummary.needsReviewAuditSummary.promote} ready to promote) vs {needsReviewCount} pending in this snapshot. Phone required={reportSummary.phoneCounts.required} (unknown={reportSummary.phoneCounts.unknown}); KYC required={reportSummary.kycCounts.required} (unknown={reportSummary.kycCounts.unknown}).
          </p>
        </div>
      </section>

      <section className="bg-daylight rounded-[16px] sm:rounded-[24px] p-3.5 sm:p-6 border border-midnight-mouth/8 flex flex-col gap-3">
        <h2 className="font-[var(--font-wallop)] font-extrabold text-[17px] sm:text-[22px] text-midnight-mouth">
          LLM API quota distributions ({reportSummary.llmStats.total} AI &amp; ML listings)
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 font-[var(--font-inter)] text-[12px] sm:text-[13px]">
          {[
            ['Context window', reportSummary.llmStats.context, 'tokens'],
            ['RPM (req/min)', reportSummary.llmStats.rpm, 'rpm'],
            ['RPD (req/day)', reportSummary.llmStats.rpd, 'rpd'],
            ['TPM (tok/min)', reportSummary.llmStats.tpm, 'tpm'],
          ].map(([label, stat, unit]) => {
            const s = stat as { count: number; min: number | null; median: number | null; max: number | null };
            return (
              <div key={label as string} className="bg-paper rounded-[12px] p-3 flex flex-col gap-0.5">
                <span className="font-semibold text-midnight-mouth">{label as string}</span>
                <span className="font-[var(--font-wallop)] font-extrabold text-[18px] text-midnight-mouth tabular-nums">
                  {formatQuotaNumber(s.median)}
                </span>
                <span className="text-[11px] text-ink/70 tabular-nums">
                  median ({unit as string}) · n={s.count} · {formatQuotaNumber(s.min)}–{formatQuotaNumber(s.max)}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-daylight rounded-[16px] sm:rounded-[24px] p-3.5 sm:p-7 flex flex-col gap-3 border border-midnight-mouth/8">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
          <h2 className="font-[var(--font-wallop)] font-extrabold text-[17px] sm:text-[24px] text-midnight-mouth">
            Breakdown by developer category
          </h2>
          <p className="font-[var(--font-inter)] text-[11.5px] sm:text-[12.5px] text-ink/70 tabular-nums">
            Counts from {totalOffers.toLocaleString('en-US')} catalog records
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
          {reportSummary.categoryRows.map((cat) => (
            <a
              key={cat.slug}
              href={`/category/${cat.slug}`}
              onClick={(e) => go(e, `/category/${cat.slug}`)}
              className="bg-paper rounded-[12px] sm:rounded-[14px] p-3 sm:p-3.5 flex items-center justify-between gap-3 spring-card border border-midnight-mouth/8"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`${getCategoryBgClass(CATEGORIES.find(({ slug }) => slug === cat.slug)?.color ?? 'sky-blue')} w-3 h-3 rounded-full shrink-0`} />
                <span className="font-[var(--font-wallop)] font-bold text-[13.5px] sm:text-[14px] text-midnight-mouth truncate">
                  {cat.name}
                </span>
              </div>
              <span className="font-[var(--font-wallop)] font-extrabold text-[13.5px] sm:text-[14px] text-midnight-mouth tabular-nums shrink-0">
                {cat.total.toLocaleString('en-US')}
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="bg-daylight rounded-[16px] sm:rounded-[24px] p-3.5 sm:p-6 flex flex-col gap-3 border border-midnight-mouth/8">
        <h2 className="font-[var(--font-wallop)] font-extrabold text-[17px] sm:text-[22px] text-midnight-mouth">
          Downloads, git-diff history &amp; citation
        </h2>
        <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[14px] leading-[1.5] text-ink/90 max-w-4xl">
          {!archived && historyMeta.totalEntries > 0
            ? `${historyMeta.totalEntries.toLocaleString('en-US')} tracked field changes extracted from ${historyMeta.commitCount} git commits.`
            : 'See the verification changelog for catalog updates.'}
        </p>
        <blockquote className="bg-paper rounded-[12px] p-3 font-[var(--font-inter)] text-[12px] sm:text-[13px] text-ink/90 border border-midnight-mouth/8">
          {archived
            ? <>FreeStack Team (2026). <em>State of Developer Free Tiers (2026 Archive, {totalOffers.toLocaleString('en-US')} listings)</em>. Retrieved from https://thefreestack.com/reports/{reportSlug} (AGPL-3.0-only).</>
            : <>FreeStack Team (Live report, latest offer verification {lastAudited}). <em>State of Developer Free Tiers ({totalOffers.toLocaleString('en-US')} listings)</em>. Retrieved from https://thefreestack.com/reports/{reportSlug} (AGPL-3.0-only).</>}
        </blockquote>
        <div className="flex flex-wrap gap-2">
          <a className="underline" href={otherReport} onClick={(e) => go(e, otherReport)}>{archived ? 'View the live report' : 'Read the 2026 archive'}</a>
          <a
            href={`/_data/${reportSlug}.json`}
            className="inline-flex items-center gap-1.5 bg-paper text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[12.5px] rounded-full px-3 py-1.5 border border-midnight-mouth/12 hover:bg-midnight-mouth hover:text-daylight transition-colors"
          >
            <FileJson className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Report JSON</span>
          </a>
          <a
            href={`/_data/${reportSlug}.csv`}
            className="inline-flex items-center gap-1.5 bg-paper text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[12.5px] rounded-full px-3 py-1.5 border border-midnight-mouth/12 hover:bg-midnight-mouth hover:text-daylight transition-colors"
          >
            <span>Category CSV</span>
          </a>
          <a
            href="/api/quality-report"
            className="inline-flex items-center gap-1.5 bg-paper text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[12.5px] rounded-full px-3 py-1.5 border border-midnight-mouth/12 hover:bg-midnight-mouth hover:text-daylight transition-colors"
          >
            <FileJson className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Live quality-report JSON</span>
          </a>
          <a
            href="/alternatives"
            onClick={(e) => go(e, '/alternatives')}
            className="inline-flex items-center gap-1.5 bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[12.5px] rounded-full px-3.5 py-1.5 spring-pill"
          >
            <span>Free Alternatives</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </section>
    </div>
  );
}
