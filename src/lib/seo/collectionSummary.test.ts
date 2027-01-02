import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCollectionLead,
  buildCollectionMarkdown,
  buildCollectionSummaries,
  buildStudentsLead,
} from './collectionSummary.ts';
import { selectMcpEditorialPicks, type SeoCollectionDefinition } from './collections.ts';
import type { Offer } from '../../types/resource.ts';

const collection: SeoCollectionDefinition = {
  slug: 'free-llm-apis',
  name: 'Free AI & LLM APIs',
  shortLabel: 'Free LLM APIs',
  title: 'Free AI & LLM APIs Without Credit Card | FreeStack',
  description: 'Compare free LLM APIs with no credit card required.',
  heroEyebrow: 'Zero-Cost AI Inference',
  heroHeading: 'Free AI & LLM APIs With No Credit Card',
  heroSummary: 'Summary.',
  editorialIntro: 'Intro.',
  apiQueryString: 'category=ai-ml&card=not_required&sort=relevance',
  accentColor: 'bubblegum-pink',
  keywords: [],
  relatedSlugs: [],
  faqs: [],
  matchesOffer: () => true,
};

function offer(overrides: Partial<Offer> = {}): Offer {
  return {
    schema_version: '1.0.0',
    identity: {
      id: 'o1',
      name: 'Test API',
      slug: 'test-api',
      provider: 'TestCo',
      logo_url: null,
    },
    classification: {
      category: 'ai-ml',
      subcategory: 'Inference APIs',
      resource_type: 'api',
      pricing_model: 'free_tier',
      tags: [],
    },
    description: 'A test API.',
    access: {
      free_limits: [{ name: 'RPM', value: '100 rpm', period: '' }],
      quotas: {},
      requirements: {
        account_required: 'not_required',
        card_required: 'not_required',
        payment_method_notes: null,
      },
      validity: { type: 'ongoing', duration: null, auto_renewal: null },
      end_date: null,
      restrictions: [],
    },
    eligibility: { student_access: 'eligible', regions: [], conditions: null },
    links: { official: 'https://example.com' },
    evidence: { sources: [], claims: [] },
    verification: { status: 'verified', last_verified_at: '2026-12-20', notes: null },
    metadata: { created_at: '2026-12-01', updated_at: '2026-12-20' },
    ...overrides,
  } as Offer;
}

test('buildCollectionLead: dynamic lead with generous count and no-card count', () => {
  const matches = [offer(), offer({ identity: { ...offer().identity, slug: 'api-2', name: 'API 2' } })];
  const lead = buildCollectionLead(collection, matches);
  assert.equal(lead.rollup.total, 2);
  assert.equal(lead.rollup.generous, 2);
  assert.equal(lead.rollup.noCard, 2);
  assert.ok(lead.html.includes('Free AI & LLM APIs:'));
  assert.ok(lead.html.includes('2 generous'));
  assert.ok(lead.html.includes('2 need no credit card'));
});

test('buildCollectionLead: mentions trials when present, never zero trial bait', () => {
  const matches = [
    offer(),
    offer({
      identity: { ...offer().identity, slug: 'api-2' },
      access: { ...offer().access, validity: { type: 'trial_period', duration: '14d', auto_renewal: null }, end_date: '2027-01-01' },
    }),
  ];
  const lead = buildCollectionLead(collection, matches);
  assert.ok(lead.html.includes('time-limited or fixed-period'), `Got: ${lead.html}`);
  assert.ok(!lead.html.includes('zero trial bait'), `Should not claim zero trial bait: ${lead.html}`);
});

test('buildCollectionMarkdown: caps at maxRows, ends with total + attribution', () => {
  const many: Offer[] = [];
  for (let i = 0; i < 25; i += 1) {
    many.push(offer({ identity: { ...offer().identity, slug: `api-${i}`, name: `API ${i}` } }));
  }
  const md = buildCollectionMarkdown(collection, many, 20);
  const rows = (md.match(/\| \[API \d+/g) ?? []);
  assert.equal(rows.length, 20, `Expected 20 rows, got ${rows.length}`);
  assert.ok(md.includes('Total verified rows: 25'));
  assert.ok(md.includes('Source: [The FreeStack]('));
  assert.ok(md.includes('/collections/free-llm-apis'));
});

test('buildCollectionMarkdown: totalOverride carries the full collection total', () => {
  const loaded = [offer()];
  const md = buildCollectionMarkdown(collection, loaded, 20, 8438);
  assert.ok(md.includes('Total verified rows: 8,438'), `Got: ${md.split('\n')[4]}`);
  assert.ok(md.includes('showing 1'));
});

test('buildCollectionSummaries: verified-only matching totals + students entry', () => {
  const studentOffer = offer();
  (studentOffer.classification as any).category = 'student-benefits';
  const needsReview = offer({
    identity: { ...offer().identity, slug: 'api-2' },
    verification: { status: 'needs_review', last_verified_at: '2026-12-20', notes: null },
  } as any);
  const file = buildCollectionSummaries([offer(), needsReview, studentOffer], [collection]);
  assert.equal(file.collections['free-llm-apis'].total, 2, 'needs_review must be excluded');
  assert.equal(file.students.total, 1);
  assert.ok(file.students.plain.includes('1 verified free resources'));
});

test('buildStudentsLead: verified student-benefits only', () => {
  const a = offer();
  (a.classification as any).category = 'student-benefits';
  const b = offer();
  (b.classification as any).category = 'ai-ml';
  const lead = buildStudentsLead([a, b]);
  assert.equal(lead.total, 1);
});

test('selectMcpEditorialPicks: requires verified MCP status and substantiated HTTPS evidence', () => {
  const withEvidence = offer({
    identity: { ...offer().identity, slug: 'github-mcp-server', name: 'GitHub MCP' },
    classification: { ...offer().classification, category: 'mcp' },
    access: { ...offer().access, requirements: { ...offer().access.requirements, card_required: 'unknown' } },
    evidence: {
      sources: [{ id: 's1', url: 'https://github.com/github/github-mcp-server', source_type: 'official_repo', checked_at: '2026-12-10' }],
      claims: [{ source_id: 's1', field_path: 'links.official', quote: 'Official repo', confidence: 'high' }],
    },
  });
  const missingEvidence = offer({
    identity: { ...offer().identity, slug: 'filesystem-mcp', name: 'Filesystem MCP' },
    classification: { ...offer().classification, category: 'mcp' },
    evidence: { sources: [], claims: [] },
  });
  const picks = selectMcpEditorialPicks([withEvidence, missingEvidence]);
  assert.equal(picks.length, 1);
  assert.equal(picks[0].view.slug, 'github-mcp-server');
  assert.equal(picks[0].view.cardRequired, 'unknown');
  assert.deepEqual(selectMcpEditorialPicks([]), []);

  const mcpCol: SeoCollectionDefinition = { ...collection, slug: 'best-free-mcp-servers' };
  const file = buildCollectionSummaries([withEvidence, missingEvidence], [mcpCol]);
  assert.equal(file.collections['best-free-mcp-servers'].editorialPicks?.length, 1);
  assert.equal(file.collections['best-free-mcp-servers'].editorialPicks?.[0].slug, 'github-mcp-server');
});
