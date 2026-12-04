import { partyById, period, summary, themes, type Issue, type Mention } from './data';
import { readTenantState, writeTenantState, type UserRole } from './tenant';

export type Role = UserRole;
export type Status =
  | 'Draf'
  | 'Menunggu tinjauan'
  | 'Perlu revisi'
  | 'Ditolak'
  | 'Disetujui'
  | 'Siap disimulasikan'
  | 'Selesai';
export type Draft = { narrative: string; alternative: string };
export type Case = {
  issue: Issue;
  status: Status;
  draft: Draft;
  versions: Draft[];
  result: string;
  history: { actor: Role; status: Status; at: string; note: string }[];
};
type Command =
  | { type: 'save' | 'submit'; draft: Draft }
  | { type: 'approve' | 'revise' | 'reject' | 'prepare' | 'finish'; note: string };

const legacyKey = 'derai.demo-party.responses.v1';
const fallbackMap = new Map<string, Case[]>();
let memoryOnly = false;

function caseStorageKey(tenantId?: string) {
  return tenantId ? `derai.mt.v1.${tenantId}.responses` : legacyKey;
}

export function readCases(tenantId?: string): Case[] {
  const key = caseStorageKey(tenantId);
  if (memoryOnly) return fallbackMap.get(key) ?? [];
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? '[]') as Case[];
  } catch {
    return fallbackMap.get(key) ?? [];
  }
}

export function newCase(issue: Issue): Case {
  return {
    issue,
    status: 'Draf',
    versions: [],
    history: [],
    result: '',
    draft: {
      narrative: `Kami mencatat pertanyaan mengenai ${issue.title.toLowerCase()}. Tim akan memeriksa catatan program dan menyampaikan pembaruan status berdasarkan temuan yang terverifikasi.`,
      alternative: `Pembaruan layanan · jadwal dan cara memantau ${issue.title.toLowerCase()}.`,
    },
  };
}

export function commit(entry: Case, role: Role, command: Command, tenantId?: string): Case {
  const key = caseStorageKey(tenantId);
  const all = readCases(tenantId);
  const current = structuredClone(all.find(row => row.issue.id === entry.issue.id) ?? entry);
  const editable = ['Draf', 'Perlu revisi'].includes(current.status);
  const demand = (valid: boolean, message: string) => {
    if (!valid) throw new Error(message);
  };
  let note = '';
  switch (command.type) {
    case 'save':
    case 'submit':
      demand(role === 'Analis' && editable, 'Hanya analis yang dapat menyunting draf dan mengirim revisi.');
      current.draft = command.draft;
      if (command.type === 'submit') {
        demand(Object.values(command.draft).every(value => !!value.trim()), 'Isi narasi dan topik alternatif.');
        current.versions.push({ ...command.draft });
        current.status = 'Menunggu tinjauan';
      }
      break;
    case 'approve':
    case 'revise':
    case 'reject':
      demand(
        role === 'Peninjau' && current.status === 'Menunggu tinjauan',
        'Keputusan memerlukan peninjau dan draf yang sudah diajukan.',
      );
      note = command.note.trim();
      demand(command.type === 'approve' || !!note, 'Isi alasan keputusan.');
      current.status =
        command.type === 'approve' ? 'Disetujui' : command.type === 'revise' ? 'Perlu revisi' : 'Ditolak';
      break;
    case 'prepare':
      demand(
        role === 'Analis' && current.status === 'Disetujui',
        'Tanggapan memerlukan persetujuan sebelum simulasi.',
      );
      current.status = 'Siap disimulasikan';
      break;
    case 'finish':
      demand(
        role === 'Analis' && current.status === 'Siap disimulasikan',
        'Tandai draf siap disimulasikan terlebih dahulu.',
      );
      note = command.note.trim();
      demand(!!note, 'Isi hasil simulasi.');
      current.result = note;
      current.status = 'Selesai';
      break;
  }
  current.history.push({ actor: role, status: current.status, at: new Date().toISOString(), note });
  const next = [current, ...all.filter(row => row.issue.id !== current.issue.id)];
  fallbackMap.set(key, next);
  try {
    sessionStorage.setItem(key, JSON.stringify(next));
  } catch {
    memoryOnly = true;
  }
  return current;
}

