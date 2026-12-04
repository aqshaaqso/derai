import { useMemo, useState } from 'react';
import { idr, num, pct } from './data';
import {
  computeEconomics,
  ECONOMICS,
  featureMatrix,
  rbacCapabilities,
  readAudit,
  sprintGates,
  tenantById,
  tenants,
  type UserRole,
} from './tenant';
import { Badge, Callout, formatWib, Panel, type Scope } from './ui';

export function TenantAdmin({
  scope,
  auditTick,
  onSelectTenant,
  onNavigate,
}: {
  scope: Scope;
  auditTick: number;
  onSelectTenant: (id: string) => void;
  onNavigate: (page: string) => void;
}) {
  const [tab, setTab] = useState<'quota' | 'scope' | 'economics' | 'audit'>('quota');
  const [clientCount, setClientCount] = useState(10);
  const [priceM, setPriceM] = useState(350);
  const tenant = tenantById(scope.tenantId);

  const auditRows = useMemo(() => readAudit(scope.tenantId), [scope.tenantId, auditTick]);
  const econ = useMemo(
    () => computeEconomics(clientCount, priceM * 1_000_000),
    [clientCount, priceM],
  );
  const roles: UserRole[] = ['Admin Tenant', 'Analis', 'Peninjau', 'Pimpinan'];

  const totalPlatformXReads = tenants.reduce((s, t) => s + t.quotas.xPostReadsUsed, 0);

  return (
    <>
      <nav className="tabs" aria-label="Tab administrasi multi-tenant">
        <button aria-pressed={tab === 'quota'} onClick={() => setTab('quota')}>
          Tenant, RBAC &amp; Kuota
        </button>
        <button aria-pressed={tab === 'scope'} onClick={() => setTab('scope')}>
          Matriks 17 Fitur &amp; Gerbang
        </button>
        <button aria-pressed={tab === 'economics'} onClick={() => setTab('economics')}>
          COGS &amp; Kelayakan
        </button>
        <button aria-pressed={tab === 'audit'} onClick={() => setTab('audit')}>
          Audit Log ({auditRows.length})
        </button>
      </nav>

      {tab === 'quota' && (
        <>
          <Callout title={`Isolasi Data Multi-Tenant Aktif · ${tenant.name} (${tenant.code})`} tone="ok">
            Seluruh draf respons, aturan playbook, laporan agen, topik pemantauan, kampanye, kamus slang, persetujuan
            UU PDP anggota, log notifikasi, dan audit log disimpan pada namespace terpisah{' '}
            <code>derai.mt.v1.{tenant.id}.*</code>. Mengganti tenant di bawah atau di bilah atas langsung memisahkan
            konteks data klien.
          </Callout>

          <Panel title="Daftar Klien (Tenant) Terdaftar" meta="Pilih tenant untuk menguji isolasi data & kuota">
            <div className="candidate-grid">
              {tenants.map(t => (
                <article
                  className={`record ${t.id === tenant.id ? 'active-card' : ''}`}
                  key={t.id}
                >
                  <div className="inline-badges">
                    <Badge tone={t.id === tenant.id ? 'ok' : 'neutral'}>{t.code}</Badge>
                    <Badge tone="info">{t.packageName}</Badge>
                  </div>
                  <h3>{t.name}</h3>
                  <p>
                    Kuota topik: <strong>{t.quotas.maxTopics}</strong> · IG Business:{' '}
                    <strong>{t.quotas.igBusinessAccounts}</strong> ({t.quotas.igBusinessAccounts * 30} tagar/7h)
                  </p>
                  <p>
                    Cache LLM: <strong>{pct(t.llmCacheHitRate)}</strong> · Shared pool:{' '}
                    <strong>{t.sharedTopicsEnabled ? 'Aktif' : 'Nonaktif'}</strong> · Add-on IG/FB:{' '}
                    <strong>{t.licensedAddonEnabled ? 'Aktif' : 'Standar'}</strong>
                  </p>
                  <button
                    className={t.id === tenant.id ? 'secondary' : 'primary'}
                    disabled={t.id === tenant.id}
                    onClick={() => onSelectTenant(t.id)}
                  >
                    {t.id === tenant.id ? 'Tenant aktif' : 'Beralih ke tenant ini'}
                  </button>
                </article>
              ))}
            </div>
          </Panel>

          <Panel
            title={`Pencatatan Pemakaian & Penagihan · ${tenant.name}`}
            meta="Pengendalian biaya operasional melalui kuota paket, shared topic, dan cache LLM"
          >
            <div className="meter-grid">
              {[
                ['X API post read (bulanan)', tenant.quotas.xPostReadsUsed, tenant.quotas.xPostReadsMonthly, '±US$0,005/read · ~Rp4,5 jt/bln'],
                ['Total X API platform (3 klien)', totalPlatformXReads, ECONOMICS.xApiMonthlyPlatformCap, 'Batas pay-per-use 3 jt/bln (~60 klien)'],
                ['Panggilan API LLM (bulanan)', tenant.quotas.llmCallsUsed, tenant.quotas.llmCallsMonthly, `Hemat ${pct(tenant.llmCacheHitRate)} via cache`],
                ['YouTube Data API unit (harian)', tenant.quotas.ytUnitsUsed, tenant.quotas.ytUnitsDaily, `${tenant.quotas.ytSearchUsed}/${tenant.quotas.ytSearchDaily} pencarian/hari`],
                ['Pesan WhatsApp BSP (bulanan)', tenant.quotas.waMessagesUsed, tenant.quotas.waMessagesMonthly, 'Anggaran Rp500 rb/klien/bln'],
              ].map(([label, used, max, note]) => {
                const u = used as number;
                const m = max as number;
                const ratio = m ? Math.min(1, u / m) : 0;
                return (
                  <div className="record" key={label as string}>
                    <div className="channel">
                      <span>{label as string}</span>
                      <b>
                        {num(u)} / {num(m)} ({pct(ratio)})
                      </b>
                      <progress value={u} max={m} />
                    </div>
                    <small>{note as string}</small>
                  </div>
                );
              })}
            </div>
          </Panel>

          <div className="overview-layout">
            <Panel title="Pengguna Tenant" meta="Kontrol akses berbasis peran (RBAC)">
              <div className="scroll-table">
                <table className="compact-table">
                  <thead>
                    <tr>
                      <th>Nama</th>
                      <th>Email</th>
                      <th>Peran</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tenant.users.map(u => (
                      <tr key={u.id}>
                        <td>
                          <strong>{u.name}</strong>
                        </td>
                        <td>{u.email}</td>
                        <td>
                          <Badge tone="info">{u.role}</Badge>
                        </td>
                        <td>
                          <Badge tone={u.active ? 'ok' : 'neutral'}>
                            {u.active ? 'Aktif' : 'Nonaktif'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>

            <Panel title="Matriks Hak Akses (RBAC)" meta="Pemisahan tugas Analis vs Peninjau">
              <div className="scroll-table">
                <table className="compact-table">
                  <thead>
                    <tr>
                      <th>Peran</th>
                      <th>Topik &amp; Playbook</th>
                      <th>Susun Draf</th>
                      <th>Setujui Draf</th>
                      <th>Bobot KPI</th>
                    </tr>
                  </thead>
                  <tbody>
                    {roles.map(r => {
                      const c = rbacCapabilities(r);
                      return (
                        <tr key={r} className={r === scope.role ? 'active' : ''}>
                          <td>
                            <strong>{r}</strong>
                          </td>
                          <td>{c.canEditPlaybook ? 'Ya' : '—'}</td>
                          <td>{c.canEditDraft ? 'Ya' : '—'}</td>
                          <td>{c.canReviewDraft ? 'Ya' : '—'}</td>
                          <td>{c.canEditWeights ? 'Ya' : '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>
        </>
      )}

      {tab === 'scope' && (
        <>
          <div className="kpis">
            <div className="panel metric">
              <small>Total ruang lingkup</small>
              <strong>17 fitur MVP</strong>
              <small>4 demo diperkuat + 13 fitur baru</small>
            </div>
            <div className="panel metric">
              <small>Total upaya tim (7 orang)</small>
              <strong>{ECONOMICS.totalMandays} MD</strong>
              <small>
                {ECONOMICS.featureMandays} MD fitur + {ECONOMICS.crossFeatureMandays} MD lintas fitur
              </small>
            </div>
            <div className="panel metric">
              <small>Jadwal efektif</small>
              <strong>12 minggu</strong>
              <small>51 hari kerja · 4 Jan – 29 Mar 2027</small>
            </div>
            <div className="panel metric">
              <small>Fitur di luar lingkup</small>
              <strong>No. 7 ditolak</strong>
              <small>Rekayasa tren akun tidak autentik</small>
            </div>
          </div>

          <Panel
            title="Matriks 17 Fitur + Status Kepatuhan"
            meta="Klik tombol buka untuk langsung menuju modul terkait"
          >
            <div className="scroll-table">
              <table>
                <thead>
                  <tr>
                    <th>No</th>
                    <th>Fitur</th>
                    <th>Kondisi</th>
                    <th>Peluang</th>
                    <th>Fase</th>
                    <th>MD</th>
                    <th>Ringkasan Lingkup</th>
                    <th>Modul</th>
                  </tr>
                </thead>
                <tbody>
                  {featureMatrix.map(f => (
                    <tr key={f.no} className={f.origin === 'Di luar lingkup' ? 'out-of-scope' : ''}>
                      <td>{f.no}</td>
                      <td>
                        <strong>{f.name}</strong>
                      </td>
                      <td>
                        <Badge
                          tone={
                            f.origin === 'Demo'
                              ? 'ok'
                              : f.origin === 'Baru'
                                ? 'info'
                                : 'danger'
                          }
                        >
                          {f.origin}
                        </Badge>
                      </td>
                      <td>
                        <Badge
                          tone={
                            f.opportunity === 'Tinggi'
                              ? 'ok'
                              : f.opportunity === 'Sedang'
                                ? 'warn'
                                : 'danger'
                          }
                        >
                          {f.opportunity}
                        </Badge>
                      </td>
                      <td>{f.phase}</td>
                      <td>{f.md}</td>
                      <td>{f.summary}</td>
                      <td>
                        {f.page ? (
                          <button className="secondary" onClick={() => onNavigate(f.page!)}>
                            Buka →
                          </button>
                        ) : (
                          <small>Ditolak</small>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="Gerbang Persetujuan & Jadwal 2027" meta="Libur Nyepi & Idulfitri: 6–15 Maret 2027">
            <ol className="timeline">
              {sprintGates.map(g => (
                <li key={g.gate}>
                  <strong>{g.gate}</strong> ({g.date}) — {g.label}
                </li>
              ))}
            </ol>
          </Panel>
        </>
      )}

      {tab === 'economics' && (
        <>
          <Callout title="Model Biaya & Titik Impas (Rencana Kerja Des 2026)" tone="info">
            Biaya pengembangan <strong>{idr(ECONOMICS.devBeforeTaxIdr)}</strong> sebelum PPN (
            {idr(ECONOMICS.devWithTaxIdr)} termasuk PPN 11%), diamortisasi 3 tahun (
            <strong>{idr(ECONOMICS.amortizationAnnualIdr)}/tahun</strong>). Biaya tetap platform{' '}
            <strong>{idr(ECONOMICS.fixedOpexMonthlyIdr)}/bln</strong> ({idr(ECONOMICS.fixedOpexAnnualIdr)}/thn) +
            variabel <strong>{idr(ECONOMICS.variableOpexMonthlyPerClientIdr)}/klien/bln</strong> (
            {idr(ECONOMICS.variableOpexAnnualPerClientIdr)}/klien/thn). Kurs Rp17.700/USD.
          </Callout>

          <Panel title="Simulasi COGS & Margin Kotor Interaktif" meta="Geser jumlah klien & harga langganan tahunan">
            <div className="form-grid">
              <label>
                Jumlah klien aktif: <strong>{clientCount} klien</strong>
                <input
                  type="range"
                  min={1}
                  max={70}
                  value={clientCount}
                  onChange={e => setClientCount(Number(e.target.value))}
                />
              </label>
              <label>
                Harga jual per klien / tahun: <strong>Rp{priceM} juta</strong>
                <input
                  type="range"
                  min={200}
                  max={550}
                  step={10}
                  value={priceM}
                  onChange={e => setPriceM(Number(e.target.value))}
                />
              </label>
            </div>
            <div className="kpis mt">
              <div className="record">
                <small>Titik impas (break-even)</small>
                <br />
                <strong>{econ.breakEvenClients ? `${econ.breakEvenClients} klien` : 'Tidak tercapai'}</strong>
              </div>
              <div className="record">
                <small>Pendapatan / tahun</small>
                <br />
                <strong>{idr(econ.revenueAnnual)}</strong>
              </div>
              <div className="record">
                <small>COGS / tahun (incl. amortisasi)</small>
                <br />
                <strong>{idr(econ.cogsAnnual)}</strong>
              </div>
              <div className="record">
                <small>Margin kotor</small>
                <br />
                <strong className={econ.grossProfit >= 0 ? 'up' : 'down'}>
                  {pct(econ.grossMargin)} ({idr(econ.grossProfit)})
                </strong>
              </div>
            </div>
            <p className="mt-sm">
              Estimasi konsumsi X API bulanan: <strong>{num(econ.xReadsMonthly)} post read/bln</strong> ·{' '}
              {econ.requiresXEnterprise ? (
                <Badge tone="danger">Melebihi batas 3 jt pay-per-use — perlu paket X Enterprise</Badge>
              ) : (
                <Badge tone="ok">Dalam batas 3 jt post read pay-per-use (maks ±60 klien)</Badge>
              )}
            </p>
          </Panel>

          <Panel title="Tabel Referensi Proyeksi COGS (Harga Rp350 jt/klien/thn)">
            <div className="scroll-table">
              <table>
                <thead>
                  <tr>
                    <th>Jumlah Klien</th>
                    <th>Opex / Bulan</th>
                    <th>Pendapatan / Tahun</th>
                    <th>COGS / Tahun</th>
                    <th>COGS / Klien</th>
                    <th>Laba Kotor</th>
                    <th>Margin Kotor</th>
                  </tr>
                </thead>
                <tbody>
                  {[3, 5, 10, 20].map(n => {
                    const row = computeEconomics(n, 350_000_000);
                    return (
                      <tr key={n}>
                        <td>
                          <strong>{n} klien</strong>
                        </td>
                        <td>{idr(row.opexMonthly)}</td>
                        <td>{idr(row.revenueAnnual)}</td>
                        <td>{idr(row.cogsAnnual)}</td>
                        <td>{idr(row.cogsPerClient)}</td>
                        <td className={row.grossProfit >= 0 ? 'up' : 'down'}>
                          {idr(row.grossProfit)}
                        </td>
                        <td className={row.grossProfit >= 0 ? 'up' : 'down'}>
                          <strong>{pct(row.grossMargin)}</strong>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}

      {tab === 'audit' && (
        <Panel
          title={`Audit Log Tenant · ${tenant.name}`}
          meta="Mencatat setiap aksi RBAC, perubahan playbook, persetujuan draf, consent UU PDP, dan pengiriman notifikasi"
        >
          <div className="scroll-table">
            <table>
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th>Aktor</th>
                  <th>Peran</th>
                  <th>Aksi</th>
                  <th>Target</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                {auditRows.map(entry => (
                  <tr key={entry.id}>
                    <td>{formatWib(entry.at)}</td>
                    <td>{entry.actor}</td>
                    <td>
                      <Badge tone="info">{entry.role}</Badge>
                    </td>
                    <td>
                      <strong>{entry.action}</strong>
                    </td>
                    <td>{entry.target}</td>
                    <td>{entry.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </>
  );
}
