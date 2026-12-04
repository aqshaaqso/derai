import {
  clusterTemplates,
  dayAt,
  languageCodes,
  media,
  members,
  mentionsByParty,
  parties,
  partyById,
  provinces,
  random,
  summary,
  themes,
  type LanguageCode,
  type Medium,
  type Mention,
} from './data';

/* ============================================================
 * Fitur 1: Manajemen Topik & Konektor API Resmi
 * ============================================================ */
export type MonitoredTopic = {
  id: string;
  name: string;
  keywords: string[];
  hashtags: string[];
  platforms: Medium[];
  scheduleMinutes: number;
  sharedAcrossTenants: boolean;
  active: boolean;
  baselineDays: number;
  spamFiltered: number;
  duplicatesRemoved: number;
};

export const defaultTopics: MonitoredTopic[] = [
  {
    id: 'top-1',
    name: 'Tindak lanjut aspirasi warga',
    keywords: ['aspirasi warga', 'reses', 'balai warga', 'pengaduan publik'],
    hashtags: ['#AspirasiWarga', '#DengarRakyat', '#SerapAspirasi', '#LayananPublik', '#ForumWarga'],
    platforms: ['X', 'YouTube', 'Threads', 'Instagram', 'Facebook', 'Berita daring'],
    scheduleMinutes: 15,
    sharedAcrossTenants: true,
    active: true,
    baselineDays: 60,
    spamFiltered: 412,
    duplicatesRemoved: 289,
  },
  {
    id: 'top-2',
    name: 'Transparansi jadwal & anggaran program',
    keywords: ['jadwal program', 'transparansi anggaran', 'realisasi kerja'],
    hashtags: ['#TransparansiProgram', '#KerjaNyata', '#LaporanPublik', '#KawalProgram'],
    platforms: ['X', 'YouTube', 'Instagram', 'Berita daring'],
    scheduleMinutes: 30,
    sharedAcrossTenants: true,
    active: true,
    baselineDays: 45,
    spamFiltered: 218,
    duplicatesRemoved: 164,
  },
  {
    id: 'top-3',
    name: 'Akses layanan komunitas daerah',
    keywords: ['layanan komunitas', 'posko warga', 'bantuan daerah', 'umkm lokal'],
    hashtags: ['#LayananKomunitas', '#UMKMDaerah', '#PoskoWarga', '#GotongRoyong'],
    platforms: ['X', 'YouTube', 'Threads', 'Instagram', 'Facebook'],
    scheduleMinutes: 60,
    sharedAcrossTenants: false,
    active: true,
    baselineDays: 19,
    spamFiltered: 96,
    duplicatesRemoved: 71,
  },
];