/* Fitur 4: Editor Playbook & Mesin Aturan */
export type PlaybookRule = {
  id: string;
  name: string;
  enabled: boolean;
  severity: 'Tinggi' | 'Sedang' | 'Rendah';
  topicIndex: number | null;
  minNegativeShare: number; // 0..1
  minVolumeDelta: number; // e.g. 0.15 = +15%
  requireAnomaly: boolean;
  ownerRole: string;
  slaHours: number;
  steps: string[];
  channelTarget: string;
};

export type PlaybookActionLog = {
  id: string;
  ruleId: string;
  ruleName: string;
  partyId: number;
  at: string;
  actorRole: UserRole;
  note: string;
};

export const defaultPlaybooks: PlaybookRule[] = [
  {
    id: 'pb-1',
    name: 'Respons Cepat Lonjakan Aspirasi Negatif',
    enabled: true,
    severity: 'Tinggi',
    topicIndex: 0,
    minNegativeShare: 0.34,
    minVolumeDelta: 0.1,
    requireAnomaly: false,
    ownerRole: 'Tim Komunikasi Krisis',
    slaHours: 4,
    channelTarget: 'Akun resmi X, Instagram & rilis media',
    steps: [
      'Verifikasi 3–5 unggahan bukti utama bersama unit daerah terkait.',
      'Susun draf klarifikasi faktual berdasar catatan program terverifikasi.',
      'Ajukan persetujuan Peninjau sebelum publikasi pada akun resmi.',
      'Kirim ringkasan situasi ke grup pimpinan via WhatsApp/Telegram.',
    ],
  },
  {
    id: 'pb-2',
    name: 'Klarifikasi Jadwal & Transparansi Program',
    enabled: true,
    severity: 'Sedang',
    topicIndex: 1,
    minNegativeShare: 0.28,
    minVolumeDelta: 0,
    requireAnomaly: false,
    ownerRole: 'Bidang Humas & Program',
    slaHours: 12,
    channelTarget: 'Halaman resmi Facebook, Instagram & situs web',
    steps: [
      'Siapkan infografik jadwal pelaksanaan dan kanal pengaduan resmi.',
      'Publikasikan pembaruan pada jam engagement puncak akun resmi.',
      'Pantau perubahan sentimen 48 jam pascapublikasi.',
    ],
  },
  {
    id: 'pb-3',
    name: 'Eskalasi Anomali Krisis Lintas Kanal',
    enabled: true,
    severity: 'Tinggi',
    topicIndex: null,
    minNegativeShare: 0.3,
    minVolumeDelta: 0.05,
    requireAnomaly: true,
    ownerRole: 'Pimpinan & Juru Bicara Resmi',
    slaHours: 2,
    channelTarget: 'WhatsApp Pimpinan & Konferensi Pers',
    steps: [
      'Aktifkan pemantauan per jam pada topik pemicu anomali.',
      'Generate draf Laporan Isu Krisis melalui Agen LLM dan validasi angka.',
      'Tahan publikasi kampanye rutin sampai klarifikasi resmi disetujui.',
    ],
  },
];

export function readPlaybooks(tenantId: string): PlaybookRule[] {
  return readTenantState(tenantId, 'playbooks', defaultPlaybooks);
}

export function savePlaybooks(tenantId: string, rules: PlaybookRule[]) {
  writeTenantState(tenantId, 'playbooks', rules);
}

export function readPlaybookLogs(tenantId: string): PlaybookActionLog[] {
  return readTenantState(tenantId, 'playbookLogs', []);
}

export function logPlaybookAction(
  tenantId: string,
  rule: PlaybookRule,
  partyId: number,
  actorRole: UserRole,
  note: string,
): PlaybookActionLog[] {
  const prev = readPlaybookLogs(tenantId);
  const next: PlaybookActionLog[] = [
    {
      id: `pblog-${Date.now()}`,
      ruleId: rule.id,
      ruleName: rule.name,
      partyId,
      at: new Date().toISOString(),
      actorRole,
      note: note.trim() || 'Tindakan playbook dijalankan sesuai daftar periksa.',
    },
    ...prev,
  ].slice(0, 40);
  writeTenantState(tenantId, 'playbookLogs', next);
  return next;
}

