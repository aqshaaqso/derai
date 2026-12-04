// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import {
  demographics,
  issues,
  media,
  members,
  mentions,
  parties,
  platformSpecs,
  provinceRanking,
  provinces,
  summary,
} from './data';
import {
  classifyRegionalSentiment,
  competitorElectability,
  computeMemberKpis,
  countUniqueInstagramHashtags,
  defaultCampaigns,
  defaultFiguresForParty,
  defaultKpiWeights,
  defaultRegistrationsForParty,
  defaultRssSources,
  defaultSlangGlossary,
  defaultTopics,
  detectCrisisAnomalies,
  evaluateCampaign,
  evaluationBenchmark1000,
  figurePopularity,
  forecastIssueTrend,
  mapInfluencers,
  narrativeClusters,
  onlineNewsFeed,
} from './analytics';
import { graphData } from './Graph';
import {
  commit,
  defaultPlaybooks,
  evaluatePlaybooks,
  generateAgentReport,
  newCase,
  readCases,
  transitionAgentReport,
} from './responses';
import {
  clearMemoryStore,
  computeEconomics,
  featureMatrix,
  rbacCapabilities,
  readTenantState,
  tenants,
  writeTenantState,
} from './tenant';

afterEach(() => {
  sessionStorage.clear();
  clearMemoryStore();
});

it('shares consistent counts, exposure and audience data across views', () => {
  expect(parties).toHaveLength(24);
  expect(new Set(provinces.map(p => p.id)).size).toBe(38);
  expect(new Set(mentions.map(post => post.id)).size).toBe(mentions.length);
  for (const id of ['11', '18']) {
    const ranking = provinceRanking(id, 30);
    expect(ranking.length).toBeGreaterThanOrEqual(10);
    expect(ranking[0].exposure).toBeGreaterThanOrEqual(ranking[1].exposure);
    expect(ranking.find(p => p.id === 14)?.exposure).toBe(summary(14, 30, id).exposure);
    const total = ranking.reduce((n, row) => n + row.count, 0);
    const demo = demographics(id, 30);
    expect(demo.gender.reduce((a, b) => a + b, 0)).toBe(total);
    expect(demo.age.reduce((a, b) => a + b, 0)).toBe(total);
    expect(demo.excludedInstagramHashtag).toBeGreaterThan(0);
    expect(demo.confidence.gender).toBeGreaterThan(0.6);
  }
  const current = mentions.filter(p => p.party === 14 && p.day < 30).reduce((n, p) => n + p.reach, 0);
  const past = mentions.filter(p => p.party === 14 && p.day >= 30).reduce((n, p) => n + p.reach, 0);
  expect(summary(14, 30)).toMatchObject({ exposure: current, delta: (current - past) / past });
});

it('covers all 6 official channels (incl. Threads and Facebook) without IG hashtag usernames', () => {
  expect(media).toEqual(['Berita daring', 'X', 'YouTube', 'Threads', 'Instagram', 'Facebook']);
  expect(platformSpecs).toHaveLength(6);
  const igHashtagPosts = mentions.filter(m => m.medium === 'Instagram' && !m.isOwnAccount);
  expect(igHashtagPosts.length).toBeGreaterThan(0);
  expect(igHashtagPosts.every(m => !m.hasUsername && m.authorHandle === null)).toBe(true);
  const fbPosts = mentions.filter(m => m.medium === 'Facebook');
  expect(fbPosts.length).toBeGreaterThan(0);
  expect(fbPosts.every(m => m.isOwnAccount)).toBe(true);
  expect(countUniqueInstagramHashtags(defaultTopics)).toBeLessThanOrEqual(30);
});

it('validates review roles and retains revisions and outcome', () => {
  const entry = newCase(issues(14, 30)[0]);
  const pending = commit(entry, 'Analis', { type: 'submit', draft: entry.draft });
  expect(() => commit(entry, 'Analis', { type: 'submit', draft: entry.draft })).toThrow();
  expect(() => commit(pending, 'Analis', { type: 'approve', note: '' })).toThrow();
  expect(() => commit(pending, 'Peninjau', { type: 'reject', note: '  ' })).toThrow();
  expect(() => commit(pending, 'Peninjau', { type: 'revise', note: '' })).toThrow();
  const revision = commit(pending, 'Peninjau', { type: 'revise', note: 'Perjelas jadwal' });
  const resubmit = commit(revision, 'Analis', {
    type: 'submit',
    draft: { ...entry.draft, alternative: 'Jadwal dan rujukan' },
  });
  const approved = commit(resubmit, 'Peninjau', { type: 'approve', note: '' });
  const prepared = commit(approved, 'Analis', { type: 'prepare', note: '' });
  commit(prepared, 'Analis', { type: 'finish', note: 'Simulasi ditinjau' });
  expect(readCases()[0]).toMatchObject({ status: 'Selesai', result: 'Simulasi ditinjau' });
  expect(readCases()[0].versions).toHaveLength(2);
  const other = newCase(issues(14, 30)[1]);
  const review = commit(other, 'Analis', { type: 'submit', draft: other.draft });
  expect(commit(review, 'Peninjau', { type: 'reject', note: 'Bukti kurang' }).status).toBe('Ditolak');
});

