import { parties } from './catalog';
import geometry from './provinces.json';

export { parties, catalogueSource } from './catalog';
export const provinces = geometry.features.map(feature => ({
  id: String(feature.properties.DEMO_ID),
  name: feature.properties.PROVINSI,
}));

export const dateLabel = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(iso));
export const num = (n: number) => Math.round(n).toLocaleString('id-ID');
export const dec = (n: number, digits = 1) =>
  n.toLocaleString('id-ID', { maximumFractionDigits: digits, minimumFractionDigits: digits });
export const pct = (n: number) =>
  n.toLocaleString('id-ID', { style: 'percent', maximumFractionDigits: 1 });
export const signed = (n: number) => (n > 0 ? '+' : '') + pct(n);
export const idr = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

export const media = ['Berita daring', 'X', 'YouTube', 'Threads', 'Instagram', 'Facebook'] as const;
export type Medium = (typeof media)[number];

export type PlatformSpec = {
  medium: Medium;
  accessType: string;
  costModel: 'Berbayar' | 'Gratis';
  scope: string;
  limit: string;
  keywordSearch: boolean;
  usernameOnSearch: boolean;
  reviewStatus: 'Aktif (API Resmi)' | 'Audit Kuota (M1)' | 'App Review Meta (M1)' | 'Aktif (RSS Resmi)';
  complianceNote: string;
};

export const platformSpecs: PlatformSpec[] = [
  {
    medium: 'X',
    accessType: 'X API pay-per-use',
    costModel: 'Berbayar',
    scope: 'Pencarian kata kunci atas unggahan publik, balasan, kutipan, dan repost',
    limit: '±US$0,005/post read · maks 3 juta post read/bulan (±60 klien)',
    keywordSearch: true,
    usernameOnSearch: true,
    reviewStatus: 'Aktif (API Resmi)',
    complianceNote: 'Data pengikut tidak ditarik pada MVP untuk menghemat kuota baca.',
  },
  {
    medium: 'YouTube',
    accessType: 'YouTube Data API v3',
    costModel: 'Gratis',
    scope: 'Pencarian video dan komentar publik',
    limit: '10.000 unit & 100 panggilan pencarian/hari (kuota tambahan via audit kepatuhan)',
    keywordSearch: true,
    usernameOnSearch: true,
    reviewStatus: 'Audit Kuota (M1)',
    complianceNote: 'Audit kepatuhan diajukan sejak minggu pertama.',
  },
  {
    medium: 'Threads',
    accessType: 'Threads API',
    costModel: 'Gratis',
    scope: 'Pencarian kata kunci atas unggahan publik',
    limit: 'Wajib izin threads_keyword_search via App Review; batas pencarian per minggu',
    keywordSearch: true,
    usernameOnSearch: true,
    reviewStatus: 'App Review Meta (M1)',
    complianceNote: 'Pengajuan izin resmi dilakukan di hari pertama kickoff.',
  },
  {
    medium: 'Instagram',
    accessType: 'Instagram Graph API',
    costModel: 'Gratis',
    scope: 'Unggahan publik berbasis hashtag & akun bisnis milik klien',
    limit: '30 hashtag unik per akun bisnis per 7 hari; nama pengguna tidak tersedia pada hasil tagar',
    keywordSearch: false,
    usernameOnSearch: false,
    reviewStatus: 'App Review Meta (M1)',
    complianceNote: 'Demografi & graf relasi dikecualikan untuk hasil pencarian tagar tanpa username.',
  },
  {
    medium: 'Facebook',
    accessType: 'Facebook Graph API',
    costModel: 'Gratis',
    scope: 'Halaman Facebook yang dikelola klien saja',
    limit: 'Tidak ada pencarian kata kunci unggahan publik komersial (Meta Content Library khusus nonkomersial)',
    keywordSearch: false,
    usernameOnSearch: true,
    reviewStatus: 'App Review Meta (M1)',
    complianceNote: 'Cakupan publik lebih luas tersedia sebagai add-on penyedia data berlisensi.',
  },
  {
    medium: 'Berita daring',
    accessType: 'RSS Portal Berita & Google News',
    costModel: 'Gratis',
    scope: 'Judul, ringkasan, tanggal, dan tautan sumber artikel portal berita nasional/daerah',
    limit: 'Artikel berbayar (paywall) tidak diambil penuh; tanpa salinan utuh artikel',
    keywordSearch: true,
    usernameOnSearch: true,
    reviewStatus: 'Aktif (RSS Resmi)',
    complianceNote: 'Menyimpan ringkasan dan tautan sumber saja untuk menghormati hak cipta.',
  },
];

