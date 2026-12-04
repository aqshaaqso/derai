export type UserRole = 'Admin Tenant' | 'Analis' | 'Peninjau' | 'Pimpinan';

export type TenantUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
};

export type ConnectedAccount = {
  platform: 'X' | 'YouTube' | 'Threads' | 'Instagram' | 'Facebook';
  handle: string;
  accountType: string;
  verified: boolean;
  historyMonths: number;
  status: 'Terhubung' | 'Menunggu App Review' | 'Menunggu Audit Kuota';
};

export type TenantProfile = {
  id: string;
  name: string;
  code: string;
  packageName: string;
  defaultPartyId: number;
  annualPriceIdr: number;
  sharedTopicsEnabled: boolean;
  llmCacheHitRate: number;
  licensedAddonEnabled: boolean;
  quotas: {
    maxTopics: number;
    xPostReadsMonthly: number;
    xPostReadsUsed: number;
    llmCallsMonthly: number;
    llmCallsUsed: number;
    ytUnitsDaily: number;
    ytUnitsUsed: number;
    ytSearchDaily: number;
    ytSearchUsed: number;
    igBusinessAccounts: number;
    waMessagesMonthly: number;
    waMessagesUsed: number;
  };
  connectedAccounts: ConnectedAccount[];
  users: TenantUser[];
};