it('isolates multi-tenant storage and enforces RBAC + Feature #7 out-of-scope policy', () => {
  const [tA, tB] = tenants;
  writeTenantState(tA.id, 'topics', ['topik-khusus-A']);
  expect(readTenantState<string[]>(tA.id, 'topics', [])).toEqual(['topik-khusus-A']);
  expect(readTenantState<string[]>(tB.id, 'topics', [])).toEqual([]);

  const issueA = newCase(issues(14, 30)[0]);
  commit(issueA, 'Analis', { type: 'submit', draft: issueA.draft }, tA.id);
  expect(readCases(tA.id)).toHaveLength(1);
  expect(readCases(tB.id)).toHaveLength(0);

  expect(rbacCapabilities('Admin Tenant').canEditWeights).toBe(true);
  expect(rbacCapabilities('Analis').canEditWeights).toBe(false);
  expect(rbacCapabilities('Pimpinan').canApproveReport).toBe(true);

  const scoped = featureMatrix.filter(f => f.origin !== 'Di luar lingkup');
  expect(scoped).toHaveLength(17);
  expect(featureMatrix.find(f => f.no === 7)?.origin).toBe('Di luar lingkup');
});

it('matches exact COGS, break-even, and margin calculations from the specification', () => {
  const at10 = computeEconomics(10, 350_000_000);
  expect(at10.breakEvenClients).toBe(5);
  expect(Math.round(at10.grossMargin * 100)).toBe(33);
  expect(at10.requiresXEnterprise).toBe(false);

  const at20 = computeEconomics(20, 350_000_000);
  expect(Math.round(at20.grossMargin * 100)).toBe(47);

  const at65 = computeEconomics(65, 350_000_000);
  expect(at65.requiresXEnterprise).toBe(true);
});

it('creates consistent fictional members and graph relations per party', () => {
  expect(members(14)[0].job).toBe('Ketua Umum');
  expect(members(14).every(m => m.aligned <= m.activities.length)).toBe(true);
  expect(graphData(14, true)).toEqual(graphData(14, true));
  expect(graphData(14, true)).not.toEqual(graphData(2, true));
  expect(graphData(14, true)).not.toEqual(graphData(14, false));
});

it('centers Person Graph on the selected member and contains only their related people', () => {
  const people = members(14);
  const target = people[3];
  const graph = graphData(14, true, target.id);
  expect(graph.nodes[0]).toMatchObject({ id: target.id, name: target.name, x: 400, y: 198 });
  expect(graph.edges.length).toBeGreaterThan(0);
  expect(graph.edges.every(edge => edge.from === target.id || edge.to === target.id)).toBe(true);
  expect(graph.nodes.every(node => people.some(row => row.id === node.id && row.name === node.name))).toBe(true);
  expect(graph.nodes.length).toBe(graph.edges.length + 1);
});

it('includes all parties in paginated spatial results, with unobserved local parties after observed results', () => {
  const ranking = provinceRanking('18', 30, true);
  expect(ranking).toHaveLength(parties.length);
  expect(ranking[0].id).toBe(provinceRanking('18', 30)[0].id);
  for (const row of ranking.slice(-6)) expect(row).toMatchObject({ local: true, count: 0, exposure: 0 });
});

it('categorizes each observed mention into one sentiment and one simulated emotion', () => {
  const result = summary(14, 30);
  expect(result.count).toBeGreaterThan(0);
  expect(result.sentiments.reduce((sum, count) => sum + count, 0)).toBe(result.count);
  expect(result.emotions.reduce((sum, count) => sum + count, 0)).toBe(result.count);
  expect(result.emotions.filter(Boolean).length).toBeGreaterThan(3);
});