export const sentimentLabels = ['Positif', 'Netral', 'Negatif'] as const;
export const emotionLabels = ['Senang', 'Netral', 'Terkejut', 'Marah', 'Sedih', 'Khawatir'] as const;
export const languageCodes = ['id', 'jv', 'su', 'slang'] as const;
export type LanguageCode = (typeof languageCodes)[number];
export const languageLabels: Record<LanguageCode, string> = {
  id: 'Bahasa Indonesia',
  jv: 'Bahasa Jawa',
  su: 'Bahasa Sunda',
  slang: 'Bahasa Gaul / Slang',
};
export const interactionTypes = ['Sebutan', 'Balasan', 'Kutipan', 'Repost', 'Artikel'] as const;
export type InteractionType = (typeof interactionTypes)[number];

const emotionBySentiment = [
  [0, 0, 0, 2],
  [1, 1, 1, 2],
  [3, 3, 4, 5],
];

export const goals = [
  'Menjaring aspirasi warga',
  'Melaporkan capaian program',
  'Memperluas layanan komunitas',
];
export const themes = [
  'Tindak lanjut aspirasi',
  'Transparansi jadwal program',
  'Akses layanan komunitas',
];
export const clusterTemplates = [
  { key: 0, title: 'Kecepatan tindak lanjut aspirasi warga', topic: 0, keywords: ['aspirasi', 'respons', 'tindak lanjut', 'balai warga', 'laporan'] },
  { key: 1, title: 'Kepastian jadwal & anggaran program', topic: 1, keywords: ['jadwal', 'transparansi', 'anggaran', 'realisasi', 'terbuka'] },
  { key: 2, title: 'Pemerataan akses layanan komunitas', topic: 2, keywords: ['layanan', 'komunitas', 'daerah', 'bantuan', 'posko'] },
  { key: 3, title: 'Sorotan kinerja kader & cabang daerah', topic: 0, keywords: ['kader', 'cabang', 'kinerja', 'turun lapangan', 'wilayah'] },
  { key: 4, title: 'Evaluasi komunikasi publik & kanal digital', topic: 1, keywords: ['klarifikasi', 'resmi', 'informasi', 'kanal', 'tanggapan'] },
] as const;

export const dayMs = 86_400_000;
const end = Date.UTC(2026, 10, 17);
export const dayAt = (day: number) => new Date(end - (day + 1) * dayMs).toISOString().slice(0, 10);
export function period(days: number, previous = false) {
  const start = previous ? days : 0;
  return `${dateLabel(dayAt(start + days - 1))} – ${dateLabel(dayAt(start))}`;
}

export function random(text: string) {
  let seed = 2166136261;
  for (const char of text) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
  seed ^= seed >>> 15;
  seed = Math.imul(seed, 2246822519);
  return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296;
}

export const colors = [
  '#bb8c18', '#8a4b21', '#cb3542', '#e4b934', '#007995', '#be5d25', '#266ecc', '#754db5',
  '#894f66', '#ee9244', '#786744', '#317b9d', '#a56dba', '#1749aa', '#f07178', '#566cba',
  '#197c55', '#338976', '#a86b90', '#454563', '#862d48', '#6b951e', '#aa7d4c', '#607f91',
];

