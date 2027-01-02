import type { Category, Offer } from '../../types/resource.ts';
import { BRAND_SHORT_DESCRIPTION } from '../verification/editorialPolicy.ts';
import {
  CATALOG_NO_CARD_OFFERS,
  CATALOG_TOTAL_OFFERS,
  CATALOG_VERIFIED_OFFERS,
  formatCatalogCount,
} from './catalogStats.ts';

export function clampText(raw: string, maxLen = 156): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, Math.max(1, maxLen - 1));
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace >= Math.floor(maxLen * 0.6) ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[.,;:!?\s—–-]+$/u, '')}…`;
}

const ABBREVIATION_END_RE = /\b(?:e\.g|i\.e|vs|etc|approx|incl|esp|prof|dr|mr|ms|st|jr|sr|u\.s|u\.k|no|vol|fig|ch|sec|min|max|v\d+)\.$/i;

// Pixel-width estimates calibrated against Screaming Frog measurements of the
// live pages (TITLE MAE ~3.5px, META MAE ~5.3px over the 444-page sample).
// Budgets keep a safety margin under SF's 561px / 985px thresholds.
const TITLE_PX = { space: 5.67, narrow: 4.35, wide: 17.14, capsDigit: 10.9, mid: 6.68, amp: 13.29, other: 10.87 };
const META_PX = { space: 3.58, narrow: 3.4, wide: 11.96, capsDigit: 8.7, mid: 4.71, amp: 10.13, other: 7.72 };
const META_PIXEL_BUDGET = 950;
const TITLE_PIXEL_BUDGET = 538;

function estimatePixelWidth(text: string, table: typeof TITLE_PX): number {
  let width = 0;
  for (const ch of text) {
    if (ch === ' ') width += table.space;
    else if ("ilj.,:;!|'`".includes(ch)) width += table.narrow;
    else if ('mwMW@%'.includes(ch)) width += table.wide;
    else if (ch === '&') width += table.amp;
    else if ('ftr()[]-'.includes(ch)) width += table.mid;
    else if ((ch >= 'A' && ch <= 'Z') || (ch >= '0' && ch <= '9')) width += table.capsDigit;
    else width += table.other;
  }
  return width;
}

export function estimateTitlePixelWidth(text: string): number {
  return estimatePixelWidth(text, TITLE_PX);
}

export function estimateMetaPixelWidth(text: string): number {
  return estimatePixelWidth(text, META_PX);
}

const DANGLING_META_END_RE = /\s+(?:and|or|but|with|for|of|to|in|on|at|by|from|the|a|an|as|plus|without)$/i;

/** Drops trailing words until the meta description fits the pixel budget without mid-phrase stubs. */
function fitMetaPixelWidth(text: string): string {
  if (estimateMetaPixelWidth(text) <= META_PIXEL_BUDGET) return text;
  // Prefer the last complete sentence ending that fits the pixel budget without
  // collapsing short shared lead-ins across sibling API/MCP listings.
  let bestSentenceEnd = -1;
  for (let i = 94; i < text.length; i += 1) {
    const ch = text[i];
    if (ch !== '.' && ch !== '!' && ch !== '?') continue;
    const next = text[i + 1];
    if (next !== undefined && next !== ' ') continue;
    const candidate = text.slice(0, i + 1);
    if (ABBREVIATION_END_RE.test(candidate)) continue;
    if (estimateMetaPixelWidth(candidate) <= META_PIXEL_BUDGET) {
      bestSentenceEnd = i + 1;
    } else {
      break;
    }
  }
  if (bestSentenceEnd > 0) return text.slice(0, bestSentenceEnd);

  let result = text;
  while (result.length > 60 && estimateMetaPixelWidth(`${result}…`) > META_PIXEL_BUDGET) {
    const cut = result.lastIndexOf(' ');
    if (cut < 40) break;
    result = result.slice(0, cut).replace(/[\s.,;:!?—–-]+$/u, '');
  }
  // Drop incomplete parenthetical fragments (e.g. "(Auth: No, CORS") only when enough text remains.
  const openParen = result.lastIndexOf('(');
  if (openParen >= 60 && openParen > result.lastIndexOf(')')) {
    result = result.slice(0, openParen).replace(/[\s.,;:!?—–-]+$/u, '');
  }
  while (DANGLING_META_END_RE.test(result) && result.replace(DANGLING_META_END_RE, '').trim().length >= 60) {
    result = result.replace(DANGLING_META_END_RE, '').replace(/[\s.,;:!?—–-]+$/u, '');
  }
  return result.endsWith('…') ? result : `${result}…`;
}

