import type {
  Offer,
  PricingModel,
  RequirementState,
  ValidityType,
} from '../../types/resource.ts';
import {
  extractExtraRequirements,
  extractStructuredQuotas,
} from './offerStructuredFacts.ts';

/**
 * Deterministic generosity label for a verified offer's free tier.
 *
 * Rules are first-match-wins and read ONLY existing structured fields
 * (access.free_limits / quotas, card rule, validity, pricing model,
 * restrictions). Unknown is never guessed up to "not_required".
 *
 * Generous = ongoing (or credit_based without an end date) + card not_required
 *            + at least one documented quota + no known blocker.
 */

export type TierGenerosity = 'Generous' | 'Moderate' | 'Limited' | 'Unknown';

export interface TierVerdict {
  label: TierGenerosity;
  card: RequirementState;
  validity: ValidityType;
  hasQuota: boolean;
  blockers: string[];
  reasons: string[];
}

const PAID_BLOCKER_RE = /\b(paid|paywall|upgrade to paid|expires|expiration|trial only|requires payment)\b/i;

function hasPaidBlocker(offer: Offer): boolean {
  const text = [
    ...(offer.access.restrictions ?? []),
    offer.access.requirements.payment_method_notes ?? '',
    offer.eligibility.conditions ?? '',
  ]
    .join(' ')
    .toLowerCase();
  return PAID_BLOCKER_RE.test(text);
}

function isTrialOrFixedExpiry(offer: Offer): boolean {
  const v = offer.access.validity.type;
  return (
    v === 'trial_period' || (v === 'fixed_period' && !!offer.access.end_date)
  );
}

function blockerReasons(offer: Offer): string[] {
  const reasons: string[] = [];
  const card = offer.access.requirements.card_required ?? 'unknown';
  const validity = offer.access.validity.type;

  if (hasPaidBlocker(offer)) reasons.push('paid restriction or expiry noted');
  if (card === 'required') reasons.push('credit card required');
  if (card === 'unknown') reasons.push('card rule not stated');
  if (validity === 'trial_period') reasons.push('time-limited trial');
  if (validity === 'fixed_period' && offer.access.end_date) {
    reasons.push('fixed-period free access with end date');
  }
  return reasons;
}

/**
 * Classify a single verified offer into a generosity tier.
 *
 * Generous = ongoing (or credit_based without end date) + card not_required
 *            + documented quota + no paid/trial/fixed-expiry blocker.
 * Moderate = permanently free tier (free_tier/completely_free/open_source),
 *            ongoing, no paid blocker, not a trial/fixed expiry (card may be
 *            required or unknown).
 * Limited  = some documented free access but constrained.
 * Unknown  = insufficient structured data to label honestly.
 */
export function classifyTierGenerosity(offer: Offer): TierVerdict {
  const card = offer.access.requirements.card_required ?? 'unknown';
  const validity = offer.access.validity.type;
  const quotas = extractStructuredQuotas(offer);
  const hasQuota = Object.values(quotas).some((v) => v != null);
  const pricing = offer.classification.pricing_model;
  const blockers = blockerReasons(offer);
  const paidBlocker = hasPaidBlocker(offer);
  const trialOrFixed = isTrialOrFixedExpiry(offer);
  const reasons: string[] = [];

  // Generous: strict — ongoing, no card, quota, no paid/trial/fixed-expiry blocker
  const isOngoing =
    validity === 'ongoing' ||
    (validity === 'credit_based' && !offer.access.end_date);
  if (
    isOngoing &&
    card === 'not_required' &&
    hasQuota &&
    !paidBlocker &&
    !trialOrFixed
  ) {
    reasons.push('ongoing free tier, no credit card, documented quota');
    return { label: 'Generous', card, validity, hasQuota, blockers, reasons };
  }

  // Moderate: permanently free tier, ongoing, no paid blocker, not trial/fixed
  // expiry. A card may be required or unknown; that is noted but does not block.
  if (
    (pricing === 'free_tier' ||
      pricing === 'completely_free' ||
      pricing === 'open_source') &&
    validity === 'ongoing' &&
    !paidBlocker &&
    !trialOrFixed
  ) {
    reasons.push('permanently free tier');
    return { label: 'Moderate', card, validity, hasQuota, blockers, reasons };
  }

  // Limited: some documented free access but constrained by card, expiry,
  // missing quota, or a paid/trial restriction.
  if (offer.access.free_limits.length > 0) {
    reasons.push('documented free limit');
    return { label: 'Limited', card, validity, hasQuota, blockers, reasons };
  }

  return {
    label: 'Unknown',
    card,
    validity,
    hasQuota,
    blockers,
    reasons: ['insufficient structured data to label'],
  };
}

