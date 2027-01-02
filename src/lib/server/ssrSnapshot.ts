import { selectMcpEditorialPicks } from '../seo/collections.ts';
import archive2026 from '../../../data/state-report-2026.json' with { type: 'json' };
import type { Category, Offer } from '../../types/resource.ts';
import { escapeHtmlAttr, escapeHtmlText } from './securityUtils.ts';
import { isSafeExternalHttpsUrl } from './securityUtils.ts';
import { EDITORIAL_POLICY } from '../verification/editorialPolicy.ts';
import {
  LIST_PAGE_SIZE,
  categoryPageCount,
  categoryPagePath,
  parseCategoryPagePath,
} from '../data/pagination.ts';
import {
  HOME_FAQ_ITEMS,
  SEO_COLLECTIONS,
  buildCategoryFaqItems,
  buildCategoryIntro,
  buildOfferFaqItems,
  getCollectionsForCategory,
  getMatchingCollectionsForOffer,
  getSeoCollectionBySlug,
  type SeoCollectionDefinition,
  type SeoFaqItem,
} from '../seo/collections.ts';
import { buildCollectionLead, buildStudentsLead } from '../seo/collectionSummary.ts';
import { buildOfferH1 } from '../seo/faqs.ts';
import { buildChangelogGroups } from '../changelog.ts';
import { getRelatedOffers, getSameCategoryRing } from '../seo/relatedOffers.ts';
import {
  assessZeroFriction,
  extractExtraRequirements,
  extractStructuredQuotas,
  formatEvidenceTypeLabel,
  formatQuotaNumber,
  inferEvidenceType,
} from '../seo/offerStructuredFacts.ts';
import {
  getAllOfferHistoryEntries,
  getOfferHistoryMeta,
} from '../seo/offerHistory.ts';
import { buildOfferQuickstart } from '../seo/offerQuickstart.ts';
import { getMcpGithubMeta } from '../seo/mcpSidecar.ts';
import { buildHorizontalBarSvg, computeStateReportStats } from '../seo/stateReportStats.ts';
import {
  ALTERNATIVE_HUBS,
  BADGE_OPTIONS,
  COMPARISON_HUBS,
  STACK_BLUEPRINTS,
  getAlternativeHubBySlug,
  getComparisonHubBySlug,
  getStackBlueprintBySlug,
  type AlternativeHubDefinition,
  type ComparisonHubDefinition,
  type StackBlueprintDefinition,
} from '../seo/seoHubs.ts';

function renderFaqSection(heading: string, faqs: readonly SeoFaqItem[]): string {
  if (faqs.length === 0) return '';
  const items = faqs
    .map(
      (f) =>
        `<dt><h3>${escapeHtmlText(f.question)}</h3></dt><dd>${escapeHtmlText(f.answer)}</dd>`
    )
    .join('');
  return `<section><h2>${escapeHtmlText(heading)}</h2><dl>${items}</dl></section>`;
}

interface HubLinkItem {
  href: string;
  label: string;
}

interface HubReverseIndex {
  offerCount: number;
  altByOfferSlug: Map<string, AlternativeHubDefinition[]>;
  stackByOfferSlug: Map<string, StackBlueprintDefinition[]>;
  altCategories: Map<string, Set<string>>;
  altSubcategories: Map<string, Set<string>>;
  stackCategories: Map<string, Set<string>>;
  stackSubcategories: Map<string, Set<string>>;
  altByCategory: Map<string, AlternativeHubDefinition[]>;
  stackByCategory: Map<string, StackBlueprintDefinition[]>;
  altBySubcategory: Map<string, AlternativeHubDefinition[]>;
  stackBySubcategory: Map<string, StackBlueprintDefinition[]>;
}

const HUB_INDEX_CACHE = new WeakMap<Map<string, Offer>, HubReverseIndex>();

function pushUnique<K, V>(map: Map<K, V[]>, key: K, value: V): void {
  const existing = map.get(key);
  if (!existing) {
    map.set(key, [value]);
  } else if (!existing.includes(value)) {
    existing.push(value);
  }
}

function getHubReverseIndex(offerBySlug: Map<string, Offer>): HubReverseIndex {
  const cached = HUB_INDEX_CACHE.get(offerBySlug);
  if (cached && cached.offerCount === offerBySlug.size) return cached;

  const altByOfferSlug = new Map<string, AlternativeHubDefinition[]>();
  const stackByOfferSlug = new Map<string, StackBlueprintDefinition[]>();
  const altCategories = new Map<string, Set<string>>();
  const altSubcategories = new Map<string, Set<string>>();
  const stackCategories = new Map<string, Set<string>>();
  const stackSubcategories = new Map<string, Set<string>>();
  const altCatCounts = new Map<string, Map<string, number>>();
  const stackCatCounts = new Map<string, Map<string, number>>();
  const altBySubcategory = new Map<string, AlternativeHubDefinition[]>();
  const stackBySubcategory = new Map<string, StackBlueprintDefinition[]>();

  const bump = (counts: Map<string, Map<string, number>>, cat: string, slug: string) => {
    let m = counts.get(cat);
    if (!m) {
      m = new Map();
      counts.set(cat, m);
    }
    m.set(slug, (m.get(slug) ?? 0) + 1);
  };

  for (const hub of ALTERNATIVE_HUBS) {
    const cats = new Set<string>();
    const subcats = new Set<string>();
    for (const slug of hub.offerSlugs) {
      pushUnique(altByOfferSlug, slug, hub);
      const offer = offerBySlug.get(slug);
      if (!offer) continue;
      const cat = offer.classification.category;
      const subKey = `${cat}::${offer.classification.subcategory}`;
      cats.add(cat);
      subcats.add(subKey);
      bump(altCatCounts, cat, hub.slug);
      pushUnique(altBySubcategory, subKey, hub);
    }
    altCategories.set(hub.slug, cats);
    altSubcategories.set(hub.slug, subcats);
  }

  for (const stack of STACK_BLUEPRINTS) {
    const cats = new Set<string>();
    const subcats = new Set<string>();
    for (const layer of stack.layers) {
      pushUnique(stackByOfferSlug, layer.slug, stack);
      const offer = offerBySlug.get(layer.slug);
      if (!offer) continue;
      const cat = offer.classification.category;
      const subKey = `${cat}::${offer.classification.subcategory}`;
      cats.add(cat);
      subcats.add(subKey);
      bump(stackCatCounts, cat, stack.slug);
      pushUnique(stackBySubcategory, subKey, stack);
    }
    stackCategories.set(stack.slug, cats);
    stackSubcategories.set(stack.slug, subcats);
  }

  const sortByCountDesc = <T extends { slug: string }>(
    counts: Map<string, Map<string, number>>,
    lookup: (slug: string) => T | undefined
  ): Map<string, T[]> => {
    const out = new Map<string, T[]>();
    for (const [cat, slugCounts] of counts) {
      const sorted = [...slugCounts.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([slug]) => lookup(slug))
        .filter((item): item is T => Boolean(item));
      out.set(cat, sorted);
    }
    return out;
  };

  const index: HubReverseIndex = {
    offerCount: offerBySlug.size,
    altByOfferSlug,
    stackByOfferSlug,
    altCategories,
    altSubcategories,
    stackCategories,
    stackSubcategories,
    altByCategory: sortByCountDesc(altCatCounts, getAlternativeHubBySlug),
    stackByCategory: sortByCountDesc(stackCatCounts, getStackBlueprintBySlug),
    altBySubcategory,
    stackBySubcategory,
  };
  HUB_INDEX_CACHE.set(offerBySlug, index);
  return index;
}

function rotateItems<T>(items: readonly T[], seed: number): T[] {
  if (items.length <= 1) return [...items];
  const offset = seed % items.length;
  return [...items.slice(offset), ...items.slice(0, offset)];
}

function altHubLink(hub: AlternativeHubDefinition): HubLinkItem {
  return {
    href: `/alternatives/${encodeURIComponent(hub.slug)}`,
    label: `Free ${hub.targetName} Alternatives`,
  };
}

function stackHubLink(stack: StackBlueprintDefinition): HubLinkItem {
  return {
    href: `/stacks/${encodeURIComponent(stack.slug)}`,
    label: stack.heading,
  };
}

function collectionHubLink(col: SeoCollectionDefinition): HubLinkItem {
  return {
    href: `/collections/${encodeURIComponent(col.slug)}`,
    label: col.name,
  };
}

function renderRelatedDecisionHubsHtml(
  heading: string,
  links: readonly HubLinkItem[],
  intro?: string
): string {
  const seen = new Set<string>();
  const unique: HubLinkItem[] = [];
  for (const link of links) {
    if (seen.has(link.href)) continue;
    seen.add(link.href);
    unique.push(link);
  }
  if (unique.length === 0) return '';
  const items = unique
    .map((l) => `<li><a href="${escapeHtmlAttr(l.href)}">${escapeHtmlText(l.label)}</a></li>`)
    .join('');
  return `<section><h2>${escapeHtmlText(heading)}</h2>${
    intro ? `<p>${escapeHtmlText(intro)}</p>` : ''
  }<ul>${items}</ul></section>`;
}

function renderCuratedDecisionHubsSection(
  heading: string,
  intro: string,
  altSlugs: readonly string[],
  stackSlugs: readonly string[],
  collectionSlugs: readonly string[]
): string {
  const links: HubLinkItem[] = [];
  for (const slug of altSlugs) {
    const hub = getAlternativeHubBySlug(slug);
    if (hub) links.push(altHubLink(hub));
  }
  for (const slug of stackSlugs) {
    const stack = getStackBlueprintBySlug(slug);
    if (stack) links.push(stackHubLink(stack));
  }
  for (const slug of collectionSlugs) {
    const col = getSeoCollectionBySlug(slug);
    if (col) links.push(collectionHubLink(col));
  }
  return renderRelatedDecisionHubsHtml(heading, links, intro);
}

function countSetOverlap(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  let hits = 0;
  for (const value of a) {
    if (b.has(value)) hits += 1;
  }
  return hits;
}

function selectCollectionsForCategories(
  categories: ReadonlySet<string>,
  seed: number,
  maxItems: number,
  includeNoCardFallback = true
): SeoCollectionDefinition[] {
  const specific = SEO_COLLECTIONS.filter(
    (c) => c.slug !== 'no-credit-card' && c.parentCategory && categories.has(c.parentCategory)
  );
  const picked = rotateItems(specific, seed).slice(0, maxItems);
  if (includeNoCardFallback && picked.length < maxItems) {
    const noCard = getSeoCollectionBySlug('no-credit-card');
    if (noCard) picked.push(noCard);
  }
  return picked;
}

function selectOfferDecisionHubLinks(
  offer: Offer,
  idx: HubReverseIndex,
  maxTotal = 8
): HubLinkItem[] {
  const seed = hashSlug(offer.identity.slug);
  const cat = offer.classification.category;
  const subKey = `${cat}::${offer.classification.subcategory}`;

  const directAlts = idx.altByOfferSlug.get(offer.identity.slug) ?? [];
  const subAlts = rotateItems(idx.altBySubcategory.get(subKey) ?? [], seed);
  const catAlts = rotateItems(idx.altByCategory.get(cat) ?? [], seed);

  const directStacks = idx.stackByOfferSlug.get(offer.identity.slug) ?? [];
  const subStacks = rotateItems(idx.stackBySubcategory.get(subKey) ?? [], seed);
  const catStacks = rotateItems(idx.stackByCategory.get(cat) ?? [], seed);

  const pickUnique = <T extends { slug: string }>(groups: (readonly T[])[], limit: number): T[] => {
    const seen = new Set<string>();
    const out: T[] = [];
    for (const group of groups) {
      for (const item of group) {
        if (seen.has(item.slug)) continue;
        seen.add(item.slug);
        out.push(item);
        if (out.length >= limit) return out;
      }
    }
    return out;
  };

  const altPool = pickUnique([directAlts, subAlts, catAlts], maxTotal);
  const stackPool = pickUnique([directStacks, subStacks, catStacks], maxTotal);
  const links: HubLinkItem[] = [];
  const seen = new Set<string>();
  const add = (item: HubLinkItem) => {
    if (seen.has(item.href) || links.length >= maxTotal) return;
    seen.add(item.href);
    links.push(item);
  };

  // Prioritize direct references to this offer first, alternating alts and stacks
  const maxDirect = Math.max(directAlts.length, directStacks.length);
  for (let i = 0; i < maxDirect; i += 1) {
    if (i < directAlts.length) add(altHubLink(directAlts[i]));
    if (i < directStacks.length) add(stackHubLink(directStacks[i]));
  }
  // Fill remaining slots evenly up to half alts / half stacks, then whichever has relevant matches
  const half = Math.ceil(maxTotal / 2);
  let altAdded = links.filter((l) => l.href.startsWith('/alternatives/')).length;
  let stackAdded = links.length - altAdded;
  for (const hub of altPool) {
    if (altAdded >= half) break;
    const before = links.length;
    add(altHubLink(hub));
    if (links.length > before) altAdded += 1;
  }
  for (const stack of stackPool) {
    if (stackAdded >= half) break;
    const before = links.length;
    add(stackHubLink(stack));
    if (links.length > before) stackAdded += 1;
  }
  for (let i = 0; i < Math.max(altPool.length, stackPool.length) && links.length < maxTotal; i += 1) {
    if (i < altPool.length) add(altHubLink(altPool[i]));
    if (i < stackPool.length) add(stackHubLink(stackPool[i]));
  }
  return links;
}

export interface SsrSnapshotContext {
  pathname: string;
  categories: Category[];
  offers: Offer[];
  offerBySlug: Map<string, Offer>;
  categoryBySlug: Map<string, Category>;
  categoryCounts?: Record<string, number>;
  /**
   * The relevance-ordered offers for the current crawlable page window. Supplied by the
   * server so the SSR links match exactly what the client renders for that page number.
   */
  pageOffers?: Offer[];
}

function renderNavLinks(categories: Category[]): string {
  const primary = [
    { href: '/', label: 'Home' },
    { href: '/explore', label: 'Explore Free Directory' },
    { href: '/categories', label: 'All Categories' },
    { href: '/alternatives', label: 'Free Alternatives' },
    { href: '/compare', label: 'Compare Free Tier' },
    { href: '/stacks', label: '$0 Starter Stacks' },
    { href: '/collections', label: 'Curated Free Stacks' },
    { href: '/learning', label: 'Free Learning Hub' },
    { href: '/students', label: 'Student Benefits' },
    { href: '/about', label: 'About & Verification Policy' },
  ];

  const primaryHtml = primary
    .map((item) => `<a href="${item.href}">${escapeHtmlText(item.label)}</a>`)
    .join(' ');

  const catHtml = categories
    .map(
      (cat) =>
        `<a href="/category/${encodeURIComponent(cat.slug)}">${escapeHtmlText(cat.name)}</a>`
    )
    .join(' ');

  return `<header><a href="/" aria-label="FreeStack Home"><img src="/favicon.svg" alt="FreeStack verified free developer directory logo" width="32" height="32" /><span>FreeStack</span></a><nav aria-label="Primary Navigation">${primaryHtml}</nav><nav aria-label="Categories">${catHtml}</nav></header>`;
}

