import { useMemo, useState } from 'react';
import { dateLabel, dec, num, partyById, pct, themes } from './data';
import {
  defaultAlertConfig,
  defaultNotificationLogs,
  detectCrisisAnomalies,
  forecastIssueTrend,
  type AlertThresholdConfig,
  type NotificationLogEntry,
} from './analytics';
import { appendAudit, rbacCapabilities, readTenantState, writeTenantState } from './tenant';
import { Badge, Callout, Panel, type Scope } from './ui';

export function CrisisForecast({
  scope,
  onNavigate,
  onAudit,
}: {
  scope: Scope;
  onNavigate: (page: string) => void;
  onAudit: () => void;
}) {
  const [tab, setTab] = useState<'crisis' | 'forecast'>('crisis');
  const caps = rbacCapabilities(scope.role);

  const [config, setConfig] = useState<AlertThresholdConfig>(() =>
    readTenantState(scope.tenantId, 'alertConfig', defaultAlertConfig),
  );
  const [ackDates, setAckDates] = useState<string[]>(() =>
    readTenantState(scope.tenantId, `ackAlerts-${scope.party}`, []),
  );
  const [dispatchMsg, setDispatchMsg] = useState('');

  const [horizon, setHorizon] = useState<3 | 5 | 7>(7);
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const parsedTopic = topicFilter === 'all' ? null : Number(topicFilter);

  const anomaly = useMemo(
    () => detectCrisisAnomalies(scope.party, scope.days, config),
    [scope.party, scope.days, config],
  );
  const fc = useMemo(
    () => forecastIssueTrend(scope.party, horizon, parsedTopic),
    [scope.party, horizon, parsedTopic],
  );

  const updateConfig = (next: AlertThresholdConfig) => {
    setConfig(next);
    writeTenantState(scope.tenantId, 'alertConfig', next);
  };

  const handleDispatchAlert = (date: string, triggers: string[]) => {
    const logs = readTenantState<NotificationLogEntry[]>(
      scope.tenantId,
      'notifLogs',
      defaultNotificationLogs,
    );
    const partyName = partyById(scope.party).name;
    const entry: NotificationLogEntry = {
      id: `nlog-${Date.now()}`,
      at: new Date().toISOString(),
      channel: 'Telegram Bot',
      kind: 'Peringatan Krisis',
      templateName: 'derai_crisis_alert_id',
      recipient: 'Grup War Room & WA Pimpinan',
      preview: `[PERINGATAN] ${partyName} (${dateLabel(date)}): ${triggers.join('; ')}.`,
      costIdr: 0,
      status: 'Terkirim (Simulasi)',
    };
    writeTenantState(scope.tenantId, 'notifLogs', [entry, ...logs]);
    const nextAck = [...new Set([...ackDates, date])];
    setAckDates(nextAck);
    writeTenantState(scope.tenantId, `ackAlerts-${scope.party}`, nextAck);
    appendAudit(scope.tenantId, scope.role, 'Kirim peringatan krisis', partyName, entry.preview);
    onAudit();
    setDispatchMsg(`Peringatan ${dateLabel(date)} dicatat di log notifikasi WhatsApp/Telegram.`);
  };

  // Build SVG coordinates for anomaly chart
  const maxAnomVol = Math.max(
    1,
    ...anomaly.series.map(p => Math.max(p.volume, p.upperBound)),
  );
  const anomPoints = anomaly.series.map((p, i) => ({
    ...p,
    x: anomaly.series.length === 1 ? 50 : 3 + (i / (anomaly.series.length - 1)) * 94,
    y: 86 - (p.volume / (maxAnomVol * 1.12)) * 70,
  }));
  const upperY = 86 - (anomaly.series[0]?.upperBound / (maxAnomVol * 1.12)) * 70;
  const meanY = 86 - (anomaly.baselineMean / (maxAnomVol * 1.12)) * 70;

  // Build SVG coordinates for forecast chart (14 hist + horizon forecast)
  const totalFcPts = fc.history14.length + fc.forecast.length;
  const maxFcVol = Math.max(
    1,
    ...fc.history14.map(h => h.volume),
    ...fc.forecast.map(f => f.volumeHigh),
  );
  const xAt = (idx: number) => 3 + (idx / Math.max(1, totalFcPts - 1)) * 94;
  const yAt = (val: number) => 86 - (val / (maxFcVol * 1.15)) * 70;
  const histLine = fc.history14.map((h, i) => `${xAt(i)},${yAt(h.volume)}`).join(' ');
  const lastHist = fc.history14[fc.history14.length - 1];
  const fcLine = [
    `${xAt(fc.history14.length - 1)},${yAt(lastHist.volume)}`,
    ...fc.forecast.map((f, i) => `${xAt(fc.history14.length + i)},${yAt(f.volumePoint)}`),
  ].join(' ');
  const bandPolygon = [
    `${xAt(fc.history14.length - 1)},${yAt(lastHist.volume)}`,
    ...fc.forecast.map((f, i) => `${xAt(fc.history14.length + i)},${yAt(f.volumeHigh)}`),
    ...[...fc.forecast]
      .reverse()
      .map((f, i) => `${xAt(totalFcPts - 1 - i)},${yAt(f.volumeLow)}`),
  ].join(' ');

  return (
    <>
      <nav className="tabs" aria-label="Tab peringatan krisis dan prediksi">
        <button aria-pressed={tab === 'crisis'} onClick={() => setTab('crisis')}>
          Peringatan Dini Krisis (Fitur 11) · {anomaly.alerts.length}
        </button>
        <button aria-pressed={tab === 'forecast'} onClick={() => setTab('forecast')}>
          Prediksi Tren 3–7 Hari (Fitur 17)
        </button>
      </nav>

      {tab === 'crisis' ? (
        <>
          <Callout title="Fitur 11 · Kebutuhan 2–4 Minggu Data Dasar" tone="info">
            Deteksi anomali statistik mempelajari pola harian/mingguan selama minimal <strong>2–4 minggu</strong>.
            Partai aktif memiliki <strong>{anomaly.baselineDaysAvailable} hari</strong> data dasar (siap pakai). Topik
            baru di bawah 14 hari otomatis memakai <strong>ambang manual</strong>.
          </Callout>

          {dispatchMsg && (
            <div className="status-line" role="status">
              {dispatchMsg}
            </div>
          )}

          <div className="kpis">
            <div className="panel metric">
              <small>Peringatan terdeteksi</small>
              <strong>{anomaly.alerts.length} hari</strong>
              <small>
                {anomaly.alerts.filter(a => a.severity === 'Kritis').length} kritis ·{' '}
                {anomaly.alerts.filter(a => a.severity === 'Waspada').length} waspada
              </small>
            </div>
            <div className="panel metric">
              <small>Rata-rata baseline</small>
              <strong>{dec(anomaly.baselineMean)} / hari</strong>
              <small>Simpangan baku ±{dec(anomaly.baselineStd)}</small>
            </div>
            <div className="panel metric">
              <small>Batas atas anomali</small>
              <strong>{dec(anomaly.series[0]?.upperBound ?? 0)} / hari</strong>
              <small>Z-score ≥ {dec(config.zScoreThreshold, 2)}</small>
            </div>
            <div className="panel metric">
              <small>Status data dasar</small>
              <strong>{anomaly.baselineReady ? 'Siap (46h)' : 'Ambang manual'}</strong>
              <small>Minimal 14–28 hari per topik</small>
            </div>
          </div>

          <div className="overview-layout">
            <Panel
              title={`Grafik Anomali Volume · ${partyById(scope.party).name}`}
              meta="Garis merah putus-putus = batas atas statistik; titik merah/oranye = peringatan"
            >
              <div className="line-chart" role="img" aria-label="Grafik deteksi anomali volume percakapan">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                  {[16, 34, 52, 70, 88].map(y => (
                    <line key={y} x1="0" x2="100" y1={y} y2={y} />
                  ))}
                  <line
                    x1="0"
                    x2="100"
                    y1={meanY}
                    y2={meanY}
                    style={{ stroke: '#167f62', strokeDasharray: '3 3', strokeWidth: 1.4 }}
                  />
                  <line
                    x1="0"
                    x2="100"
                    y1={upperY}
                    y2={upperY}
                    style={{ stroke: '#bb4454', strokeDasharray: '4 3', strokeWidth: 1.6 }}
                  />
                  <polyline points={anomPoints.map(p => `${p.x},${p.y}`).join(' ')} />
                </svg>
                {anomPoints
                  .filter(p => p.severity !== 'Normal')
                  .map(p => (
                    <span
                      key={p.date}
                      className={`anomaly-dot ${p.severity === 'Kritis' ? 'critical' : 'warn'}`}
                      style={{ left: `${p.x}%`, top: `${p.y}%` }}
                      title={`${dateLabel(p.date)} · ${p.volume} mention · z=${p.zScore.toFixed(2)}`}
                    />
                  ))}
              </div>
              <div className="chart-dates">
                <span>{dateLabel(anomaly.series[0].date)}</span>
                <span>Baseline: {dec(anomaly.baselineMean)}/hari</span>
                <span>{dateLabel(anomaly.series[anomaly.series.length - 1].date)}</span>
              </div>
            </Panel>

            <Panel
              title="Pengaturan Ambang Peringatan"
              meta={caps.canConfigureAlerts ? 'Tersimpan khusus tenant ini' : 'Mode baca (butuh Analis/Admin)'}
            >
              <div className="form">
                <label>
                  Ambang Z-score statistik: <strong>{dec(config.zScoreThreshold, 2)}σ</strong>
                  <input
                    type="range"
                    min={1.0}
                    max={3.0}
                    step={0.05}
                    disabled={!caps.canConfigureAlerts}
                    value={config.zScoreThreshold}
                    onChange={e => updateConfig({ ...config, zScoreThreshold: Number(e.target.value) })}
                  />
                </label>
                <label>
                  Ambang sentimen negatif harian:{' '}
                  <strong>{Math.round(config.negativeShareThreshold * 100)}%</strong>
                  <input
                    type="range"
                    min={25}
                    max={70}
                    disabled={!caps.canConfigureAlerts}
                    value={Math.round(config.negativeShareThreshold * 100)}
                    onChange={e =>
                      updateConfig({ ...config, negativeShareThreshold: Number(e.target.value) / 100 })
                    }
                  />
                </label>
                <label>
                  Ambang lonjakan harian (manual):{' '}
                  <strong>+{Math.round(config.volumeJumpThreshold * 100)}%</strong>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    step={5}
                    disabled={!caps.canConfigureAlerts}
                    value={Math.round(config.volumeJumpThreshold * 100)}
                    onChange={e =>
                      updateConfig({ ...config, volumeJumpThreshold: Number(e.target.value) / 100 })
                    }
                  />
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    disabled={!caps.canConfigureAlerts}
                    checked={config.useManualFallbackWhenImmature}
                    onChange={e =>
                      updateConfig({ ...config, useManualFallbackWhenImmature: e.target.checked })
                    }
                  />
                  Gunakan ambang manual untuk topik dengan riwayat &lt; 14 hari
                </label>
              </div>
            </Panel>
          </div>

          <Panel
            title="Antrean Peringatan Anomali"
            meta="Terhubung dengan Playbook (Fitur 4) dan Notifikasi WhatsApp/Telegram (Fitur 18)"
          >
            <div className="records">
              {anomaly.alerts.map(pt => {
                const isAck = ackDates.includes(pt.date);
                return (
                  <article className="record row" key={pt.date}>
                    <div>
                      <div className="inline-badges">
                        <Badge tone={pt.severity === 'Kritis' ? 'danger' : 'warn'}>{pt.severity}</Badge>
                        {isAck && <Badge tone="ok">Notifikasi terkirim</Badge>}
                      </div>
                      <h3>
                        {dateLabel(pt.date)} · {num(pt.volume)} mention ({pct(pt.negativeShare)} negatif)
                      </h3>
                      <p>{pt.triggers.join(' · ')}</p>
                    </div>
                    <div className="actions">
                      {caps.canSendNotification && (
                        <button
                          className="primary"
                          onClick={() => handleDispatchAlert(pt.date, pt.triggers)}
                        >
                          {isAck ? 'Kirim ulang WA/TG' : 'Kirim ke WA/TG'}
                        </button>
                      )}
                      <button
                        className="secondary"
                        onClick={() => onNavigate('Playbook & Persetujuan')}
                      >
                        Buka Playbook →
                      </button>
                    </div>
                  </article>
                );
              })}
              {!anomaly.alerts.length && (
                <p>Tidak ada anomali pada ambang saat ini. Turunkan slider ambang untuk menguji sensitivitas.</p>
              )}
            </div>
          </Panel>
        </>
      ) : (
        <>
          <Callout title="Fitur 17 · Rentang Ketidakpastian & Batasan Lonjakan Viral" tone="warn">
            Model peramalan deret waktu (tren teredam + pola musiman mingguan) membutuhkan minimal{' '}
            <strong>4–8 minggu riwayat</strong> (tersedia <strong>{fc.historyWeeks} minggu / {fc.historyDays} hari</strong>).
            Model <strong>tidak dapat meramal lonjakan viral mendadak</strong> akibat peristiwa tak terduga; oleh karena
            itu dasbor selalu menampilkan <strong>rentang ketidakpastian (pita 90%)</strong>, bukan satu angka tunggal.
          </Callout>

          <div className="toolbar">
            <label>
              Horizon peramalan
              <div className="series-options">
                {([3, 5, 7] as const).map(h => (
                  <button key={h} aria-pressed={horizon === h} onClick={() => setHorizon(h)}>
                    {h} hari ke depan
                  </button>
                ))}
              </div>
            </label>
            <label>
              Filter topik
              <select value={topicFilter} onChange={e => setTopicFilter(e.target.value)}>
                <option value="all">Semua topik</option>
                {themes.map((t, i) => (
                  <option key={t} value={String(i)}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <Panel
            title={`Proyeksi Volume Percakapan ${horizon} Hari · ${partyById(scope.party).name}`}
            meta="Garis biru solid = historis 14 hari · Garis putus = titik proyeksi · Area terarsir = rentang 90%"
          >
            <div className="line-chart" role="img" aria-label={`Grafik proyeksi ${horizon} hari dengan pita ketidakpastian`}>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                {[16, 34, 52, 70, 88].map(y => (
                  <line key={y} x1="0" x2="100" y1={y} y2={y} />
                ))}
                <polygon points={bandPolygon} fill="#0871b926" stroke="none" />
                <polyline points={histLine} />
                <polyline
                  points={fcLine}
                  style={{ stroke: '#167f62', strokeDasharray: '4 3', strokeWidth: 2.2 }}
                />
              </svg>
            </div>
            <div className="chart-dates">
              <span>{dateLabel(fc.history14[0].date)} (historis)</span>
              <span>{dateLabel(lastHist.date)} (terkini)</span>
              <span>{dateLabel(fc.forecast[fc.forecast.length - 1].date)} (+{horizon}h)</span>
            </div>
          </Panel>

          <Panel title="Tabel Rentang Proyeksi Volume & Sentimen Negatif" meta="Interval kepercayaan 90%">
            <div className="scroll-table">
              <table>
                <thead>
                  <tr>
                    <th>Horizon</th>
                    <th>Tanggal</th>
                    <th>Rentang Volume (Min–Maks)</th>
                    <th>Estimasi Tengah</th>
                    <th>Rentang Sentimen Negatif</th>
                  </tr>
                </thead>
                <tbody>
                  {fc.forecast.map(row => (
                    <tr key={row.date}>
                      <td>H+{row.step}</td>
                      <td>{dateLabel(row.date)}</td>
                      <td>
                        <strong>
                          {num(row.volumeLow)} – {num(row.volumeHigh)}
                        </strong>{' '}
                        mention
                      </td>
                      <td>{num(row.volumePoint)}</td>
                      <td>
                        {pct(row.negShareLow)} – {pct(row.negShareHigh)}{' '}
                        <small>(tengah {pct(row.negSharePoint)})</small>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
    </>
  );
}