/**
 * Truncates a meta description cleanly at a sentence boundary when one fits
 * within `maxLen` (avoiding mid-sentence ellipsis cuts on thousands of pages).
 * Falls back to a clean word-boundary cut only when a single sentence exceeds `maxLen`.
 * The result is then fitted to the pixel budget at word boundaries.
 */
export function clampDescription(raw: string, maxLen = 155): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return fitMetaPixelWidth(clean);

  const minAcceptable = Math.min(50, Math.floor(maxLen * 0.45));
  let bestSentenceEnd = -1;
  for (let i = minAcceptable - 1; i < Math.min(clean.length, maxLen); i += 1) {
    const ch = clean[i];
    if (ch !== '.' && ch !== '!' && ch !== '?') continue;
    const next = clean[i + 1];
    if (next !== undefined && next !== ' ') continue;
    const prev = clean[i - 1];
    if (ch === '.' && prev && /\d/.test(prev) && next && /\d/.test(next)) continue;
    const candidate = clean.slice(0, i + 1);
    if (ch === '.' && ABBREVIATION_END_RE.test(candidate)) continue;
    bestSentenceEnd = i + 1;
  }
  if (bestSentenceEnd >= minAcceptable) {
    return fitMetaPixelWidth(clean.slice(0, bestSentenceEnd).trim());
  }

  return fitMetaPixelWidth(clampText(clean, maxLen));
}

export function buildClampedTitle(prefix: string, suffix: string, maxLen = 60): string {
  const cleanPrefix = prefix.replace(/\s+/g, ' ').trim();
  const combined = `${cleanPrefix}${suffix}`;
  if (combined.length <= maxLen) return combined;
  const available = maxLen - suffix.length;
  if (available <= 4) return clampText(cleanPrefix, maxLen);
  return `${clampText(cleanPrefix, available)}${suffix}`;
}

export function buildCategoryTitle(categoryName: string, page = 1): string {
  const clean = categoryName.replace(/\s+/g, ' ').trim();
  const candidates =
    page <= 1
      ? [
          `Free ${clean} Resources & Limits | FreeStack`,
          `Free ${clean} — Limits | FreeStack`,
          `Free ${clean} | FreeStack`,
          `${clean} | FreeStack`,
        ]
      : [
          `Free ${clean} Resources (Page ${page}) | FreeStack`,
          `Free ${clean} (Page ${page}) | FreeStack`,
          `${clean} (Page ${page}) | FreeStack`,
        ];

  for (const candidate of candidates) {
    if (candidate.length >= 30 && candidate.length <= 60) {
      return candidate;
    }
  }
  return clampText(candidates[candidates.length - 1], 60);
}

const AMBIGUOUS_PAREN_PREFIXES = new Set([
  'cloudflare free plan',
  'exercism',
  'mitmproxy',
  'overthewire wargames',
  'seaweedfs',
  'snyk free developer plan',
  'tldraw',
  'transport for switzerland api',
]);