function renderFooter(): string {
  // Contact details are written as plain text with mailto:/https: links so search
  // engines and AI crawlers reading the server HTML (without JavaScript) can reach
  // the team. Values come from EDITORIAL_POLICY, the single source of truth shared
  // with the Organization JSON-LD and the legal pages. No phone or postal address
  // is published, so none is shown.
  return `<footer><p>FreeStack is an independent, open-source directory (AGPL-3.0) cataloging verified free developer tools, AI models, MCP servers, public APIs, cloud tiers, learning materials, and student packs with transparent quotas, payment card requirements, and official source links.</p><address><p><strong>Contact</strong></p><ul><li>Support &amp; corrections: <a href="mailto:${EDITORIAL_POLICY.supportEmail}">${escapeHtmlText(EDITORIAL_POLICY.supportEmail)}</a></li><li>Legal &amp; takedowns: <a href="mailto:${EDITORIAL_POLICY.legalEmail}">${escapeHtmlText(EDITORIAL_POLICY.legalEmail)}</a></li><li>Security disclosures: <a href="mailto:${EDITORIAL_POLICY.securityEmail}">${escapeHtmlText(EDITORIAL_POLICY.securityEmail)}</a></li><li>Public issue tracker: <a href="${EDITORIAL_POLICY.issuesUrl}">FreeStack GitHub Issues</a></li></ul></address><nav aria-label="Footer Links"><a href="/explore">Explore All Resources</a> <a href="/collections">Curated Free Stacks</a> <a href="/alternatives">Free Alternatives</a> <a href="/compare">Comparisons</a> <a href="/stacks">Starter Stacks</a> <a href="/reports/free-tier-state">Live Free Tier Report</a> <a href="/badge">Embed Badge</a> <a href="/submit">Submit Tool</a> <a href="/for-providers">For Providers</a> <a href="/status">Status</a> <a href="/collections/no-credit-card">No-Card Tools</a> <a href="/collections/free-llm-apis">Free LLM APIs</a> <a href="/collections/no-api-key-apis">No-API-Key APIs</a> <a href="/collections/official-mcp-servers">Official MCP Servers</a> <a href="/categories">Browse Categories</a> <a href="/learning">Learning Hub</a> <a href="/students">Student Benefits</a> <a href="/about">Trust &amp; Verification Policy</a> <a href="/methodology">Methodology</a> <a href="/contact">Contact</a> <a href="/privacy">Privacy Policy</a> <a href="/privacy-requests">Privacy Requests</a> <a href="/terms">Terms of Service</a> <a href="https://glama.ai/mcp/connectors/com.thefreestack/catalog-search" rel="noopener noreferrer">Glama MCP Connector</a></nav></footer>`;
}

function renderOfferSummaryList(items: Offer[]): string {
  if (items.length === 0) return '';
  const listItems = items
    .map((offer) => {
      const slug = encodeURIComponent(offer.identity.slug);
      const name = escapeHtmlText(offer.identity.name);
      const provider = escapeHtmlText(offer.identity.provider);
      const desc = escapeHtmlText(offer.description.slice(0, 220));
      const firstLimit = offer.access.free_limits[0];
      const limitText = firstLimit
        ? `${escapeHtmlText(firstLimit.name)}: ${escapeHtmlText(String(firstLimit.value ?? 'Free'))}${
            firstLimit.period ? ` (${escapeHtmlText(firstLimit.period)})` : ''
          }`
        : 'Free access tier';
      return `<li><article><h3><a href="/offer/${slug}">${name}</a></h3><p>Provided by ${provider}. ${desc} Free allowance: ${limitText}.</p></article></li>`;
    })
    .join('');
  return `<ul>${listItems}</ul>`;
}

function formatFreeLimits(offer: Offer): string[] {
  if (offer.access.free_limits.length === 0) return ['Free access tier'];
  return offer.access.free_limits.map((limit) => {
    const value =
      limit.value === null || limit.value === undefined
        ? 'See official docs'
        : escapeHtmlText(String(limit.value));
    const period = limit.period ? ` (${escapeHtmlText(limit.period)})` : '';
    return `${escapeHtmlText(limit.name)}: ${value}${period}`;
  });
}

function formatValidity(offer: Offer): string {
  const type = offer.access.validity.type.replace(/_/g, ' ');
  const duration = offer.access.validity.duration;
  return duration ? `${type} (${duration})` : type;
}

function capText(value: string, max: number): string {
  const chars = Array.from(value);
  return chars.length > max ? `${chars.slice(0, max).join('')}…` : value;
}

function renderOfferExpandedList(items: Offer[]): string {
  if (items.length === 0) return '';
  const listItems = items
    .map((offer) => {
      const slug = encodeURIComponent(offer.identity.slug);
      const name = escapeHtmlText(offer.identity.name);
      const provider = escapeHtmlText(offer.identity.provider);
      const desc = escapeHtmlText(capText(offer.description, 600));
      const limits = formatFreeLimits(offer)
        .map((limit) => `<li>${limit}</li>`)
        .join('');
      const req = offer.access.requirements;
      const eligibilityParts = [
        `Student access: ${escapeHtmlText(offer.eligibility.student_access.replace(/_/g, ' '))}`,
        `Regions: ${escapeHtmlText(
          offer.eligibility.regions.length > 0 ? offer.eligibility.regions.join(', ') : 'unknown'
        )}`,
      ];
      if (offer.eligibility.region_limits) {
        eligibilityParts.push(
          `Region limits: ${escapeHtmlText(capText(offer.eligibility.region_limits, 300))}`
        );
      }
      if (offer.eligibility.conditions) {
        eligibilityParts.push(
          `Conditions: ${escapeHtmlText(capText(offer.eligibility.conditions, 300))}`
        );
      }
      const facts = [
        `Pricing model: ${escapeHtmlText(offer.classification.pricing_model.replace(/_/g, ' '))}`,
        `Credit card: ${escapeHtmlText(req.card_required.replace(/_/g, ' '))}`,
        `Account: ${escapeHtmlText(req.account_required.replace(/_/g, ' '))}`,
        `Validity: ${escapeHtmlText(formatValidity(offer))}`,
        `Verification: ${escapeHtmlText(offer.verification.status)}`,
        `Category: ${escapeHtmlText(offer.classification.category)} / ${escapeHtmlText(offer.classification.subcategory)}`,
        `Eligibility: ${eligibilityParts.join('; ')}`,
      ];
      if (req.payment_method_notes) {
        facts.push(`Payment notes: ${escapeHtmlText(capText(req.payment_method_notes, 300))}`);
      }
      if (offer.access.restrictions.length > 0) {
        facts.push(
          `Key restrictions: ${escapeHtmlText(capText(offer.access.restrictions.join('; '), 300))}`
        );
      }
      if (offer.classification.tags.length > 0) {
        facts.push(`Tags: ${escapeHtmlText(offer.classification.tags.join(', '))}`);
      }
      if (isSafeExternalHttpsUrl(offer.links.official)) {
        facts.push(
          `Official source: <a href="${escapeHtmlAttr(offer.links.official)}" rel="noopener noreferrer">${provider}</a>`
        );
      }
      return `<li><article><h3><a href="/offer/${slug}">${name}</a></h3><p>Provided by ${provider}. ${desc}</p><p>Free limits:</p><ul>${limits}</ul><p>${facts.join('. ')}.</p></article></li>`;
    })
    .join('');
  return `<ul>${listItems}</ul>`;
}

function renderShortParagraphs(text: string): string {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length <= 2) {
    return `<p>${escapeHtmlText(text)}</p>`;
  }
  const paragraphs: string[] = [];
  for (let i = 0; i < sentences.length; i += 2) {
    paragraphs.push(`<p>${escapeHtmlText(sentences.slice(i, i + 2).join(' '))}</p>`);
  }
  return paragraphs.join('');
}

function renderCompactOfferIndex(items: Offer[]): string {
  if (items.length === 0) return '';
  return `<ul>${items
    .map((o) => {
      const slug = encodeURIComponent(o.identity.slug);
      return `<li><a href="/offer/${slug}">${escapeHtmlText(o.identity.name)}</a> — ${escapeHtmlText(o.identity.provider)}</li>`;
    })
    .join('')}</ul>`;
}

function renderEvidenceSection(offer: Offer): string {
  const sources = offer.evidence?.sources ?? [];
  const claims = offer.evidence?.claims ?? [];
  if (sources.length === 0 && claims.length === 0) return '';

  const safeHttpUrl = (url: string): string | null =>
    isSafeExternalHttpsUrl(url, { rejectTrackingParams: true }) ? escapeHtmlAttr(url) : null;

  const sourceLinks = sources
    .map((source) => {
      const href = safeHttpUrl(source.url);
      if (!href) return '';
      return `<li><a href="${href}" rel="noopener noreferrer">${escapeHtmlText(
        source.source_type.replace(/_/g, ' ')
      )} documentation</a></li>`;
    })
    .filter(Boolean)
    .join('');

  const claimItems = claims
    .slice(0, 8)
    .map((claim) => {
      const source = sources.find((s) => s.id === claim.source_id);
      const href = source ? safeHttpUrl(source.url) : null;
      const rawQuote = claim.quote.replace(/\s+/g, ' ').trim();
      const quote = rawQuote.length > 240 ? `${rawQuote.slice(0, 240)}…` : rawQuote;
      return `<li><strong>${escapeHtmlText(claim.field_path)}:</strong> “${escapeHtmlText(
        quote
      )}”${href ? ` (<a href="${href}" rel="noopener noreferrer">official source</a>)` : ''}</li>`;
    })
    .join('');

  return [
    `<section><h2>Official Evidence &amp; Sources for ${escapeHtmlText(buildOfferH1(offer.identity.name))}</h2>`,
    `<p>Every stated quota, card rule, and eligibility detail is checked against primary provider documentation. Follow the official sources below to confirm current terms before adopting a service.</p>`,
    sourceLinks ? `<ul>${sourceLinks}</ul>` : '',
    claimItems ? `<h3>Verification Claims</h3><ul>${claimItems}</ul>` : '',
    `</section>`,
  ].join('');
}

function renderHomeSnapshot(ctx: SsrSnapshotContext): string {
  const { categories, offers, categoryCounts } = ctx;
  const totalCount = offers.length.toLocaleString('en-US');
  const verifiedCount = offers
    .filter((o) => o.verification.status === 'verified')
    .length.toLocaleString('en-US');
  const noCardCount = offers
    .filter((o) => o.access.requirements.card_required === 'not_required')
    .length.toLocaleString('en-US');

  const categoryItems = categories
    .map((cat) => {
      const count = categoryCounts?.[cat.slug] ?? 0;
      return `<li><h3><a href="/category/${encodeURIComponent(cat.slug)}">${escapeHtmlText(cat.name)} (${count} verified offers)</a></h3><p>${escapeHtmlText(cat.description)}</p></li>`;
    })
    .join('');

  const learningHighlights = offers
    .filter((o) => o.classification.category === 'learning')
    .slice(0, 4);

  const featuredTools = offers
    .filter((o) => o.metadata.featured && o.classification.category !== 'learning')
    .slice(0, 8);

  const collectionLinksHtml = SEO_COLLECTIONS.map(
    (col) =>
      `<li><a href="/collections/${encodeURIComponent(col.slug)}">${escapeHtmlText(col.name)}</a> — ${escapeHtmlText(col.description)}</li>`
  ).join('');

  const popularTopicLinksHtml = [
    `<a href="/collections/free-llm-apis">Free LLM API for Python</a>`,
    `<a href="/collections/best-free-mcp-servers">Best free MCP servers</a>`,
    `<a href="/collections/official-mcp-servers">Official MCP servers</a>`,
    `<a href="/collections/cloud-mcp-servers">Cloud &amp; remote MCP servers</a>`,
    `<a href="/collections/free-databases-no-card">Free PostgreSQL hosting</a>`,
    `<a href="/category/design-creative">Frontend &amp; Tailwind UI tools</a>`,
    `<a href="/students">Student cloud credits</a>`,
    `<a href="/collections/student-no-edu">Student tools without .edu email</a>`,
    `<a href="/collections/no-credit-card">No credit card hosting</a>`,
  ]
    .map((link) => `<li>${link}</li>`)
    .join('');

  return [
    `<main>`,
    `<h1>Find more. Spend less. Build anything.</h1>`,
    `<p>FreeStack (the free stack) is a verified, login-free directory of ${totalCount} free developer resources across ${categories.length} stack categories. Discover free AI models, Model Context Protocol (MCP) servers, public REST and GraphQL APIs, frontend and design tools, cloud hosting credits, serverless databases, developer tooling, security utilities, productivity apps, open computer science courses, and student developer packs—every single listing backed by cited official documentation, real free-tier quotas, and clear payment card rules.</p>`,
    `<p><strong>Catalog Freshness:</strong> ${totalCount} tools · ${verifiedCount} link-checked against official sources (<time datetime="${escapeHtmlAttr(EDITORIAL_POLICY.lastReviewed)}">${escapeHtmlText(EDITORIAL_POLICY.lastReviewed)}</time>) · ${noCardCount} need no credit card.</p>`,
    `<section><h2>Popular Free Developer Searches</h2><ul>${popularTopicLinksHtml}</ul></section>`,
    `<section><h2>Popular Categories</h2><p>Browse verified free developer tools, infrastructure limits, and learning resources organized by technology stack so you can assemble a complete production workflow for zero dollars.</p><ul>${categoryItems}</ul></section>`,
    `<section><h2>Curated Free Developer Collections</h2><p>Jump straight to high-demand developer stacks filtered by payment card rules, no-API-key public APIs, browser CORS support, official MCP servers, and always-free cloud infrastructure.</p><ul>${collectionLinksHtml}</ul></section>`,
    `<section><h2>Learning Highlights</h2><p>Build software engineering fundamentals without paywalls using full university lecture series, interactive web development curriculums, developer roadmaps, and open-access technical books.</p>${renderOfferSummaryList(learningHighlights)}</section>`,
    `<section><h2>Recently Verified &amp; Featured Resources</h2><p>Each resource listed on FreeStack is checked against official provider pricing pages and developer documentation so you know upfront whether a credit card is required, which usage quotas reset monthly or daily, and whether free access is permanent, open source, or time-limited.</p>${renderOfferSummaryList(featuredTools)}</section>`,
    renderFaqSection('Frequently Asked Questions About FreeStack', HOME_FAQ_ITEMS),
    `<section><h2>Trust Signals &amp; Verification Methodology</h2><ul><li><strong>Primary Official Documentation:</strong> Every verified listing links directly to official HTTPS pricing or documentation pages with timestamped verification dates.</li><li><strong>No Fake Permanent Freebies:</strong> Temporary trials and expiring credits are clearly separated from permanently free developer tiers and open-source licenses.</li><li><strong>Explicit Card &amp; Student Rules:</strong> Unknown card requirements remain labeled unknown rather than guessed, and academic .edu rules are highlighted upfront.</li><li><strong>Zero Login &amp; Open Source (AGPL-3.0):</strong> Local-first bookmarks stay in your browser with no account required. Read our <a href="/about">Trust &amp; Verification Policy</a> and <a href="/privacy">Privacy Policy</a>.</li></ul></section>`,
    `<section><h2>Next Steps to Build Your $0 Stack</h2><p>Ready to assemble a production stack or study track? <a href="/explore">Explore all ${verifiedCount} verified free resources</a>, <a href="/collections/best-free-mcp-servers">compare best free MCP servers</a>, <a href="/collections/student-no-edu">student tools without a .edu email</a>, <a href="/alternatives">browse free alternatives</a>, <a href="/compare">compare free tiers side by side</a>, <a href="/stacks">pick a $0 starter stack</a>, <a href="/collections">browse all curated collections</a>, <a href="/learning">start a free course</a>, <a href="/students">claim student packs</a>, read the <a href="/reports/free-tier-state">Live Free Tier Report</a>, or review our <a href="/methodology">verification methodology</a>.</p></section>`,
    `</main>`,
  ].join('');
}

/**
 * Crawlable pagination for category hubs. Every page URL is a real anchor so the
 * whole category (up to thousands of offers) is reachable by following links.
 */
function renderCategoryPaginationNav(
  cat: Category,
  currentPage: number,
  totalPages: number
): string {
  if (totalPages <= 1) return '';
  const linkFor = (page: number, label: string, rel?: 'prev' | 'next') =>
    `<a href="${escapeHtmlAttr(categoryPagePath(cat.slug, page))}"${
      rel ? ` rel="${rel}"` : ''
    }>${escapeHtmlText(label)}</a>`;

  const pageLinks: string[] = [];
  for (let page = 1; page <= totalPages; page += 1) {
    pageLinks.push(
      page === currentPage
        ? `<span aria-current="page">${escapeHtmlText(`Page ${page}`)}</span>`
        : linkFor(page, `Page ${page}`)
    );
  }

  const prevNext: string[] = [];
  if (currentPage > 1) {
    prevNext.push(linkFor(currentPage - 1, 'Previous page', 'prev'));
  }
  if (currentPage < totalPages) {
    prevNext.push(linkFor(currentPage + 1, 'Next page', 'next'));
  }

  return `<nav aria-label="${escapeHtmlAttr(
    `${cat.name} pagination`
  )}">${prevNext.join(' ')} ${pageLinks.join(' ')}</nav>`;
}