export function evaluatePlaybooks(
  party: number,
  days: number,
  rules: PlaybookRule[],
  hasActiveAnomaly: boolean,
  issueList: Issue[],
) {
  const stats = summary(party, days);
  const overallNegShare = stats.count ? stats.sentiments[2] / stats.count : 0;
  const overallDelta = stats.delta ?? 0;
  return rules.map(rule => {
    const matchedIssue =
      rule.topicIndex == null ? issueList[0] : issueList.find(item => item.topic === rule.topicIndex);
    const topicDelta = matchedIssue?.delta ?? overallDelta;
    const negHit = overallNegShare >= rule.minNegativeShare;
    const deltaHit = topicDelta >= rule.minVolumeDelta || overallDelta >= rule.minVolumeDelta;
    const anomalyHit = !rule.requireAnomaly || hasActiveAnomaly;
    const triggered = rule.enabled && negHit && deltaHit && anomalyHit;
    const reasons: string[] = [];
    if (negHit) reasons.push(`Sentimen negatif ${(overallNegShare * 100).toFixed(1)}% ≥ ${(rule.minNegativeShare * 100).toFixed(0)}%`);
    if (deltaHit) reasons.push(`Perubahan volume/eksposur ${(Math.max(topicDelta, overallDelta) * 100).toFixed(1)}% ≥ ${(rule.minVolumeDelta * 100).toFixed(0)}%`);
    if (rule.requireAnomaly && hasActiveAnomaly) reasons.push('Anomali statistik aktif terdeteksi');
    return {
      rule,
      triggered,
      topicLabel: rule.topicIndex == null ? 'Semua topik' : themes[rule.topicIndex],
      reasons,
      matchedIssue,
    };
  });
}

/* Fitur 5: Tindak Lanjut Otomatis Berbasis Agen LLM (Human-in-the-loop) */
export type ReportTemplate = 'Harian' | 'Mingguan' | 'Isu Krisis';
export type ReportStatus = 'Draf Agen' | 'Menunggu Persetujuan' | 'Perlu Revisi' | 'Disetujui' | 'Terkirim';

export type VerifiedFact = {
  label: string;
  value: string;
  source: string;
};

export type AgentReport = {
  id: string;
  template: ReportTemplate;
  partyId: number;
  partyName: string;
  days: number;
  title: string;
  status: ReportStatus;
  createdAt: string;
  body: string;
  facts: VerifiedFact[];
  evidence: Pick<Mention, 'id' | 'medium' | 'day' | 'sentiment' | 'reach' | 'text'>[];
  reviewerNote: string;
  sentVia: string[];
  history: { actorRole: UserRole; status: ReportStatus; at: string; note: string }[];
};

export function readAgentReports(tenantId: string): AgentReport[] {
  return readTenantState(tenantId, 'agentReports', []);
}

export function saveAgentReports(tenantId: string, reports: AgentReport[]) {
  writeTenantState(tenantId, 'agentReports', reports);
}