export function buildOfferTitle(offerName: string, categorySlug?: string): string {
  const cleanName = offerName.replace(/\s+/g, ' ').trim();
  const strippedParen = cleanName.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  const hasFree = /\bfree\b/i.test(cleanName);
  const isLearning = categorySlug === 'learning';

  const candidatesFor = (base: string): string[] => {
    if (isLearning) {
      return hasFree
        ? [
            `${base} — Course & Resource Details | FreeStack`,
            `${base} — Access & Details | FreeStack`,
            `${base} — Details | FreeStack`,
            `${base} — Guide | FreeStack`,
            `${base} | FreeStack`,
          ]
        : [
            `${base} — Free Course & Guide | FreeStack`,
            `${base} — Free Resource | FreeStack`,
            `${base} — Free Guide | FreeStack`,
            `${base} — Free | FreeStack`,
            `${base} | FreeStack`,
          ];
    }

    return hasFree
      ? [
          `${base} — Verified Tier & Card Rules | FreeStack`,
          `${base} — Limits & Details | FreeStack`,
          `${base} — Limits | FreeStack`,
          `${base} — Guide | FreeStack`,
          `${base} | FreeStack`,
        ]
      : [
          `${base} — Free Tier Limits & Rules | FreeStack`,
          `${base} — Free Limits & Rules | FreeStack`,
          `${base} — Free Limits | FreeStack`,
          `${base} — Free Tier | FreeStack`,
          `${base} — Free | FreeStack`,
          `${base} | FreeStack`,
        ];
  };

  const fitsTitle = (candidate: string): boolean =>
    candidate.length >= 30 &&
    candidate.length <= 60 &&
    estimateTitlePixelWidth(candidate) <= TITLE_PIXEL_BUDGET;

  for (const candidate of candidatesFor(cleanName)) {
    if (fitsTitle(candidate)) {
      return candidate;
    }
  }
  if (
    strippedParen.length >= 3 &&
    strippedParen !== cleanName &&
    !AMBIGUOUS_PAREN_PREFIXES.has(strippedParen.toLowerCase())
  ) {
    for (const candidate of candidatesFor(strippedParen)) {
      if (fitsTitle(candidate)) {
        return candidate;
      }
    }
  }
  // Long names: word-boundary truncate WITHOUT an ellipsis (keeps the
  // no-ellipsis invariant); Google would truncate these titles mid-word
  // anyway, and the "| FreeStack" suffix now always survives.
  const fallbackBase =
    strippedParen.length >= 3 &&
    strippedParen !== cleanName &&
    !AMBIGUOUS_PAREN_PREFIXES.has(strippedParen.toLowerCase())
      ? strippedParen
      : cleanName;
  // Drop words from the middle (after the first two words) so the
  // distinguishing tail of long names survives — end-truncation collides
  // for offers that share a long identical prefix (e.g. two SeaweedFS
  // listings differing only in their final words).
  const words = fallbackBase.split(' ').filter(Boolean);
  const overBudget = (ws: string[]): boolean =>
    ws.join(' ').length + ' | FreeStack'.length > 60 ||
    estimateTitlePixelWidth(`${ws.join(' ')} | FreeStack`) > TITLE_PIXEL_BUDGET;
  while (words.length > 3 && overBudget(words)) {
    words.splice(2, 1);
  }
  return `${balanceParens(words.join(' '))} | FreeStack`;
}

/** Removes unmatched or unclosed parentheses left behind by truncation. */
function balanceParens(text: string): string {
  const out: string[] = [];
  const openStack: number[] = [];
  for (const ch of text) {
    if (ch === '(') {
      openStack.push(out.length);
      out.push(ch);
    } else if (ch === ')') {
      if (openStack.length === 0) continue;
      openStack.pop();
      out.push(ch);
    } else {
      out.push(ch);
    }
  }
  if (openStack.length > 0) out.length = openStack[0];
  return out.join('').replace(/[\s.,;:—–&-]+$/u, '').trim();
}

/**
 * Display H1 for an offer page: the full catalog name unless it exceeds 70
 * chars, in which case the parenthetical spec tail is dropped (the full name
 * still appears in the lead paragraph, FAQ questions and JSON-LD inputs).
 */
export function buildOfferH1(offerName: string): string {
  const clean = offerName.replace(/\s+/g, ' ').trim();
  if (clean.length <= 70) return clean;
  const stripped = clean.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  let base =
    stripped.length >= 3 &&
    stripped !== clean &&
    !AMBIGUOUS_PAREN_PREFIXES.has(stripped.toLowerCase())
      ? stripped
      : clean;
  while (base.length > 70) {
    const cut = base.lastIndexOf(' ');
    if (cut < 12) break;
    base = base.slice(0, cut).replace(/[\s.,;:—–-]+$/u, '');
  }
  return balanceParens(base);
}

export interface SeoFaqItem {
  question: string;
  answer: string;
}

/**
 * High-intent global FAQ items for the FreeStack homepage.
 * Kept in a dedicated lightweight module so HomePage stays well under the JS budget
 * while matching the homepage FAQPage JSON-LD 1:1.
 */