export const partyById = (id: number) => parties.find(party => party.id === id)!;
export const provinceById = (id: string) => provinces.find(row => row.id === id);

export type Mention = {
  id: string;
  party: number;
  province: string;
  day: number;
  medium: Medium;
  reach: number;
  engagement: number;
  sentiment: number;
  emotion: number;
  topic: number;
  cluster: number;
  language: LanguageCode;
  interaction: InteractionType;
  hasUsername: boolean;
  hasLocation: boolean;
  isOwnAccount: boolean;
  authorHandle: string | null;
  text: string;
};

function pickMedium(r: number): Medium {
  if (r < 0.28) return 'X';
  if (r < 0.47) return 'YouTube';
  if (r < 0.63) return 'Berita daring';
  if (r < 0.78) return 'Instagram';
  if (r < 0.90) return 'Threads';
  return 'Facebook';
}

function pickLanguage(r: number, provinceId: string, medium: Medium): LanguageCode {
  if (medium === 'Berita daring') return 'id';
  const javaProvinces = new Set(['33', '34', '35']);
  const sundaProvinces = new Set(['32', '36']);
  if (javaProvinces.has(provinceId) && r < 0.36) return 'jv';
  if (sundaProvinces.has(provinceId) && r < 0.34) return 'su';
  if (r < 0.56) return 'id';
  if (r < 0.77) return 'slang';
  if (r < 0.89) return 'jv';
  return 'su';
}

function buildSampleText(
  lang: LanguageCode,
  sentiment: number,
  topic: number,
  partyName: string,
  provinceName: string,
  medium: Medium,
) {
  const topicText = themes[topic].toLowerCase();
  if (medium === 'Berita daring') {
    return sentiment === 2
      ? `Ringkasan redaksi: warga di ${provinceName} menyoroti lambatnya ${topicText} terkait ${partyName}.`
      : sentiment === 0
        ? `Ringkasan redaksi: ${partyName} memperluas sosialisasi ${topicText} di ${provinceName}.`
        : `Ringkasan redaksi: pembaruan agenda ${topicText} ${partyName} wilayah ${provinceName}.`;
  }
  if (lang === 'jv') {
    return sentiment === 2
      ? `Warga ${provinceName} ngenteni kepastian ${topicText} saka ${partyName}, aja mung janji wae rek.`
      : sentiment === 0
        ? `Matur nuwun ${partyName}, program ${topicText} ing ${provinceName} wis lumayan apik lan jelas.`
        : `Info ${topicText} saka ${partyName} kanggo warga ${provinceName} dina iki.`;
  }
  if (lang === 'su') {
    return sentiment === 2
      ? `Punten ${partyName}, kumaha ieu tindak lanjut ${topicText} di ${provinceName}? Lieur nungguan teu aya beja.`
      : sentiment === 0
        ? `Hatur nuhun ${partyName}, program ${topicText} di ${provinceName} sae pisan manfaatna keur warga.`
        : `Bewara agenda ${topicText} ti ${partyName} di wilayah ${provinceName}.`;
  }
  if (lang === 'slang') {
    return sentiment === 2
      ? `Jujurly agak zonk sih ${topicText} ${partyName} di ${provinceName}, udah nunggu lama malah gaje infonya.`
      : sentiment === 0
        ? `Gokil mantul banget update ${topicText} dari ${partyName} di ${provinceName}, sat-set langsung beres!`
        : `Spill jadwal terbaru ${topicText} ${partyName} buat daerah ${provinceName} dong min.`;
  }
  return sentiment === 2
    ? `Akun publik meminta penjelasan tentang ${topicText} dari ${partyName} di ${provinceName}.`
    : sentiment === 0
      ? `Warga mengapresiasi pembaruan ${topicText} oleh ${partyName} di ${provinceName}.`
      : `Catatan percakapan membahas ${topicText} dari ${partyName} di ${provinceName}.`;
}