export function generateAgentReport(input: {
  partyId: number;
  days: number;
  template: ReportTemplate;
  topClusterTitle: string;
  topClusterShare: number;
  topFigureName: string;
  topFigureIndex: number;
  anomalyCount: number;
  evidence: Mention[];
  actorRole: UserRole;
}): AgentReport {
  const p = partyById(input.partyId);
  const stats = summary(input.partyId, input.days);
  const posShare = stats.count ? ((stats.sentiments[0] / stats.count) * 100).toFixed(1) : '0.0';
  const negShare = stats.count ? ((stats.sentiments[2] / stats.count) * 100).toFixed(1) : '0.0';
  const deltaText =
    stats.delta == null ? 'N/A' : `${stats.delta >= 0 ? '+' : ''}${(stats.delta * 100).toFixed(1)}%`;
  const facts: VerifiedFact[] = [
    { label: 'Total mention', value: stats.count.toLocaleString('id-ID'), source: 'Modul Fitur 1 (API Resmi)' },
    { label: 'Estimasi eksposur', value: stats.exposure.toLocaleString('id-ID'), source: 'Modul Fitur 1 (Agregat)' },
    { label: 'Perubahan eksposur', value: deltaText, source: `Pembanding ${period(input.days, true)}` },
    { label: 'Sentimen positif / negatif', value: `${posShare}% / ${negShare}%`, source: 'Modul Fitur 13 (Sentimen)' },
    { label: 'Klaster dominan', value: `${input.topClusterTitle} (${(input.topClusterShare * 100).toFixed(1)}%)`, source: 'Modul Fitur 12 (Embedding)' },
    { label: 'Tokoh tertinggi', value: `${input.topFigureName} (indeks ${input.topFigureIndex.toFixed(1)})`, source: 'Modul Fitur 8 (Indeks Tokoh)' },
    { label: 'Anomali krisis aktif', value: `${input.anomalyCount} hari anomali`, source: 'Modul Fitur 11 (Z-score)' },
  ];
  const opening =
    input.template === 'Isu Krisis'
      ? `Peringatan ringkas isu krisis untuk ${p.name} pada periode ${period(input.days)}. Sistem mendeteksi ${input.anomalyCount} titik anomali statistik yang memerlukan verifikasi tim komunikasi.`
      : `Ringkasan ${input.template.toLowerCase()} pemantauan percakapan publik ${p.name} untuk periode ${period(input.days)}.`;
  const body = [
    opening,
    '',
    `1. Volume & Jangkauan: Tercatat ${stats.count.toLocaleString('id-ID')} mention dengan estimasi eksposur ${stats.exposure.toLocaleString('id-ID')} (${deltaText} dibanding periode sebelumnya).`,
    `2. Sentimen Lintas Bahasa: Positif ${posShare}% dan negatif ${negShare}%. Seluruh angka dikutip langsung dari tabel analitik sistem tanpa interpolasi LLM.`,
    `3. Narasi Utama: Klaster "${input.topClusterTitle}" menyumbang ${(input.topClusterShare * 100).toFixed(1)}% percakapan.`,
    `4. Sorotan Tokoh: ${input.topFigureName} mencatat indeks popularitas tertinggi (${input.topFigureIndex.toFixed(1)}/100).`,
    `5. Rekomendasi Tindak Lanjut: Prioritaskan klarifikasi terverifikasi pada kanal resmi untuk topik negatif utama dan jadwalkan rilis pembaruan setelah persetujuan Peninjau.`,
  ].join('\n');
  const now = new Date().toISOString();
  return {
    id: `rep-${input.partyId}-${Date.now()}`,
    template: input.template,
    partyId: input.partyId,
    partyName: p.name,
    days: input.days,
    title: `Laporan ${input.template} · ${p.name} (${period(input.days)})`,
    status: 'Draf Agen',
    createdAt: now,
    body,
    facts,
    evidence: input.evidence.slice(0, 3).map(m => ({
      id: m.id,
      medium: m.medium,
      day: m.day,
      sentiment: m.sentiment,
      reach: m.reach,
      text: m.text,
    })),
    reviewerNote: '',
    sentVia: [],
    history: [
      {
        actorRole: input.actorRole,
        status: 'Draf Agen',
        at: now,
        note: 'Draf disusun otomatis dari data terstruktur; wajib tinjauan manual sebelum dikirim.',
      },
    ],
  };
}

export function transitionAgentReport(
  report: AgentReport,
  role: UserRole,
  action: 'submit' | 'approve' | 'revise' | 'send',
  note = '',
  channels: string[] = [],
): AgentReport {
  const next = structuredClone(report);
  const cleanNote = note.trim();
  if (action === 'submit') {
    if (!['Analis', 'Admin Tenant'].includes(role)) {
      throw new Error('Hanya Analis atau Admin Tenant yang dapat mengajukan draf laporan.');
    }
    if (!['Draf Agen', 'Perlu Revisi'].includes(next.status)) {
      throw new Error('Hanya draf atau laporan perlu revisi yang dapat diajukan.');
    }
    next.status = 'Menunggu Persetujuan';
  } else if (action === 'approve' || action === 'revise') {
    if (!['Peninjau', 'Pimpinan'].includes(role)) {
      throw new Error('Persetujuan manual hanya dapat dilakukan oleh Peninjau atau Pimpinan.');
    }
    if (next.status !== 'Menunggu Persetujuan') {
      throw new Error('Laporan harus berstatus Menunggu Persetujuan.');
    }
    if (action === 'revise' && !cleanNote) {
      throw new Error('Isi catatan revisi untuk analis.');
    }
    next.reviewerNote = cleanNote;
    next.status = action === 'approve' ? 'Disetujui' : 'Perlu Revisi';
  } else if (action === 'send') {
    if (next.status !== 'Disetujui') {
      throw new Error('Laporan wajib disetujui secara manual sebelum dapat dikirim.');
    }
    if (!channels.length) {
      throw new Error('Pilih minimal satu kanal pengiriman (WhatsApp/Telegram).');
    }
    next.sentVia = channels;
    next.status = 'Terkirim';
  }
  next.history.push({
    actorRole: role,
    status: next.status,
    at: new Date().toISOString(),
    note: cleanNote || (action === 'send' ? `Dikirim via ${channels.join(', ')}` : ''),
  });
  return next;
}