export const HOME_FAQ_ITEMS: readonly SeoFaqItem[] = [
  {
    question: 'What is FreeStack?',
    answer: BRAND_SHORT_DESCRIPTION,
  },
  {
    question: 'Do FreeStack developer tools require a credit card?',
    answer: `Over 99% of listings in FreeStack (${formatCatalogCount(
      CATALOG_NO_CARD_OFFERS
    )} tools, MCP servers, and public APIs) require no credit card. You can browse all no-card options directly in our No-Credit-Card collection or filter any category by payment card requirement.`,
  },
  {
    question: 'How is FreeStack better than static lists like free-for.dev or public-apis?',
    answer: `Instead of scrolling flat markdown pages with broken links, FreeStack gives you instant search, ${formatCatalogCount(
      CATALOG_VERIFIED_OFFERS
    )} of ${formatCatalogCount(
      CATALOG_TOTAL_OFFERS
    )} listings (${((CATALOG_VERIFIED_OFFERS / CATALOG_TOTAL_OFFERS) * 100).toFixed(
      1
    )}%) verified against official HTTPS sources, structured free-tier quotas, explicit credit card and .edu student rules, MCP language/scope filters, CORS and no-API-key filters, and zero trial-only bait.`,
  },
  {
    question: 'Does FreeStack require an account or track my bookmarks?',
    answer:
      'No. FreeStack is account-free and cookie-free, with zero ad networks. We use cookieless Cloudflare Web Analytics for traffic and performance metrics; your saved developer stack stays privately in your own browser storage and can be exported or erased anytime.',
  },
  {
    question: 'Is FreeStack the same as "Free Stack" for developers?',
    answer:
      'Yes — developers often search "Free Stack" or "FreeStack" to find zero-budget developer tiers. This site (thefreestack.com, The FreeStack) is the open-source AGPL-3.0 directory focused specifically on developer infrastructure: free AI/LLM APIs, MCP servers, public APIs, cloud hosting, databases, and student packs with no expiring free-trial bait.',
  },
];

/**
 * Builds high-intent FAQ entries for an Offer page so search engines and AI
 * answer engines can extract direct answers to "Is X free?", "Does X need a card?",
 * and "What are X's limits?".
 */
export function buildOfferFaqItems(offer: Offer, category?: Category): SeoFaqItem[] {
  const name = offer.identity.name;
  const cardRule = offer.access.requirements.card_required;
  const cardAnswer =
    cardRule === 'not_required'
      ? `Yes. ${name} is free without a credit or debit card to get started according to FreeStack's catalog metadata.`
      : cardRule === 'required'
        ? `No. ${name} requires a payment card for account verification or billing protection even on its free plan.`
        : `Payment card requirements for ${name} are not explicitly confirmed in public documentation; verify on ${offer.identity.provider}'s official pricing page before signing up.`;

  const limitsSummary =
    offer.access.free_limits.length > 0
      ? offer.access.free_limits
          .slice(0, 4)
          .map(
            (l) =>
              `${l.name}: ${l.value === null ? 'Free' : String(l.value)}${l.period ? ` (${l.period})` : ''}`
          )
          .join('; ')
      : `${offer.classification.pricing_model.replace(/_/g, ' ')} access under ${offer.identity.provider}'s published free terms`;

  const validityType = offer.access.validity.type.replace(/_/g, ' ');
  const durationSuffix = offer.access.validity.duration
    ? ` (${offer.access.validity.duration})`
    : '';
  const expiryAnswer =
    offer.access.validity.type === 'ongoing'
      ? `${name} is categorized as ${validityType}${durationSuffix} access under the ${offer.classification.pricing_model.replace(/_/g, ' ')} model, though providers may update quotas at any time.`
      : `${name} has ${validityType}${durationSuffix} validity. Check the official pricing page linked on FreeStack for current renewal or expiration rules.`;

  return [
    {
      question: `Is ${name} free without a credit card?`,
      answer: cardAnswer,
    },
    {
      question: `What are the free tier limits for ${name}?`,
      answer: `${name} (${category?.name ?? offer.classification.category}) includes: ${limitsSummary}.`,
    },
    {
      question: `Does ${name} free access expire?`,
      answer: expiryAnswer,
    },
  ];
}
