import { useMemo, useState } from 'react';
import { dateLabel, num, partyById, pct, signed, themes } from './data';
import { defaultCampaigns, evaluateCampaign, type CampaignRecord } from './analytics';
import { appendAudit, rbacCapabilities, readTenantState, writeTenantState } from './tenant';
import { Badge, Callout, Panel, type Scope } from './ui';

export function Campaign({
  scope,
  onAudit,
}: {
  scope: Scope;
  onAudit: () => void;
}) {
  const caps = rbacCapabilities(scope.role);
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>(() =>
    readTenantState(scope.tenantId, 'campaigns', defaultCampaigns),
  );
  const [activeId, setActiveId] = useState<string>(campaigns[0]?.id ?? defaultCampaigns[0].id);

  // Create campaign form
  const [name, setName] = useState('');
  const [startDaysAgo, setStartDaysAgo] = useState(14);
  const [windowDays, setWindowDays] = useState(14);
  const [targetTopic, setTargetTopic] = useState(0);
  const [controlTopic, setControlTopic] = useState(2);

  const selected = campaigns.find(c => c.id === activeId) ?? campaigns[0];
  const result = useMemo(
    () => (selected ? evaluateCampaign(scope.party, selected) : null),
    [scope.party, selected],
  );

  const handleCreate = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    const item: CampaignRecord = {
      id: `cmp-${Date.now()}`,
      name: name.trim(),
      startDaysAgo,
      windowDays,
      targetTopic,
      controlTopic: controlTopic === targetTopic ? (targetTopic + 1) % themes.length : controlTopic,
      channelNote: 'Akun resmi terverifikasi klien',
    };
    const next = [item, ...campaigns];
    setCampaigns(next);
    setActiveId(item.id);
    writeTenantState(scope.tenantId, 'campaigns', next);
    appendAudit(scope.tenantId, scope.role, 'Tambah evaluasi kampanye', item.name, `Jendela ${windowDays} hari`);
    onAudit();
    setName('');
  };

  const maxExp = result
    ? Math.max(
        1,
        result.targetBefore.exposure,
        result.targetAfter.exposure,
        result.controlBefore.exposure,
        result.controlAfter.exposure,
      )
    : 1;

  return (
    <>
      <Callout title="Fitur 16 · Korelasi Sebelum–Sesudah Bukan Bukti Sebab-Akibat" tone="warn">
        Perbandingan metrik sebelum dan sesudah program dibandingkan pula terhadap{' '}
        <strong>topik pembanding (control topic)</strong> yang tidak tersentuh kampanye (selisih bersih /{' '}
        <em>difference-in-differences</em>). Namun peristiwa eksternal dapat terjadi bersamaan dan selalu dicantumkan di
        bawah ini.
      </Callout>

      <div className="toolbar">
        <label>
          Pilih kampanye
          <select value={selected?.id ?? ''} onChange={e => setActiveId(e.target.value)}>
            {campaigns.map(c => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        {selected && (
          <Badge tone="info">
            Target: {themes[selected.targetTopic]} · Kontrol: {themes[selected.controlTopic]}
          </Badge>
        )}
      </div>

      {selected && result && (
        <>
          <div className="kpis">
            <div className="panel metric">
              <small>Perubahan volume target</small>
              <strong className={result.targetVolDelta >= 0 ? 'up' : 'down'}>
                {signed(result.targetVolDelta)}
              </strong>
              <small>
                {num(result.targetBefore.count)} → {num(result.targetAfter.count)} mention
              </small>
            </div>
            <div className="panel metric">
              <small>Lift bersih volume (vs kontrol)</small>
              <strong className={result.netVolLift >= 0 ? 'up' : 'down'}>
                {signed(result.netVolLift)}
              </strong>
              <small>Kontrol: {signed(result.controlVolDelta)}</small>
            </div>
            <div className="panel metric">
              <small>Lift bersih eksposur</small>
              <strong className={result.netExpLift >= 0 ? 'up' : 'down'}>
                {signed(result.netExpLift)}
              </strong>
              <small>
                Target {signed(result.targetExpDelta)} · Kontrol {signed(result.controlExpDelta)}
              </small>
            </div>
            <div className="panel metric">
              <small>Geseran sentimen positif</small>
              <strong className={result.netPosLift >= 0 ? 'up' : 'down'}>
                {signed(result.netPosLift)}
              </strong>
              <small>
                {pct(result.targetBefore.posShare)} → {pct(result.targetAfter.posShare)}
              </small>
            </div>
          </div>

          <div className="overview-layout">
            <Panel
              title={`Perbandingan Sebelum vs Sesudah · ${partyById(scope.party).name}`}
              meta={`Sebelum: ${result.beforeLabel} · Sesudah: ${result.afterLabel}`}
            >
              <div className="scroll-table">
                <table>
                  <thead>
                    <tr>
                      <th>Metrik</th>
                      <th>Target Sebelum</th>
                      <th>Target Sesudah</th>
                      <th>Kontrol Sebelum</th>
                      <th>Kontrol Sesudah</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Volume mention</td>
                      <td>{num(result.targetBefore.count)}</td>
                      <td>
                        <strong>{num(result.targetAfter.count)}</strong>
                      </td>
                      <td>{num(result.controlBefore.count)}</td>
                      <td>{num(result.controlAfter.count)}</td>
                    </tr>
                    <tr>
                      <td>Estimasi eksposur</td>
                      <td>{num(result.targetBefore.exposure)}</td>
                      <td>
                        <strong>{num(result.targetAfter.exposure)}</strong>
                      </td>
                      <td>{num(result.controlBefore.exposure)}</td>
                      <td>{num(result.controlAfter.exposure)}</td>
                    </tr>
                    <tr>
                      <td>Total engagement</td>
                      <td>{num(result.targetBefore.engagement)}</td>
                      <td>
                        <strong>{num(result.targetAfter.engagement)}</strong>
                      </td>
                      <td>{num(result.controlBefore.engagement)}</td>
                      <td>{num(result.controlAfter.engagement)}</td>
                    </tr>
                    <tr>
                      <td>Sentimen positif</td>
                      <td>{pct(result.targetBefore.posShare)}</td>
                      <td className="up">{pct(result.targetAfter.posShare)}</td>
                      <td>{pct(result.controlBefore.posShare)}</td>
                      <td>{pct(result.controlAfter.posShare)}</td>
                    </tr>
                    <tr>
                      <td>Sentimen negatif</td>
                      <td>{pct(result.targetBefore.negShare)}</td>
                      <td className="down">{pct(result.targetAfter.negShare)}</td>
                      <td>{pct(result.controlBefore.negShare)}</td>
                      <td>{pct(result.controlAfter.negShare)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="bar-compare mt">
                {[
                  ['Target · Sebelum', result.targetBefore.exposure, '#7eaad1'],
                  ['Target · Sesudah', result.targetAfter.exposure, '#07539e'],
                  ['Kontrol · Sebelum', result.controlBefore.exposure, '#c4cfd9'],
                  ['Kontrol · Sesudah', result.controlAfter.exposure, '#71869b'],
                ].map(([label, val, color]) => (
                  <div className="channel" key={label as string}>
                    <span>{label as string}</span>
                    <b>{num(val as number)} eksposur</b>
                    <div className="bar-track">
                      <i style={{ width: `${((val as number) / maxExp) * 100}%`, background: color as string }} />
                    </div>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel
              title="Peristiwa Lain Terdeteksi (Faktor Perancu)"
              meta="Dicatat otomatis pada periode evaluasi kampanye"
            >
              <div className="records">
                {result.externalEvents.map((ev, i) => (
                  <article className="record" key={i}>
                    <Badge tone="warn">{dateLabel(ev.date)}</Badge>
                    <h3>{ev.title}</h3>
                    <p>{ev.impact}</p>
                  </article>
                ))}
              </div>
              <p className="tiny-meta mt-sm">
                Kanal kampanye: {selected.channelNote}. Gunakan uji kontrol atau survei lapangan untuk pembuktian
                kausalitas penuh.
              </p>
            </Panel>
          </div>
        </>
      )}

      {caps.canEditTopics && (
        <Panel title="Tandai Kampanye Baru" meta="Hitung evaluasi sebelum–sesudah terhadap topik pembanding">
          <form className="form" onSubmit={handleCreate}>
            <div className="form-grid">
              <label>
                Nama program / kampanye
                <input
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Mis. Pekan Layanan Komunitas Daerah"
                />
              </label>
              <label>
                Mulai (hari lalu)
                <input
                  type="number"
                  min={7}
                  max={30}
                  value={startDaysAgo}
                  onChange={e => setStartDaysAgo(Number(e.target.value))}
                />
              </label>
              <label>
                Durasi jendela pembanding (hari)
                <input
                  type="number"
                  min={5}
                  max={21}
                  value={windowDays}
                  onChange={e => setWindowDays(Number(e.target.value))}
                />
              </label>
              <label>
                Topik target
                <select value={targetTopic} onChange={e => setTargetTopic(Number(e.target.value))}>
                  {themes.map((t, i) => (
                    <option key={t} value={i}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Topik pembanding (kontrol)
                <select value={controlTopic} onChange={e => setControlTopic(Number(e.target.value))}>
                  {themes.map((t, i) => (
                    <option key={t} value={i}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="actions">
              <button className="primary" type="submit">
                Simpan &amp; evaluasi kampanye
              </button>
            </div>
          </form>
        </Panel>
      )}
    </>
  );
}