const handlePrefixes = ['warga', 'suara', 'pantau', 'info', 'forum', 'publik', 'lingkar', 'kabar'];
const posts: Mention[] = [];
export const mentionsByParty = new Map<number, Mention[]>();
export const mentionsByProvince = new Map<string, Mention[]>();

for (const party of parties) mentionsByParty.set(party.id, []);
for (const province of provinces) mentionsByProvince.set(province.id, []);

for (const [index, province] of provinces.entries()) {
  const regionalLeader = index % 7 === 0 ? 14 : [1, 2, 3, 4, 5, 8, 12][index % 7];
  for (const party of parties) {
    if (party.local && province.id !== '11') continue;
    const partyBucket = mentionsByParty.get(party.id)!;
    const provBucket = mentionsByProvince.get(province.id)!;
    for (let day = 0; day < 60; day++) {
      const key = `${party.id}-${province.id}-${day}`;
      const crisisSpike = day === 2 && (index + party.id) % 5 === 0 ? 3 : 0;
      const weeklyPulse = (day % 7 === 1 || day % 7 === 3) && random(key + 'wk') > 0.65 ? 1 : 0;
      const count = 1 + Math.floor(random(key) * 3) + (party.id === regionalLeader ? 4 : 0) + crisisSpike + weeklyPulse;
      for (let item = 0; item < count; item++) {
        const id = `m-${key}-${item}`;
        const topic = crisisSpike > 0 && item < 2 ? 0 : (item + day + party.id) % themes.length;
        const surge = (topic === 0 && day < 12) || (day === 2 && crisisSpike > 0);
        const medium = pickMedium(random(id + 'med'));
        const isOwnAccount =
          medium === 'Facebook'
            ? true
            : medium === 'Instagram'
              ? random(id + 'igown') < 0.3
              : random(id + 'own') < 0.08;
        const hasUsername = !(medium === 'Instagram' && !isOwnAccount);
        const hasLocation = hasUsername && (medium === 'Berita daring' || random(id + 'loc') < 0.66);
        const language = pickLanguage(random(id + 'lang'), province.id, medium);
        const sentiment =
          day === 2 && crisisSpike > 0 && item < 3
            ? 2
            : surge && item % 2 === 0
              ? 2
              : Math.floor(random(id + 'sentiment') * 3);
        const options = emotionBySentiment[sentiment];
        const emotion = options[Math.floor(random(id + 'emotion') * options.length)];
        const interaction: InteractionType =
          medium === 'Berita daring'
            ? 'Artikel'
            : interactionTypes[Math.floor(random(id + 'int') * 4)];
        const cluster =
          topic === 0
            ? random(id + 'cl') < 0.62
              ? 0
              : 3
            : topic === 1
              ? random(id + 'cl') < 0.6
                ? 1
                : 4
              : 2;
        const reach = Math.round(
          (80 + random(id + 'reach') * 900) *
            (party.id === regionalLeader ? 2 : 1) *
            (surge ? 1.65 : 1),
        );
        const engagement = Math.max(
          2,
          Math.round(reach * (0.025 + random(id + 'eng') * 0.09) * (sentiment === 2 ? 1.2 : 1)),
        );
        const authorHandle = hasUsername
          ? isOwnAccount
            ? `@resmi_${party.id}_${province.id}`
            : `@${handlePrefixes[(item + party.id + index) % handlePrefixes.length]}_${province.id}_${(day * 13 + item * 7) % 97}`
          : null;
        const text = buildSampleText(language, sentiment, topic, party.name, province.name, medium);
        const row: Mention = {
          id,
          party: party.id,
          province: province.id,
          day,
          medium,
          reach,
          engagement,
          sentiment,
          emotion,
          topic,
          cluster,
          language,
          interaction,
          hasUsername,
          hasLocation,
          isOwnAccount,
          authorHandle,
          text,
        };
        posts.push(row);
        partyBucket.push(row);
        provBucket.push(row);
      }
    }
  }
}

