import { useMemo, useState } from 'react';
import { dateLabel, dayAt, mentionsByParty, num, partyById, sentimentLabels } from './data';
import {
  contentStrategy,
  defaultFiguresForParty,
  defaultNotificationLogs,
  detectCrisisAnomalies,
  figurePopularity,
  narrativeClusters,
  type NotificationLogEntry,
} from './analytics';
import {
  generateAgentReport,
  readAgentReports,
  saveAgentReports,
  transitionAgentReport,
  type AgentReport,
  type ReportTemplate,
} from './responses';
import {
  appendAudit,
  rbacCapabilities,
  readTenantState,
  tenantById,
  writeTenantState,
} from './tenant';
import { Badge, Callout, formatWib, Panel, type Scope } from './ui';

export function AgentStrategy({
  scope,
  onAudit,
}: {
  scope: Scope;
  onAudit: () => void;
}) {
  const [tab, setTab] = useState<'agent' | 'strategy'>('agent');
  const caps = rbacCapabilities(scope.role);
  const tenant = tenantById(scope.tenantId);

  const [reports, setReports] = useState<AgentReport[]>(() => readAgentReports(scope.tenantId));
  const [template, setTemplate] = useState<ReportTemplate>('Harian');
  const [activeId, setActiveId] = useState<string | null>(reports[0]?.id ?? null);
  const [reviewNote, setReviewNote] = useState('');
  const [sendWa, setSendWa] = useState(true);
  const [sendTg, setSendTg] = useState(true);
  const [error, setError] = useState('');

  const strat = useMemo(
    () => contentStrategy(scope.party, scope.days),
    [scope.party, scope.days],
  );
  const minHistoryMonths = Math.min(...tenant.connectedAccounts.map(a => a.historyMonths), 0);
  const verifiedAccounts = tenant.connectedAccounts.filter(a => a.verified);

  const persistReports = (next: AgentReport[]) => {
    setReports(next);
    saveAgentReports(scope.tenantId, next);
  };

  const handleGenerate = () => {
    setError('');
    const clusters = narrativeClusters(scope.party, scope.days);
    const figs = figurePopularity(defaultFiguresForParty(scope.party), scope.days);
    const anom = detectCrisisAnomalies(scope.party, scope.days);
    const evidence = (mentionsByParty.get(scope.party) ?? [])
      .filter(m => m.day < scope.days)
      .sort((a, b) => b.reach - a.reach)
      .slice(0, 3);
    const created = generateAgentReport({
      partyId: scope.party,
      days: scope.days,
      template,
      topClusterTitle: clusters[0]?.title ?? '—',
      topClusterShare: clusters[0]?.share ?? 0,
      topFigureName: figs[0]?.fig.name ?? '—',
      topFigureIndex: figs[0]?.compositeIndex ?? 0,
      anomalyCount: anom.alerts.length,
      evidence,
      actorRole: scope.role,
    });
    const next = [created, ...reports];
    persistReports(next);
    setActiveId(created.id);
    appendAudit(scope.tenantId, scope.role, 'Generate draf laporan agen', created.title, 'Menunggu pemeriksaan manual.');
    onAudit();
  };

  const activeReport = reports.find(r => r.id === activeId) ?? reports[0] ?? null;

  const handleTransition = (action: 'submit' | 'approve' | 'revise' | 'send') => {
    if (!activeReport) return;
    try {
      setError('');
      const channels = [
        ...(sendWa ? ['WhatsApp BSP'] : []),
        ...(sendTg ? ['Telegram Bot'] : []),
      ];
      const updated = transitionAgentReport(activeReport, scope.role, action, reviewNote, channels);
      persistReports(reports.map(r => (r.id === updated.id ? updated : r)));
      if (action === 'send') {
        const logs = readTenantState<NotificationLogEntry[]>(
          scope.tenantId,
          'notifLogs',
          defaultNotificationLogs,
        );
        const newLogs: NotificationLogEntry[] = channels.map((ch, idx) => ({
          id: `nlog-rep-${Date.now()}-${idx}`,
          at: new Date().toISOString(),
          channel: ch as 'WhatsApp BSP' | 'Telegram Bot',
          kind: 'Laporan Agen',
          templateName: ch === 'WhatsApp BSP' ? 'derai_agent_report_id' : 'telegram_markdown',
          recipient: ch === 'WhatsApp BSP' ? '12 penerima pimpinan' : 'Grup War Room Telegram',
          preview: `${updated.title} — disetujui secara manual sebelum dikirim.`,
          costIdr: ch === 'WhatsApp BSP' ? 520 * 12 : 0,
          status: 'Terkirim (Simulasi)',
        }));
        writeTenantState(scope.tenantId, 'notifLogs', [...newLogs, ...logs]);
      }
      appendAudit(
        scope.tenantId,
        scope.role,
        `Laporan agen → ${updated.status}`,
        updated.title,
        reviewNote || (action === 'send' ? channels.join(', ') : ''),
      );
      onAudit();
      setReviewNote('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memperbarui status laporan.');
    }
  };

  return (
    <>
      <nav className="tabs" aria-label="Tab agen laporan dan strategi konten">
        <button aria-pressed={tab === 'agent'} onClick={() => setTab('agent')}>
          Agen Penyusun Laporan (Fitur 5)
        </button>
        <button aria-pressed={tab === 'strategy'} onClick={() => setTab('strategy')}>
          Strategi Trafik &amp; Sentimen (Fitur 6)
        </button>
      </nav>

      {tab === 'agent' ? (
        <>
          <Callout title="Fitur 5 · Anti-Halusinasi Angka & Persetujuan Manual" tone="ok">
            Agen LLM <strong>hanya mengutip angka terstruktur dari modul analitik sistem</strong> (tanpa mengarang
            statistik) dan melampirkan contoh unggahan sebagai bukti. Setiap laporan <strong>wajib diperiksa dan
            disetujui secara manual</strong> oleh <em>Peninjau</em> atau <em>Pimpinan</em> sebelum dikirim ke
            WhatsApp/Telegram.
          </Callout>

          <div className="toolbar">
            <label>
              Templat laporan
              <select
                value={template}
                onChange={e => setTemplate(e.target.value as ReportTemplate)}
              >
                <option value="Harian">Laporan Harian</option>
                <option value="Mingguan">Laporan Mingguan</option>
                <option value="Isu Krisis">Laporan Isu Krisis</option>
              </select>
            </label>
            <button
              className="primary"
              disabled={!caps.canGenerateReport}
              onClick={handleGenerate}
            >
              Susun draf laporan otomatis
            </button>
            <Badge tone="info">Peran aktif: {scope.role}</Badge>
          </div>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <div className="overview-layout">
            <Panel
              title={activeReport ? activeReport.title : 'Belum ada draf laporan agen'}
              meta={
                activeReport
                  ? `Status: ${activeReport.status} · Dibuat ${formatWib(activeReport.createdAt)}`
                  : 'Klik "Susun draf laporan otomatis" untuk membuat laporan terstruktur dari data saat ini'
              }
            >
              {activeReport ? (
                <div className="form">
                  <div className="inline-badges">
                    <Badge
                      tone={
                        activeReport.status === 'Terkirim' || activeReport.status === 'Disetujui'
                          ? 'ok'
                          : activeReport.status === 'Perlu Revisi'
                            ? 'danger'
                            : 'warn'
                      }
                    >
                      {activeReport.status}
                    </Badge>
                    <Badge tone="neutral">Templat {activeReport.template}</Badge>
                  </div>

                  <h3>Angka Terverifikasi Sistem (Sumber Tunggal)</h3>
                  <div className="scroll-table">
                    <table className="compact-table">
                      <thead>
                        <tr>
                          <th>Metrik</th>
                          <th>Nilai Sistem</th>
                          <th>Asal Modul</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeReport.facts.map(f => (
                          <tr key={f.label}>
                            <td>{f.label}</td>
                            <td>
                              <strong>{f.value}</strong>
                            </td>
                            <td>
                              <small>{f.source}</small>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <label>
                    Narasi draf laporan (dapat disunting Analis sebelum diajukan)
                    <textarea
                      rows={8}
                      readOnly={
                        !caps.canGenerateReport ||
                        !['Draf Agen', 'Perlu Revisi'].includes(activeReport.status)
                      }
                      value={activeReport.body}
                      onChange={e => {
                        const updated = { ...activeReport, body: e.target.value };
                        persistReports(reports.map(r => (r.id === updated.id ? updated : r)));
                      }}
                    />
                  </label>

                  <h3>Lampiran Bukti Unggahan ({activeReport.evidence.length})</h3>
                  <div className="records">
                    {activeReport.evidence.map(ev => (
                      <article className="record" key={ev.id}>
                        <small>
                          {ev.medium} · {dateLabel(dayAt(ev.day))} · {sentimentLabels[ev.sentiment]} · Jangkauan{' '}
                          {num(ev.reach)}
                        </small>
                        <p>{ev.text}</p>
                      </article>
                    ))}
                  </div>

                  {['Draf Agen', 'Perlu Revisi'].includes(activeReport.status) && caps.canGenerateReport && (
                    <div className="actions">
                      <button className="primary" onClick={() => handleTransition('submit')}>
                        Ajukan untuk persetujuan manual
                      </button>
                    </div>
                  )}

                  {activeReport.status === 'Menunggu Persetujuan' && caps.canApproveReport && (
                    <div className="form">
                      <label>
                        Catatan Peninjau / Pimpinan (wajib jika minta revisi)
                        <textarea value={reviewNote} onChange={e => setReviewNote(e.target.value)} />
                      </label>
                      <div className="actions">
                        <button className="primary" onClick={() => handleTransition('approve')}>
                          Setujui laporan
                        </button>
                        <button className="secondary" onClick={() => handleTransition('revise')}>
                          Minta revisi
                        </button>
                      </div>
                    </div>
                  )}

                  {activeReport.status === 'Menunggu Persetujuan' && !caps.canApproveReport && (
                    <p className="muted-inline">
                      Ganti peran di bilah atas ke <strong>Peninjau</strong> atau <strong>Pimpinan</strong> untuk
                      memberikan persetujuan manual.
                    </p>
                  )}

                  {activeReport.status === 'Disetujui' && (
                    <div className="record form">
                      <strong>Siap dikirim (sudah disetujui secara manual)</strong>
                      <div className="checkbox-row">
                        <label className="check">
                          <input
                            type="checkbox"
                            checked={sendWa}
                            onChange={e => setSendWa(e.target.checked)}
                          />
                          WhatsApp Business (BSP)
                        </label>
                        <label className="check">
                          <input
                            type="checkbox"
                            checked={sendTg}
                            onChange={e => setSendTg(e.target.checked)}
                          />
                          Telegram Bot
                        </label>
                      </div>
                      <button className="primary" onClick={() => handleTransition('send')}>
                        Kirim laporan sekarang
                      </button>
                    </div>
                  )}

                  {activeReport.sentVia.length > 0 && (
                    <p className="up">
                      <strong>Terkirim melalui:</strong> {activeReport.sentVia.join(', ')}
                    </p>
                  )}

                  <ol className="timeline">
                    {activeReport.history.map((h, i) => (
                      <li key={i}>
                        <b>{h.status}</b> · {h.actorRole} · {formatWib(h.at)}{' '}
                        {h.note && <small>— {h.note}</small>}
                      </li>
                    ))}
                  </ol>
                </div>
              ) : (
                <p>Belum ada laporan yang dibuat untuk tenant {tenant.name}.</p>
              )}
            </Panel>

            <Panel title={`Arsip Draf Agen (${reports.length})`} meta={`Terisolasi untuk ${tenant.name}`}>
              <div className="records">
                {reports.map(r => (
                  <button
                    key={r.id}
                    type="button"
                    className={`program-card ${activeReport?.id === r.id ? 'active-card' : ''}`}
                    onClick={() => setActiveId(r.id)}
                  >
                    <Badge tone={r.status === 'Terkirim' || r.status === 'Disetujui' ? 'ok' : 'info'}>
                      {r.status}
                    </Badge>
                    <strong>{r.template}</strong>
                    <span className="program-goal">{r.partyName}</span>
                    <small>{formatWib(r.createdAt)}</small>
                  </button>
                ))}
                {!reports.length && <p>Draf baru akan muncul di sini.</p>}
              </div>
            </Panel>
          </div>
        </>
      ) : (
        <>
          <Callout title="Kepatuhan Kebijakan · Hanya Akun Resmi Terverifikasi (Fitur No. 7 Nonaktif)" tone="danger">
            Fitur ini <strong>hanya bekerja pada akun resmi terverifikasi milik klien</strong> ({verifiedAccounts.length}{' '}
            akun terverifikasi). <strong>Fitur No. 7 (rekayasa tren / amplifikasi dengan akun tidak autentik)</strong>{' '}
            secara eksplisit <strong>di luar lingkup dan dinonaktifkan</strong> karena melanggar ketentuan seluruh
            platform media sosial.
          </Callout>

          <div className="kpis">
            <div className="panel metric">
              <small>Akun resmi terverifikasi</small>
              <strong>{verifiedAccounts.length} akun</strong>
              <small>{verifiedAccounts.map(a => a.handle).slice(0, 2).join(', ')}</small>
            </div>
            <div className="panel metric">
              <small>Riwayat performa minimum</small>
              <strong>{minHistoryMonths} bulan</strong>
              <small>{minHistoryMonths >= 3 ? 'Memadai (≥ 3 bln)' : 'Kalibrasi awal (1–3 bln)'}</small>
            </div>
            <div className="panel metric">
              <small>Jam puncak engagement</small>
              <strong>19:30 WIB</strong>
              <small>Selasa &amp; Kamis (organik)</small>
            </div>
            <div className="panel metric">
              <small>Rekayasa tren (Fitur 7)</small>
              <strong>Dinonaktifkan</strong>
              <small>Di luar lingkup · kebijakan platform</small>
            </div>
          </div>

          <Panel
            title={`Peta Panas Waktu Unggah Optimal · ${partyById(scope.party).name}`}
            meta="Skor potensi engagement organik (0–100) dari riwayat performa akun resmi (WIB)"
          >
            <div className="scroll-table">
              <table className="heatmap-table">
                <thead>
                  <tr>
                    <th>Hari</th>
                    {strat.slots.map(slot => (
                      <th key={slot}>{slot} WIB</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {strat.heatmap.map(row => (
                    <tr key={row.dayName}>
                      <th>{row.dayName}</th>
                      {row.cells.map(cell => {
                        const alpha = 0.1 + (cell.score / 100) * 0.78;
                        return (
                          <td
                            key={cell.slot}
                            style={{
                              background: `rgba(7, 83, 158, ${alpha.toFixed(2)})`,
                              color: cell.score >= 58 ? '#fff' : '#142b46',
                              fontWeight: 700,
                              textAlign: 'center',
                            }}
                          >
                            {cell.score}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel
            title="Rekomendasi Konten, Pesan Kunci & Tagar Resmi"
            meta="Disusun LLM dari pola performa akun resmi & klaster narasi yang sedang naik"
          >
            <div className="candidate-grid">
              {strat.recommendations.map(rec => (
                <article className="record" key={rec.id}>
                  <Badge tone="info">{rec.channel}</Badge>
                  <h3>{rec.topic}</h3>
                  <p>
                    <strong>Format:</strong> {rec.format}
                  </p>
                  <p>
                    <strong>Waktu unggah:</strong> {rec.bestTime}
                  </p>
                  <p>
                    <strong>Pesan kunci:</strong> {rec.keyMessage}
                  </p>
                  <p className="keywords">
                    {rec.hashtags.map(h => (
                      <span key={h}>{h}</span>
                    ))}
                  </p>
                  <small>{rec.expectedEffect}</small>
                </article>
              ))}
            </div>
          </Panel>
        </>
      )}
    </>
  );
}