export const tenants: TenantProfile[] = [
  {
    id: 'tenant-demokrat',
    name: 'DPP Partai Demokrat',
    code: 'CL-001',
    packageName: 'Enterprise Tahunan',
    defaultPartyId: 14,
    annualPriceIdr: 350_000_000,
    sharedTopicsEnabled: true,
    llmCacheHitRate: 0.42,
    licensedAddonEnabled: false,
    quotas: {
      maxTopics: 25,
      xPostReadsMonthly: 50_000,
      xPostReadsUsed: 31_420,
      llmCallsMonthly: 18_000,
      llmCallsUsed: 9_840,
      ytUnitsDaily: 10_000,
      ytUnitsUsed: 4_250,
      ytSearchDaily: 100,
      ytSearchUsed: 38,
      igBusinessAccounts: 2,
      waMessagesMonthly: 1_500,
      waMessagesUsed: 620,
    },
    connectedAccounts: [
      { platform: 'X', handle: '@PDemokrat', accountType: 'Akun Resmi Terverifikasi', verified: true, historyMonths: 12, status: 'Terhubung' },
      { platform: 'YouTube', handle: 'Demokrat TV', accountType: 'Kanal Resmi', verified: true, historyMonths: 14, status: 'Menunggu Audit Kuota' },
      { platform: 'Threads', handle: '@pdemokrat.official', accountType: 'Akun Resmi', verified: true, historyMonths: 4, status: 'Menunggu App Review' },
      { platform: 'Instagram', handle: '@pdemokrat', accountType: 'Instagram Business', verified: true, historyMonths: 12, status: 'Terhubung' },
      { platform: 'Instagram', handle: '@fraksidemokrat', accountType: 'Instagram Business', verified: true, historyMonths: 8, status: 'Terhubung' },
      { platform: 'Facebook', handle: 'Partai Demokrat Official', accountType: 'Halaman Klien', verified: true, historyMonths: 18, status: 'Terhubung' },
    ],
    users: [
      { id: 'u1', name: 'Deden Pratama', email: 'deden@klien-a.id', role: 'Admin Tenant', active: true },
      { id: 'u2', name: 'Sinta Wijaya', email: 'sinta@klien-a.id', role: 'Analis', active: true },
      { id: 'u3', name: 'Bambang Haryo', email: 'bambang@klien-a.id', role: 'Peninjau', active: true },
      { id: 'u4', name: 'Dewi Anggraini', email: 'dewi@klien-a.id', role: 'Pimpinan', active: true },
    ],
  },
  {
    id: 'tenant-nusantara',
    name: 'Sekretariat Koalisi Nusantara',
    code: 'CL-002',
    packageName: 'Enterprise Tahunan',
    defaultPartyId: 4,
    annualPriceIdr: 350_000_000,
    sharedTopicsEnabled: true,
    llmCacheHitRate: 0.37,
    licensedAddonEnabled: true,
    quotas: {
      maxTopics: 30,
      xPostReadsMonthly: 50_000,
      xPostReadsUsed: 41_890,
      llmCallsMonthly: 20_000,
      llmCallsUsed: 13_410,
      ytUnitsDaily: 10_000,
      ytUnitsUsed: 6_800,
      ytSearchDaily: 100,
      ytSearchUsed: 61,
      igBusinessAccounts: 1,
      waMessagesMonthly: 2_000,
      waMessagesUsed: 1_120,
    },
    connectedAccounts: [
      { platform: 'X', handle: '@KoalisiNusantara', accountType: 'Akun Resmi Terverifikasi', verified: true, historyMonths: 6, status: 'Terhubung' },
      { platform: 'YouTube', handle: 'Nusantara Channel', accountType: 'Kanal Resmi', verified: true, historyMonths: 5, status: 'Terhubung' },
      { platform: 'Instagram', handle: '@koalisi.nusantara', accountType: 'Instagram Business', verified: true, historyMonths: 3, status: 'Terhubung' },
      { platform: 'Facebook', handle: 'Koalisi Nusantara', accountType: 'Halaman Klien', verified: true, historyMonths: 9, status: 'Terhubung' },
    ],
    users: [
      { id: 'u5', name: 'Rina Kusuma', email: 'rina@klien-b.id', role: 'Admin Tenant', active: true },
      { id: 'u6', name: 'Fajar Nugroho', email: 'fajar@klien-b.id', role: 'Analis', active: true },
      { id: 'u7', name: 'Hendra Saputra', email: 'hendra@klien-b.id', role: 'Peninjau', active: true },
    ],
  },
  {
    id: 'tenant-publik',
    name: 'Lembaga Riset Kebijakan Publik',
    code: 'CL-003',
    packageName: 'Pilot Tahunan',
    defaultPartyId: 3,
    annualPriceIdr: 350_000_000,
    sharedTopicsEnabled: false,
    llmCacheHitRate: 0.29,
    licensedAddonEnabled: false,
    quotas: {
      maxTopics: 15,
      xPostReadsMonthly: 50_000,
      xPostReadsUsed: 14_350,
      llmCallsMonthly: 12_000,
      llmCallsUsed: 4_120,
      ytUnitsDaily: 10_000,
      ytUnitsUsed: 1_900,
      ytSearchDaily: 100,
      ytSearchUsed: 19,
      igBusinessAccounts: 1,
      waMessagesMonthly: 1_000,
      waMessagesUsed: 245,
    },
    connectedAccounts: [
      { platform: 'X', handle: '@RisetPublikID', accountType: 'Akun Resmi Terverifikasi', verified: true, historyMonths: 2, status: 'Terhubung' },
      { platform: 'Instagram', handle: '@risetpublik.id', accountType: 'Instagram Business', verified: true, historyMonths: 2, status: 'Menunggu App Review' },
      { platform: 'Facebook', handle: 'Riset Kebijakan Publik', accountType: 'Halaman Klien', verified: false, historyMonths: 2, status: 'Menunggu App Review' },
    ],
    users: [
      { id: 'u8', name: 'Nadia Putri', email: 'nadia@klien-c.id', role: 'Admin Tenant', active: true },
      { id: 'u9', name: 'Ilham Ramadhan', email: 'ilham@klien-c.id', role: 'Analis', active: true },
      { id: 'u10', name: 'Dr. Arif Wibowo', email: 'arif@klien-c.id', role: 'Peninjau', active: true },
    ],
  },
];

export const tenantById = (id: string) => tenants.find(row => row.id === id) ?? tenants[0];

export function rbacCapabilities(role: UserRole) {
  return {
    canManageTenant: role === 'Admin Tenant',
    canEditTopics: role === 'Admin Tenant' || role === 'Analis',
    canEditDraft: role === 'Analis',
    canReviewDraft: role === 'Peninjau',
    canEditPlaybook: role === 'Admin Tenant' || role === 'Analis',
    canGenerateReport: role === 'Admin Tenant' || role === 'Analis',
    canApproveReport: role === 'Peninjau' || role === 'Pimpinan',
    canEditClusters: role === 'Admin Tenant' || role === 'Analis',
    canEditGlossary: role === 'Admin Tenant' || role === 'Analis',
    canConfigureAlerts: role === 'Admin Tenant' || role === 'Analis',
    canSendNotification: role === 'Admin Tenant' || role === 'Analis' || role === 'Peninjau',
    canManageConsent: role === 'Admin Tenant' || role === 'Analis',
    canEditWeights: role === 'Admin Tenant',
  };
}