export const mentions = posts;

export type Metrics = {
  count: number;
  exposure: number;
  engagement: number;
  sentiments: number[];
  emotions: number[];
  languages: Record<LanguageCode, number>;
  delta: number | null;
};

const metrics = new Map<string, Metrics>();

export function summary(party: number, days: number, province = ''): Metrics {
  const key = `${party}/${days}/${province}`;
  const cached = metrics.get(key);
  if (cached) return cached;
  let count = 0;
  let exposure = 0;
  let engagement = 0;
  let prior = 0;
  const sentiments = [0, 0, 0];
  const emotions = emotionLabels.map(() => 0);
  const languages: Record<LanguageCode, number> = { id: 0, jv: 0, su: 0, slang: 0 };
  const source = mentionsByParty.get(party) ?? [];
  for (const post of source) {
    if (province && post.province !== province) continue;
    if (post.day < days) {
      count++;
      exposure += post.reach;
      engagement += post.engagement;
      sentiments[post.sentiment]++;
      emotions[post.emotion]++;
      languages[post.language]++;
    } else if (post.day < days * 2) {
      prior += post.reach;
    }
  }
  const result: Metrics = {
    count,
    exposure,
    engagement,
    sentiments,
    emotions,
    languages,
    delta: prior ? (exposure - prior) / prior : null,
  };
  metrics.set(key, result);
  return result;
}

export function provinceRanking(province: string, days: number, includeUnobserved = false) {
  return parties
    .map(party => ({ ...party, ...summary(party.id, days, province) }))
    .filter(row => includeUnobserved || row.count > 0)
    .sort((a, b) => b.exposure - a.exposure || a.id - b.id);
}

export type DemographicsResult = {
  gender: number[];
  age: number[];
  total: number;
  eligibleAccounts: number;
  excludedInstagramHashtag: number;
  knownLocationCount: number;
  knownLocationRate: number;
  confidence: { gender: number; age: number; location: number };
};

const demographicsCache = new Map<string, DemographicsResult>();

export function demographics(province: string, days: number): DemographicsResult {
  const key = `${province}/${days}`;
  const cached = demographicsCache.get(key);
  if (cached) return cached;
  const gender = [0, 0, 0];
  const age = [0, 0, 0, 0, 0, 0];
  let total = 0;
  let excludedInstagramHashtag = 0;
  let knownLocationCount = 0;
  const source = mentionsByProvince.get(province) ?? [];
  for (const post of source) {
    if (post.day >= days) continue;
    total++;
    if (post.hasLocation) knownLocationCount++;
    if (post.medium === 'Instagram' && !post.hasUsername) {
      excludedInstagramHashtag++;
      gender[2]++;
      age[5]++;
      continue;
    }
    const g = random(post.id + 'gender');
    const a = random(post.id + 'age');
    gender[g < 0.39 ? 0 : g < 0.89 ? 1 : 2]++;
    age[Math.min(5, Math.floor(Math.pow(a, 1.38) * 6))]++;
  }
  const eligibleAccounts = total - excludedInstagramHashtag;
  const knownLocationRate = total ? knownLocationCount / total : 0;
  const jitter = (random(`conf-${province}-${days}`) - 0.5) * 0.06;
  const result: DemographicsResult = {
    gender,
    age,
    total,
    eligibleAccounts,
    excludedInstagramHashtag,
    knownLocationCount,
    knownLocationRate,
    confidence: {
      gender: eligibleAccounts ? Math.min(0.92, Math.max(0.68, 0.79 + jitter)) : 0,
      age: eligibleAccounts ? Math.min(0.88, Math.max(0.61, 0.72 + jitter)) : 0,
      location: total ? Math.min(0.86, Math.max(0.45, knownLocationRate * 0.94)) : 0,
    },
  };
  demographicsCache.set(key, result);
  return result;
}