it('supports cluster rename/merge (F12) and regional/slang/sarcasm sentiment (F13)', () => {
  const base = narrativeClusters(14, 30);
  expect(base).toHaveLength(5);
  const merged = narrativeClusters(14, 30, {
    renames: { 'cl-0': 'Narasi Utama Warga' },
    merges: { 'cl-3': 'cl-0' },
  });
  expect(merged).toHaveLength(4);
  expect(merged.find(c => c.id === 'cl-0')?.title).toBe('Narasi Utama Warga');
  expect(merged.reduce((s, c) => s + c.size, 0)).toBe(base.reduce((s, c) => s + c.size, 0));

  const jv = classifyRegionalSentiment('Matur nuwun program apik banget', defaultSlangGlossary);
  expect(jv.detectedLanguage).toBe('jv');
  expect(jv.label).toBe('Positif');

  const su = classifyRegionalSentiment('Punten lieur teu aya beja jadwalna', defaultSlangGlossary);
  expect(su.detectedLanguage).toBe('su');
  expect(su.label).toBe('Negatif');

  const sarcasm = classifyRegionalSentiment('Mantul banget sih tapi malah zonk terus', defaultSlangGlossary);
  expect(sarcasm.sarcasmDetected).toBe(true);
  expect(sarcasm.label).toBe('Negatif');

  expect(evaluationBenchmark1000.totalLabeled).toBe(1000);
  expect(evaluationBenchmark1000.byLanguage.reduce((s, r) => s + r.samples, 0)).toBe(1000);
});

it('runs playbook evaluation (F4) and enforces manual approval before sending agent reports (F5)', () => {
  const evals = evaluatePlaybooks(14, 30, defaultPlaybooks, true, issues(14, 30));
  expect(evals).toHaveLength(defaultPlaybooks.length);

  const report = generateAgentReport({
    partyId: 14,
    days: 30,
    template: 'Harian',
    topClusterTitle: 'Kecepatan tindak lanjut',
    topClusterShare: 0.35,
    topFigureName: 'Ari Naratama',
    topFigureIndex: 72.4,
    anomalyCount: 1,
    evidence: mentions.filter(m => m.party === 14).slice(0, 3),
    actorRole: 'Analis',
  });
  expect(() => transitionAgentReport(report, 'Analis', 'send', '', ['Telegram Bot'])).toThrow();
  const submitted = transitionAgentReport(report, 'Analis', 'submit');
  expect(() => transitionAgentReport(submitted, 'Analis', 'approve')).toThrow();
  const approved = transitionAgentReport(submitted, 'Peninjau', 'approve', 'Angka valid');
  const sent = transitionAgentReport(approved, 'Analis', 'send', '', ['WhatsApp BSP', 'Telegram Bot']);
  expect(sent.status).toBe('Terkirim');
  expect(sent.sentVia).toEqual(['WhatsApp BSP', 'Telegram Bot']);
});

it('computes KPI consent gate (F9), crisis anomalies (F11), forecast bounds (F17), campaign lift (F16), and influencer coverage (F14)', () => {
  const regs = defaultRegistrationsForParty(14);
  const kpis = computeMemberKpis(14, defaultKpiWeights, regs);
  expect(kpis.some(k => k.reg.consentGiven && k.kpiScore !== null)).toBe(true);
  expect(kpis.some(k => !k.reg.consentGiven && k.kpiScore === null)).toBe(true);

  const anom = detectCrisisAnomalies(14, 30);
  expect(anom.baselineReady).toBe(true);
  expect(anom.series).toHaveLength(30);

  const fc = forecastIssueTrend(14, 7);
  expect(fc.forecast).toHaveLength(7);
  expect(fc.forecast.every(pt => pt.volumeLow <= pt.volumePoint && pt.volumePoint <= pt.volumeHigh)).toBe(true);

  const cmp = evaluateCampaign(14, defaultCampaigns[0]);
  expect(cmp.externalEvents.length).toBeGreaterThan(0);

  const inf = mapInfluencers(14, 30);
  expect(inf.locationCoverage).toBeGreaterThan(0);
  expect(inf.locationCoverage).toBeLessThanOrEqual(1);

  const figs = figurePopularity(defaultFiguresForParty(14), 30);
  expect(figs[0].compositeIndex).toBeGreaterThanOrEqual(figs[figs.length - 1].compositeIndex);

  const elec = competitorElectability([14, 2, 3], 30);
  expect(elec.series).toHaveLength(3);

  const news = onlineNewsFeed(14, 30, defaultRssSources);
  expect(news.items.length).toBeGreaterThan(0);
  expect(news.comparison).toHaveLength(3);
});