/**
 * Deterministic student-tier badge for /students cards.
 * First-match-wins on structured fields only:
 * - Student Credits: free_credits / student_exclusive pricing, or an
 *   exclusive student benefit whose free access is credit-based.
 * - Free Plan: everything else (free_tier, completely_free, open_source,
 *   freemium, or unknown pricing) — the plan itself is free; any student
 *   verification is shown separately by the Student ID badge.
 */
export function getStudentTierBadge(offer: Offer): 'Student Credits' | 'Free Plan' {
  const pricing = offer.classification.pricing_model;
  if (pricing === 'free_credits' || pricing === 'student_exclusive') {
    return 'Student Credits';
  }
  if (
    offer.eligibility.student_access === 'exclusive' &&
    offer.access.validity.type === 'credit_based'
  ) {
    return 'Student Credits';
  }
  return 'Free Plan';
}

export function formatGenerosityLabel(label: TierGenerosity): string {
  switch (label) {
    case 'Generous':
      return 'Generous free tier';
    case 'Moderate':
      return 'Moderate free tier';
    case 'Limited':
      return 'Limited free tier';
    default:
      return 'Free tier';
  }
}

export function formatGenerosityBadge(label: TierGenerosity): {
  label: string;
  color: string;
} {
  switch (label) {
    case 'Generous':
      return { label: 'Generous', color: '#1b8a44' };
    case 'Moderate':
      return { label: 'Moderate', color: '#b88200' };
    case 'Limited':
      return { label: 'Limited', color: '#c95c06' };
    default:
      return { label: 'Unknown', color: '#e5e2db' };
  }
}

/**
 * Aggregates generosity across a set of verified offers for a collection lead.
 * Counts are computed dynamically from structured fields only; never hard-coded.
 */
export interface CollectionGenerosityRollup {
  total: number;
  generous: number;
  moderate: number;
  limited: number;
  unknown: number;
  noCard: number;
  cardRequired: number;
  cardUnknown: number;
  hasTrial: boolean;
  hasFixedPeriod: boolean;
}

export function rollupCollectionGenerosity(offers: readonly Offer[]): CollectionGenerosityRollup {
  const rollup: CollectionGenerosityRollup = {
    total: offers.length,
    generous: 0,
    moderate: 0,
    limited: 0,
    unknown: 0,
    noCard: 0,
    cardRequired: 0,
    cardUnknown: 0,
    hasTrial: false,
    hasFixedPeriod: false,
  };

  for (const offer of offers) {
    const verdict = classifyTierGenerosity(offer);
    switch (verdict.label) {
      case 'Generous':
        rollup.generous += 1;
        break;
      case 'Moderate':
        rollup.moderate += 1;
        break;
      case 'Limited':
        rollup.limited += 1;
        break;
      default:
        rollup.unknown += 1;
        break;
    }

    const card = offer.access.requirements.card_required ?? 'unknown';
    if (card === 'not_required') rollup.noCard += 1;
    else if (card === 'required') rollup.cardRequired += 1;
    else rollup.cardUnknown += 1;

    if (offer.access.validity.type === 'trial_period') rollup.hasTrial = true;
    if (offer.access.validity.type === 'fixed_period') rollup.hasFixedPeriod = true;
  }

  return rollup;
}

/**
 * Human-readable, dynamically computed trial/credit wording for a collection
 * lead. Never claims "zero trial bait" when any matching offer is a trial or
 * fixed-period offer.
 */
export function collectionTrialWording(rollup: CollectionGenerosityRollup): string {
  const { total, hasTrial, hasFixedPeriod, noCard, cardRequired, cardUnknown } = rollup;

  if (total === 0) return 'No verified free resources match this collection yet.';

  const trialBits: string[] = [];
  if (hasTrial) trialBits.push('time-limited trials');
  if (hasFixedPeriod) trialBits.push('fixed-period offers');
  const trialNote =
    trialBits.length > 0
      ? `; some entries are ${trialBits.join(' and ')}`
      : '; all entries are ongoing free tiers';

  const cardBits: string[] = [];
  if (noCard > 0) cardBits.push(`${noCard} no credit card`);
  if (cardRequired > 0) cardBits.push(`${cardRequired} card required`);
  if (cardUnknown > 0) cardBits.push(`${cardUnknown} card rule unstated`);
  const cardNote = cardBits.length > 0 ? ` (${cardBits.join(', ')})` : '';

  return `${total.toLocaleString('en-US')} verified free resources${cardNote}${trialNote}.`;
}