const givenNames = ['Ari', 'Nila', 'Raka', 'Tara', 'Maya', 'Damar'];
const surnames = [
  'Naratama', 'Abimaya', 'Sewandari', 'Adikara', 'Prabasari', 'Arunika', 'Desantara', 'Wirasena',
];
const memberNames = givenNames.flatMap(given => surnames.map(last => `${given} ${last}`));
const memberRows = new Map<number, ReturnType<typeof buildMembers>>();

export function members(party: number) {
  const existing = memberRows.get(party);
  if (existing) return existing;
  const rows = buildMembers(party);
  memberRows.set(party, rows);
  return rows;
}

const jobs = [
  'Ketua Umum', 'Sekretaris Jenderal', 'Ketua Bidang', 'Ketua Wilayah', 'Ketua Cabang', 'Anggota',
];

function buildMembers(party: number) {
  const source = mentionsByParty.get(party) ?? [];
  return jobs.map((job, index) => {
    const id = `member-${party}-${index}`;
    const activities = Array.from({ length: 3 + Math.floor(random(id) * 6) }, (_, i) => {
      const activityId = `${id}-${i}`;
      const aligned = random(activityId) > 0.27;
      return {
        id: activityId,
        name: `${themes[(i + index) % 3]} · Kegiatan ${i + 1}`,
        goal: goals[(i + index) % 3],
        aligned,
        evidence: aligned
          ? 'Laporan mencatat hasil yang sesuai dengan target kegiatan pusat.'
          : 'Laporan belum menunjukkan hasil yang memenuhi indikator pusat.',
      };
    });
    const activityPosts = source.filter(
      post => Math.floor(random(post.id + 'activity') * jobs.length) === index,
    );
    const before = activityPosts.filter(post => post.day >= 30).reduce((sum, post) => sum + post.reach, 0);
    const after = activityPosts.filter(post => post.day < 30).reduce((sum, post) => sum + post.reach, 0);
    const engagement = activityPosts
      .filter(post => post.day < 30)
      .reduce((sum, post) => sum + post.engagement, 0);
    const defaultConsent = index < 4;
    return {
      id,
      name: memberNames[(index + party * 7) % memberNames.length],
      job,
      unit: index < 3 ? 'Pusat' : index === 3 ? 'Provinsi' : index === 4 ? 'Kabupaten/Kota' : 'Cabang',
      activities,
      aligned: activities.filter(a => a.aligned).length,
      postCount30d: activityPosts.filter(post => post.day < 30).length,
      engagement,
      before,
      after,
      change: before ? (after - before) / before : null,
      defaultConsent,
      defaultXHandle: `@${memberNames[(index + party * 7) % memberNames.length].toLowerCase().replace(/\s+/g, '_')}`,
      defaultMetaConnected: index < 3,
      estimatedXReadsMonthly: 650 + Math.floor(random(id + 'xread') * 1200),
    };
  });
}

export function issues(party: number, days: number) {
  const source = mentionsByParty.get(party) ?? [];
  return themes
    .map((title, topic) => {
      const all = source.filter(
        post => post.topic === topic && post.sentiment === 2 && post.day < 2 * days,
      );
      const current = all
        .filter(post => post.day < days)
        .sort((a, b) => a.day - b.day || a.id.localeCompare(b.id));
      const prior = all.length - current.length;
      const counts = media
        .map(name => ({ name, count: current.filter(post => post.medium === name).length }))
        .sort((a, b) => b.count - a.count);
      return {
        id: `issue-${party}-${topic}`,
        party,
        topic,
        title,
        problem: `Percakapan publik mempertanyakan ${title.toLowerCase()}.`,
        count: current.length,
        delta: prior ? (current.length - prior) / prior : null,
        channel: counts[0].name,
        posts: current.slice(0, 4),
      };
    })
    .sort((a, b) => b.count - a.count);
}

export type Issue = ReturnType<typeof issues>[number];