export function countUniqueInstagramHashtags(topics: MonitoredTopic[]): number {
  const unique = new Set<string>();
  for (const t of topics) {
    if (!t.active || !t.platforms.includes('Instagram')) continue;
    for (const h of t.hashtags) {
      const clean = h.trim().toLowerCase().replace(/^#/, '');
      if (clean) unique.add(clean);
    }
  }
  return unique.size;
}

/* ============================================================
 * Fitur 15: Pemantauan Media Daring & Portal Berita (RSS)
 * ============================================================ */
export type RssSource = {
  id: string;
  name: string;
  feedUrl: string;
  type: 'RSS Portal' | 'Google News';
  paywalled: boolean;
  active: boolean;
  articles7d: number;
  dedupRemoved: number;
};

export const defaultRssSources: RssSource[] = [
  { id: 'rss-1', name: 'Kompas Nasional', feedUrl: 'https://rss.kompas.com/nasional', type: 'RSS Portal', paywalled: false, active: true, articles7d: 142, dedupRemoved: 23 },
  { id: 'rss-2', name: 'Tempo Politik', feedUrl: 'https://rss.tempo.co/nasional', type: 'RSS Portal', paywalled: true, active: true, articles7d: 88, dedupRemoved: 14 },
  { id: 'rss-3', name: 'Antara News', feedUrl: 'https://www.antaranews.com/rss/politik.xml', type: 'RSS Portal', paywalled: false, active: true, articles7d: 195, dedupRemoved: 41 },
  { id: 'rss-4', name: 'CNN Indonesia', feedUrl: 'https://www.cnnindonesia.com/nasional/rss', type: 'RSS Portal', paywalled: false, active: true, articles7d: 121, dedupRemoved: 19 },
  { id: 'rss-5', name: 'Detik News', feedUrl: 'https://rss.detik.com/index.php/detikcom_nasional', type: 'RSS Portal', paywalled: false, active: true, articles7d: 164, dedupRemoved: 37 },
  { id: 'rss-6', name: 'Google News Topik Politik ID', feedUrl: 'https://news.google.com/rss/search?hl=id&gl=ID', type: 'Google News', paywalled: false, active: true, articles7d: 248, dedupRemoved: 86 },
];

export type NewsItem = {
  id: string;
  sourceName: string;
  sourceUrl: string;
  date: string;
  topic: number;
  topicTitle: string;
  clusterTitle: string;
  sentiment: number;
  paywalled: boolean;
  headline: string;
  summaryOnly: string;
  reach: number;
};

export function onlineNewsFeed(party: number, days: number, sources: RssSource[]) {
  const activeSources = sources.filter(s => s.active);
  const p = partyById(party);
  const sourcePosts = (mentionsByParty.get(party) ?? []).filter(m => m.day < days);
  const newsPosts = sourcePosts.filter(m => m.medium === 'Berita daring');
  const socialPosts = sourcePosts.filter(m => m.medium !== 'Berita daring');

  const items: NewsItem[] = activeSources.length
    ? newsPosts
        .slice()
        .sort((a, b) => a.day - b.day || b.reach - a.reach)
        .slice(0, 18)
        .map((post, i) => {
          const src = activeSources[(i + party) % activeSources.length];
          const cluster = clusterTemplates[post.cluster];
          const tone =
            post.sentiment === 2
              ? 'Publik Soroti'
              : post.sentiment === 0
                ? 'Laporan Positif:'
                : 'Pembaruan Agenda:';
          return {
            id: `news-${post.id}`,
            sourceName: src.name,
            sourceUrl: `${src.feedUrl.split('/rss')[0]}/artikel/${post.id}`,
            date: dayAt(post.day),
            topic: post.topic,
            topicTitle: themes[post.topic],
            clusterTitle: cluster.title,
            sentiment: post.sentiment,
            paywalled: src.paywalled,
            headline: `${tone} ${themes[post.topic]} ${p.name}`,
            summaryOnly: src.paywalled
              ? `Ringkasan metadata RSS (artikel berbayar/paywall — isi penuh tidak diambil). Topik utama: ${cluster.title.toLowerCase()}.`
              : `${post.text} Disimpan hanya sebagai ringkasan (bukan salinan utuh artikel) sesuai hak cipta.`,
            reach: post.reach,
          };
        })
    : [];

  const comparison = themes.map((title, topic) => {
    const nRows = newsPosts.filter(m => m.topic === topic);
    const sRows = socialPosts.filter(m => m.topic === topic);
    const nNeg = nRows.length ? nRows.filter(m => m.sentiment === 2).length / nRows.length : 0;
    const sNeg = sRows.length ? sRows.filter(m => m.sentiment === 2).length / sRows.length : 0;
    return {
      topic,
      title,
      newsCount: nRows.length,
      socialCount: sRows.length,
      newsNegShare: nNeg,
      socialNegShare: sNeg,
    };
  });

  return {
    items,
    newsCount: newsPosts.length,
    socialCount: socialPosts.length,
    comparison,
  };
}

/* ============================================================
 * Fitur 12: Pengelompokan Narasi Otomatis (Embedding + Rename/Merge)
 * ============================================================ */
export type ClusterOverrides = {
  renames: Record<string, string>;
  merges: Record<string, string>; // sourceClusterId -> targetClusterId
};

export const emptyClusterOverrides: ClusterOverrides = { renames: {}, merges: {} };

export type NarrativeCluster = {
  id: string;
  title: string;
  originalIds: string[];
  size: number;
  share: number;
  sentiments: [number, number, number];
  cohesion: number;
  keywords: string[];
  summaryText: string;
  samples: Mention[];
};

export function resolveClusterId(id: string, merges: Record<string, string>): string {
  let curr = id;
  const seen = new Set<string>();
  while (merges[curr] && !seen.has(curr)) {
    seen.add(curr);
    curr = merges[curr];
  }
  return curr;
}

export function narrativeClusters(
  party: number,
  days: number,
  overrides: ClusterOverrides = emptyClusterOverrides,
): NarrativeCluster[] {
  const posts = (mentionsByParty.get(party) ?? []).filter(m => m.day < days);
  const total = posts.length;
  const grouped = new Map<
    string,
    {
      originalIds: Set<string>;
      posts: Mention[];
      keywords: Set<string>;
      baseTitles: string[];
    }
  >();

  for (const tmpl of clusterTemplates) {
    const rawId = `cl-${tmpl.key}`;
    const targetId = resolveClusterId(rawId, overrides.merges);
    const entry = grouped.get(targetId) ?? {
      originalIds: new Set<string>(),
      posts: [],
      keywords: new Set<string>(),
      baseTitles: [],
    };
    entry.originalIds.add(rawId);
    entry.baseTitles.push(tmpl.title);
    for (const kw of tmpl.keywords) entry.keywords.add(kw);
    grouped.set(targetId, entry);
  }

  for (const post of posts) {
    const targetId = resolveClusterId(`cl-${post.cluster}`, overrides.merges);
    grouped.get(targetId)?.posts.push(post);
  }

  const pName = partyById(party).name;
  return [...grouped.entries()]
    .map(([id, entry]) => {
      const sentiments: [number, number, number] = [0, 0, 0];
      for (const m of entry.posts) sentiments[m.sentiment]++;
      const size = entry.posts.length;
      const negPct = size ? ((sentiments[2] / size) * 100).toFixed(1) : '0.0';
      const posPct = size ? ((sentiments[0] / size) * 100).toFixed(1) : '0.0';
      const baseTitle =
        entry.baseTitles.length > 1
          ? `${entry.baseTitles[0]} (+${entry.baseTitles.length - 1} gabungan)`
          : entry.baseTitles[0];
      const title = overrides.renames[id]?.trim() || baseTitle;
      const cohesion = Math.min(
        0.94,
        Math.max(0.61, 0.84 - (entry.originalIds.size - 1) * 0.06 + (random(`coh-${party}-${id}`) - 0.5) * 0.08),
      );
      const samples = entry.posts
        .slice()
        .sort((a, b) => a.day - b.day || b.reach - a.reach)
        .slice(0, 3);
      return {
        id,
        title,
        originalIds: [...entry.originalIds],
        size,
        share: total ? size / total : 0,
        sentiments,
        cohesion,
        keywords: [...entry.keywords].slice(0, 8),
        summaryText: `Ringkasan LLM: ${size.toLocaleString('id-ID')} unggahan (${total ? ((size / total) * 100).toFixed(1) : '0'}%) tentang ${pName} mengelompok pada "${title}". Proporsi sentimen positif ${posPct}% dan negatif ${negPct}%, didominasi pembahasan ${[...entry.keywords].slice(0, 3).join(', ')}.`,
        samples,
      };
    })
    .sort((a, b) => b.size - a.size);
}

/* ============================================================
 * Fitur 13: Sentimen Bahasa Daerah & Bahasa Gaul + Evaluasi 1.000 Teks
 * ============================================================ */
export type SlangEntry = {
  id: string;
  term: string;
  language: LanguageCode;
  meaning: string;
  polarity: 'Positif' | 'Netral' | 'Negatif';
  sarcasmProne?: boolean;
};

export const defaultSlangGlossary: SlangEntry[] = [
  { id: 'sl-1', term: 'matur nuwun', language: 'jv', meaning: 'terima kasih', polarity: 'Positif' },
  { id: 'sl-2', term: 'apik', language: 'jv', meaning: 'bagus / baik', polarity: 'Positif' },
  { id: 'sl-3', term: 'aja mung janji', language: 'jv', meaning: 'jangan hanya berjanji', polarity: 'Negatif' },
  { id: 'sl-4', term: 'angel', language: 'jv', meaning: 'sulit / rumit', polarity: 'Negatif' },
  { id: 'sl-5', term: 'rek', language: 'jv', meaning: 'teman-teman (sapaan Jawa Timuran)', polarity: 'Netral' },
  { id: 'sl-6', term: 'hatur nuhun', language: 'su', meaning: 'terima kasih', polarity: 'Positif' },
  { id: 'sl-7', term: 'sae pisan', language: 'su', meaning: 'sangat bagus', polarity: 'Positif' },
  { id: 'sl-8', term: 'lieur', language: 'su', meaning: 'pusing / bingung', polarity: 'Negatif' },
  { id: 'sl-9', term: 'teu aya beja', language: 'su', meaning: 'tidak ada kabar', polarity: 'Negatif' },
  { id: 'sl-10', term: 'mantul', language: 'slang', meaning: 'mantap betul', polarity: 'Positif', sarcasmProne: true },
  { id: 'sl-11', term: 'sat-set', language: 'slang', meaning: 'cepat tanggap dan tuntas', polarity: 'Positif' },
  { id: 'sl-12', term: 'gokil', language: 'slang', meaning: 'luar biasa / keren', polarity: 'Positif', sarcasmProne: true },
  { id: 'sl-13', term: 'zonk', language: 'slang', meaning: 'mengecewakan / tidak sesuai harapan', polarity: 'Negatif' },
  { id: 'sl-14', term: 'gaje', language: 'slang', meaning: 'tidak jelas', polarity: 'Negatif' },
  { id: 'sl-15', term: 'spill', language: 'slang', meaning: 'bagikan / ungkap informasi', polarity: 'Netral' },
  { id: 'sl-16', term: 'omdo', language: 'slang', meaning: 'omong doang', polarity: 'Negatif' },
];

export const evaluationBenchmark1000 = {
  totalLabeled: 1000,
  lastRunDate: '2026-11-12',
  method: 'LLM few-shot + kamus slang lokal (tanpa pelatihan model dari nol)',
  overallAccuracy: 0.824,
  macroF1: 0.811,
  sarcasmSubsetAccuracy: 0.675,
  byLanguage: [
    { code: 'id' as LanguageCode, samples: 400, accuracy: 0.875, f1: 0.869, note: 'Performa kuat pada teks baku & berita.' },
    { code: 'slang' as LanguageCode, samples: 250, accuracy: 0.796, f1: 0.781, note: 'Sarkasme & singkatan baru menurunkan skor.' },
    { code: 'jv' as LanguageCode, samples: 200, accuracy: 0.805, f1: 0.792, note: 'Baik untuk ngoko/krama umum; dialek lokal perlu contoh tambahan.' },
    { code: 'su' as LanguageCode, samples: 150, accuracy: 0.760, f1: 0.744, note: 'Ungkapan halus bernada kritik masih sering terbaca netral.' },
  ],
  confusionMatrix: [
    // actual rows: Positif, Netral, Negatif; predicted cols: Positif, Netral, Negatif
    [276, 31, 18],
    [29, 268, 38],
    [16, 44, 280],
  ],
};

export function languageSentimentBreakdown(party: number, days: number) {
  const posts = (mentionsByParty.get(party) ?? []).filter(m => m.day < days);
  return languageCodes.map(code => {
    const rows = posts.filter(m => m.language === code);
    const sentiments: [number, number, number] = [0, 0, 0];
    for (const r of rows) sentiments[r.sentiment]++;
    return { code, count: rows.length, share: posts.length ? rows.length / posts.length : 0, sentiments };
  });
}

export function classifyRegionalSentiment(text: string, glossary: SlangEntry[]) {
  const lower = text.toLowerCase();
  const matched = glossary.filter(item => lower.includes(item.term.toLowerCase()));
  const langHits: Record<LanguageCode, number> = { id: 0, jv: 0, su: 0, slang: 0 };
  for (const m of matched) langHits[m.language] += 2;
  if (/\b(ngenteni|saka|wae|wis|ing|ora|kudu|piye)\b/.test(lower)) langHits.jv += 1;
  if (/\b(punten|kumaha|pisan|keur|ieu|teu|atuh|euy)\b/.test(lower)) langHits.su += 1;
  if (/\b(jujurly|banget|dong|sih|min|bgt|gak|udah|malah)\b/.test(lower)) langHits.slang += 1;

  let detectedLanguage: LanguageCode = 'id';
  let topScore = 0;
  for (const code of ['jv', 'su', 'slang'] as LanguageCode[]) {
    if (langHits[code] > topScore) {
      topScore = langHits[code];
      detectedLanguage = code;
    }
  }

  let score = 0;
  for (const m of matched) {
    if (m.polarity === 'Positif') score += 1.2;
    if (m.polarity === 'Negatif') score -= 1.3;
  }
  const posWords = ['bagus', 'apresiasi', 'baik', 'hebat', 'keren', 'mantap', 'jelas', 'beres', 'manfaat', 'terima kasih'];
  const negWords = ['lambat', 'macet', 'kecewa', 'buruk', 'parah', 'rusak', 'gagal', 'lama', 'janji', 'bohong', 'korup', 'bingung', 'mahal'];
  for (const w of posWords) if (lower.includes(w)) score += 0.9;
  for (const w of negWords) if (lower.includes(w)) score -= 1.0;

  const hasContrastSarcasm =
    /\b(mantap|hebat|keren|bagus|mantul|gokil|juara)\b/.test(lower) &&
    /\b(tapi|malah|cuma|doang|terus|nggak|tidak|bohong|lama|macet|zonk|nol|kacau)\b/.test(lower);
  if (hasContrastSarcasm) score = -Math.max(1.4, Math.abs(score));

  const label: 'Positif' | 'Netral' | 'Negatif' =
    score >= 0.6 ? 'Positif' : score <= -0.6 ? 'Negatif' : 'Netral';
  const confidence = Math.min(0.95, Math.max(0.54, 0.62 + Math.min(0.28, Math.abs(score) * 0.11) - (hasContrastSarcasm ? 0.08 : 0)));

  return {
    label,
    detectedLanguage,
    confidence,
    sarcasmDetected: hasContrastSarcasm,
    matchedTerms: matched,
  };
}

/* ============================================================
 * Fitur 11: Peringatan Dini Isu Krisis (Z-score & Ambang Manual)
 * ============================================================ */
export type AlertThresholdConfig = {
  zScoreThreshold: number;
  negativeShareThreshold: number; // 0..1
  volumeJumpThreshold: number; // 0..1
  useManualFallbackWhenImmature: boolean;
};

export const defaultAlertConfig: AlertThresholdConfig = {
  zScoreThreshold: 1.75,
  negativeShareThreshold: 0.42,
  volumeJumpThreshold: 0.35,
  useManualFallbackWhenImmature: true,
};

export type DailyAnomalyPoint = {
  day: number;
  date: string;
  volume: number;
  negative: number;
  negativeShare: number;
  baselineMean: number;
  upperBound: number;
  zScore: number;
  severity: 'Kritis' | 'Waspada' | 'Normal';
  triggers: string[];
};

export function detectCrisisAnomalies(
  party: number,
  days: number,
  config: AlertThresholdConfig = defaultAlertConfig,
) {
  const posts = mentionsByParty.get(party) ?? [];
  const dailyVol = Array.from({ length: 60 }, () => 0);
  const dailyNeg = Array.from({ length: 60 }, () => 0);
  for (const m of posts) {
    if (m.day >= 0 && m.day < 60) {
      dailyVol[m.day]++;
      if (m.sentiment === 2) dailyNeg[m.day]++;
    }
  }
  // Baseline window: days 14..59 (min 46 days available in history)
  const baselineSlice = dailyVol.slice(Math.min(days, 14), 60);
  const mean = baselineSlice.reduce((a, b) => a + b, 0) / Math.max(1, baselineSlice.length);
  const variance =
    baselineSlice.reduce((sum, v) => sum + (v - mean) ** 2, 0) / Math.max(1, baselineSlice.length);
  const std = Math.max(1, Math.sqrt(variance));
  const upperBound = mean + config.zScoreThreshold * std;

  const series: DailyAnomalyPoint[] = [];
  for (let day = days - 1; day >= 0; day--) {
    const volume = dailyVol[day];
    const negative = dailyNeg[day];
    const negativeShare = volume ? negative / volume : 0;
    const zScore = (volume - mean) / std;
    const prevVol = dailyVol[day + 1] || mean;
    const jump = prevVol ? (volume - prevVol) / prevVol : 0;
    const triggers: string[] = [];
    if (zScore >= config.zScoreThreshold) triggers.push(`Z-score ${zScore.toFixed(2)} ≥ ${config.zScoreThreshold.toFixed(2)}`);
    if (negativeShare >= config.negativeShareThreshold) triggers.push(`Negatif ${(negativeShare * 100).toFixed(1)}% ≥ ${(config.negativeShareThreshold * 100).toFixed(0)}%`);
    if (jump >= config.volumeJumpThreshold) triggers.push(`Lonjakan +${(jump * 100).toFixed(0)}% vs hari sebelumnya`);
    const severity: DailyAnomalyPoint['severity'] =
      triggers.length >= 2 || zScore >= config.zScoreThreshold + 0.9
        ? 'Kritis'
        : triggers.length === 1
          ? 'Waspada'
          : 'Normal';
    series.push({
      day,
      date: dayAt(day),
      volume,
      negative,
      negativeShare,
      baselineMean: mean,
      upperBound,
      zScore,
      severity,
      triggers,
    });
  }

  const alerts = series
    .filter(pt => pt.severity !== 'Normal')
    .sort((a, b) => a.day - b.day);

  return {
    baselineDaysAvailable: baselineSlice.length,
    baselineReady: baselineSlice.length >= 14,
    baselineMean: mean,
    baselineStd: std,
    series,
    alerts,
  };
}

/* ============================================================
 * Fitur 17: Prediksi Tren Isu (3–7 Hari dengan Pita Ketidakpastian)
 * ============================================================ */
export type ForecastPoint = {
  step: number; // 1..horizon
  date: string;
  volumePoint: number;
  volumeLow: number;
  volumeHigh: number;
  negSharePoint: number;
  negShareLow: number;
  negShareHigh: number;
};

export function forecastIssueTrend(party: number, horizonDays: 3 | 5 | 7, topicFilter: number | null = null) {
  const posts = (mentionsByParty.get(party) ?? []).filter(
    m => topicFilter == null || m.topic === topicFilter,
  );
  const dailyVol = Array.from({ length: 60 }, () => 0);
  const dailyNeg = Array.from({ length: 60 }, () => 0);
  for (const m of posts) {
    if (m.day >= 0 && m.day < 60) {
      dailyVol[m.day]++;
      if (m.sentiment === 2) dailyNeg[m.day]++;
    }
  }
  // Chronological order: index 0 = oldest (day 59), index 59 = latest (day 0)
  const histVol = [...dailyVol].reverse();
  const histNegRate = histVol.map((v, i) => (v ? dailyNeg[59 - i] / v : 0.3));

  const n = histVol.length;
  const xMean = (n - 1) / 2;
  const yMean = histVol.reduce((a, b) => a + b, 0) / n;
  let numSlope = 0;
  let denSlope = 0;
  for (let i = 0; i < n; i++) {
    numSlope += (i - xMean) * (histVol[i] - yMean);
    denSlope += (i - xMean) ** 2;
  }
  const slope = denSlope ? (numSlope / denSlope) * 0.65 : 0; // damped trend

  // Day-of-week seasonal factors
  const dowTotals = Array.from({ length: 7 }, () => ({ sum: 0, count: 0 }));
  for (let i = 0; i < n; i++) {
    dowTotals[i % 7].sum += histVol[i];
    dowTotals[i % 7].count++;
  }
  const seasonal = dowTotals.map(d => (d.count && yMean ? d.sum / d.count / yMean : 1));

  // Residual std error for 90% confidence interval
  const residuals = histVol.map((v, i) => v - (yMean + slope * (i - xMean)) * seasonal[i % 7]);
  const resStd = Math.max(
    1.5,
    Math.sqrt(residuals.reduce((s, r) => s + r * r, 0) / Math.max(1, n - 2)),
  );

  // Recent 14-day negative rate baseline & std
  const recentNeg = histNegRate.slice(-14);
  const negMean = recentNeg.reduce((a, b) => a + b, 0) / recentNeg.length;
  const negSlope = (histNegRate.slice(-7).reduce((a, b) => a + b, 0) / 7 - negMean) * 0.25;
  const negStd = Math.max(
    0.03,
    Math.sqrt(recentNeg.reduce((s, r) => s + (r - negMean) ** 2, 0) / recentNeg.length),
  );

  const lastDate = new Date(dayAt(0) + 'T00:00:00Z');
  const forecast: ForecastPoint[] = [];
  for (let step = 1; step <= horizonDays; step++) {
    const idx = n - 1 + step;
    const raw = (yMean + slope * (idx - xMean)) * seasonal[idx % 7];
    const spread = 1.645 * resStd * Math.sqrt(1 + step * 0.22);
    const volumePoint = Math.max(1, Math.round(raw));
    const volumeLow = Math.max(0, Math.round(raw - spread));
    const volumeHigh = Math.max(volumePoint + 1, Math.round(raw + spread));

    const nRaw = Math.min(0.92, Math.max(0.05, negMean + negSlope * step));
    const nSpread = 1.645 * negStd * Math.sqrt(0.6 + step * 0.16);
    const dt = new Date(lastDate.getTime() + step * 86_400_000).toISOString().slice(0, 10);
    forecast.push({
      step,
      date: dt,
      volumePoint,
      volumeLow,
      volumeHigh,
      negSharePoint: nRaw,
      negShareLow: Math.max(0, nRaw - nSpread),
      negShareHigh: Math.min(1, nRaw + nSpread),
    });
  }

  const history14 = Array.from({ length: 14 }, (_, i) => {
    const day = 13 - i;
    return {
      date: dayAt(day),
      volume: dailyVol[day],
      negShare: dailyVol[day] ? dailyNeg[day] / dailyVol[day] : 0,
    };
  });

  return {
    historyDays: 60,
    historyWeeks: 8.5,
    meetsMinHistory: true,
    history14,
    forecast,
  };
}

/* ============================================================
 * Fitur 8: Pengukuran Popularitas Tokoh Potensial (+ Alias & Eksklusi)
 * ============================================================ */
export type TrackedFigure = {
  id: string;
  name: string;
  roleTitle: string;
  partyId: number;
  keywords: string[];
  aliases: string[];
  exclusions: string[];
};

export function defaultFiguresForParty(partyId: number): TrackedFigure[] {
  const m = members(partyId);
  return [
    {
      id: `fig-${partyId}-1`,
      name: m[0].name,
      roleTitle: m[0].job,
      partyId,
      keywords: [m[0].name, `${m[0].job} ${partyById(partyId).name}`],
      aliases: [m[0].name.split(' ')[0] + ' ' + m[0].name.split(' ')[1].slice(0, 4)],
      exclusions: ['film', 'iklan', 'artis'],
    },
    {
      id: `fig-${partyId}-2`,
      name: m[1].name,
      roleTitle: m[1].job,
      partyId,
      keywords: [m[1].name, `Sekjen ${partyById(partyId).name}`],
      aliases: [`Sekjen ${m[1].name.split(' ')[0]}`],
      exclusions: ['lowongan', 'kuis'],
    },
    {
      id: `fig-${partyId}-3`,
      name: m[2].name,
      roleTitle: m[2].job,
      partyId,
      keywords: [m[2].name, 'jubir program'],
      aliases: [m[2].name.split(' ')[0]],
      exclusions: ['sepak bola', 'drama'],
    },
    {
      id: `fig-${partyId}-4`,
      name: 'Laras Maheswari',
      roleTitle: 'Tokoh Publik Potensial',
      partyId,
      keywords: ['Laras Maheswari', 'forum warga'],
      aliases: ['Mbak Laras'],
      exclusions: ['butik', 'kuliner'],
    },
  ];
}

export function figurePopularity(figures: TrackedFigure[], days: number) {
  const raw = figures.map(fig => {
    const pStats = summary(fig.partyId, days);
    const seed = random(`fig-score-${fig.id}-${days}`);
    const exclusionFactor = Math.max(0.76, 1 - fig.exclusions.length * 0.03);
    const volume = Math.max(12, Math.round(pStats.count * (0.14 + seed * 0.24) * exclusionFactor));
    const engagement = Math.max(80, Math.round(pStats.engagement * (0.12 + random(fig.id + 'e') * 0.28)));
    const posRate = 0.28 + random(fig.id + 'p') * 0.36;
    const negRate = 0.14 + random(fig.id + 'n') * 0.28;
    const netSentiment = Math.max(-1, Math.min(1, posRate - negRate));
    const filteredAmbiguous = Math.round(volume * fig.exclusions.length * 0.045);
    const trend = Array.from({ length: 7 }, (_, i) =>
      Math.max(20, Math.min(96, Math.round(48 + seed * 30 + (random(`${fig.id}-t-${i}`) - 0.48) * 18))),
    );
    return { fig, volume, engagement, posRate, negRate, netSentiment, filteredAmbiguous, trend };
  });
  const totalVol = Math.max(1, raw.reduce((s, r) => s + r.volume, 0));
  const maxEng = Math.max(1, ...raw.map(r => r.engagement));
  return raw
    .map(r => {
      const shareOfVoice = r.volume / totalVol;
      const volScore = Math.min(100, shareOfVoice * 220);
      const engScore = (r.engagement / maxEng) * 100;
      const sentScore = (r.netSentiment + 1) * 50;
      const compositeIndex = Number((volScore * 0.3 + shareOfVoice * 100 * 0.2 + engScore * 0.25 + sentScore * 0.25).toFixed(1));
      return { ...r, shareOfVoice, compositeIndex };
    })
    .sort((a, b) => b.compositeIndex - a.compositeIndex);
}

/* ============================================================
 * Fitur 10: Elektabilitas Digital Pesaing & Deteksi Titik Perubahan
 * ============================================================ */
export type ChangePoint = {
  partyId: number;
  partyName: string;
  date: string;
  day: number;
  shift: number;
  direction: 'Naik' | 'Turun';
  clusterCause: string;
  newsRef: string;
};

export function competitorElectability(partyIds: number[], days: number) {
  const uniqueIds = [...new Set(partyIds)].slice(0, 4);
  const series = uniqueIds.map(id => {
    const posts = (mentionsByParty.get(id) ?? []).filter(m => m.day < days);
    const daily = Array.from({ length: days }, (_, idx) => {
      const day = days - 1 - idx;
      const rows = posts.filter(m => m.day === day);
      const vol = rows.length;
      const eng = rows.reduce((s, r) => s + r.engagement, 0);
      const pos = rows.filter(m => m.sentiment === 0).length;
      const neg = rows.filter(m => m.sentiment === 2).length;
      const sent = vol ? (pos - neg) / vol : 0;
      return { day, date: dayAt(day), vol, eng, sent, raw: vol * 0.45 + eng * 0.008 + (sent + 1) * 12 };
    });
    const avgRaw = daily.reduce((s, d) => s + d.raw, 0) / Math.max(1, daily.length);
    const points = daily.map(d => ({
      day: d.day,
      date: d.date,
      index: Number(Math.max(15, Math.min(95, (d.raw / Math.max(1, avgRaw)) * (48 + (id % 5) * 4))).toFixed(1)),
    }));
    const latest = points[points.length - 1]?.index ?? 50;
    const first = points[0]?.index ?? 50;
    const surveyRef = Number((4.5 + random(`surv-${id}`) * 14.5).toFixed(1));
    return {
      partyId: id,
      partyName: partyById(id).name,
      points,
      latest,
      change: Number((latest - first).toFixed(1)),
      surveyRef,
      surveyDate: 'Okt 2026 (Simulasi Survei Publik)',
    };
  });

  // Detect statistical change points using 3-day before vs after shift
  const changePoints: ChangePoint[] = [];
  for (const s of series) {
    let best: { idx: number; shift: number } | null = null;
    for (let i = 3; i < s.points.length - 1; i++) {
      const prevAvg = (s.points[i - 3].index + s.points[i - 2].index + s.points[i - 1].index) / 3;
      const shift = s.points[i].index - prevAvg;
      if (!best || Math.abs(shift) > Math.abs(best.shift)) {
        best = { idx: i, shift };
      }
    }
    if (best && Math.abs(best.shift) >= 4.5) {
      const pt = s.points[best.idx];
      const cl = clusterTemplates[(s.partyId + pt.day) % clusterTemplates.length];
      changePoints.push({
        partyId: s.partyId,
        partyName: s.partyName,
        date: pt.date,
        day: pt.day,
        shift: Number(best.shift.toFixed(1)),
        direction: best.shift >= 0 ? 'Naik' : 'Turun',
        clusterCause: cl.title,
        newsRef: `Liputan portal berita pada ${pt.date} terkait ${cl.keywords[0]} & ${cl.keywords[1]}`,
      });
    }
  }

  return { series, changePoints: changePoints.sort((a, b) => Math.abs(b.shift) - Math.abs(a.shift)) };
}

/* ============================================================
 * Fitur 9: KPI Anggota Organisasi + Persetujuan UU PDP
 * ============================================================ */
export type KpiWeights = {
  activity: number; // %
  reach: number; // %
  alignment: number; // %
};

export const defaultKpiWeights: KpiWeights = { activity: 30, reach: 35, alignment: 35 };

export type MemberRegistration = {
  memberId: string;
  consentGiven: boolean;
  consentAt: string | null;
  xHandle: string;
  xEnabled: boolean;
  metaConnected: boolean;
  igBusinessHandle: string;
  fbPageName: string;
};

export function defaultRegistrationsForParty(party: number): Record<string, MemberRegistration> {
  const out: Record<string, MemberRegistration> = {};
  for (const row of members(party)) {
    out[row.id] = {
      memberId: row.id,
      consentGiven: row.defaultConsent,
      consentAt: row.defaultConsent ? '2026-10-15T09:00:00.000Z' : null,
      xHandle: row.defaultXHandle,
      xEnabled: row.defaultConsent,
      metaConnected: row.defaultMetaConnected,
      igBusinessHandle: row.defaultMetaConnected ? `${row.defaultXHandle}.id` : '',
      fbPageName: row.defaultMetaConnected ? `Halaman Resmi ${row.name}` : '',
    };
  }
  return out;
}

export function computeMemberKpis(
  party: number,
  weights: KpiWeights,
  registrations: Record<string, MemberRegistration>,
) {
  const rows = members(party);
  const weightSum = Math.max(1, weights.activity + weights.reach + weights.alignment);
  const maxAfter = Math.max(1, ...rows.map(r => r.after));
  const maxPosts = Math.max(1, ...rows.map(r => r.postCount30d));

  return rows.map(row => {
    const reg = registrations[row.id] ?? {
      memberId: row.id,
      consentGiven: row.defaultConsent,
      consentAt: row.defaultConsent ? '2026-10-15T09:00:00.000Z' : null,
      xHandle: row.defaultXHandle,
      xEnabled: row.defaultConsent,
      metaConnected: row.defaultMetaConnected,
      igBusinessHandle: '',
      fbPageName: '',
    };
    const activityScore = (row.postCount30d / maxPosts) * 100;
    const reachScore = (row.after / maxAfter) * 100;
    const alignScore = row.activities.length ? (row.aligned / row.activities.length) * 100 : 0;
    const kpiScore = reg.consentGiven
      ? Number(
          (
            (activityScore * weights.activity +
              reachScore * weights.reach +
              alignScore * weights.alignment) /
            weightSum
          ).toFixed(1),
        )
      : null;
    const monthlyXCostIdr =
      reg.consentGiven && reg.xEnabled ? Math.round(row.estimatedXReadsMonthly * 0.005 * 17_700) : 0;
    return { row, reg, activityScore, reachScore, alignScore, kpiScore, monthlyXCostIdr };
  });
}

/* ============================================================
 * Fitur 14: Pemetaan Influencer & Pemimpin Opini
 * ============================================================ */
export type InfluencerRow = {
  id: string;
  handle: string;
  name: string;
  medium: Medium;
  provinceId: string | null;
  provinceName: string;
  topic: number;
  topicTitle: string;
  centrality: number; // 0..100
  reach: number;
  engagement: number;
  influenceScore: number;
  community: string;
  sentimentBias: 'Positif' | 'Netral' | 'Kritis';
};

const infFirst = ['Andi', 'Budi', 'Citra', 'Dimas', 'Eka', 'Farah', 'Gilang', 'Hana', 'Indra', 'Jihan', 'Kurnia', 'Lutfi', 'Mega', 'Naufal', 'Putri', 'Reza'];
const infLast = ['Pratama', 'Santoso', 'Wibowo', 'Lestari', 'Maulana', 'Kusuma', 'Hidayat', 'Rahma', 'Saputra', 'Utami'];
const communityNames = ['Komunitas Kebijakan', 'Forum Warga Daerah', 'Pengamat & Media', 'Relawan Layanan'];

export function mapInfluencers(
  party: number,
  days: number,
  provinceFilter = '',
  topicFilter: number | null = null,
) {
  const posts = (mentionsByParty.get(party) ?? []).filter(
    m => m.day < days && (topicFilter == null || m.topic === topicFilter) && m.hasUsername && m.medium !== 'Berita daring',
  );
  const totalAccountsSampled = 24;
  const rows: InfluencerRow[] = Array.from({ length: totalAccountsSampled }, (_, i) => {
    const seed = `inf-${party}-${i}`;
    const hasLoc = random(seed + 'hasloc') < 0.67; // ~67% have recognizable location
    const prov = hasLoc ? provinces[(i * 5 + party) % provinces.length] : null;
    const topic = (i + party) % themes.length;
    const name = `${infFirst[(i + party) % infFirst.length]} ${infLast[(i * 3 + party) % infLast.length]}`;
    const mediumPool: Medium[] = ['X', 'YouTube', 'Threads', 'Instagram', 'Facebook'];
    const medium = mediumPool[i % mediumPool.length];
    const centrality = Number((38 + random(seed + 'cent') * 58).toFixed(1));
    const reach = Math.round(4_500 + random(seed + 'reach') * 68_000 * (days / 30));
    const engagement = Math.round(reach * (0.04 + random(seed + 'eng') * 0.085));
    const reachNorm = Math.min(100, (reach / 72_500) * 100);
    const engNorm = Math.min(100, (engagement / 6_200) * 100);
    const influenceScore = Number((centrality * 0.45 + reachNorm * 0.3 + engNorm * 0.25).toFixed(1));
    const biasRoll = random(seed + 'bias');
    const sentimentBias: InfluencerRow['sentimentBias'] =
      biasRoll < 0.42 ? 'Positif' : biasRoll < 0.72 ? 'Netral' : 'Kritis';
    return {
      id: seed,
      handle: `@${name.toLowerCase().replace(/\s+/g, '_')}`,
      name,
      medium,
      provinceId: prov?.id ?? null,
      provinceName: prov?.name ?? 'Lokasi tidak tercantum',
      topic,
      topicTitle: themes[topic],
      centrality,
      reach,
      engagement,
      influenceScore,
      community: communityNames[i % communityNames.length],
      sentimentBias,
    };
  });

  const topicMatched = rows.filter(r => topicFilter == null || r.topic === topicFilter);
  const locatedCount = topicMatched.filter(r => r.provinceId !== null).length;
  const locationCoverage = topicMatched.length ? locatedCount / topicMatched.length : 0;
  const mentionLocCoverage = posts.length
    ? posts.filter(p => p.hasLocation).length / posts.length
    : 0;
  const filtered = topicMatched
    .filter(r => !provinceFilter || r.provinceId === provinceFilter)
    .sort((a, b) => b.influenceScore - a.influenceScore);

  return {
    items: filtered,
    totalEvaluated: topicMatched.length,
    locatedCount,
    locationCoverage,
    mentionLocCoverage,
  };
}

/* ============================================================
 * Fitur 16: Pengukuran Efektivitas Kampanye (Before–After + Kontrol)
 * ============================================================ */
export type CampaignRecord = {
  id: string;
  name: string;
  startDaysAgo: number; // e.g., 14 means 14 days before day 0
  windowDays: number; // compare [startDaysAgo .. startDaysAgo+window-1] vs [startDaysAgo-window .. startDaysAgo-1]
  targetTopic: number;
  controlTopic: number;
  channelNote: string;
};

export const defaultCampaigns: CampaignRecord[] = [
  {
    id: 'cmp-1',
    name: 'Sosialisasi Portal Aspirasi Warga',
    startDaysAgo: 14,
    windowDays: 14,
    targetTopic: 0,
    controlTopic: 2,
    channelNote: 'Akun resmi X, YouTube & Instagram Business',
  },
  {
    id: 'cmp-2',
    name: 'Publikasi Infografik Jadwal Program',
    startDaysAgo: 21,
    windowDays: 14,
    targetTopic: 1,
    controlTopic: 2,
    channelNote: 'Halaman Facebook resmi & rilis media daring',
  },
];

export function evaluateCampaign(party: number, campaign: CampaignRecord) {
  const posts = mentionsByParty.get(party) ?? [];
  const win = Math.max(3, Math.min(25, campaign.windowDays));
  const start = Math.max(win, Math.min(35, campaign.startDaysAgo));
  const sliceStats = (topic: number, isAfter: boolean) => {
    const low = isAfter ? start - win : start;
    const high = isAfter ? start : start + win;
    const rows = posts.filter(m => m.topic === topic && m.day >= low && m.day < high);
    const count = rows.length;
    const exposure = rows.reduce((s, r) => s + r.reach, 0);
    const engagement = rows.reduce((s, r) => s + r.engagement, 0);
    const posShare = count ? rows.filter(r => r.sentiment === 0).length / count : 0;
    const negShare = count ? rows.filter(r => r.sentiment === 2).length / count : 0;
    return { count, exposure, engagement, posShare, negShare };
  };

  const targetBefore = sliceStats(campaign.targetTopic, false);
  const targetAfter = sliceStats(campaign.targetTopic, true);
  const controlBefore = sliceStats(campaign.controlTopic, false);
  const controlAfter = sliceStats(campaign.controlTopic, true);

  const relDelta = (before: number, after: number) => (before ? (after - before) / before : 0);
  const targetVolDelta = relDelta(targetBefore.count, targetAfter.count);
  const controlVolDelta = relDelta(controlBefore.count, controlAfter.count);
  const targetExpDelta = relDelta(targetBefore.exposure, targetAfter.exposure);
  const controlExpDelta = relDelta(controlBefore.exposure, controlAfter.exposure);
  const targetPosShift = targetAfter.posShare - targetBefore.posShare;
  const controlPosShift = controlAfter.posShare - controlBefore.posShare;

  const externalEvents = [
    {
      date: dayAt(Math.max(1, start - 2)),
      title: 'Pemberitaan rapat kerja nasional lintas komisi di portal berita',
      impact: 'Berpotensi menaikkan volume percakapan umum pada periode sesudah kampanye.',
    },
    {
      date: dayAt(Math.max(0, Math.floor(start - win / 2))),
      title: 'Lonjakan diskusi isu daerah pada kanal X & YouTube',
      impact: 'Perlu dipertimbangkan saat membaca perubahan sentimen negatif.',
    },
  ];

  return {
    beforeLabel: `${dayAt(start + win - 1)} – ${dayAt(start)}`,
    afterLabel: `${dayAt(start - 1)} – ${dayAt(start - win)}`,
    targetBefore,
    targetAfter,
    controlBefore,
    controlAfter,
    targetVolDelta,
    controlVolDelta,
    netVolLift: targetVolDelta - controlVolDelta,
    targetExpDelta,
    controlExpDelta,
    netExpLift: targetExpDelta - controlExpDelta,
    targetPosShift,
    controlPosShift,
    netPosLift: targetPosShift - controlPosShift,
    externalEvents,
  };
}

/* ============================================================
 * Fitur 6: Rekomendasi Strategi Trafik & Perbaikan Sentimen
 * (Khusus Akun Resmi Terverifikasi — Tanpa Fitur #7)
 * ============================================================ */
export function contentStrategy(party: number, days: number) {
  const stats = summary(party, days);
  const p = partyById(party);
  const dayNames = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  const slots = ['07:00', '11:30', '16:00', '19:30'];
  const heatmap = dayNames.map((dayName, d) => ({
    dayName,
    cells: slots.map((slot, s) => {
      const base = (s === 3 ? 0.82 : s === 1 ? 0.66 : s === 2 ? 0.58 : 0.42) * (d < 5 ? 1.04 : 0.9);
      const score = Math.min(99, Math.max(24, Math.round(base * 88 + (random(`hm-${party}-${d}-${s}`) - 0.45) * 26)));
      return { slot, score };
    }),
  }));

  const negRate = stats.count ? stats.sentiments[2] / stats.count : 0;
  const recommendations = [
    {
      id: 'rec-1',
      channel: 'X & Threads (Akun Resmi)',
      format: 'Utas ringkas berbasis data (5 poin)',
      topic: 'Bukti tindak lanjut aspirasi warga per provinsi',
      bestTime: 'Selasa & Kamis · 19:30 WIB',
      keyMessage: `Menjawab langsung pertanyaan publik dengan nomor tiket/progres kegiatan ${p.name} yang sudah selesai diverifikasi.`,
      hashtags: ['#UpdateProgram', '#TransparansiLayanan', '#AspirasiTerjawab'],
      expectedEffect: `Berpotensi meredam sentimen negatif (${(negRate * 100).toFixed(1)}%) melalui keterbukaan data.`,
    },
    {
      id: 'rec-2',
      channel: 'Instagram Business & YouTube Shorts',
      format: 'Video vertikal 45 detik + takarir Bahasa Indonesia & daerah',
      topic: 'Kalender jadwal layanan komunitas & lokasi posko',
      bestTime: 'Rabu & Sabtu · 11:30 WIB',
      keyMessage: 'Format visual cepat dengan ringkasan lokasi, tanggal, dan tautan pendaftaran resmi agar mudah dibagikan secara organik.',
      hashtags: ['#JadwalLayanan', '#InfoWarga', '#KomunitasResmi'],
      expectedEffect: 'Meningkatkan simpanan & bagikan organik pada kelompok usia 18–34 tahun.',
    },
    {
      id: 'rec-3',
      channel: 'Halaman Facebook Resmi',
      format: 'Ringkasan mingguan & sesi tanya-jawab terjadwal',
      topic: 'Penjelasan capaian program bersama pengurus wilayah',
      bestTime: 'Jumat · 16:00 WIB',
      keyMessage: 'Gunakan bahasa lugas yang menghormati audiens lokal (Jawa/Sunda sesuai wilayah) dan sertakan tautan rilis resmi.',
      hashtags: ['#LaporanMingguan', '#DialogTerbuka'],
      expectedEffect: 'Memperkuat jangkauan audiens usia 35–54 tahun di halaman resmi klien.',
    },
  ];

  return { heatmap, slots, recommendations };
}

/* ============================================================
 * Fitur 18: Notifikasi WhatsApp Business (BSP) & Telegram Bot
 * ============================================================ */
export type NotificationConfig = {
  whatsapp: {
    enabled: boolean;
    bspProvider: string;
    businessVerified: boolean;
    recipientGroup: string;
    costPerMessageIdr: number;
    approvedTemplates: { name: string; category: string; status: 'Disetujui' | 'Menunggu Meta' }[];
  };
  telegram: {
    enabled: boolean;
    botHandle: string;
    chatId: string;
    connected: boolean;
  };
  schedule: {
    dailyDigestEnabled: boolean;
    dailyDigestTimeWib: string;
    crisisInstantEnabled: boolean;
    minCrisisSeverity: 'Waspada' | 'Kritis';
  };
};

export type NotificationLogEntry = {
  id: string;
  at: string;
  channel: 'WhatsApp BSP' | 'Telegram Bot';
  kind: 'Ringkasan Harian' | 'Peringatan Krisis' | 'Laporan Agen' | 'Uji Kirim';
  templateName: string;
  recipient: string;
  preview: string;
  costIdr: number;
  status: 'Terkirim (Simulasi)';
};

export const defaultNotificationConfig: NotificationConfig = {
  whatsapp: {
    enabled: true,
    bspProvider: 'Qiscus / Kata.ai Official BSP',
    businessVerified: true,
    recipientGroup: '+62 811-XXXX-019 (Tim Pimpinan & Humas · 12 penerima)',
    costPerMessageIdr: 520,
    approvedTemplates: [
      { name: 'derai_daily_digest_id', category: 'Utility', status: 'Disetujui' },
      { name: 'derai_crisis_alert_id', category: 'Utility', status: 'Disetujui' },
      { name: 'derai_agent_report_id', category: 'Utility', status: 'Menunggu Meta' },
    ],
  },
  telegram: {
    enabled: true,
    botHandle: '@derai_monitor_bot',
    chatId: '-100238941200',
    connected: true,
  },
  schedule: {
    dailyDigestEnabled: true,
    dailyDigestTimeWib: '07:30',
    crisisInstantEnabled: true,
    minCrisisSeverity: 'Waspada',
  },
};

export const defaultNotificationLogs: NotificationLogEntry[] = [
  {
    id: 'nlog-1',
    at: '2026-11-16T00:30:00.000Z',
    channel: 'WhatsApp BSP',
    kind: 'Ringkasan Harian',
    templateName: 'derai_daily_digest_id',
    recipient: '12 penerima pimpinan',
    preview: '[DERAI] Ringkasan Harian: volume stabil, 1 topik aspirasi memerlukan perhatian humas.',
    costIdr: 6240,
    status: 'Terkirim (Simulasi)',
  },
  {
    id: 'nlog-2',
    at: '2026-11-15T06:12:00.000Z',
    channel: 'Telegram Bot',
    kind: 'Peringatan Krisis',
    templateName: 'telegram_markdown',
    recipient: 'Grup War Room (-100238941200)',
    preview: '[WASPADA] Deteksi lonjakan sentimen negatif pada topik Tindak lanjut aspirasi (z-score > 1,75).',
    costIdr: 0,
    status: 'Terkirim (Simulasi)',
  },
];

export const partyCatalogCount = parties.length;
export const mediaCatalog = media;
