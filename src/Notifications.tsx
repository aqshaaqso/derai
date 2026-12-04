import { useState } from 'react';
import { idr, num, partyById, summary } from './data';
import {
  defaultNotificationConfig,
  defaultNotificationLogs,
  type NotificationConfig,
  type NotificationLogEntry,
} from './analytics';
import {
  appendAudit,
  rbacCapabilities,
  readTenantState,
  tenantById,
  writeTenantState,
} from './tenant';
import { Badge, Callout, formatWib, Panel, type Scope } from './ui';

export function Notifications({
  scope,
  onAudit,
}: {
  scope: Scope;
  onAudit: () => void;
}) {
  const tenant = tenantById(scope.tenantId);
  const caps = rbacCapabilities(scope.role);
  const [config, setConfig] = useState<NotificationConfig>(() =>
    readTenantState(scope.tenantId, 'notifConfig', defaultNotificationConfig),
  );
  const [logs, setLogs] = useState<NotificationLogEntry[]>(() =>
    readTenantState(scope.tenantId, 'notifLogs', defaultNotificationLogs),
  );
  const [testStatus, setTestStatus] = useState('');

  const saveConfig = (next: NotificationConfig, detail: string) => {
    setConfig(next);
    writeTenantState(scope.tenantId, 'notifConfig', next);
    appendAudit(scope.tenantId, scope.role, 'Ubah konfigurasi notifikasi', tenant.code, detail);
    onAudit();
  };

  const sendTest = (channel: 'WhatsApp BSP' | 'Telegram Bot', kind: NotificationLogEntry['kind']) => {
    const stats = summary(scope.party, scope.days);
    const partyName = partyById(scope.party).name;
    const isWa = channel === 'WhatsApp BSP';
    const recipients = isWa ? 12 : 1;
    const costIdr = isWa ? config.whatsapp.costPerMessageIdr * recipients : 0;
    const entry: NotificationLogEntry = {
      id: `nlog-${Date.now()}`,
      at: new Date().toISOString(),
      channel,
      kind,
      templateName: isWa
        ? kind === 'Peringatan Krisis'
          ? 'derai_crisis_alert_id'
          : 'derai_daily_digest_id'
        : 'telegram_markdown',
      recipient: isWa ? config.whatsapp.recipientGroup : `Chat ${config.telegram.chatId}`,
      preview: `[DERAI · ${kind}] ${partyName}: ${num(stats.count)} mention (${scope.days}h), eksposur ${num(stats.exposure)}.`,
      costIdr,
      status: 'Terkirim (Simulasi)',
    };
    const next = [entry, ...logs];
    setLogs(next);
    writeTenantState(scope.tenantId, 'notifLogs', next);
    appendAudit(scope.tenantId, scope.role, `Kirim notifikasi (${channel})`, kind, entry.preview);
    onAudit();
    setTestStatus(`Pesan simulasi berhasil dikirim via ${channel}.`);
  };

  const monthlyWaEst = config.whatsapp.costPerMessageIdr * 12 * 30 + config.whatsapp.costPerMessageIdr * 12 * 8;

  return (
    <>
      <Callout title="Fitur 18 · WhatsApp Business Platform (BSP) & Telegram Bot" tone="info">
        Pengganti aplikasi seluler native pada MVP: tim pimpinan menerima ringkasan harian dan peringatan krisis
        langsung di WhatsApp/Telegram. WhatsApp mewajibkan <strong>verifikasi bisnis</strong> dan{' '}
        <strong>persetujuan templat pesan</strong> (diajukan pada sprint 1) serta mengenakan biaya per pesan; Telegram
        Bot gratis.
      </Callout>

      {testStatus && (
        <div className="status-line" role="status">
          {testStatus}
        </div>
      )}

      <div className="kpis">
        <div className="panel metric">
          <small>Kuota pesan WA bulanan</small>
          <strong>
            {num(tenant.quotas.waMessagesUsed)} / {num(tenant.quotas.waMessagesMonthly)}
          </strong>
          <small>Tarif simulasi {idr(config.whatsapp.costPerMessageIdr)}/pesan</small>
        </div>
        <div className="panel metric">
          <small>Estimasi biaya WA/bln</small>
          <strong>{idr(monthlyWaEst)}</strong>
          <small>Anggaran COGS: Rp500.000/klien/bln</small>
        </div>
        <div className="panel metric">
          <small>Status verifikasi bisnis WA</small>
          <strong>{config.whatsapp.businessVerified ? 'Terverifikasi' : 'Proses BSP'}</strong>
          <small>{config.whatsapp.bspProvider}</small>
        </div>
        <div className="panel metric">
          <small>Telegram Bot API</small>
          <strong>{config.telegram.connected ? 'Terhubung (Gratis)' : 'Nonaktif'}</strong>
          <small>{config.telegram.botHandle}</small>
        </div>
      </div>

      <div className="overview-layout">
        <Panel
          title="WhatsApp Business API (via BSP Resmi)"
          meta="Memerlukan verifikasi bisnis & templat Utility yang disetujui Meta"
        >
          <div className="form">
            <label className="check">
              <input
                type="checkbox"
                disabled={!caps.canConfigureAlerts}
                checked={config.whatsapp.enabled}
                onChange={e =>
                  saveConfig(
                    { ...config, whatsapp: { ...config.whatsapp, enabled: e.target.checked } },
                    `WhatsApp ${e.target.checked ? 'diaktifkan' : 'dinonaktifkan'}.`,
                  )
                }
              />
              Aktifkan pengiriman WhatsApp Business
            </label>
            <label>
              Penyedia resmi (BSP)
              <input
                readOnly={!caps.canConfigureAlerts}
                value={config.whatsapp.bspProvider}
                onChange={e =>
                  saveConfig(
                    { ...config, whatsapp: { ...config.whatsapp, bspProvider: e.target.value } },
                    'Mengubah penyedia BSP WhatsApp.',
                  )
                }
              />
            </label>
            <label>
              Daftar penerima
              <input
                readOnly={!caps.canConfigureAlerts}
                value={config.whatsapp.recipientGroup}
                onChange={e =>
                  saveConfig(
                    { ...config, whatsapp: { ...config.whatsapp, recipientGroup: e.target.value } },
                    'Mengubah penerima WhatsApp.',
                  )
                }
              />
            </label>
            <div>
              <h3>Templat Pesan Terdaftar</h3>
              <ul className="emotion-list flush">
                {config.whatsapp.approvedTemplates.map(t => (
                  <li key={t.name}>
                    <span>
                      <code>{t.name}</code> <small>· {t.category}</small>
                    </span>
                    <Badge tone={t.status === 'Disetujui' ? 'ok' : 'warn'}>{t.status}</Badge>
                  </li>
                ))}
              </ul>
            </div>
            {caps.canSendNotification && (
              <div className="actions">
                <button
                  className="primary"
                  disabled={!config.whatsapp.enabled}
                  onClick={() => sendTest('WhatsApp BSP', 'Uji Kirim')}
                >
                  Kirim uji WhatsApp
                </button>
                <button
                  className="secondary"
                  disabled={!config.whatsapp.enabled}
                  onClick={() => sendTest('WhatsApp BSP', 'Ringkasan Harian')}
                >
                  Simulasikan ringkasan harian
                </button>
              </div>
            )}
          </div>
        </Panel>

        <Panel title="Telegram Bot API & Jadwal Otomatis" meta="Gratis · Ideal untuk grup war room analis">
          <div className="form">
            <label className="check">
              <input
                type="checkbox"
                disabled={!caps.canConfigureAlerts}
                checked={config.telegram.enabled}
                onChange={e =>
                  saveConfig(
                    { ...config, telegram: { ...config.telegram, enabled: e.target.checked } },
                    `Telegram ${e.target.checked ? 'diaktifkan' : 'dinonaktifkan'}.`,
                  )
                }
              />
              Aktifkan pengiriman Telegram Bot
            </label>
            <label>
              Chat / Channel ID grup
              <input
                readOnly={!caps.canConfigureAlerts}
                value={config.telegram.chatId}
                onChange={e =>
                  saveConfig(
                    { ...config, telegram: { ...config.telegram, chatId: e.target.value } },
                    'Mengubah Chat ID Telegram.',
                  )
                }
              />
            </label>
            <label>
              Jadwal ringkasan harian (WIB)
              <input
                type="time"
                disabled={!caps.canConfigureAlerts}
                value={config.schedule.dailyDigestTimeWib}
                onChange={e =>
                  saveConfig(
                    { ...config, schedule: { ...config.schedule, dailyDigestTimeWib: e.target.value } },
                    `Jadwal digest diubah ke ${e.target.value} WIB.`,
                  )
                }
              />
            </label>
            <label>
              Minimum tingkat peringatan krisis instan
              <select
                disabled={!caps.canConfigureAlerts}
                value={config.schedule.minCrisisSeverity}
                onChange={e =>
                  saveConfig(
                    {
                      ...config,
                      schedule: {
                        ...config.schedule,
                        minCrisisSeverity: e.target.value as 'Waspada' | 'Kritis',
                      },
                    },
                    'Mengubah minimum severity notifikasi.',
                  )
                }
              >
                <option value="Waspada">Waspada &amp; Kritis</option>
                <option value="Kritis">Kritis saja</option>
              </select>
            </label>
            {caps.canSendNotification && (
              <div className="actions">
                <button
                  className="primary"
                  disabled={!config.telegram.enabled}
                  onClick={() => sendTest('Telegram Bot', 'Uji Kirim')}
                >
                  Kirim uji Telegram
                </button>
              </div>
            )}
          </div>
        </Panel>
      </div>

      <Panel title="Log Pengiriman Notifikasi" meta={`${logs.length} pesan tercatat untuk ${tenant.name}`}>
        <div className="scroll-table">
          <table>
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Kanal</th>
                <th>Jenis</th>
                <th>Penerima</th>
                <th>Cuplikan Pesan</th>
                <th>Biaya</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(row => (
                <tr key={row.id}>
                  <td>{formatWib(row.at)}</td>
                  <td>{row.channel}</td>
                  <td>{row.kind}</td>
                  <td>{row.recipient}</td>
                  <td>{row.preview}</td>
                  <td>{row.costIdr ? idr(row.costIdr) : 'Gratis'}</td>
                  <td>
                    <Badge tone="ok">{row.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