function renderCategorySnapshot(
  cat: Category,
  ctx: SsrSnapshotContext,
  pageOffers: Offer[],
  totalPages: number
): string {
  const catOffers = ctx.offers.filter((o) => o.classification.category === cat.slug);
  const noCardCount = catOffers.filter(
    (o) => o.access.requirements.card_required === 'not_required'
  ).length;
  const topOffers = pageOffers.slice(0, LIST_PAGE_SIZE);
  const subcatList = cat.subcategories
    .slice(0, 12)
    .map((s) => escapeHtmlText(s.name))
    .join(', ');
  const subcatCounts = new Map<string, number>();
  for (const o of catOffers) {
    const sub = o.classification.subcategory;
    subcatCounts.set(sub, (subcatCounts.get(sub) ?? 0) + 1);
  }
  const topSubcategories = [...subcatCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 5)
    .map(([name]) => name);
  const lastVerifiedAt =
    catOffers
      .map((o) => o.verification.last_verified_at)
      .filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort()
      .pop() ?? null;
  const catCollections = getCollectionsForCategory(cat.slug);
  const effectiveCatCollections =
    catCollections.length > 0
      ? catCollections
      : [getSeoCollectionBySlug('no-credit-card')].filter(
          (c): c is SeoCollectionDefinition => Boolean(c)
        );
  const catCollectionsHtml =
    effectiveCatCollections.length > 0
      ? `<section><h2>Curated ${escapeHtmlText(cat.name)} Guides</h2><ul>${effectiveCatCollections
          .map(
            (c) =>
              `<li><a href="/collections/${encodeURIComponent(c.slug)}">${escapeHtmlText(c.name)}</a> — ${escapeHtmlText(c.description)}</li>`
          )
          .join('')}</ul></section>`
      : '';
  const hubIdx = getHubReverseIndex(ctx.offerBySlug);
  const catDecisionLinks: HubLinkItem[] = [
    ...(hubIdx.altByCategory.get(cat.slug) ?? []).map(altHubLink),
    ...(hubIdx.stackByCategory.get(cat.slug) ?? []).map(stackHubLink),
  ];
  const catDecisionHubsHtml = renderRelatedDecisionHubsHtml(
    `Free Alternatives & $0 Starter Stacks for ${cat.name}`,
    catDecisionLinks,
    `Jump directly to alternative guides and zero-cost stack blueprints that include verified ${cat.name} tools.`
  );

  return [
    `<main>`,
    `<h1>${escapeHtmlText(cat.name)} — ${catOffers.length.toLocaleString(
      'en-US'
    )} Free &amp; Verified Options</h1>`,
    renderShortParagraphs(
      buildCategoryIntro(cat, catOffers.length, noCardCount, topSubcategories, lastVerifiedAt)
    ),
    subcatList
      ? `<section><h2>Subcategories Covered in Free ${escapeHtmlText(cat.name)} Resources</h2><p>Browse free offerings across ${subcatList}. Every listing documents real usage quotas, regional availability, and verification status directly from official provider documentation.</p></section>`
      : '',
    catCollectionsHtml,
    catDecisionHubsHtml,
    `<section><h2>Top Verified ${escapeHtmlText(cat.name)} Offers</h2>${renderOfferSummaryList(topOffers)}${renderCategoryPaginationNav(cat, 1, totalPages)}</section>`,
    renderFaqSection(
      `${cat.name} Free-Tier Questions`,
      buildCategoryFaqItems(cat, catOffers.length, noCardCount)
    ),
    `<section><h2>${escapeHtmlText(cat.name)}: Compare Limits Without Hidden Trials</h2><p>FreeStack distinguishes permanently free developer tiers and open-source tools from temporary trials and promotional credits. Use the filters on this page to narrow down no-card options, open-source alternatives, and student-eligible perks across the entire ${escapeHtmlText(cat.name)} catalog.</p></section>`,
    `</main>`,
  ].join('');
}

/**
 * Deep catalog page (`/category/:slug/page/:n`). Lists that page's offers as plain
 * anchors plus previous/next pagination, giving every offer a crawlable inlink.
 */
function renderCategoryPageSnapshot(
  cat: Category,
  page: number,
  ctx: SsrSnapshotContext,
  pageOffers: Offer[],
  totalPages: number
): string {
  const catCount = ctx.offers.filter((o) => o.classification.category === cat.slug).length;
  const start = (page - 1) * LIST_PAGE_SIZE;
  const from = start + 1;
  const to = start + pageOffers.length;

  return [
    `<main>`,
    `<h1>${escapeHtmlText(cat.name)} — ${catCount.toLocaleString(
      'en-US'
    )} Free &amp; Verified Options (Page ${page})</h1>`,
    `<p>Page ${page} of ${totalPages} listing offers ${from.toLocaleString(
      'en-US'
    )}–${to.toLocaleString(
      'en-US'
    )} of ${catCount.toLocaleString('en-US')} verified free ${escapeHtmlText(
      cat.name.toLowerCase()
    )} resources. Every listing documents its real free-tier quota, payment card rule, eligibility, and official HTTPS source. ${escapeHtmlText(
      cat.description
    )}</p>`,
    `<section><h2>${escapeHtmlText(cat.name)} Offers on Page ${page}</h2>${renderOfferSummaryList(
      pageOffers
    )}</section>`,
    renderCategoryPaginationNav(cat, page, totalPages),
    `<section><h2>${escapeHtmlText(cat.name)} Page ${page}: Compare Limits Without Hidden Trials</h2><p>FreeStack distinguishes permanently free developer tiers and open-source tools from temporary trials and promotional credits. Browse the numbered pages above to compare no-card options, open-source alternatives, and student-eligible perks across the entire ${escapeHtmlText(cat.name)} catalog.</p></section>`,
    `</main>`,
  ].join('');
}

/**
 * Deterministic hash so each offer page links to a rotating window of the full
 * catalog. This gives deep catalog pages real internal inlinks instead of
 * relying on the sitemap alone.
 */