const memoryStore = new Map<string, string>();

function storageKey(tenantId: string, slice: string) {
  return `derai.mt.v1.${tenantId}.${slice}`;
}

export function readTenantState<T>(tenantId: string, slice: string, fallback: T): T {
  const key = storageKey(tenantId, slice);
  try {
    const raw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(key) : memoryStore.get(key);
    if (raw == null) return structuredClone(fallback);
    return JSON.parse(raw) as T;
  } catch {
    const mem = memoryStore.get(key);
    return mem ? (JSON.parse(mem) as T) : structuredClone(fallback);
  }
}

export function writeTenantState<T>(tenantId: string, slice: string, value: T): void {
  const key = storageKey(tenantId, slice);
  const serialized = JSON.stringify(value);
  memoryStore.set(key, serialized);
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(key, serialized);
  } catch {
    // Fallback to memoryStore when storage quota is unavailable.
  }
}

export function clearMemoryStore() {
  memoryStore.clear();
}

export type AuditEntry = {
  id: string;
  at: string;
  tenantId: string;
  actor: string;
  role: UserRole;
  action: string;
  target: string;
  detail: string;
};

export function readAudit(tenantId: string): AuditEntry[] {
  const profile = tenantById(tenantId);
  const seed: AuditEntry[] = [
    {
      id: `aud-${tenantId}-1`,
      at: '2026-11-16T08:15:00.000Z',
      tenantId,
      actor: profile.users[0]?.name ?? 'Admin',
      role: 'Admin Tenant',
      action: 'Verifikasi isolasi tenant',
      target: profile.code,
      detail: 'Namespace penyimpanan, kuota topik, dan batas baca X API terverifikasi terpisah.',
    },
    {
      id: `aud-${tenantId}-2`,
      at: '2026-11-16T09:30:00.000Z',
      tenantId,
      actor: profile.users[1]?.name ?? 'Analis',
      role: 'Analis',
      action: 'Sinkronisasi konektor resmi',
      target: 'X / YouTube / RSS',
      detail: 'Penarikan terjadwal tanpa scraping berhasil; duplikat dan spam tersaring.',
    },
  ];
  return readTenantState<AuditEntry[]>(tenantId, 'audit', seed);
}

export function appendAudit(
  tenantId: string,
  role: UserRole,
  action: string,
  target: string,
  detail: string,
): AuditEntry[] {
  const profile = tenantById(tenantId);
  const actor = profile.users.find(u => u.role === role)?.name ?? role;
  const current = readAudit(tenantId);
  const next: AuditEntry[] = [
    {
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      at: new Date().toISOString(),
      tenantId,
      actor,
      role,
      action,
      target,
      detail,
    },
    ...current,
  ].slice(0, 60);
  writeTenantState(tenantId, 'audit', next);
  return next;
}

export type FeatureSpec = {
  no: number;
  name: string;
  origin: 'Demo' | 'Baru' | 'Di luar lingkup';
  opportunity: 'Tinggi' | 'Sedang' | 'Ditolak';
  phase: string;
  md: number;
  page?: string;
  summary: string;
};

