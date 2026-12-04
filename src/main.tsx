import { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Overview } from './Overview';
import { Spatial } from './Spatial';
import { IngestionNews } from './IngestionNews';
import { NarrativeSentiment } from './NarrativeSentiment';
import { CrisisForecast } from './CrisisForecast';
import { FiguresElectability } from './FiguresElectability';
import { Graph, type GraphTab } from './Graph';
import { Organization } from './Organization';
import { Campaign } from './Campaign';
import { ResponsePage } from './ResponsePage';
import { AgentStrategy } from './AgentStrategy';
import { Notifications } from './Notifications';
import { TenantAdmin } from './TenantAdmin';
import { members, partyById, provinces, type Issue } from './data';
import { detectCrisisAnomalies } from './analytics';
import { tenantById, tenants, type UserRole } from './tenant';
import { PartyPicker, type Scope } from './ui';
import './styles.css';

const navGroups = [
  {
    label: 'PEMANTAUAN',
    items: [
      ['Ringkasan', 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'],
      ['Spasial & Demografi', 'm3 6 5-3 8 3 5-3v15l-5 3-8-3-5 3Z M8 3v15 M16 6v15'],
      ['Sumber Data & Berita', 'M4 6h16M4 12h16M4 18h10 M18 16l2 2-2 2'],
    ],
  },
  {
    label: 'ANALITIK',
    items: [
      ['Narasi & Sentimen', 'M4 5h16v10H8l-4 4V5Z M8 9h8 M8 12h5'],
      ['Krisis & Prediksi', 'M3 17l5-6 4 3 5-7 4 4 M12 3v2'],
      ['Tokoh & Elektabilitas', 'M12 3l2.6 5.3 5.9.9-4.3 4.2 1 5.9L12 16.5l-5.2 2.8 1-5.9L3.5 9.2l5.9-.9L12 3Z'],
      ['Graf & Influencer', 'M6 5h.01 M18 6h.01 M12 18h.01 M6 5l12 1-6 12L6 5Z'],
    ],
  },
  {
    label: 'STRATEGI & AKSI',
    items: [
      ['Organisasi & KPI', 'M4 20V10h4v10 M10 20V4h4v16 M16 20v-7h4v7'],
      ['Efektivitas Kampanye', 'M4 19h16 M6 15l4-5 4 3 4-6'],
      ['Playbook & Persetujuan', 'M5 3h14v18H5z M8 12l3 3 5-6'],
      ['Agen & Strategi', 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z'],
    ],
  },
  {
    label: 'PLATFORM',
    items: [
      ['Notifikasi WA/TG', 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 7h18s-3 0-3-7 M10 19a2 2 0 0 0 4 0'],
      ['Admin Tenant', 'M12 3l7 4v5c0 4.5-3 7.7-7 9-4-1.3-7-4.5-7-9V7l7-4Z'],
    ],
  },
] as const;

type Page = (typeof navGroups)[number]['items'][number][0];

const captions: Record<Page, string> = {
  'Ringkasan': 'Mention, eksposur, sentimen, dan akses cepat ke 17 fitur analitik DERAI.',
  'Spasial & Demografi': 'Peta 38 provinsi dan estimasi demografi agregat non-biometrik berkalibrasi (Fitur 2).',
  'Sumber Data & Berita': 'Konektor 5 API resmi tanpa scraping (Fitur 1) dan pemantauan RSS media daring (Fitur 15).',
  'Narasi & Sentimen': 'Klasterisasi narasi embedding (Fitur 12) serta sentimen Jawa, Sunda & slang (Fitur 13).',
  'Krisis & Prediksi': 'Peringatan dini anomali statistik (Fitur 11) dan proyeksi tren 3–7 hari (Fitur 17).',
  'Tokoh & Elektabilitas': 'Indeks popularitas tokoh (Fitur 8) dan indikator digital pesaing (Fitur 10).',
  'Graf & Influencer': 'Knowledge/Person Graph dengan komunitas & sentralitas (Fitur 3) serta peta KOL (Fitur 14).',
  'Organisasi & KPI': 'Dasbor KPI anggota berpersetujuan UU PDP, program, dan rekomendasi tokoh (Fitur 9).',
  'Efektivitas Kampanye': 'Perbandingan sebelum–sesudah terhadap topik kontrol & peristiwa eksternal (Fitur 16).',
  'Playbook & Persetujuan': 'Editor playbook berbasis aturan dan alur persetujuan Analis–Peninjau (Fitur 4).',
  'Agen & Strategi': 'Agen LLM penyusun laporan dengan persetujuan manual (Fitur 5) & strategi akun resmi (Fitur 6).',
  'Notifikasi WA/TG': 'Pengiriman ringkasan harian & peringatan krisis lewat WhatsApp BSP dan Telegram Bot (Fitur 18).',
  'Admin Tenant': 'Isolasi multi-tenant, RBAC, kuota pemakaian, COGS, audit log, dan matriks 17 fitur.',
};

const allPages = new Set<string>(navGroups.flatMap(g => g.items.map(([name]) => name)));

function App() {
  const [tenantId, setTenantId] = useState(tenants[0].id);
  const [role, setRole] = useState<UserRole>('Analis');
  const [view, setView] = useState<Page>('Ringkasan');
  const [detail, setDetail] = useState(false);
  const [party, setParty] = useState(tenants[0].defaultPartyId);
  const [days, setDays] = useState(30);
  const [personId, setPersonId] = useState<string | null>(null);
  const [province, setProvince] = useState('11');
  const [graphMode, setGraphMode] = useState<GraphTab>('knowledge');
  const [sidebar, setSidebar] = useState(false);
  const [active, setActive] = useState<Issue | null>(null);
  const [auditTick, setAuditTick] = useState(0);

  const tenant = tenantById(tenantId);
  const alertCount = useMemo(
    () => detectCrisisAnomalies(party, days).alerts.length,
    [party, days],
  );

  const go = (page: Page) => {
    setView(page);
    setSidebar(false);
    window.scrollTo(0, 0);
  };

  const navigateByName = (name: string) => {
    if (allPages.has(name)) go(name as Page);
  };

  const switchTenant = (nextId: string) => {
    const next = tenantById(nextId);
    setTenantId(next.id);
    setParty(next.defaultPartyId);
    setPersonId(null);
    setActive(null);
    setAuditTick(t => t + 1);
  };

  const selectIssue = (issue: Issue | null) => {
    setActive(issue);
    if (issue) setParty(issue.party);
    window.scrollTo(0, 0);
  };

  const scope: Scope = { party, days, tenantId, role };
  const people = members(party);
  const selectedPerson = people.find(row => row.id === personId) ?? people[0];

  const selectParty = (id: number | null) => {
    if (id !== null) {
      setParty(id);
      setPersonId(null);
    }
    if (view === 'Ringkasan') setDetail(id !== null);
    if (view === 'Playbook & Persetujuan') setActive(null);
    window.scrollTo(0, 0);
  };

  const showPerson =
    view === 'Organisasi & KPI' || (view === 'Graf & Influencer' && graphMode === 'person');
  const showGraphCanvas = view === 'Graf & Influencer' && graphMode !== 'influencer';
  const list = view === 'Ringkasan' && !detail;
  const bumpAudit = () => setAuditTick(t => t + 1);

  return (
    <div className="shell">
      <a href="#content" className="skip">
        Lewati ke konten
      </a>
      {sidebar && (
        <button className="shade" aria-label="Tutup menu" onClick={() => setSidebar(false)} />
      )}
      <aside className={`sidebar ${sidebar ? 'open' : ''}`}>
        <div className="brand">
          <span aria-hidden="true" className="brand-mark">
            <i />
            <i />
            <i />
          </span>
          <div>
            <strong>DERAI</strong>
            <small>MULTI-TENANT PLATFORM</small>
          </div>
        </div>
        <div className="tenant-pill">
          <small>TENANT AKTIF · {tenant.code}</small>
          <strong>{tenant.name}</strong>
        </div>
        <nav aria-label="Navigasi dashboard">
          {navGroups.map(group => (
            <div className="nav-group" key={group.label}>
              <p className="nav-label">{group.label}</p>
              {group.items.map(([name, icon]) => (
                <button
                  key={name}
                  aria-current={name === view ? 'page' : undefined}
                  onClick={() => {
                    if (name === 'Ringkasan') setDetail(false);
                    if (name === 'Playbook & Persetujuan') setActive(null);
                    go(name);
                  }}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d={icon} />
                  </svg>
                  <span className="nav-text">{name}</span>
                  {name === 'Krisis & Prediksi' && alertCount > 0 && (
                    <span className="nav-count" aria-label={`${alertCount} peringatan`}>
                      {alertCount}
                    </span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-note">
          <i /> Mode simulasi API resmi · 17 fitur
        </div>
      </aside>
      <main className={showGraphCanvas ? 'graph-page' : undefined}>
        <header className="topbar">
          <button
            className="secondary menu-toggle"
            aria-label="Menu"
            aria-expanded={sidebar}
            onClick={() => setSidebar(!sidebar)}
          >
            ☰ <span>Menu</span>
          </button>
          <label className="context-control compact-control">
            <span>Tenant (Klien)</span>
            <select value={tenantId} onChange={e => switchTenant(e.target.value)}>
              {tenants.map(t => (
                <option key={t.id} value={t.id}>
                  {t.code} · {t.name}
                </option>
              ))}
            </select>
          </label>
          {view === 'Spasial & Demografi' ? (
            <label className="context-control compact-control">
              <span>Provinsi</span>
              <select value={province} onChange={event => setProvince(event.target.value)}>
                {[...provinces]
                  .sort((a, b) => a.name.localeCompare(b.name, 'id'))
                  .map(row => (
                    <option key={row.id} value={row.id}>
                      {row.name}
                    </option>
                  ))}
              </select>
            </label>
          ) : view !== 'Admin Tenant' ? (
            <PartyPicker
              value={list ? null : party}
              onChange={selectParty}
              showAll={view === 'Ringkasan'}
            />
          ) : null}
          {showPerson && (
            <label className="context-control person-control">
              <span>Anggota</span>
              <select value={selectedPerson.id} onChange={event => setPersonId(event.target.value)}>
                {people.map(row => (
                  <option value={row.id} key={row.id}>
                    {row.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="context-control role-control">
            <span>Peran RBAC</span>
            <select value={role} onChange={e => setRole(e.target.value as UserRole)}>
              <option value="Admin Tenant">Admin Tenant</option>
              <option value="Analis">Analis</option>
              <option value="Peninjau">Peninjau</option>
              <option value="Pimpinan">Pimpinan</option>
            </select>
          </label>
          <label className="period-control">
            Periode
            <select value={days} onChange={e => setDays(Number(e.target.value))}>
              <option value="7">7 hari</option>
              <option value="14">14 hari</option>
              <option value="30">30 hari</option>
            </select>
          </label>
        </header>
        <div
          id="content"
          className={`content ${
            view === 'Spasial & Demografi'
              ? 'spatial-content'
              : showGraphCanvas
                ? 'graph-content'
                : ''
          }`}
        >
          <header className="page-head">
            <div className="page-kicker">
              <span>
                DERAI / {tenant.code} / {view.toUpperCase()}
              </span>
              <span className="demo-label">API resmi (simulasi)</span>
            </div>
            <h1>{list ? 'Pusat Analisis Percakapan Publik' : view}</h1>
            {view === 'Ringkasan' && detail ? (
              <p>
                Partai / Organisasi aktif <strong>{partyById(party).name}</strong>
              </p>
            ) : (
              <p>{captions[view]}</p>
            )}
          </header>

          {view === 'Ringkasan' && (
            <Overview
              scope={scope}
              detail={detail}
              onParty={selectParty}
              onBack={() => {
                setDetail(false);
                window.scrollTo(0, 0);
              }}
              onIssue={issue => {
                selectIssue(issue);
                go('Playbook & Persetujuan');
              }}
              onNavigate={navigateByName}
            />
          )}
          {view === 'Spasial & Demografi' && (
            <Spatial days={days} province={province} onProvince={setProvince} />
          )}
          {view === 'Sumber Data & Berita' && (
            <IngestionNews key={tenantId} scope={scope} onAudit={bumpAudit} />
          )}
          {view === 'Narasi & Sentimen' && (
            <NarrativeSentiment key={`${tenantId}-${party}`} scope={scope} onAudit={bumpAudit} />
          )}
          {view === 'Krisis & Prediksi' && (
            <CrisisForecast
              key={`${tenantId}-${party}`}
              scope={scope}
              onNavigate={navigateByName}
              onAudit={bumpAudit}
            />
          )}
          {view === 'Tokoh & Elektabilitas' && (
            <FiguresElectability key={`${tenantId}-${party}`} scope={scope} onAudit={bumpAudit} />
          )}
          {view === 'Graf & Influencer' && (
            <Graph
              key={`${graphMode}-${party}-${graphMode === 'person' ? selectedPerson.id : ''}`}
              scope={scope}
              mode={graphMode}
              onMode={setGraphMode}
              targetPerson={selectedPerson.id}
              onPerson={setPersonId}
            />
          )}
          {view === 'Organisasi & KPI' && (
            <Organization
              key={`${tenantId}-${party}`}
              scope={scope}
              member={selectedPerson}
              onPerson={setPersonId}
              onAudit={bumpAudit}
            />
          )}
          {view === 'Efektivitas Kampanye' && (
            <Campaign key={`${tenantId}-${party}`} scope={scope} onAudit={bumpAudit} />
          )}
          {view === 'Playbook & Persetujuan' && (
            <ResponsePage
              key={tenantId}
              scope={scope}
              active={active}
              onSelect={selectIssue}
              onAudit={bumpAudit}
            />
          )}
          {view === 'Agen & Strategi' && (
            <AgentStrategy key={tenantId} scope={scope} onAudit={bumpAudit} />
          )}
          {view === 'Notifikasi WA/TG' && (
            <Notifications key={tenantId} scope={scope} onAudit={bumpAudit} />
          )}
          {view === 'Admin Tenant' && (
            <TenantAdmin
              scope={scope}
              auditTick={auditTick}
              onSelectTenant={switchTenant}
              onNavigate={navigateByName}
            />
          )}
        </div>
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