function hashSlug(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function renderCatalogRing(offer: Offer, ctx: SsrSnapshotContext): string {
  const sameCategory = ctx.offers.filter(
    (o) => o.classification.category === offer.classification.category
  );
  const picks = getSameCategoryRing(offer, sameCategory, 24);
  if (picks.length === 0) return '';

  const cat = ctx.categoryBySlug.get(offer.classification.category);
  const catLabel = cat?.name ?? 'Developer';
  return `<section><h2>More Verified Free ${escapeHtmlText(catLabel)} Resources</h2><p>Keep building your zero-cost stack with other verified free tools in ${escapeHtmlText(catLabel)}. Every listing documents its real free limits and payment card rules.</p>${renderOfferSummaryList(
    picks
  )}</section>`;
}

function renderOfferSnapshot(offer: Offer, ctx: SsrSnapshotContext): string {
  const cat = ctx.categoryBySlug.get(offer.classification.category);
  const sameCategory = ctx.offers.filter(
    (o) => o.classification.category === offer.classification.category
  );
  const related = getRelatedOffers(offer, sameCategory, 6);

  const limitsHtml = offer.access.free_limits
    .map(
      (lim) =>
        `<li><strong>${escapeHtmlText(lim.name)}:</strong> ${escapeHtmlText(
          String(lim.value ?? 'Free')
        )}${lim.period ? ` (${escapeHtmlText(lim.period)})` : ''}</li>`
    )
    .join('');

  const restrictionsHtml = offer.access.restrictions
    .map((r) => `<li>${escapeHtmlText(r)}</li>`)
    .join('');

  const officialHref = escapeHtmlAttr(offer.links.official);
  const evidenceType = inferEvidenceType(offer);
  const evidenceLabel = formatEvidenceTypeLabel(evidenceType);
  const quotas = extractStructuredQuotas(offer);
  const extra = extractExtraRequirements(offer);
  const quickstart = buildOfferQuickstart(offer);
  const mcpMeta = offer.classification.category === 'mcp' ? getMcpGithubMeta(offer.identity.slug) : null;

  const verifiedDate = offer.verification.last_verified_at;
  const answerSummary = [
    `${offer.identity.name} by ${offer.identity.provider}`,
    `offers a ${offer.classification.pricing_model.replace(/_/g, ' ')} plan`,
    `with credit card requirement: ${offer.access.requirements.card_required.replace(/_/g, ' ')}.`,
    quotas.context != null ? `Context window: ${formatQuotaNumber(quotas.context)} tokens.` : '',
    quotas.rpm != null ? `Rate limit: ${formatQuotaNumber(quotas.rpm)} RPM.` : '',
    quotas.rpd != null ? `Daily cap: ${formatQuotaNumber(quotas.rpd)} RPD.` : '',
    `Evidence source: ${evidenceLabel}.`,
  ]
    .filter(Boolean)
    .join(' ');

  const factRows: Array<[string, string]> = [
    ['Credit card required', offer.access.requirements.card_required.replace(/_/g, ' ')],
    ['Account required', offer.access.requirements.account_required.replace(/_/g, ' ')],
    ['Phone verification', extra.phone_verification.replace(/_/g, ' ')],
    ['ID / KYC', extra.id_kyc.replace(/_/g, ' ')],
    ['Waitlist', extra.waitlist.replace(/_/g, ' ')],
    ['Commercial use', extra.commercial_use.replace(/_/g, ' ')],
    ['Region limits', offer.eligibility.region_limits ?? (offer.eligibility.regions.length > 0 ? offer.eligibility.regions.join(', ') : 'unknown')],
    ['Evidence type', `${evidenceLabel} (${evidenceType})`],
  ];
  if (offer.access.end_date) factRows.push(['End date', offer.access.end_date]);
  if (quotas.rpm != null) factRows.push(['RPM (requests/min)', formatQuotaNumber(quotas.rpm)]);
  if (quotas.rpd != null) factRows.push(['RPD (requests/day)', formatQuotaNumber(quotas.rpd)]);
  if (quotas.tpm != null) factRows.push(['TPM (tokens/min)', formatQuotaNumber(quotas.tpm)]);
  if (quotas.tpd != null) factRows.push(['TPD (tokens/day)', formatQuotaNumber(quotas.tpd)]);
  if (quotas.context != null) factRows.push(['Context window', `${formatQuotaNumber(quotas.context)} tokens`]);
  if (mcpMeta) {
    if (mcpMeta.stars != null) factRows.push(['GitHub stars', mcpMeta.stars.toLocaleString('en-US')]);
    if (mcpMeta.license) factRows.push(['License', mcpMeta.license]);
    if (mcpMeta.language) factRows.push(['Language', mcpMeta.language]);
    if (mcpMeta.last_commit) factRows.push(['Last commit', mcpMeta.last_commit]);
    if (mcpMeta.install_command) factRows.push(['Install command', mcpMeta.install_command]);
  }

  const offerH1 = buildOfferH1(offer.identity.name);
  const factsTableHtml = `<section><h2>${escapeHtmlText(offerH1)}: Structured Access &amp; Quota Facts</h2><table><thead><tr><th>Field</th><th>Value</th></tr></thead><tbody>${factRows
    .map(([k, v]) => `<tr><th scope="row">${escapeHtmlText(k)}</th><td>${escapeHtmlText(v)}</td></tr>`)
    .join('')}</tbody></table></section>`;

  const quickstartHtml = quickstart
    ? `<section><h2>Quickstart (${escapeHtmlText(quickstart.baseUrl)})</h2><p>Auth scheme: ${
        quickstart.authScheme === 'anonymous' ? 'Anonymous / no API key noted' : 'API key via environment variable API_KEY'
      }.</p><h3>curl</h3><pre><code>${escapeHtmlText(quickstart.curl)}</code></pre><h3>Python</h3><pre><code>${escapeHtmlText(
        quickstart.python
      )}</code></pre><h3>JavaScript</h3><pre><code>${escapeHtmlText(quickstart.javascript)}</code></pre></section>`
    : '';

  const matchingCollections = getMatchingCollectionsForOffer(offer, 4);
  const collectionLinksHtml =
    matchingCollections.length > 0
      ? `<section><h2>Collections Featuring ${escapeHtmlText(offerH1)}</h2><ul>${matchingCollections
          .map(
            (c) =>
              `<li><a href="/collections/${encodeURIComponent(c.slug)}">${escapeHtmlText(c.name)}</a></li>`
          )
          .join('')}</ul></section>`
      : '';
  const offerDecisionHubsHtml = renderRelatedDecisionHubsHtml(
    `Free Alternatives & $0 Stacks for ${offerH1}`,
    selectOfferDecisionHubLinks(offer, getHubReverseIndex(ctx.offerBySlug), 8),
    `Compare related alternative guides and zero-cost stack blueprints built around ${offer.identity.name} or the ${cat?.name ?? offer.classification.category} category.`
  );

  return [
    `<main>`,
    `<h1>${escapeHtmlText(offerH1)}</h1>`,
    `<p><strong>At a glance:</strong> ${escapeHtmlText(answerSummary)}</p>`,
    `<p>${escapeHtmlText(offer.description)}</p>`,
    factsTableHtml,
    `<section><h2>${escapeHtmlText(offerH1)}: Free Tier Summary &amp; Rules</h2><ul><li><strong>Provider:</strong> ${escapeHtmlText(offer.identity.provider)}</li><li><strong>Category:</strong> ${
      cat
        ? `<a href="/category/${encodeURIComponent(cat.slug)}">${escapeHtmlText(cat.name)}</a>`
        : escapeHtmlText(offer.classification.category)
    } (${escapeHtmlText(offer.classification.subcategory)})</li><li><strong>Status:</strong> ${escapeHtmlText(offer.verification.status)}</li></ul>${limitsHtml ? `<h3>Documented Free Limits</h3><ul>${limitsHtml}</ul>` : ''}${
      restrictionsHtml ? `<h3>Key Restrictions &amp; Notes</h3><ul>${restrictionsHtml}</ul>` : ''
    }<p>Official source (${escapeHtmlText(evidenceLabel)}): <a href="${officialHref}" rel="noopener noreferrer">${escapeHtmlText(
      offer.identity.provider
    )}</a>.</p></section>`,
    quickstartHtml,
    renderFaqSection(`Common Questions About ${offer.identity.name}`, buildOfferFaqItems(offer, cat)),
    collectionLinksHtml,
    offerDecisionHubsHtml,
    renderEvidenceSection(offer),
    related.length > 0
      ? `<section><h2>Related Free ${escapeHtmlText(cat?.name ?? 'Developer')} Alternatives to ${escapeHtmlText(offerH1)}</h2><p>Topically matched alternatives in the same category ranked by subcategory, resource type, shared tags, and verification status.</p>${renderOfferSummaryList(related)}</section>`
      : '',
    renderCatalogRing(offer, ctx),
    `</main>`,
  ].join('');
}

function renderCollectionsIndexSnapshot(ctx: SsrSnapshotContext): string {
  const totalCount = ctx.offers.length.toLocaleString('en-US');
  const cardsHtml = SEO_COLLECTIONS.map((col) => {
    const matchCount = ctx.offers.filter((o) => col.matchesOffer(o)).length;
    return `<li><h2><a href="/collections/${encodeURIComponent(col.slug)}">${escapeHtmlText(col.name)} (${matchCount.toLocaleString('en-US')} resources)</a></h2><p>${escapeHtmlText(col.heroSummary)} ${escapeHtmlText(col.editorialIntro)}</p></li>`;
  }).join('');

  return [
    `<main>`,
    `<h1>Curated Free Developer Stacks &amp; Resource Guides</h1>`,
    `<p>Explore ${SEO_COLLECTIONS.length} focused, indexable developer collections built on top of FreeStack's ${totalCount} verified free tools, AI APIs, Model Context Protocol (MCP) servers, public REST APIs, cloud tiers, databases, and student benefits. Every collection highlights transparent usage quotas, payment card rules, and direct links to official provider documentation.</p>`,
    `<section><h2>All Curated Free Collections</h2><ul>${cardsHtml}</ul></section>`,
    renderCuratedDecisionHubsSection(
      'Popular Free Alternatives & $0 Starter Stacks',
      'Pair these curated collections with task-focused replacement guides and complete zero-budget architecture blueprints.',
      ['chatgpt', 'claude-code', 'midjourney', 'photoshop', 'eu-alternatives', 'supabase'],
      [
        'rag-chatbot-stack',
        'ai-local-stack',
        'no-credit-card-beginner-stack',
        'python-fastapi-backend-stack',
        'eu-gdpr-privacy-saas-stack',
        'vibe-coding-stack',
      ],
      []
    ),
    `<section><h2>Why Use Curated Collections?</h2><p>Developers rarely search by broad category alone—they search for specific constraints like free tools without a credit card, public APIs with no API key, CORS-enabled browser APIs, official MCP servers for Claude and Cursor, or always-free databases. These curated guides surface the highest-signal tools for each requirement immediately.</p></section>`,
    `</main>`,
  ].join('');
}

const TABLE_ENHANCED_COLLECTIONS = new Set([
  'free-llm-apis',
  'no-credit-card',
  'official-mcp-servers',
  'free-databases-no-card',
  'no-api-key-apis',
  'free-image-generation-apis',
  'free-audio-speech-apis',
  'free-embedding-apis',
]);

function renderCollectionDetailSnapshot(
  col: SeoCollectionDefinition,
  ctx: SsrSnapshotContext
): string {
  const allMatching = ctx.offers.filter((o) => col.matchesOffer(o));
  const verifiedMatching = allMatching.filter((o) => o.verification.status === 'verified');
  const pendingMatchingCount = allMatching.length - verifiedMatching.length;
  const picks = col.slug === 'best-free-mcp-servers' ? selectMcpEditorialPicks(verifiedMatching) : [];
  const picksHtml = picks.length > 0
    ? `<section><h2>Recommended MCP servers by task</h2><ul>${picks.map(({ view }) => {
        const officialLink = isSafeExternalHttpsUrl(view.officialUrl)
          ? ` <a href="${escapeHtmlAttr(view.officialUrl)}" target="_blank" rel="noopener noreferrer">Official source</a>`
          : '';
        return `<li><strong>${escapeHtmlText(view.task)}:</strong> <a href="/offer/${encodeURIComponent(view.slug)}">${escapeHtmlText(view.name)}</a><p>${escapeHtmlText(view.reason)}</p><p>Setup: ${escapeHtmlText(view.setup)} Clients: ${escapeHtmlText(view.supportedClients)} Credentials: ${escapeHtmlText(view.credentials)} Cost: ${escapeHtmlText(view.upstreamCost)} Limitations: ${escapeHtmlText(view.limitations)}</p><p>Card rule: ${escapeHtmlText(view.cardRequired.replace(/_/g, ' '))}. Verified ${escapeHtmlText(view.lastVerifiedAt ?? 'date unavailable')}.${officialLink}</p></li>`;
      }).join('')}</ul><a href="#collection-results">Browse all verified servers</a></section>`
    : '';
  const listedOffers =
    ctx.pageOffers && ctx.pageOffers.length > 0 ? ctx.pageOffers : allMatching.slice(0, 24);
  const parentCat = col.parentCategory ? ctx.categoryBySlug.get(col.parentCategory) : undefined;
  const relatedCols = col.relatedSlugs
    .map((slug) => getSeoCollectionBySlug(slug))
    .filter((c): c is SeoCollectionDefinition => Boolean(c));

  const lastUpdated =
    allMatching
      .map((o) => o.verification.last_verified_at)
      .filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort()
      .pop() ?? EDITORIAL_POLICY.lastReviewed;

  const tableRowsPool = TABLE_ENHANCED_COLLECTIONS.has(col.slug)
    ? allMatching.slice(0, 100)
    : [];
  const tableHtml =
    tableRowsPool.length > 0
      ? `<section><h2>Comparison Table (${tableRowsPool.length.toLocaleString('en-US')} of ${allMatching.length.toLocaleString('en-US')} shown)</h2><table><thead><tr><th>Name</th><th>Provider</th><th>Card rule</th><th>Zero friction</th><th>Evidence</th></tr></thead><tbody>${tableRowsPool
          .map((o) => {
            const zf = assessZeroFriction(o);
            const zfLabel = zf.passesStrict
              ? 'Yes (confirmed)'
              : zf.unknownFields.length > 0
                ? `Unknown (${zf.unknownFields.join(', ')})`
                : 'No';
            return `<tr><td><a href="/offer/${encodeURIComponent(o.identity.slug)}">${escapeHtmlText(o.identity.name)}</a></td><td>${escapeHtmlText(o.identity.provider)}</td><td>${escapeHtmlText(o.access.requirements.card_required.replace(/_/g, ' '))}</td><td>${escapeHtmlText(zfLabel)}</td><td>${escapeHtmlText(formatEvidenceTypeLabel(inferEvidenceType(o)))}</td></tr>`;
          })
          .join('')}</tbody></table>${
          allMatching.length > tableRowsPool.length && parentCat
            ? `<p>Browse all matching entries via crawlable pagination in <a href="/category/${encodeURIComponent(parentCat.slug)}">${escapeHtmlText(parentCat.name)}</a>.</p>`
            : ''
        }</section>`
      : '';

  const relatedColsHtml =
    relatedCols.length > 0
      ? `<section><h2>Related Curated Free Collections</h2><ul>${relatedCols
          .map(
            (c) =>
              `<li><a href="/collections/${encodeURIComponent(c.slug)}">${escapeHtmlText(c.name)}</a> — ${escapeHtmlText(c.description)}</li>`
          )
          .join('')}</ul></section>`
      : '';
  const colAltMatches = ALTERNATIVE_HUBS.map((hub) => {
    let score = 0;
    for (const slug of hub.offerSlugs) {
      const o = ctx.offerBySlug.get(slug);
      if (!o) continue;
      if (col.matchesOffer(o)) score += 2;
      if (col.parentCategory && o.classification.category === col.parentCategory) score += 1;
    }
    return { hub, score };
  })
    .filter((x) => x.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (hashSlug(`${col.slug}:${a.hub.slug}`) % 997) -
          (hashSlug(`${col.slug}:${b.hub.slug}`) % 997)
    )
    .slice(0, 6)
    .map((x) => altHubLink(x.hub));
  const colStackMatches = STACK_BLUEPRINTS.map((stack) => {
    let score = 0;
    for (const layer of stack.layers) {
      const o = ctx.offerBySlug.get(layer.slug);
      if (!o) continue;
      if (col.matchesOffer(o)) score += 2;
      if (col.parentCategory && o.classification.category === col.parentCategory) score += 1;
    }
    return { stack, score };
  })
    .filter((x) => x.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (hashSlug(`${col.slug}:${a.stack.slug}`) % 997) -
          (hashSlug(`${col.slug}:${b.stack.slug}`) % 997)
    )
    .slice(0, 6)
    .map((x) => stackHubLink(x.stack));
  const colDecisionHubsHtml = renderRelatedDecisionHubsHtml(
    `Free Alternatives & $0 Starter Stacks for ${col.name}`,
    [...colAltMatches, ...colStackMatches],
    `Put tools from ${col.name} into practice using matching replacement guides and complete starter stacks.`
  );

  const collectionLead = buildCollectionLead(col, verifiedMatching);
  const matchingCountLine =
    pendingMatchingCount > 0
      ? `Currently indexing ${verifiedMatching.length.toLocaleString('en-US')} verified (${allMatching.length.toLocaleString('en-US')} total matches, including ${pendingMatchingCount.toLocaleString('en-US')} awaiting review).`
      : `Currently indexing ${verifiedMatching.length.toLocaleString('en-US')} verified free resources on FreeStack.`;
  return [
    `<main>`,
    `<h1>${escapeHtmlText(col.heroHeading)}</h1>`,
    `<p>${escapeHtmlText(col.heroSummary)} ${matchingCountLine} <strong>Last updated:</strong> <time datetime="${escapeHtmlAttr(lastUpdated)}">${escapeHtmlText(lastUpdated)}</time>.</p>`,
    `<p><strong>${escapeHtmlText(collectionLead.plain)}</strong></p>`,
    tableHtml,
    `<section><h2>${escapeHtmlText(col.name)}: Why This Stack Matters</h2>${renderShortParagraphs(col.editorialIntro)}${
      parentCat
        ? `<p>Browse the complete parent directory in <a href="/category/${encodeURIComponent(parentCat.slug)}">${escapeHtmlText(parentCat.name)}</a> or view <a href="/collections">all curated FreeStack collections</a>.</p>`
        : `<p>View <a href="/collections">all curated FreeStack collections</a> or <a href="/explore">explore the full catalog</a>.</p>`
    }</section>`,
    picksHtml,
    `<section id="collection-results" tabindex="-1"><h2>Top Matching Free Resources (${allMatching.length.toLocaleString('en-US')} total, ${verifiedMatching.length.toLocaleString('en-US')} verified)</h2>${renderOfferSummaryList(listedOffers)}</section>`,
    renderFaqSection(`Frequently Asked Questions — ${col.name}`, col.faqs),
    relatedColsHtml,
    colDecisionHubsHtml,
    `</main>`,
  ].join('');
}

function renderStaticRouteSnapshot(normalizedPath: string, ctx: SsrSnapshotContext): string {
  const { categories, offers } = ctx;
  const totalCount = offers.length.toLocaleString('en-US');

  if (normalizedPath === '/explore') {
    const sample = offers.slice(0, 24);
    return `<main><h1>Explore Free Developer Resources</h1><p>Filter and compare ${totalCount} verified free AI models, MCP servers, public APIs, cloud hosting tiers, serverless databases, developer tools, security utilities, courses, and student packs. Narrow results by payment card rule, pricing model, verification status, or category without creating an account.</p><section><h2>Featured Catalog Listings</h2>${renderOfferSummaryList(sample)}</section></main>`;
  }

  if (normalizedPath === '/categories') {
    const list = categories
      .map((cat) => {
        const count = ctx.categoryCounts?.[cat.slug] ?? 0;
        const subNames = cat.subcategories
          .slice(0, 8)
          .map((s) => escapeHtmlText(s.name))
          .join(', ');
        return `<li><h2><a href="/category/${encodeURIComponent(cat.slug)}">${escapeHtmlText(cat.name)} (${count.toLocaleString('en-US')} resources)</a></h2><p>${escapeHtmlText(cat.description)}${subNames ? ` Covered subcategories include ${subNames}.` : ''}</p></li>`;
      })
      .join('');
    return `<main><h1>All ${categories.length} Free Resource Categories</h1><p>Browse the complete FreeStack taxonomy spanning ${totalCount} verified free developer tools, public REST and GraphQL APIs, AI inference models, Model Context Protocol (MCP) servers, cloud hosting credits, serverless databases, frontend design tools, open computer science learning materials, and student developer benefits. Every category organizes tools by exact pricing model, payment card requirements, and official source documentation so engineers and students can compare free tiers transparently.</p><section><h2>Complete Directory Taxonomy</h2><ul>${list}</ul></section><section><h2>How FreeStack Categorizes Free Tiers</h2><p>Each listing is audited against primary provider pricing pages and assigned to its primary stack category and specialized subcategory. Use any category hub above to filter instantly by no-credit-card options, permanently free quotas, open-source licenses, or academic eligibility.</p></section>${renderCuratedDecisionHubsSection(
      'Featured Free Alternatives, Stacks & Collections Across Categories',
      'Skip manual filtering with high-signal guides spanning AI models, MCP servers, design suites, cloud tiers, and self-hosted infrastructure.',
      ['claude-code', 'chatgpt', 'photoshop', 'midjourney', 'eu-alternatives', 'aws-free-tier'],
      [
        'rag-chatbot-stack',
        'ai-local-stack',
        'frontend-ui-stack',
        'database-stack',
        'paas-hosting-stack',
        'cms-content-stack',
      ],
      [
        'free-image-generation-apis',
        'free-audio-speech-apis',
        'free-embedding-apis',
        'typescript-mcp-servers',
        'python-mcp-servers',
        'local-mcp-servers',
      ]
    )}</main>`;
  }

  if (normalizedPath === '/learning') {
    const allLearningOffers = offers.filter((o) => o.classification.category === 'learning');
    const featuredLearning = allLearningOffers.slice(0, 12);
    return [
      `<main>`,
      `<h1>Free Learning &amp; Study Materials</h1>`,
      `<p>Browse ${allLearningOffers.length} free coding courses, books, tutorials, and roadmaps. Every option has zero paywalls.</p>`,
      `<p>Each listing shows the provider, format, and official link. Filter by topic or skill level to start learning fast.</p>`,
      `<section><h2>How to Pick a Free Track</h2><ul><li><strong>Start with fundamentals:</strong> Pick one core CS or web course and finish the exercises before switching.</li><li><strong>Practice daily:</strong> Pair lessons with free coding sandboxes and open-source project challenges.</li><li><strong>Build proof of work:</strong> Deploy your projects using <a href="/stacks">$0 developer starter stacks</a> and <a href="/collections/no-credit-card">no-card tools</a>.</li></ul></section>`,
      `<section><h2>Top Free Courses, Books &amp; Roadmaps</h2>${renderOfferSummaryList(featuredLearning)}</section>`,
      `<section><h2>Complete Learning Directory (${allLearningOffers.length} Resources)</h2><p>Explore every verified free learning resource in our catalog below, or browse the <a href="/category/learning">full Learning category</a>.</p>${renderCompactOfferIndex(allLearningOffers)}</section>`,
      renderCuratedDecisionHubsSection(
        'Starter Stacks & Alternatives for Learners',
        'Turn free courses into deployed portfolio projects using zero-card tools, open-source alternatives, and beginner blueprints.',
        ['chatgpt', 'claude-code', 'replit', 'notion', 'ms-office'],
        [
          'no-credit-card-beginner-stack',
          'portfolio-website-stack',
          'mern-stack',
          'python-fastapi-backend-stack',
          'data-science-ml-stack',
        ],
        ['no-credit-card', 'no-api-key-apis', 'cors-enabled-apis', 'free-llm-apis', 'student-no-edu']
      ),
      `</main>`,
    ].join('');
  }

  if (normalizedPath === '/students') {
    const allStudentOffers = offers.filter((o) => o.classification.category === 'student-benefits');
    const featuredStudent = allStudentOffers.slice(0, 12);
    return [
      `<main>`,
      `<h1>Student Benefits &amp; Developer Packs</h1>`,
      `<p>Claim ${allStudentOffers.length} verified free cloud credits, IDEs, domains, design suites, and AI coding tools for students.</p>`,
      `<p><strong>${escapeHtmlText(buildStudentsLead(allStudentOffers).plain)}</strong></p>`,
      `<p>Every offer marks whether you need a Student ID, a .edu email, or no school email at all.</p>`,
      `<section><h2>How Student Eligibility Works</h2><ul><li><strong>No .edu email?</strong> Start with our <a href="/collections/student-no-edu">Student Tools Without .edu Email</a> guide for open programs anyone can claim.</li><li><strong>Have a school email?</strong> Unlock full pro IDEs, cloud credits, and AI assistants by verifying once with your campus email or ID.</li><li><strong>Watch renewal dates:</strong> Most academic licenses renew yearly while enrolled. Check the official rules linked on each page before building production apps.</li></ul><p>Pair student perks with <a href="/stacks">$0 starter stacks</a>, <a href="/alternatives">free alternatives</a>, and <a href="/compare">side-by-side comparisons</a>.</p></section>`,
      `<section><h2>Popular Student Developer Perks</h2>${renderOfferSummaryList(featuredStudent)}</section>`,
      `<section><h2>Complete Student Benefits Index (${allStudentOffers.length} Offers)</h2><p>Every student perk below links directly to verified quotas, card rules, and official signup steps. Browse the <a href="/category/student-benefits">full Student Benefits category</a> to filter.</p>${renderCompactOfferIndex(allStudentOffers)}</section>`,
      renderCuratedDecisionHubsSection(
        'Popular Student Stacks, Alternatives & Collections',
        'Combine academic credits with no-card free alternatives and hackathon-ready blueprints that keep working after graduation.',
        ['github-copilot', 'chatgpt', 'canva', 'photoshop', 'ms-office', 'notion', 'jira'],
        [
          'no-credit-card-beginner-stack',
          'portfolio-website-stack',
          'data-science-ml-stack',
          'mern-stack',
          'python-fastapi-backend-stack',
        ],
        ['student-no-edu', 'no-credit-card', 'free-llm-apis', 'free-databases-no-card', 'no-api-key-apis']
      ),
      `</main>`,
    ].join('');
  }

  if (normalizedPath === '/changelog') {
    const historyMeta = getOfferHistoryMeta();
    const diffEntries = getAllOfferHistoryEntries(40);
    const diffHtml =
      diffEntries.length > 0
        ? `<section><h2>Tracked Offer Changes (${historyMeta.source} · ${historyMeta.totalEntries} entries)</h2><ul>${diffEntries
            .map((h) => {
              const summary =
                h.changes.length > 0
                  ? h.changes
                      .map(
                        (c) =>
                          `${escapeHtmlText(c.field)}: ${escapeHtmlText(String(c.previousValue ?? 'unknown'))} → ${escapeHtmlText(String(c.nextValue ?? 'unknown'))}`
                      )
                      .join('; ')
                  : escapeHtmlText(h.changeType);
              return `<li><time datetime="${escapeHtmlAttr(h.date)}">${escapeHtmlText(h.date)}</time> — <a href="/offer/${encodeURIComponent(h.slug)}">${escapeHtmlText(h.name)}</a>: ${summary}${
                h.officialSourceUrl
                  ? ` (<a href="${escapeHtmlAttr(h.officialSourceUrl)}" rel="noopener noreferrer">official source</a>)`
                  : ''
              }</li>`;
            })
            .join('')}</ul></section>`
        : `<section><h2>Tracked Offer Diffs</h2><p>Per-field git history is not bundled in this build yet. Showing verified link-check dates below until <code>data/offer-history.json</code> is generated from the repository clone.</p></section>`;

    const changelog = buildChangelogGroups(offers, { perGroupLimit: 10, maxGroups: 6 });
    const groupHtml = changelog.groups
      .map(
        (group) =>
          `<h2><time datetime="${escapeHtmlAttr(group.date)}">${escapeHtmlText(group.date)}</time></h2><ul>${group.offers
            .map(
              (o) =>
                `<li><a href="/offer/${encodeURIComponent(o.identity.slug)}">${escapeHtmlText(o.identity.name)}</a> — ${escapeHtmlText(o.identity.provider)} (${escapeHtmlText(o.classification.category)})</li>`
            )
            .join('')}</ul>`
      )
      .join('');
    const collapsedHtml = changelog.collapsed
      ? `<p>${changelog.collapsed.count.toLocaleString('en-US')} listings were last verified on ${escapeHtmlText(changelog.collapsed.date)} in a single catalog-wide re-check and are collapsed into one summary rather than listed individually.</p>`
      : '';
    return `<main><h1>FreeStack Changelog</h1><p>Tracked offer changes and recently verified listings in the FreeStack catalog. Free tiers change often, so we link every claim to its official source.</p><p><a href="/changelog.xml">Subscribe to the changelog RSS feed</a></p>${diffHtml}${collapsedHtml}${groupHtml}</main>`;
  }

  if (normalizedPath === '/about') {
    return `<main><h1>About FreeStack &amp; Verification Policy</h1><p>FreeStack is a public, open-source, login-free directory built on one straightforward principle: make free digital resources easier to discover, compare, and trust. Across ${totalCount} verified records spanning ${categories.length} developer stack categories, FreeStack documents exact free-tier quotas, payment card requirements, student eligibility, regional constraints, and expiry terms backed directly by official provider pricing pages and developer documentation.</p><section><h2>Core Verification Principles</h2><p>No fake permanent freebies: temporary trials and promotional cloud credits are never disguised as permanently free tiers. Unknown stays unknown: whenever official provider documentation leaves a credit card requirement or usage cap ambiguous, FreeStack records unknown explicitly instead of guessing. Primary sources only: every record links directly to HTTPS provider documentation and records its last verification date so teams can audit current terms before adopting a service.</p></section><section><h2>Verification Status Definitions</h2><ul><li><strong>Verified:</strong> Checked directly against the official provider pricing page or documentation with clear quota, pricing model, and payment card metadata.</li><li><strong>Partially Verified:</strong> Core free access is confirmed from official sources, while one or more secondary quota or eligibility details remain under review.</li><li><strong>Unverified:</strong> Cataloged from trusted public developer indexes awaiting a manual primary-source check of limits and card rules.</li><li><strong>Changed or Expired:</strong> Flagged when a provider reduces, retires, or alters its free tier so developers are not surprised during onboarding.</li></ul></section><section><h2>How We Verify a Listing</h2><ol>${EDITORIAL_POLICY.methodology
      .map((step) => `<li>${escapeHtmlText(step)}</li>`)
      .join('')}</ol></section><section><h2>Editorial Ownership &amp; Corrections</h2><p>${escapeHtmlText(
      EDITORIAL_POLICY.maintainer
    )}. Last reviewed: ${EDITORIAL_POLICY.lastReviewed}. If a quota, card rule, or source is wrong or out of date, open a correction report at <a href="${escapeHtmlAttr(
      EDITORIAL_POLICY.contactUrl
    )}" rel="noopener noreferrer">the FreeStack issue tracker</a>; for takedowns, trademark removals, or private complaints, email <a href="mailto:${escapeHtmlAttr(
      EDITORIAL_POLICY.legalEmail
    )}">${escapeHtmlText(EDITORIAL_POLICY.legalEmail)}</a>.</p><p><strong>Responsible editor:</strong> <a href="${escapeHtmlAttr(
      EDITORIAL_POLICY.namedEditor.profileUrl
    )}" rel="noopener noreferrer">${escapeHtmlText(
      EDITORIAL_POLICY.namedEditor.name
    )}</a> — ${escapeHtmlText(EDITORIAL_POLICY.namedEditor.role)}, with the <a href="${escapeHtmlAttr(
      EDITORIAL_POLICY.editor.profileUrl
    )}" rel="noopener noreferrer">${escapeHtmlText(
      EDITORIAL_POLICY.editor.name
    )}</a>. ${escapeHtmlText(
      EDITORIAL_POLICY.editor.reviewCadence
    )}</p></section><section><h2>Open-Source &amp; Account-Free Architecture</h2><p>FreeStack requires zero account registration, stores bookmarks privately in your browser, and ships with full local-first privacy controls. Explore our full catalog of free AI models, MCP servers, APIs, cloud hosting tiers, databases, learning courses, and student packs using the navigation links above.</p></section>${renderCuratedDecisionHubsSection(
      'Popular Verified Decision Hubs',
      'Start with high-demand replacement guides, $0 starter stacks, and no-card collections verified under the policy above.',
      ['eu-alternatives', 'chatgpt', 'aws-free-tier', 'supabase'],
      [
        'no-credit-card-beginner-stack',
        'eu-gdpr-privacy-saas-stack',
        'rag-chatbot-stack',
        'self-hosted-paas-stack',
      ],
      ['free-llm-apis', 'best-free-mcp-servers', 'free-databases-no-card', 'always-free-cloud']
    )}</main>`;
  }

  if (normalizedPath === '/contact') {
    return `<main><h1>Contact FreeStack</h1><p>FreeStack (thefreestack.com) is an independent, open-source directory maintained by ${escapeHtmlText(
      EDITORIAL_POLICY.editor.name
    )} and contributors. There is no contact form and no account — email the right address below, or open a public issue on GitHub. For listing corrections, include the offer name and the official documentation URL that contradicts what we publish.</p><section><h2>Email Us</h2><ul><li><strong>Support &amp; corrections:</strong> <a href="mailto:${escapeHtmlAttr(
      EDITORIAL_POLICY.supportEmail
    )}">${escapeHtmlText(EDITORIAL_POLICY.supportEmail)}</a> — wrong quota, dead link, or a listing that needs updating.</li><li><strong>Legal &amp; takedowns:</strong> <a href="mailto:${escapeHtmlAttr(
      EDITORIAL_POLICY.legalEmail
    )}">${escapeHtmlText(EDITORIAL_POLICY.legalEmail)}</a> — trademark, logo, DMCA, or listing-removal requests.</li><li><strong>Security disclosures:</strong> <a href="mailto:${escapeHtmlAttr(
      EDITORIAL_POLICY.securityEmail
    )}">${escapeHtmlText(EDITORIAL_POLICY.securityEmail)}</a> — vulnerabilities in thefreestack.com itself.</li></ul></section><section><h2>Public Issue Tracker</h2><p>Listing submissions, corrections, and broken-link reports are tracked in the open on GitHub: <a href="${escapeHtmlAttr(
      EDITORIAL_POLICY.issuesUrl
    )}" rel="noopener noreferrer">FreeStack GitHub Issues</a>. See also the <a href="/submit">submission guide</a>, our <a href="/methodology">verification methodology</a>, and the <a href="/privacy-requests">Privacy Requests page</a>.</p></section><section><h2>What to Include in a Correction Report</h2><p>A useful correction report names the listing exactly as it appears on FreeStack, links the provider's official pricing or documentation page that shows the current terms, and says which field is wrong: the free limit, the credit-card rule, the eligibility note, or a dead link. Reports with an official source can be checked and fixed quickly. Reports without one are treated as unverified tips and queued for a maintainer check. For a tool that is not listed yet, use the <a href="/submit">submission guide</a> instead — new listings need an ongoing free tier, an open-source release, or a verified student benefit backed by official documentation.</p></section></main>`;
  }

  if (normalizedPath === '/methodology') {
    return `<main><h1>How FreeStack Verifies Free Tools</h1><p>FreeStack (thefreestack.com) is an independent, open-source directory — not freestack.co.uk or freestack.tools. Every listing is checked against the provider's own documentation before it is published as verified. Last reviewed <time datetime="${escapeHtmlAttr(
      EDITORIAL_POLICY.lastReviewed
    )}">${escapeHtmlText(EDITORIAL_POLICY.lastReviewed)}</time>.</p><section><h2>How a Listing Becomes Verified</h2><ol>${EDITORIAL_POLICY.methodology
      .map((step) => `<li>${escapeHtmlText(step)}</li>`)
      .join('')}</ol><p>${escapeHtmlText(EDITORIAL_POLICY.editor.reviewCadence)}</p></section><section><h2>What Counts as Free</h2><p>Permanent free tiers, completely free services, open-source software, and verified student benefits. Time-limited trials are never presented as permanent free tiers. If official docs are silent on a limit or card rule, the listing says unknown instead of guessing.</p></section><section><h2>Listings That Are Not Verified Yet</h2><p>Entries that have not passed human verification are flagged needs_review, excluded from search indexes and the sitemap, and promoted only after a checker confirms the free claim on the provider's own pages.</p></section><section><h2>How Generosity Labels Work</h2><p>Collection and stack pages label each verified free tier deterministically from structured fields only. Generous means an ongoing free tier that needs no credit card, publishes a concrete quota, and carries no paid, trial, or fixed-expiry restriction note. Moderate means a permanently free ongoing tier (a card may be required or unstated). Limited means documented free access constrained by a card rule, expiry, or missing quota. Everything else stays unknown rather than being guessed, and trial or fixed-period offers are always called out as such.</p></section><section><h2>Report an Error</h2><p>Email <a href="mailto:${escapeHtmlAttr(
      EDITORIAL_POLICY.supportEmail
    )}">${escapeHtmlText(
      EDITORIAL_POLICY.supportEmail
    )}</a> with the listing name and the official URL that shows the current terms, or open an issue in the <a href="${escapeHtmlAttr(
      EDITORIAL_POLICY.issuesUrl
    )}" rel="noopener noreferrer">public issue tracker</a>. Responsible maintainer: <a href="${escapeHtmlAttr(
      EDITORIAL_POLICY.namedEditor.profileUrl
    )}" rel="noopener noreferrer">${escapeHtmlText(
      EDITORIAL_POLICY.namedEditor.name
    )}</a> — ${escapeHtmlText(
      EDITORIAL_POLICY.namedEditor.role
    )} (${escapeHtmlText(
      EDITORIAL_POLICY.editor.name
    )}). See also <a href="/about">About &amp; Verification Policy</a> and <a href="/contact">Contact</a>.</p></section>${renderCuratedDecisionHubsSection(
      'Decision Guides Verified With This Methodology',
      'See our verification rules applied across high-demand free alternatives, starter stacks, and MCP/AI collections.',
      ['claude-code', 'codex', 'gemini-cli', 'docker-desktop'],
      [
        'oss-maintainer-stack',
        'ci-cd-stack',
        'secrets-security-stack',
        'monitoring-observability-stack',
      ],
      ['official-mcp-servers', 'free-llm-apis', 'free-embedding-apis', 'no-credit-card']
    )}</main>`;
  }

  if (normalizedPath === '/privacy' || normalizedPath === '/privacy-requests') {
    const heading = normalizedPath === '/privacy' ? 'Privacy Policy' : 'Privacy Requests &amp; Local Data Controls';
    return `<main><h1>${heading}</h1><p>FreeStack is operated independently from India. You can browse without an account. Cloudflare handles requests to the site and provides analytics. Static HTML responses set no <code>Set-Cookie</code> headers and load no ad scripts. Third-party websites and services apply their own policies.</p><section><h2>Browser storage</h2><p>Saved bookmarks and preferences are stored in your browser. Open <a href="/privacy-requests">Privacy Requests</a> to inspect supported keys, download a PDF summary or clear FreeStack data in this browser. Contact the maintainer separately about information you shared by email or GitHub.</p></section><section><h2>Requests and external services</h2><p>When you open the catalog or an offer, Cloudflare receives the request needed to serve that page. Search terms may appear in URLs. Avoid putting private information in a search or a public link. When you open an offer&rsquo;s provider link, the provider handles that visit under its own policy. A public GitHub correction can be read by other people. Use email for private requests and share only what the maintainer needs to answer.</p><p>Read the <a href="/terms">Terms of Service</a> or visit the <a href="/contact">contact page</a>.</p></section><section><h2>Private requests</h2><p>Email <a href="mailto:${escapeHtmlAttr(EDITORIAL_POLICY.legalEmail)}">${escapeHtmlText(EDITORIAL_POLICY.legalEmail)}</a> for privacy requests and grievances. India&rsquo;s data protection law is being implemented in phases (key rights, duties, and Data Protection Board provisions scheduled for 13 May 2027). Read the <a href="https://www.pib.gov.in/PressReleasePage.aspx?PRID=2336151&amp;lang=1&amp;reg=3">government&rsquo;s implementation schedule</a>.</p></section></main>`;
  }

  if (normalizedPath === '/terms') {
    return `<main><h1>Terms of Service &amp; Disclaimers</h1><p>FreeStack is an independent, community-oriented informational directory released under the GNU Affero General Public License v3.0 (AGPL-3.0). By browsing, searching, or using FreeStack, you acknowledge that all listed free tiers, API quotas, AI model limits, cloud credits, student developer packs, and open learning platforms are provided by independent third-party organizations that are not affiliated with, sponsored by, or endorsed by FreeStack.</p><section><h2>Accuracy of Free Tiers &amp; Pricing Changes</h2><p>Technology providers frequently update usage quotas, rate limits, regional eligibility, credit card verification rules, and free-tier availability without advance notice. Although FreeStack verifies offers against official documentation and records verification timestamps and evidence links, you should always review the provider's official pricing page and terms of service before signing up, deploying production workloads, or entering billing credentials.</p></section><section><h2>Intellectual Property, Takedown Notices &amp; Third-Party Trademarks</h2><p>All product names, company logos, and trademarks displayed in the directory remain the property of their respective owners and are used strictly for factual identification and comparison. Brand owners, copyright holders, or legal counsel may send trademark logo removal requests (48-hour target), DMCA notices, or lawful takedown complaints to <a href="mailto:${escapeHtmlAttr(
      EDITORIAL_POLICY.legalEmail
    )}">${escapeHtmlText(EDITORIAL_POLICY.legalEmail)}</a>. FreeStack is provided on an as-is and as-available basis without warranties of uninterrupted availability, merchantability, or commercial fitness for a particular purpose. Under no circumstances is FreeStack liable for third-party billing charges, quota changes, or service interruptions. Review our <a href="/about">Verification Policy</a>, <a href="/privacy">Privacy Policy</a>, and <a href="/privacy-requests">Privacy Requests</a> pages for additional governance details.</p></section></main>`;
  }

  if (normalizedPath === '/search') {
    return `<main><h1>Search FreeStack Resources</h1><p>Search across ${totalCount} verified free AI models, MCP servers, public APIs, cloud tiers, databases, developer tools, learning resources, and student benefits.</p></main>`;
  }

  if (normalizedPath === '/saved') {
    return `<main><h1>Saved Developer Stack</h1><p>Review and organize your locally saved free developer tools, APIs, cloud credits, and learning guides stored privately in your browser.</p></main>`;
  }

  if (normalizedPath === '/design-system') {
    return `<main><h1>FreeStack Design System</h1><p>Explore the color tokens, typography scale, accessible focus styles, and tactile card primitives powering the FreeStack directory across ${totalCount} verified free developer resources and ${categories.length} structured stack categories. The FreeStack interface emphasizes crisp WCAG AA contrast ratios, keyboard-first navigation, legible monospace quota labels, and fast zero-layout-shift rendering on both desktop and mobile viewports.</p><section><h2>Core Design &amp; Accessibility Principles</h2><p>Every component follows accessible contrast guidelines, predictable focus outlines, clean semantic heading hierarchy, and concise information density so developers can compare free usage limits and payment card rules at a glance without visual clutter or marketing distractions. Surface tokens pair warm off-white daylight cards with deep charcoal ink and category-coded pastel accents for AI models, MCP servers, APIs, cloud hosting, learning courses, and student packs.</p></section></main>`;
  }

  if (normalizedPath === '/badge') {
    const badgesHtml = BADGE_OPTIONS.map(
      (b) =>
        `<li><h2>${escapeHtmlText(b.label)}</h2><p>${escapeHtmlText(b.description)} Embed path: <code>${escapeHtmlText(b.svgPath)}</code> (${b.width}x${b.height} SVG).</p></li>`
    ).join('');
    return [
      `<main>`,
      `<h1>Embeddable FreeStack Badges for GitHub READMEs &amp; Docs</h1>`,
      `<p>If your open-source project, MCP server, public API, or developer tool is listed in FreeStack, add a clean SVG badge to your GitHub README, documentation site, or landing page linking directly to your verified listing. Every badge is hosted statically over HTTPS with permissive CORS headers, zero cookies, zero tracking scripts, and instant CDN caching.</p>`,
      `<section><h2>Available FreeStack SVG Badges</h2><ul>${badgesHtml}<li><h2>Dynamic Per-Offer Status Badge</h2><p>Live SVG reflecting verification status, card rule, and last-verified month at <code>/badge/&lt;slug&gt;.svg</code> (zero tracking, CDN cached).</p></li></ul></section>`,
      `<section><h2>How to Embed Your Badge</h2><p>Copy either the Markdown or HTML snippet from this page, replace the example slug with your FreeStack listing slug under <code>/offer/&lt;slug&gt;</code>, and commit it to your repository README. Badges never track readers, never inject JavaScript, and clearly communicate to developers whether a tool offers a verified free tier or requires no credit card. Not listed yet? Visit <a href="/submit">Submit a Free Tool or MCP Server</a> or <a href="/for-providers">For Providers</a>.</p></section>`,
      `<section><h2>Explore Verified FreeStack Hubs</h2><p>Browse <a href="/alternatives">free alternatives to paid developer tools</a>, <a href="/compare">head-to-head free tier comparisons</a>, <a href="/stacks">$0 developer starter stacks</a>, and our <a href="/reports/free-tier-state">live developer free tiers report</a>. Review our <a href="/methodology">verification methodology</a> and <a href="/about">About FreeStack</a> page.</p></section>`,
      renderCuratedDecisionHubsSection(
        'Featured Free Alternatives, Stacks & Collections',
        'Explore the curated hubs where listed projects earn visibility alongside official source links.',
        ['eu-alternatives', 'midjourney', 'photoshop', 'lovable'],
        ['oss-maintainer-stack', 'portfolio-website-stack', 'vibe-coding-stack', 'ai-automation-stack'],
        [
          'free-image-generation-apis',
          'free-audio-speech-apis',
          'best-free-mcp-servers',
          'typescript-mcp-servers',
        ]
      ),
      `</main>`,
    ].join('');
  }

  if (normalizedPath === '/for-providers') {
    const verifiedTotal = offers.filter((o) => o.verification.status === 'verified').length.toLocaleString('en-US');
    return [
      `<main>`,
      `<h1>For Providers &amp; Maintainers</h1>`,
      `<p>FreeStack is free, open-source, login-free, and accepts zero paid placements or affiliate rankings. If you maintain a listed tool, AI API, cloud tier, database, or MCP server, here is how listings are verified (${verifiedTotal} of ${totalCount} verified) and how to submit official updates.</p>`,
      `<section><h2>Submit Official Updates via GitHub (Zero Login on FreeStack)</h2><p>Use our <a href="https://github.com/aniketkolse/FreeStack/issues/new?template=provider_claim_update.yml" rel="noopener noreferrer">Provider Claim or Official Update template</a> citing an official HTTPS pricing or documentation URL. Unknown payment card, phone, KYC, and waitlist rules remain labeled unknown until documented.</p></section>`,
      `<section><h2>Embed Your Live Status Badge</h2><p>Link your README to your verified FreeStack listing using <code>https://thefreestack.com/badge/&lt;slug&gt;.svg</code>. Browse static and dynamic options on <a href="/badge">Embed Badge</a>, check <a href="/status">Verification Status</a>, or review our <a href="/methodology">verification methodology</a>.</p></section>`,
      `<section><h2>What Happens After You Submit an Update</h2><p>A maintainer re-checks the official HTTPS URL you cite against the current listing. If the provider's terms changed, the listing's limits, card rule and checked date are updated and the change appears in the <a href="/changelog">Verification Changelog</a>. If the official docs still say the same thing, the listing stays as it is and the issue is closed with a note. Rankings never change in exchange for payment: FreeStack charges no listing fees and sells no sponsored placements, so the fastest way to improve your listing is to publish clear, official free-tier documentation.</p></section>`,
      `<section><h2>Trademark &amp; Logo Requests</h2><p>Third-party logos are excluded from our AGPL-3.0 license and used only for nominative identification. Brand owners may request updates or removal via GitHub or <a href="mailto:${EDITORIAL_POLICY.legalEmail}">${escapeHtmlText(EDITORIAL_POLICY.legalEmail)}</a>.</p></section>`,
      `</main>`,
    ].join('');
  }

  if (normalizedPath === '/status') {
    const verifiedCount = offers.filter((o) => o.verification.status === 'verified').length;
    const needsReviewCount = Math.max(0, offers.length - verifiedCount);
    return [
      `<main>`,
      `<h1>Free-Tier Verification Status</h1>`,
      `<p>Automated probes not enabled yet — showing latest catalog verification summary. FreeStack does not fabricate uptime percentages or synthetic latency numbers.</p>`,
      `<section><h2>Catalog Verification Summary</h2><ul><li><strong>Verified listings:</strong> ${verifiedCount.toLocaleString('en-US')} of ${totalCount}</li><li><strong>Flagged needs_review:</strong> ${needsReviewCount.toLocaleString('en-US')} (excluded from sitemap and search index)</li><li><strong>Last catalog audit:</strong> ${escapeHtmlText(EDITORIAL_POLICY.lastReviewed)}</li></ul></section>`,
      `<section><h2>What Verified and Needs-Review Mean</h2><p><strong>Verified</strong> means a maintainer checked the free tier, its limits and its payment-card rule against the provider's own official HTTPS documentation, and recorded the checked date on the listing. <strong>Needs-review</strong> means the entry is cataloged but has not passed that check yet, so it stays out of the sitemap and search index until someone verifies it. When official documentation is silent about a card rule or a quota, the listing says <strong>unknown</strong> instead of guessing. You can confirm any listing yourself: open its detail page and follow the official sources linked there, or check the <a href="/changelog">Verification Changelog</a> to see what changed and when.</p></section>`,
      `<section><h2>Optional Endpoint Probes</h2><p>Live probes are disabled by default (<code>ENABLE_LIVE_PROBES=false</code>) and only run manually via GitHub Actions against explicitly allowlisted public endpoints. Providers requiring API keys or unclear polling terms (OpenRouter, Groq, Google Gemini API, Cloudflare Workers AI) are skipped until explicitly enabled by the maintainer.</p></section>`,
      `<section><h2>Related Transparency Pages</h2><p>Inspect the <a href="/reports/free-tier-state">Live Free Tier Report</a>, <a href="/changelog">Verification Changelog</a>, and <a href="/for-providers">For Providers</a>.</p></section>`,
      `</main>`,
    ].join('');
  }

  if (normalizedPath === '/submit') {
    return [
      `<main>`,
      `<h1>Submit a Free Developer Tool, API, or MCP Server</h1>`,
      `<p>FreeStack is an open, independent, login-free catalog of ${totalCount} free developer resources. Submissions are completely free—there are no paid placements, no sponsored rankings, and no listing fees. Every suggested tool, AI inference API, public REST API, cloud tier, open-source project, or Model Context Protocol (MCP) server is reviewed against official HTTPS documentation before publishing.</p>`,
      `<section><h2>Two Ways to Submit</h2><ol><li><strong>Open a GitHub Issue:</strong> Share the tool name, category, official HTTPS documentation or pricing URL, real free-tier limits, and payment card requirement via our <a href="${escapeHtmlAttr(EDITORIAL_POLICY.issuesUrl)}" rel="noopener noreferrer">public GitHub issue tracker</a>.</li><li><strong>Open a Pull Request:</strong> Contributors can add a validated JSON file under <code>data/offers/</code> in the <a href="https://github.com/aniketkolse/FreeStack" rel="noopener noreferrer">FreeStack GitHub repository</a> and run <code>npm run validate:data</code> before opening a PR.</li></ol></section>`,
      `<section><h2>Verification &amp; Editorial Standards</h2><p>To keep FreeStack trustworthy for engineers and AI agents alike, listings must represent an ongoing free plan, open-source license, public API, MCP server, or verified student benefit—expiring trial-only promotions are excluded. Payment card requirements must be backed by official pricing pages; whenever documentation is unclear, we label the requirement explicitly as unknown rather than guessing.</p></section>`,
      `<section><h2>Already Listed on FreeStack?</h2><p>Grab a lightweight SVG badge on the <a href="/badge">FreeStack Badge page</a> to link your README directly to your verified listing. You can also explore <a href="/alternatives">free alternatives</a>, <a href="/compare">side-by-side comparisons</a>, <a href="/stacks">$0 starter stacks</a>, <a href="/collections">curated collections</a>, our <a href="/methodology">verification methodology</a>, and the <a href="/reports/free-tier-state">Live Free Tier Report</a>.</p></section>`,
      renderCuratedDecisionHubsSection(
        'Popular Hubs Accepting Verified Listings',
        'New verified submissions automatically qualify for relevant replacement guides, starter stacks, and MCP/API collections.',
        ['claude-code', 'chatgpt', 'ngrok', 'github-copilot', 'postman', 'google-maps-api', 'elevenlabs'],
        [
          'api-development-testing-stack',
          'python-fastapi-backend-stack',
          'mobile-app-stack',
          'freelancer-agency-stack',
        ],
        ['best-free-mcp-servers', 'python-mcp-servers', 'local-mcp-servers', 'cloud-mcp-servers', 'cors-enabled-apis']
      ),
      `</main>`,
    ].join('');
  }

  if (normalizedPath === '/reports/free-tier-state-2026' || normalizedPath === '/reports/free-tier-state') {
    const archived = normalizedPath.endsWith('-2026');
    const stats = archived ? archive2026 : computeStateReportStats(offers, categories);
    const reportSlug = archived ? 'free-tier-state-2026' : 'free-tier-state';
    const otherReport = archived ? '/reports/free-tier-state' : '/reports/free-tier-state-2026';
    const historyMeta = getOfferHistoryMeta();
    const evidenceSvg = buildHorizontalBarSvg('Offer count by evidence source type', [
      { label: 'GitHub repo', value: stats.evidenceTypeCounts.github_repo, color: '#2b6cb0' },
      { label: 'Official docs', value: stats.evidenceTypeCounts.docs, color: '#2f855a' },
      { label: 'Pricing page', value: stats.evidenceTypeCounts.pricing_doc, color: '#d69e2e' },
      { label: 'Other official link', value: stats.evidenceTypeCounts.other, color: '#718096' },
    ]);
    const cardSvg = buildHorizontalBarSvg('Offer count by credit card requirement', [
      { label: 'No card required', value: stats.cardRequiredCounts.not_required, color: '#2f855a' },
      { label: 'Card required', value: stats.cardRequiredCounts.required, color: '#c53030' },
      { label: 'Unknown', value: stats.cardRequiredCounts.unknown, color: '#718096' },
    ]);
    const catRows = stats.categoryRows
      .map(
        (r) =>
          `<tr><td><a href="/category/${encodeURIComponent(r.slug)}">${escapeHtmlText(r.name)}</a></td><td>${r.total.toLocaleString('en-US')}</td><td>${r.verified.toLocaleString('en-US')}</td><td>${r.needsReview.toLocaleString('en-US')}</td><td>${r.noCard.toLocaleString('en-US')}</td></tr>`
      )
      .join('');
    const historySection =
      !archived && historyMeta.totalEntries > 0
        ? `<section><h2>Git-Diff Free-Tier Changes</h2><p>${historyMeta.totalEntries.toLocaleString('en-US')} tracked field changes extracted from ${historyMeta.commitCount} git commits.</p><p><a href="/changelog">View full changelog</a></p></section>`
        : `<section><h2>Catalog Updates</h2><p>See the <a href="/changelog">verification changelog</a> for catalog updates.</p></section>`;
    const offerDelta = stats.totalOffers - archive2026.totalOffers;
    const verifiedDelta = stats.verifiedCount - archive2026.verifiedCount;
    const introLine = archived
      ? `Year-end 2026 snapshot reconstructed from catalog revision ${escapeHtmlText(archive2026.sourceRevision ?? '66d8079')} (cutoff ${escapeHtmlText(archive2026.cutoffDate ?? stats.latestVerifiedAt ?? '2026-12-31')}).`
      : `Statistics from the current published catalog${offerDelta !== 0 || verifiedDelta !== 0 ? ` (${offerDelta >= 0 ? '+' : ''}${offerDelta} listings, ${verifiedDelta >= 0 ? '+' : ''}${verifiedDelta} verified vs 2026 archive)` : ' (no changes since the 2026 archive yet)'}.`;
    const citationLabel = archived
      ? `FreeStack Team (2026). <em>State of Developer Free Tiers (2026 Archive, ${stats.totalOffers.toLocaleString('en-US')} listings)</em>.`
      : `FreeStack Team (Live report, latest offer verification ${escapeHtmlText(stats.latestVerifiedAt ?? 'Unknown')}). <em>State of Developer Free Tiers (${stats.totalOffers.toLocaleString('en-US')} listings)</em>.`;

    return [
      `<main>`,
      `<h1>State of Developer Free Tiers ${archived ? '(2026 Archive)' : '(Live Report)'}</h1>`,
      `<p>${introLine} Latest offer verification: ${escapeHtmlText(stats.latestVerifiedAt ?? 'Unknown')}. <a href="${otherReport}">${archived ? 'View the live report' : 'Read the 2026 archive'}</a>.</p>`,
      `<section><h2>Key Findings</h2><ul><li><strong>Total Audited Listings:</strong> ${stats.totalOffers.toLocaleString('en-US')} resources across ${stats.categoryRows.length} stack categories.</li><li><strong>Documentation-Verified Rate:</strong> ${stats.verifiedCount.toLocaleString('en-US')} verified (${((stats.verifiedCount / Math.max(1, stats.totalOffers)) * 100).toFixed(1)}%), ${stats.needsReviewCount.toLocaleString('en-US')} pending <code>needs_review</code> (separate historical audit ${escapeHtmlText(stats.needsReviewAuditSummary.checkedDate)}: ${stats.needsReviewAuditSummary.total} audited — ${stats.needsReviewAuditSummary.fetch_failed} fetch failed, ${stats.needsReviewAuditSummary.no_statement} no statement, ${stats.needsReviewAuditSummary.promote} ready to promote).</li><li><strong>Payment Card Rules:</strong> ${stats.cardRequiredCounts.not_required.toLocaleString('en-US')} no card, ${stats.cardRequiredCounts.required.toLocaleString('en-US')} card required, ${stats.cardRequiredCounts.unknown.toLocaleString('en-US')} unknown.</li><li><strong>Phone &amp; KYC Disclosure:</strong> Phone required=${stats.phoneCounts.required}, unknown=${stats.phoneCounts.unknown}; KYC required=${stats.kycCounts.required}, unknown=${stats.kycCounts.unknown} (silent policies are never assumed free of checks).</li></ul>${cardSvg}</section>`,
      `<section><h2>LLM API Quota Distributions (${stats.llmStats.total} AI &amp; ML Listings)</h2><ul><li><strong>Context Window:</strong> n=${stats.llmStats.context.count}, median=${formatQuotaNumber(stats.llmStats.context.median)} tokens, range=${formatQuotaNumber(stats.llmStats.context.min)}–${formatQuotaNumber(stats.llmStats.context.max)}.</li><li><strong>RPM (requests/min):</strong> n=${stats.llmStats.rpm.count}, median=${formatQuotaNumber(stats.llmStats.rpm.median)}, range=${formatQuotaNumber(stats.llmStats.rpm.min)}–${formatQuotaNumber(stats.llmStats.rpm.max)}.</li><li><strong>RPD (requests/day):</strong> n=${stats.llmStats.rpd.count}, median=${formatQuotaNumber(stats.llmStats.rpd.median)}, range=${formatQuotaNumber(stats.llmStats.rpd.min)}–${formatQuotaNumber(stats.llmStats.rpd.max)}.</li><li><strong>TPM (tokens/min):</strong> n=${stats.llmStats.tpm.count}, median=${formatQuotaNumber(stats.llmStats.tpm.median)}.</li></ul></section>`,
      `<section><h2>Evidence Source Breakdown</h2>${evidenceSvg}</section>`,
      `<section><h2>Breakdown by Developer Stack Category</h2><table><thead><tr><th>Category</th><th>Total</th><th>Verified</th><th>Needs Review</th><th>No Card</th></tr></thead><tbody>${catRows}</tbody></table></section>`,
      historySection,
      `<section><h2>Downloads &amp; How to Cite</h2><ul><li><a href="/_data/${reportSlug}.json">Download report JSON</a></li><li><a href="/_data/${reportSlug}.csv">Download category breakdown CSV</a></li><li><a href="/api/quality-report">Live quality-report JSON</a></li></ul><blockquote><p>${citationLabel} Retrieved from https://thefreestack.com/reports/${reportSlug} (AGPL-3.0-only).</p></blockquote></section>`,
      `</main>`,
    ].join('');
  }

  return `<main><h1>Page Not Found</h1><p>The requested FreeStack page could not be found. Explore our ${totalCount} verified free developer resources across ${categories.length} categories from the navigation links above.</p></main>`;
}

function renderAlternativesIndexSnapshot(ctx: SsrSnapshotContext): string {
  const items = ALTERNATIVE_HUBS.map(
    (hub) =>
      `<li><h2><a href="/alternatives/${encodeURIComponent(hub.slug)}">Free ${escapeHtmlText(hub.targetName)} Alternatives</a></h2><p>${escapeHtmlText(hub.description)}</p></li>`
  ).join('');
  return [
    `<main>`,
    `<h1>Free Alternatives to Paid Developer Tools</h1>`,
    `<p>Compare verified free and open-source alternatives to ${ALTERNATIVE_HUBS.length} popular paid developer tools and SaaS platforms. Every recommendation pulls directly from FreeStack’s ${ctx.offers.length.toLocaleString('en-US')}-resource catalog with official HTTPS pricing links, transparent free-tier quotas, and upfront payment card requirements—zero affiliate links and zero trial bait.</p>`,
    `<section><h2>Browse All Free Alternative Guides</h2><ul>${items}</ul></section>`,
    renderCuratedDecisionHubsSection(
      'Recommended $0 Starter Stacks & Curated Collections',
      'Combine replacement tools into complete zero-budget architectures or filter by strict card and API-key rules.',
      [],
      [
        'no-credit-card-beginner-stack',
        'eu-gdpr-privacy-saas-stack',
        'self-hosted-paas-stack',
        'rag-chatbot-stack',
        'vibe-coding-stack',
        'freelancer-agency-stack',
      ],
      [
        'no-credit-card',
        'free-llm-apis',
        'free-databases-no-card',
        'always-free-cloud',
        'official-mcp-servers',
        'student-no-edu',
      ]
    ),
    `<section><h2>More Ways to Build a $0 Stack</h2><p>Looking for direct head-to-head matchups or complete architecture blueprints? Explore <a href="/compare">side-by-side free tier comparisons</a>, <a href="/stacks">$0 developer starter stacks</a>, <a href="/collections">curated free collections</a>, and the <a href="/reports/free-tier-state">live developer free tiers report</a>. Know a great open-source or free alternative we missed? <a href="/submit">Submit it via GitHub</a>.</p></section>`,
    `</main>`,
  ].join('');
}

function renderAlternativeDetailSnapshot(
  hub: AlternativeHubDefinition,
  ctx: SsrSnapshotContext
): string {
  const matched = hub.offerSlugs
    .map((s) => ctx.offerBySlug.get(s))
    .filter((o): o is Offer => Boolean(o));
  const idx = getHubReverseIndex(ctx.offerBySlug);
  const seed = hashSlug(hub.slug);
  const myCats = idx.altCategories.get(hub.slug) ?? new Set<string>();
  const myOffers = new Set(hub.offerSlugs);
  const sameCatAlts = ALTERNATIVE_HUBS.filter(
    (h) => h.slug !== hub.slug && countSetOverlap(myCats, idx.altCategories.get(h.slug) ?? new Set()) > 0
  );
  const diffCatAlts = ALTERNATIVE_HUBS.filter(
    (h) => h.slug !== hub.slug && !sameCatAlts.includes(h)
  );
  const otherHubs = [...rotateItems(sameCatAlts, seed), ...rotateItems(diffCatAlts, seed)]
    .slice(0, 8)
    .map(
      (h) =>
        `<li><a href="/alternatives/${encodeURIComponent(h.slug)}">Free ${escapeHtmlText(h.targetName)} Alternatives</a></li>`
    )
    .join('');
  const relatedStacks = STACK_BLUEPRINTS.map((stack) => {
    const offerOverlap = stack.layers.reduce((acc, l) => acc + (myOffers.has(l.slug) ? 2 : 0), 0);
    const catOverlap = countSetOverlap(myCats, idx.stackCategories.get(stack.slug) ?? new Set());
    return { stack, score: offerOverlap + catOverlap };
  })
    .filter((x) => x.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (hashSlug(`${hub.slug}:${a.stack.slug}`) % 997) -
          (hashSlug(`${hub.slug}:${b.stack.slug}`) % 997)
    )
    .slice(0, 6)
    .map((x) => stackHubLink(x.stack));
  const relatedCollections = selectCollectionsForCategories(myCats, seed, 4).map(collectionHubLink);
  const crossHubsHtml = renderRelatedDecisionHubsHtml(
    `Related $0 Stacks & Curated Collections for Free ${hub.targetName} Alternatives`,
    [...relatedStacks, ...relatedCollections],
    `Pair these ${hub.targetName} replacements with full architecture blueprints and constraint-filtered collections.`
  );
  return [
    `<main>`,
    `<h1>${escapeHtmlText(hub.heading)}</h1>`,
    `<p>${escapeHtmlText(hub.summary)}</p>`,
    `<section><h2>Editorial Selection Notes for Free ${escapeHtmlText(hub.targetName)} Alternatives</h2><p>${escapeHtmlText(hub.editorialNote)} We check each option against the provider's own docs, so you can see the real free limits, license terms, and card rules before you switch.</p></section>`,
    `<section><h2>Verified Free ${escapeHtmlText(hub.targetName)} Alternatives (${matched.length})</h2>${renderOfferExpandedList(matched)}</section>`,
    renderFaqSection(`Frequently Asked Questions — ${hub.targetName} Alternatives`, hub.faqs),
    crossHubsHtml,
    `<section><h2>Free Alternative Guides Beyond ${escapeHtmlText(hub.targetName)}</h2><ul>${otherHubs}</ul><p>Continue exploring <a href="/alternatives">all free alternatives</a>, <a href="/compare">head-to-head comparisons</a>, <a href="/stacks">$0 starter stacks</a>, and <a href="/collections">curated collections</a>.</p></section>`,
    `</main>`,
  ].join('');
}

function renderCompareIndexSnapshot(ctx: SsrSnapshotContext): string {
  const items = COMPARISON_HUBS.map(
    (hub) =>
      `<li><h2><a href="/compare/${encodeURIComponent(hub.slug)}">${escapeHtmlText(hub.heading)}</a></h2><p>${escapeHtmlText(hub.description)}</p></li>`
  ).join('');
  return [
    `<main>`,
    `<h1>Side-by-Side Free Tier Comparisons</h1>`,
    `<p>Choose the right zero-cost infrastructure faster with ${COMPARISON_HUBS.length} head-to-head comparisons backed by live data from FreeStack’s ${ctx.offers.length.toLocaleString('en-US')}-listing directory. Compare pricing models, credit card rules, documented free limits, and official HTTPS sources without marketing fluff or sponsored verdicts.</p>`,
    `<section><h2>All Head-to-Head Comparisons</h2><ul>${items}</ul></section>`,
    renderCuratedDecisionHubsSection(
      'Related Free Alternatives, $0 Stacks & Curated Collections',
      'Explore replacement hubs, complete starter architectures, and curated free-tier collections tied to these matchups.',
      [
        'aws-free-tier',
        'supabase',
        'chatgpt',
        'claude-code',
        'lovable',
        'eu-alternatives',
        'retool',
        'zapier',
        'slack',
        'confluence',
      ],
      [
        'eu-gdpr-privacy-saas-stack',
        'rag-chatbot-stack',
        'vibe-coding-stack',
        'mobile-app-stack',
        'data-science-ml-stack',
        'ai-automation-stack',
      ],
      [
        'free-llm-apis',
        'free-image-generation-apis',
        'free-audio-speech-apis',
        'free-embedding-apis',
        'best-free-mcp-servers',
        'cloud-mcp-servers',
      ]
    ),
    `<section><h2>Keep Planning Your $0 Developer Stack</h2><p>Pair these comparisons with our <a href="/alternatives">free alternatives guides</a>, <a href="/stacks">$0 developer starter stacks</a>, <a href="/collections">curated collections</a>, and the <a href="/reports/free-tier-state">live developer free tiers report</a>. Always confirm final terms on the linked official documentation pages before deploying production traffic.</p></section>`,
    `</main>`,
  ].join('');
}

function renderCompareDetailSnapshot(
  hub: ComparisonHubDefinition,
  ctx: SsrSnapshotContext
): string {
  const left = ctx.offerBySlug.get(hub.leftSlug);
  const right = ctx.offerBySlug.get(hub.rightSlug);
  const pair = [left, right].filter((o): o is Offer => Boolean(o));
  const tableRows =
    left && right
      ? [
          `<tr><th>Pricing Model</th><td>${escapeHtmlText(left.classification.pricing_model.replace(/_/g, ' '))}</td><td>${escapeHtmlText(right.classification.pricing_model.replace(/_/g, ' '))}</td></tr>`,
          `<tr><th>Credit Card</th><td>${escapeHtmlText(left.access.requirements.card_required.replace(/_/g, ' '))}</td><td>${escapeHtmlText(right.access.requirements.card_required.replace(/_/g, ' '))}</td></tr>`,
          `<tr><th>Account Required</th><td>${escapeHtmlText(left.access.requirements.account_required.replace(/_/g, ' '))}</td><td>${escapeHtmlText(right.access.requirements.account_required.replace(/_/g, ' '))}</td></tr>`,
          `<tr><th>Validity</th><td>${escapeHtmlText(formatValidity(left))}</td><td>${escapeHtmlText(formatValidity(right))}</td></tr>`,
          `<tr><th>Verification Status</th><td>${escapeHtmlText(left.verification.status)}</td><td>${escapeHtmlText(right.verification.status)}</td></tr>`,
          // Same limit wording as the expanded list: a null value is unknown, so
          // it reads `See official docs` rather than asserting a bare "Free".
          `<tr><th>Primary Free Limit</th><td>${formatFreeLimits(left)[0]}</td><td>${formatFreeLimits(right)[0]}</td></tr>`,
        ].join('')
      : '';
  const idx = getHubReverseIndex(ctx.offerBySlug);
  const seed = hashSlug(hub.slug);
  const myCats = new Set<string>(pair.map((o) => o.classification.category));
  const mySlugs = new Set<string>([hub.leftSlug, hub.rightSlug]);
  const cmpCatsOf = (c: ComparisonHubDefinition): Set<string> => {
    const out = new Set<string>();
    const l = ctx.offerBySlug.get(c.leftSlug);
    const r = ctx.offerBySlug.get(c.rightSlug);
    if (l) out.add(l.classification.category);
    if (r) out.add(r.classification.category);
    return out;
  };
  const sameCatCmps = COMPARISON_HUBS.filter(
    (h) => h.slug !== hub.slug && countSetOverlap(myCats, cmpCatsOf(h)) > 0
  );
  const diffCatCmps = COMPARISON_HUBS.filter((h) => h.slug !== hub.slug && !sameCatCmps.includes(h));
  const more = [...rotateItems(sameCatCmps, seed), ...rotateItems(diffCatCmps, seed)]
    .slice(0, 8)
    .map(
      (h) =>
        `<li><a href="/compare/${encodeURIComponent(h.slug)}">${escapeHtmlText(h.heading)}</a></li>`
    )
    .join('');
  const cmpAlts = ALTERNATIVE_HUBS.map((alt) => {
    const offerHits = alt.offerSlugs.reduce((acc, s) => acc + (mySlugs.has(s) ? 2 : 0), 0);
    const catHits = countSetOverlap(myCats, idx.altCategories.get(alt.slug) ?? new Set());
    return { alt, score: offerHits + catHits };
  })
    .filter((x) => x.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (hashSlug(`${hub.slug}:${a.alt.slug}`) % 997) -
          (hashSlug(`${hub.slug}:${b.alt.slug}`) % 997)
    )
    .slice(0, 4)
    .map((x) => altHubLink(x.alt));
  const cmpStacks = STACK_BLUEPRINTS.map((stack) => {
    const offerHits = stack.layers.reduce((acc, l) => acc + (mySlugs.has(l.slug) ? 2 : 0), 0);
    const catHits = countSetOverlap(myCats, idx.stackCategories.get(stack.slug) ?? new Set());
    return { stack, score: offerHits + catHits };
  })
    .filter((x) => x.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (hashSlug(`${hub.slug}:${a.stack.slug}`) % 997) -
          (hashSlug(`${hub.slug}:${b.stack.slug}`) % 997)
    )
    .slice(0, 4)
    .map((x) => stackHubLink(x.stack));
  const cmpCols = selectCollectionsForCategories(myCats, seed, 4).map(collectionHubLink);
  const cmpCrossHubsHtml = renderRelatedDecisionHubsHtml(
    `Related Alternatives, Stacks & Collections for ${hub.heading}`,
    [...cmpAlts, ...cmpStacks, ...cmpCols],
    `Continue evaluating both tools across matching alternative guides, $0 starter stacks, and curated collections.`
  );
  return [
    `<main>`,
    `<h1>${escapeHtmlText(hub.heading)}</h1>`,
    `<p>${escapeHtmlText(hub.summary)}</p>`,
    `<section><h2>Quick Verdict: ${escapeHtmlText(hub.heading)}</h2><p>${escapeHtmlText(hub.verdict)}</p></section>`,
    tableRows && left && right
      ? `<section><h2>Side-by-Side Free Tier Matrix: ${escapeHtmlText(hub.heading)}</h2><table><thead><tr><th>Attribute</th><th><a href="/offer/${encodeURIComponent(left.identity.slug)}">${escapeHtmlText(left.identity.name)}</a></th><th><a href="/offer/${encodeURIComponent(right.identity.slug)}">${escapeHtmlText(right.identity.name)}</a></th></tr></thead><tbody>${tableRows}</tbody></table></section>`
      : '',
    `<section><h2>Detailed Listing Overviews: ${escapeHtmlText(hub.heading)}</h2>${renderOfferExpandedList(pair)}</section>`,
    renderFaqSection(`Frequently Asked Questions — ${hub.heading}`, hub.faqs),
    cmpCrossHubsHtml,
    `<section><h2>More Comparisons Beyond ${escapeHtmlText(hub.heading)}</h2><ul>${more}</ul><p>Browse <a href="/compare">all comparisons</a>, <a href="/alternatives">free alternatives</a>, <a href="/stacks">$0 starter stacks</a>, and <a href="/collections">curated collections</a>.</p></section>`,
    `</main>`,
  ].join('');
}

function renderStacksIndexSnapshot(ctx: SsrSnapshotContext): string {
  const items = STACK_BLUEPRINTS.map(
    (stack) =>
      `<li><h2><a href="/stacks/${encodeURIComponent(stack.slug)}">${escapeHtmlText(stack.heading)}</a></h2><p>${escapeHtmlText(stack.description)} Ideal for: ${escapeHtmlText(stack.audience)}.</p></li>`
  ).join('');
  return [
    `<main>`,
    `<h1>$0 Developer Starter Stack Blueprints</h1>`,
    `<p>Skip hours of pricing-page research with ${STACK_BLUEPRINTS.length} verified zero-budget architecture blueprints assembled from FreeStack’s ${ctx.offers.length.toLocaleString('en-US')}-resource directory. Each starter stack combines real free developer tiers, open-source SDKs, and documented quotas so you can ship AI agents, SaaS MVPs, homelabs, and hackathon demos without upfront billing.</p>`,
    `<section><h2>All $0 Starter Stack Blueprints</h2><ul>${items}</ul></section>`,
    renderCuratedDecisionHubsSection(
      'Popular Free Alternatives & Curated Collections',
      'Swap any layer in these starter stacks using verified free alternatives or browse constraint-filtered collections.',
      ['eu-alternatives', 'aws-free-tier', 'supabase', 'claude-code', 'chatgpt', 'lovable'],
      [],
      [
        'no-credit-card',
        'free-llm-apis',
        'free-databases-no-card',
        'always-free-cloud',
        'best-free-mcp-servers',
        'free-embedding-apis',
      ]
    ),
    `<section><h2>Compare Individual Layers</h2><p>Need to swap a database, host, or LLM API? Check our <a href="/compare">side-by-side comparisons</a>, <a href="/alternatives">free alternatives guides</a>, <a href="/collections">curated free collections</a>, and the <a href="/reports/free-tier-state">live developer free tiers report</a>. Want your tool featured in a blueprint? <a href="/submit">Submit it for free</a>.</p></section>`,
    `</main>`,
  ].join('');
}

function renderStackDetailSnapshot(
  stack: StackBlueprintDefinition,
  ctx: SsrSnapshotContext
): string {
  const layerHtml = stack.layers
    .map((layer) => {
      const offer = ctx.offerBySlug.get(layer.slug);
      return offer
        ? `<li><h3>${escapeHtmlText(layer.role)}: <a href="/offer/${encodeURIComponent(offer.identity.slug)}">${escapeHtmlText(offer.identity.name)}</a></h3><p>${escapeHtmlText(layer.why)} Payment card rule: ${escapeHtmlText(offer.access.requirements.card_required.replace(/_/g, ' '))}. Pricing model: ${escapeHtmlText(offer.classification.pricing_model.replace(/_/g, ' '))}. Free limits: ${formatFreeLimits(offer).join('; ')}.</p></li>`
        : '';
    })
    .filter(Boolean)
    .join('');
  const otherStacks = STACK_BLUEPRINTS.filter((s) => s.slug !== stack.slug)
    .map(
      (s) =>
        `<li><a href="/stacks/${encodeURIComponent(s.slug)}">${escapeHtmlText(s.heading)}</a></li>`
    )
    .join('');
  const idx = getHubReverseIndex(ctx.offerBySlug);
  const seed = hashSlug(stack.slug);
  const myCats = idx.stackCategories.get(stack.slug) ?? new Set<string>();
  const mySlugs = new Set(stack.layers.map((l) => l.slug));
  const stackAlts = ALTERNATIVE_HUBS.map((alt) => {
    const offerHits = alt.offerSlugs.reduce((acc, s) => acc + (mySlugs.has(s) ? 2 : 0), 0);
    const catHits = countSetOverlap(myCats, idx.altCategories.get(alt.slug) ?? new Set());
    return { alt, score: offerHits + catHits };
  })
    .filter((x) => x.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (hashSlug(`${stack.slug}:${a.alt.slug}`) % 997) -
          (hashSlug(`${stack.slug}:${b.alt.slug}`) % 997)
    )
    .slice(0, 6)
    .map((x) => altHubLink(x.alt));
  const stackCols = selectCollectionsForCategories(myCats, seed, 4).map(collectionHubLink);
  const stackCrossHubsHtml = renderRelatedDecisionHubsHtml(
    `Related Free Alternatives & Collections for ${stack.heading}`,
    [...stackAlts, ...stackCols],
    `Explore replacement options and curated collections covering the layers in ${stack.heading}.`
  );
  const layerRoles = stack.layers.map((l) => l.role).join(', ');
  return [
    `<main>`,
    `<h1>${escapeHtmlText(stack.heading)}</h1>`,
    `<p>${escapeHtmlText(stack.summary)} Designed for: ${escapeHtmlText(stack.audience)}. It combines ${stack.layers.length} verified free components—${escapeHtmlText(layerRoles)}—so you can ship without upfront billing and confirm every quota on the linked official listing.</p>`,
    `<section><h2>Why This Stack Matters</h2><p>Every layer in ${escapeHtmlText(stack.heading)} is a complementary tool with a distinct role, so nothing overlaps and no slot forces a paid upgrade. Click any layer to inspect its documented free limits, credit card rule, and verification date straight from FreeStack.</p></section>`,
    `<section><h2>Architecture Layers (${stack.layers.length} Verified Components)</h2><ol>${layerHtml}</ol></section>`,
    renderFaqSection(`Frequently Asked Questions — ${stack.heading}`, stack.faqs),
    stackCrossHubsHtml,
    `<section><h2>Explore Other $0 Starter Stacks</h2><ul>${otherStacks}</ul><p>Browse <a href="/stacks">all starter stacks</a>, <a href="/alternatives">free alternatives</a>, <a href="/compare">head-to-head comparisons</a>, and <a href="/collections">curated collections</a>.</p></section>`,
    `</main>`,
  ].join('');
}

export function buildHomeSsrAsideHtml(ctx: { categories: Category[]; offers: Offer[] }): string {
  const { categories, offers } = ctx;
  const totalCount = offers.length.toLocaleString('en-US');
  const verifiedCount = offers
    .filter((o) => o.verification.status === 'verified')
    .length.toLocaleString('en-US');
  const noCardCount = offers
    .filter((o) => o.access.requirements.card_required === 'not_required')
    .length.toLocaleString('en-US');
  const collectionLinks = SEO_COLLECTIONS.map(
    (col) =>
      `<li><a href="/collections/${encodeURIComponent(col.slug)}">${escapeHtmlText(col.name)}</a> — ${escapeHtmlText(col.description)}</li>`
  ).join('');
  const alternativeLinks = ALTERNATIVE_HUBS.map(
    (hub) =>
      `<li><a href="/alternatives/${encodeURIComponent(hub.slug)}">${escapeHtmlText(hub.targetName)}</a></li>`
  ).join('');
  const compareLinks = COMPARISON_HUBS.map(
    (hub) =>
      `<li><a href="/compare/${encodeURIComponent(hub.slug)}">${escapeHtmlText(hub.heading)}</a></li>`
  ).join('');
  const stackLinks = STACK_BLUEPRINTS.map(
    (stack) =>
      `<li><a href="/stacks/${encodeURIComponent(stack.slug)}">${escapeHtmlText(stack.heading)}</a></li>`
  ).join('');
  const popularTopicLinks = [
    `<a href="/collections/free-llm-apis">Free LLM API for Python</a>`,
    `<a href="/collections/best-free-mcp-servers">Best free MCP servers</a>`,
    `<a href="/collections/official-mcp-servers">Official MCP servers</a>`,
    `<a href="/collections/cloud-mcp-servers">Cloud &amp; remote MCP servers</a>`,
    `<a href="/collections/free-databases-no-card">Free PostgreSQL hosting</a>`,
    `<a href="/category/design-creative">Frontend &amp; Tailwind UI tools</a>`,
    `<a href="/students">Student cloud credits</a>`,
    `<a href="/collections/student-no-edu">Student tools without .edu email</a>`,
    `<a href="/collections/no-credit-card">No credit card hosting</a>`,
  ]
    .map((link) => `<li>${link}</li>`)
    .join('');

  return [
    `<aside data-freestack-ssr="true" data-freestack-ssr-context="true" class="fs-ssr-only" aria-label="Catalog verification summary">`,
    `<img src="/favicon.svg" alt="FreeStack verified free developer directory logo" width="32" height="32" />`,
    `<h2>About FreeStack Catalog (${totalCount} Verified Free Resources)</h2>`,
    `<p>FreeStack is a verified, login-free directory of ${totalCount} free developer resources across ${categories.length} stack categories, backed by cited official HTTPS pricing pages, real free-tier quotas, and clear payment card rules.</p>`,
    `<p><strong>Catalog Freshness:</strong> ${totalCount} tools · ${verifiedCount} link-checked against official sources (<time datetime="${escapeHtmlAttr(EDITORIAL_POLICY.lastReviewed)}">${escapeHtmlText(EDITORIAL_POLICY.lastReviewed)}</time>) · ${noCardCount} need no credit card.</p>`,
    `<h2>Popular Free Developer Searches</h2>`,
    `<ul>${popularTopicLinks}</ul>`,
    `<h2>Curated Free Developer Collections</h2>`,
    `<ul>${collectionLinks}</ul>`,
    `<h2>Free Alternatives Hubs</h2>`,
    `<ul>${alternativeLinks}</ul>`,
    `<h2>Head-to-Head Free Tier Comparisons</h2>`,
    `<ul>${compareLinks}</ul>`,
    `<h2>$0 Developer Starter Stack Blueprints</h2>`,
    `<ul>${stackLinks}</ul>`,
    renderFaqSection('Frequently Asked Questions About FreeStack', HOME_FAQ_ITEMS),
    `<h2>Trust Signals &amp; Verification Methodology</h2>`,
    `<ul>`,
    `<li><strong>Primary Official Documentation:</strong> Every verified listing links directly to official HTTPS pricing or documentation pages with timestamped verification dates.</li>`,
    `<li><strong>No Fake Permanent Freebies:</strong> Temporary trials and expiring credits are clearly separated from permanently free developer tiers and open-source licenses.</li>`,
    `<li><strong>Explicit Card &amp; Student Rules:</strong> Unknown card requirements remain labeled unknown rather than guessed, and academic .edu rules are highlighted upfront.</li>`,
    `<li><strong>Zero Login &amp; Open Source (AGPL-3.0):</strong> Local-first bookmarks stay in your browser with no account required. Read our <a href="/about">Trust &amp; Verification Policy</a> and <a href="/privacy">Privacy Policy</a>.</li>`,
    `</ul>`,
    `<h2>Next Steps to Build Your $0 Stack</h2>`,
    `<p>Ready to assemble a production stack or study track? <a href="/explore">Explore all ${totalCount} verified free resources</a>, <a href="/collections">browse all curated free collections</a>, <a href="/categories">compare all ${categories.length} developer categories</a>, <a href="/learning">start a free computer science course</a>, or <a href="/students">check eligible student developer packs</a>.</p>`,
    `</aside>`,
  ].join('');
}

/**
 * Generates semantic, crawlable, route-specific HTML for search engines and AI crawlers.
 * Wrapped in `.fs-ssr-only` (visually hidden via inline head CSS) so users never see an
 * unstyled pre-hydration flash while crawlers receive exact H1, 300+ words, and internal links.
 * React replaces `#root`'s children completely upon mount.
 */
export function buildRouteSsrSnapshot(ctx: SsrSnapshotContext): string {
  const normalizedPath = ctx.pathname === '/' ? '/' : ctx.pathname.replace(/\/+$/, '');

  let bodyHtml: string;
  if (normalizedPath === '/' || normalizedPath === '') {
    bodyHtml = renderHomeSnapshot(ctx);
  } else if (normalizedPath === '/collections') {
    bodyHtml = renderCollectionsIndexSnapshot(ctx);
  } else if (normalizedPath.startsWith('/collections/')) {
    const slug = normalizedPath.slice('/collections/'.length);
    const col = getSeoCollectionBySlug(slug);
    bodyHtml = col
      ? renderCollectionDetailSnapshot(col, ctx)
      : renderStaticRouteSnapshot(normalizedPath, ctx);
  } else if (normalizedPath === '/alternatives') {
    bodyHtml = renderAlternativesIndexSnapshot(ctx);
  } else if (normalizedPath.startsWith('/alternatives/')) {
    const slug = normalizedPath.slice('/alternatives/'.length);
    const hub = getAlternativeHubBySlug(slug);
    bodyHtml = hub
      ? renderAlternativeDetailSnapshot(hub, ctx)
      : renderStaticRouteSnapshot(normalizedPath, ctx);
  } else if (normalizedPath === '/compare') {
    bodyHtml = renderCompareIndexSnapshot(ctx);
  } else if (normalizedPath.startsWith('/compare/')) {
    const slug = normalizedPath.slice('/compare/'.length);
    const hub = getComparisonHubBySlug(slug);
    bodyHtml = hub
      ? renderCompareDetailSnapshot(hub, ctx)
      : renderStaticRouteSnapshot(normalizedPath, ctx);
  } else if (normalizedPath === '/stacks') {
    bodyHtml = renderStacksIndexSnapshot(ctx);
  } else if (normalizedPath.startsWith('/stacks/')) {
    const slug = normalizedPath.slice('/stacks/'.length);
    const stack = getStackBlueprintBySlug(slug);
    bodyHtml = stack
      ? renderStackDetailSnapshot(stack, ctx)
      : renderStaticRouteSnapshot(normalizedPath, ctx);
  } else if (normalizedPath.startsWith('/category/')) {
    const location = parseCategoryPagePath(normalizedPath);
    const cat = location ? ctx.categoryBySlug.get(location.slug) : undefined;
    if (cat && location) {
      const catOfferCount = ctx.offers.filter(
        (o) => o.classification.category === cat.slug
      ).length;
      const totalPages = categoryPageCount(catOfferCount);
      const page = location.page >= 1 && location.page <= totalPages ? location.page : 1;
      const pageOffers =
        ctx.pageOffers && ctx.pageOffers.length > 0
          ? ctx.pageOffers
          : ctx.offers
              .filter((o) => o.classification.category === cat.slug)
              .slice((page - 1) * LIST_PAGE_SIZE, page * LIST_PAGE_SIZE);
      bodyHtml =
        page <= 1
          ? renderCategorySnapshot(cat, ctx, pageOffers, totalPages)
          : renderCategoryPageSnapshot(cat, page, ctx, pageOffers, totalPages);
    } else {
      bodyHtml = renderStaticRouteSnapshot(normalizedPath, ctx);
    }
  } else if (normalizedPath.startsWith('/offer/')) {
    const slug = normalizedPath.slice('/offer/'.length);
    const offer = ctx.offerBySlug.get(slug);
    bodyHtml = offer
      ? renderOfferSnapshot(offer, ctx)
      : renderStaticRouteSnapshot(normalizedPath, ctx);
  } else {
    bodyHtml = renderStaticRouteSnapshot(normalizedPath, ctx);
  }

  return `<div data-freestack-ssr="true" class="fs-ssr-only">${renderNavLinks(ctx.categories)}${bodyHtml}${renderFooter()}</div>`;
}