export const featureMatrix: FeatureSpec[] = [
  { no: 1, name: 'Pengumpulan data media sosial berbasis topik', origin: 'Demo', opportunity: 'Sedang', phase: 'Fase 2', md: 13, page: 'Sumber Data & Berita', summary: '5 konektor API resmi (X, YouTube, Threads, IG, FB), penjadwalan, dedup, rate limit.' },
  { no: 2, name: 'Estimasi profil demografis akun', origin: 'Demo', opportunity: 'Sedang', phase: 'Fase 2', md: 8, page: 'Spasial & Demografi', summary: 'Agregat usia, gender, lokasi + tingkat keyakinan; non-biometrik (UU PDP); eksklusi tagar IG.' },
  { no: 3, name: 'Graf relasi antarakun', origin: 'Demo', opportunity: 'Tinggi', phase: 'Fase 2', md: 9, page: 'Graf & Influencer', summary: 'Graf interaksi, deteksi komunitas, sentralitas, optimasi volume produksi.' },
  { no: 4, name: 'Playbook rekomendasi tindakan', origin: 'Demo', opportunity: 'Tinggi', phase: 'Fase 2', md: 7, page: 'Playbook & Persetujuan', summary: 'Editor playbook & mesin aturan berbasis ambang isu + alur persetujuan.' },
  { no: 5, name: 'Tindak lanjut otomatis berbasis agen', origin: 'Baru', opportunity: 'Tinggi', phase: 'Fase 5', md: 15, page: 'Agen & Strategi', summary: 'Agen LLM penyusun draf laporan dari angka sistem dengan persetujuan manual.' },
  { no: 6, name: 'Rekomendasi strategi trafik & sentimen', origin: 'Baru', opportunity: 'Sedang', phase: 'Fase 5', md: 12, page: 'Agen & Strategi', summary: 'Konten, waktu unggah, pesan kunci & tagar khusus akun resmi terverifikasi.' },
  { no: 7, name: 'Rekayasa tren akun tidak autentik', origin: 'Di luar lingkup', opportunity: 'Ditolak', phase: '—', md: 0, summary: 'Melanggar kebijakan seluruh platform media sosial. Diganti amplifikasi resmi (Fitur 6).' },
  { no: 8, name: 'Pengukuran popularitas tokoh potensial', origin: 'Baru', opportunity: 'Tinggi', phase: 'Fase 4', md: 9, page: 'Tokoh & Elektabilitas', summary: 'Indeks gabungan volume, SoV, engagement, sentimen + alias & kata pengecualian.' },
  { no: 9, name: 'KPI anggota organisasi', origin: 'Baru', opportunity: 'Sedang', phase: 'Fase 4', md: 11, page: 'Organisasi & KPI', summary: 'Registrasi akun anggota, bobot KPI admin, formulir persetujuan UU PDP.' },
  { no: 10, name: 'Analisis elektabilitas pesaing & pemicu', origin: 'Baru', opportunity: 'Sedang', phase: 'Fase 4', md: 13, page: 'Tokoh & Elektabilitas', summary: 'Indikator digital (bukan survei), deteksi titik perubahan & atribusi klaster/berita.' },
  { no: 11, name: 'Peringatan dini isu krisis', origin: 'Baru', opportunity: 'Tinggi', phase: 'Fase 3', md: 10, page: 'Krisis & Prediksi', summary: 'Deteksi anomali statistik (z-score) & ambang manual (2–4 minggu data dasar).' },
  { no: 12, name: 'Pengelompokan narasi otomatis', origin: 'Baru', opportunity: 'Tinggi', phase: 'Fase 3', md: 12, page: 'Narasi & Sentimen', summary: 'Klasterisasi embedding multibahasa, ringkasan LLM, rename & merge klaster.' },
  { no: 13, name: 'Sentimen bahasa daerah & bahasa gaul', origin: 'Baru', opportunity: 'Sedang', phase: 'Fase 3', md: 13, page: 'Narasi & Sentimen', summary: 'Indonesia, Jawa, Sunda & slang + kamus + set evaluasi 1.000 teks berlabel.' },
  { no: 14, name: 'Pemetaan influencer & pemimpin opini', origin: 'Baru', opportunity: 'Tinggi', phase: 'Fase 3', md: 9, page: 'Graf & Influencer', summary: 'Skor pengaruh (sentralitas + jangkauan + engagement) per topik & wilayah.' },
  { no: 15, name: 'Pemantauan media daring & portal berita', origin: 'Baru', opportunity: 'Tinggi', phase: 'Fase 3', md: 13, page: 'Sumber Data & Berita', summary: 'RSS & Google News berdampingan medsos; simpan ringkasan & tautan (hak cipta).' },
  { no: 16, name: 'Pengukuran efektivitas kampanye', origin: 'Baru', opportunity: 'Sedang', phase: 'Fase 4', md: 9, page: 'Efektivitas Kampanye', summary: 'Perbandingan sebelum–sesudah vs topik pembanding + peristiwa eksternal.' },
  { no: 17, name: 'Prediksi tren isu (3–7 hari)', origin: 'Baru', opportunity: 'Sedang', phase: 'Fase 4', md: 12, page: 'Krisis & Prediksi', summary: 'Peramalan deret waktu dengan rentang ketidakpastian (min. 4–8 minggu riwayat).' },
  { no: 18, name: 'Notifikasi WhatsApp & Telegram', origin: 'Baru', opportunity: 'Tinggi', phase: 'Fase 3', md: 7, page: 'Notifikasi WA/TG', summary: 'WhatsApp Business Platform (BSP) & Telegram Bot untuk ringkasan harian & krisis.' },
];

export const sprintGates = [
  { gate: 'G1', date: '15 Jan 2027', label: 'Kebutuhan, arsitektur & desain UI disetujui; lingkup dibekukan' },
  { gate: 'G2', date: '29 Jan 2027', label: 'Fitur demo 1–4 siap produksi + fondasi multi-tenant' },
  { gate: 'G3', date: '5 Mar 2027', label: 'Code freeze seluruh 17 fitur (sebelum libur Nyepi & Idulfitri 6–15 Mar)' },
  { gate: 'G4', date: '24 Mar 2027', label: 'UAT & pelatihan pengguna disetujui' },
  { gate: 'Go-live', date: '29 Mar 2027', label: 'Rilis produksi & serah terima dokumentasi' },
];

export const ECONOMICS = {
  devBeforeTaxIdr: 880_550_000,
  devTaxIdr: 96_860_500,
  devWithTaxIdr: 977_410_500,
  totalMandays: 297,
  featureMandays: 182,
  crossFeatureMandays: 115,
  amortizationYears: 3,
  amortizationAnnualIdr: 293_500_000,
  fixedOpexMonthlyIdr: 54_900_000,
  fixedOpexAnnualIdr: 659_000_000,
  variableOpexMonthlyPerClientIdr: 11_500_000,
  variableOpexAnnualPerClientIdr: 138_000_000,
  defaultPriceAnnualIdr: 350_000_000,
  xApiMonthlyPlatformCap: 3_000_000,
  xApiReadsPerClientMonthly: 50_000,
  xApiPriceUsdPerRead: 0.005,
  usdToIdr: 17_700,
};

export function computeEconomics(clients: number, annualPriceIdr = ECONOMICS.defaultPriceAnnualIdr) {
  const fixedPlusAmortAnnual = ECONOMICS.fixedOpexAnnualIdr + ECONOMICS.amortizationAnnualIdr;
  const revenueAnnual = clients * annualPriceIdr;
  const opexMonthly = ECONOMICS.fixedOpexMonthlyIdr + clients * ECONOMICS.variableOpexMonthlyPerClientIdr;
  const opexAnnual = ECONOMICS.fixedOpexAnnualIdr + clients * ECONOMICS.variableOpexAnnualPerClientIdr;
  const cogsAnnual = fixedPlusAmortAnnual + clients * ECONOMICS.variableOpexAnnualPerClientIdr;
  const cogsPerClient = clients > 0 ? cogsAnnual / clients : 0;
  const grossProfit = revenueAnnual - cogsAnnual;
  const grossMargin = revenueAnnual > 0 ? grossProfit / revenueAnnual : 0;
  const contribution = annualPriceIdr - ECONOMICS.variableOpexAnnualPerClientIdr;
  const breakEvenClients = contribution > 0 ? Math.ceil(fixedPlusAmortAnnual / contribution) : null;
  const xReadsMonthly = clients * ECONOMICS.xApiReadsPerClientMonthly;
  const requiresXEnterprise = xReadsMonthly > ECONOMICS.xApiMonthlyPlatformCap;
  return {
    clients,
    revenueAnnual,
    opexMonthly,
    opexAnnual,
    cogsAnnual,
    cogsPerClient,
    grossProfit,
    grossMargin,
    breakEvenClients,
    xReadsMonthly,
    requiresXEnterprise,
  };
}
