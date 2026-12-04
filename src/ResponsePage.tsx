import { useMemo, useState } from 'react';
import { issues, num, partyById, signed, themes, type Issue } from './data';
import { detectCrisisAnomalies } from './analytics';
import {
  commit,
  evaluatePlaybooks,
  logPlaybookAction,
  newCase,
  readCases,
  readPlaybookLogs,
  readPlaybooks,
  savePlaybooks,
  type Case,
  type PlaybookRule,
  type Role,
} from './responses';
import { appendAudit, rbacCapabilities } from './tenant';
import { Badge, Callout, formatWib, Mentions, Panel, type Scope } from './ui';

export function ResponsePage({
  scope,
  active,
  onSelect,
  onAudit,
}: {
  scope: Scope;
  active: Issue | null;
  onSelect: (issue: Issue | null) => void;
  onAudit: () => void;
}) {
  const [tab, setTab] = useState<'Isu negatif' | 'Menunggu tinjauan' | 'Riwayat' | 'Editor Playbook'>('Isu negatif');
  const [entries, setEntries] = useState(() => readCases(scope.tenantId));
  const [rules, setRules] = useState(() => readPlaybooks(scope.tenantId));
  const [actionLogs, setActionLogs] = useState(() => readPlaybookLogs(scope.tenantId));

  const role: Role = scope.role;
  const caps = rbacCapabilities(role);
  const issueList = useMemo(() => issues(scope.party, scope.days), [scope.party, scope.days]);
  const anomaly = useMemo(() => detectCrisisAnomalies(scope.party, scope.days), [scope.party, scope.days]);
  const evaluations = useMemo(
    () => evaluatePlaybooks(scope.party, scope.days, rules, anomaly.alerts.length > 0, issueList),
    [scope.party, scope.days, rules, anomaly.alerts.length, issueList],
  );
  const triggeredCount = evaluations.filter(e => e.triggered).length;

  const record = active && (entries.find(row => row.issue.id === active.id) ?? newCase(active));
  const rows =
    tab === 'Isu negatif'
      ? issueList
      : entries
          .filter(row => tab === 'Riwayat' || row.status === 'Menunggu tinjauan')
          .map(row => row.issue);

  const updateRules = (next: PlaybookRule[], auditText: string) => {
    setRules(next);
    savePlaybooks(scope.tenantId, next);
    appendAudit(scope.tenantId, role, 'Perbarui Playbook', partyById(scope.party).name, auditText);
    onAudit();
  };

  const handleLogAction = (rule: PlaybookRule, note: string) => {
    const next = logPlaybookAction(scope.tenantId, rule, scope.party, role, note);
    setActionLogs(next);
    appendAudit(scope.tenantId, role, 'Catat aksi playbook', rule.name, note || 'Dieksekusi');
    onAudit();
  };

  return (
    <>
      <div className="toolbar">
        <Badge tone={triggeredCount ? 'danger' : 'ok'}>
          {triggeredCount} aturan playbook terpicu
        </Badge>
        <Badge tone="info">Peran aktif: {role}</Badge>
        {role !== 'Analis' && role !== 'Peninjau' && (
          <p className="muted-inline">
            Ubah peran di bilah atas ke <strong>Analis</strong> (menyusun draf) atau <strong>Peninjau</strong> (menyetujui).
          </p>
        )}
        {active && (
          <button className="secondary" onClick={() => onSelect(null)}>
            ← Daftar isu
          </button>
        )}
      </div>

      {record ? (
        <ResponseDetail
          key={`${record.issue.id}-${record.history.length}-${role}`}
          record={record}
          role={role}
          tenantId={scope.tenantId}
          onChange={changed => {
            setEntries(prev => [changed, ...prev.filter(row => row.issue.id !== changed.issue.id)]);
            appendAudit(
              scope.tenantId,
              role,
              `Status respons: ${changed.status}`,
              changed.issue.title,
              changed.history.at(-1)?.note || 'Pembaruan alur persetujuan.',
            );
            onAudit();
          }}
        />
      ) : (
        <Panel
          title="Playbook Rekomendasi Tindakan & Persetujuan (Fitur 4)"
          meta="Data terisolasi per tenant · Aturan pemicu otomatis & persetujuan dua peran"
        >
          <nav className="tabs" aria-label="Tab playbook dan isu">
            {(['Isu negatif', 'Menunggu tinjauan', 'Riwayat', 'Editor Playbook'] as const).map(item => (
              <button key={item} aria-pressed={item === tab} onClick={() => setTab(item)}>
                {item}
                {item === 'Menunggu tinjauan'
                  ? ` (${entries.filter(e => e.status === 'Menunggu tinjauan').length})`
                  : item === 'Editor Playbook'
                    ? ` (${rules.length})`
                    : ''}
              </button>
            ))}
          </nav>

          {tab === 'Editor Playbook' ? (
            <PlaybookEditor
              evaluations={evaluations}
              canEdit={caps.canEditPlaybook}
              logs={actionLogs}
              onToggle={id =>
                updateRules(
                  rules.map(r => (r.id === id ? { ...r, enabled: !r.enabled } : r)),
                  `Mengubah status aktif aturan ${id}.`,
                )
              }
              onCreate={newRule =>
                updateRules([newRule, ...rules], `Menambah playbook "${newRule.name}".`)
              }
              onDelete={id =>
                updateRules(
                  rules.filter(r => r.id !== id),
                  `Menghapus playbook ${id}.`,
                )
              }
              onLogAction={handleLogAction}
              onOpenIssue={issue => onSelect(issue)}
            />
          ) : (
            <>
              <div className="records">
                {rows.map(issue => (
                  <article className="record row" key={issue.id}>
                    <div>
                      <h3>{issue.title}</h3>
                      <p>{issue.problem}</p>
                      <small>
                        {num(issue.count)} mention negatif · {issue.channel} ·{' '}
                        {issue.delta == null
                          ? 'Pembanding belum tersedia'
                          : signed(issue.delta) + ' vs periode sebelumnya'}{' '}
                        ·{' '}
                        <Badge tone="info">
                          {entries.find(row => row.issue.id === issue.id)?.status ?? 'Isu baru'}
                        </Badge>
                      </small>
                      <Mentions items={issue.posts.slice(0, 1)} />
                    </div>
                    <button className="primary" onClick={() => onSelect(issue)}>
                      Buka isu
                    </button>
                  </article>
                ))}
              </div>
              {!rows.length && <p>Belum ada usulan pada tab ini.</p>}
            </>
          )}
        </Panel>
      )}
    </>
  );
}

function PlaybookEditor({
  evaluations,
  canEdit,
  logs,
  onToggle,
  onCreate,
  onDelete,
  onLogAction,
  onOpenIssue,
}: {
  evaluations: ReturnType<typeof evaluatePlaybooks>;
  canEdit: boolean;
  logs: ReturnType<typeof readPlaybookLogs>;
  onToggle: (id: string) => void;
  onCreate: (rule: PlaybookRule) => void;
  onDelete: (id: string) => void;
  onLogAction: (rule: PlaybookRule, note: string) => void;
  onOpenIssue: (issue: Issue) => void;
}) {
  const [name, setName] = useState('');
  const [topicIndex, setTopicIndex] = useState<string>('all');
  const [severity, setSeverity] = useState<PlaybookRule['severity']>('Sedang');
  const [minNeg, setMinNeg] = useState(32);
  const [minDelta, setMinDelta] = useState(10);
  const [requireAnomaly, setRequireAnomaly] = useState(false);
  const [slaHours, setSlaHours] = useState(6);
  const [stepsText, setStepsText] = useState(
    'Verifikasi fakta di lapangan.\nSusun draf pernyataan resmi.\nAjukan ke Peninjau sebelum publikasi.',
  );
  const [noteByRule, setNoteByRule] = useState<Record<string, string>>({});

  const submitNew = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    const steps = stepsText
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);
    onCreate({
      id: `pb-${Date.now()}`,
      name: name.trim(),
      enabled: true,
      severity,
      topicIndex: topicIndex === 'all' ? null : Number(topicIndex),
      minNegativeShare: minNeg / 100,
      minVolumeDelta: minDelta / 100,
      requireAnomaly,
      ownerRole: 'Tim Komunikasi Klien',
      slaHours,
      channelTarget: 'Akun resmi terverifikasi & rilis pers',
      steps: steps.length ? steps : ['Lakukan verifikasi dan eskalasi ke Peninjau.'],
    });
    setName('');
  };

  return (
    <div className="stack">
      <Callout title="Catatan Praktik Komunikasi Krisis" tone="info">
        Playbook awal disusun bersama pakar komunikasi krisis sebelum go-live. Setiap aturan mencocokkan kondisi isu
        terkini secara otomatis dan mencatat tindakan yang diambil tim klien.
      </Callout>

      <div className="records">
        {evaluations.map(({ rule, triggered, topicLabel, reasons, matchedIssue }) => (
          <article className="record playbook-rule" key={rule.id}>
            <div className="row">
              <div>
                <div className="inline-badges">
                  <Badge tone={triggered ? 'danger' : rule.enabled ? 'ok' : 'neutral'}>
                    {triggered ? 'TERPICU' : rule.enabled ? 'Siaga' : 'Nonaktif'}
                  </Badge>
                  <Badge tone={rule.severity === 'Tinggi' ? 'warn' : 'neutral'}>
                    Prioritas {rule.severity}
                  </Badge>
                  <Badge tone="info">SLA {rule.slaHours} jam</Badge>
                </div>
                <h3>{rule.name}</h3>
                <p>
                  Topik: <strong>{topicLabel}</strong> · Ambang negatif ≥{' '}
                  <strong>{Math.round(rule.minNegativeShare * 100)}%</strong> · Kenaikan ≥{' '}
                  <strong>{Math.round(rule.minVolumeDelta * 100)}%</strong>
                  {rule.requireAnomaly ? ' · Wajib anomali aktif' : ''} · Penanggung jawab: {rule.ownerRole}
                </p>
                {triggered && (
                  <p className="down">
                    <strong>Alasan pemicu:</strong> {reasons.join(' · ')}
                  </p>
                )}
              </div>
              <div className="actions">
                {matchedIssue && (
                  <button className="primary" onClick={() => onOpenIssue(matchedIssue)}>
                    Buka respons
                  </button>
                )}
                {canEdit && (
                  <>
                    <button className="secondary" onClick={() => onToggle(rule.id)}>
                      {rule.enabled ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                    <button className="secondary" onClick={() => onDelete(rule.id)}>
                      Hapus
                    </button>
                  </>
                )}
              </div>
            </div>
            <ol className="step-list">
              {rule.steps.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
            <div className="inline-action-form">
              <input
                aria-label={`Catatan tindakan untuk ${rule.name}`}
                placeholder="Catat tindakan yang diambil tim..."
                value={noteByRule[rule.id] ?? ''}
                onChange={e => setNoteByRule({ ...noteByRule, [rule.id]: e.target.value })}
              />
              <button
                className="secondary"
                onClick={() => {
                  onLogAction(rule, noteByRule[rule.id] ?? '');
                  setNoteByRule({ ...noteByRule, [rule.id]: '' });
                }}
              >
                Catat tindakan
              </button>
            </div>
          </article>
        ))}
      </div>

      {canEdit && (
        <form className="record form" onSubmit={submitNew}>
          <h3>Tambah Aturan Playbook Baru</h3>
          <div className="form-grid">
            <label>
              Nama playbook
              <input
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Mis. Eskalasi isu layanan daerah"
              />
            </label>
            <label>
              Topik sasaran
              <select value={topicIndex} onChange={e => setTopicIndex(e.target.value)}>
                <option value="all">Semua topik</option>
                {themes.map((t, i) => (
                  <option key={t} value={String(i)}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Prioritas
              <select
                value={severity}
                onChange={e => setSeverity(e.target.value as PlaybookRule['severity'])}
              >
                <option>Tinggi</option>
                <option>Sedang</option>
                <option>Rendah</option>
              </select>
            </label>
            <label>
              SLA respons (jam)
              <input
                type="number"
                min={1}
                max={72}
                value={slaHours}
                onChange={e => setSlaHours(Number(e.target.value))}
              />
            </label>
            <label>
              Ambang sentimen negatif (%)
              <input
                type="number"
                min={5}
                max={95}
                value={minNeg}
                onChange={e => setMinNeg(Number(e.target.value))}
              />
            </label>
            <label>
              Ambang kenaikan volume (%)
              <input
                type="number"
                min={-50}
                max={200}
                value={minDelta}
                onChange={e => setMinDelta(Number(e.target.value))}
              />
            </label>
          </div>
          <label className="check">
            <input
              type="checkbox"
              checked={requireAnomaly}
              onChange={e => setRequireAnomaly(e.target.checked)}
            />
            Hanya picu jika deteksi anomali krisis (Fitur 11) sedang aktif
          </label>
          <label>
            Daftar langkah respons (satu langkah per baris)
            <textarea value={stepsText} onChange={e => setStepsText(e.target.value)} />
          </label>
          <div className="actions">
            <button type="submit" className="primary">
              Simpan playbook baru
            </button>
          </div>
        </form>
      )}

      {!!logs.length && (
        <div>
          <h3>Catatan Tindakan Playbook</h3>
          <ol className="timeline">
            {logs.map(item => (
              <li key={item.id}>
                <b>{item.ruleName}</b> · {item.actorRole} · {formatWib(item.at)}
                <p>{item.note}</p>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

function ResponseDetail({
  record,
  role,
  tenantId,
  onChange,
}: {
  record: Case;
  role: Role;
  tenantId: string;
  onChange: (row: Case) => void;
}) {
  const [draft, setDraft] = useState(record.draft);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const send = (command: Parameters<typeof commit>[2]) => {
    try {
      setError('');
      onChange(commit(record, role, command, tenantId));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Perubahan gagal disimpan.');
    }
  };
  const canEdit = role === 'Analis' && ['Draf', 'Perlu revisi'].includes(record.status);
  const canReview = role === 'Peninjau' && record.status === 'Menunggu tinjauan';
  return (
    <>
      <div className="status-line" role="status">
        <b>{record.status}</b> · {record.issue.title}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="overview-layout">
        <Panel
          title="Temuan dan bukti"
          meta={`${num(record.issue.count)} mention negatif · ${record.issue.channel}`}
        >
          <p>{record.issue.problem}</p>
          <Mentions items={record.issue.posts} />
        </Panel>
        <Panel title="Draf respons" meta="Publikasi terbatas pada akun resmi setelah persetujuan Peninjau">
          <div className="form">
            <label>
              Narasi tanggapan
              <textarea
                readOnly={!canEdit}
                value={draft.narrative}
                onChange={e => setDraft({ ...draft, narrative: e.target.value })}
              />
            </label>
            <p>
              Dasar tanggapan · Pertanyaan dalam sampel unggahan menunjukkan perlunya memperjelas status program.
            </p>
            <label>
              Topik alternatif
              <textarea
                readOnly={!canEdit}
                value={draft.alternative}
                onChange={e => setDraft({ ...draft, alternative: e.target.value })}
              />
            </label>
            <p>
              Dasar topik · Sampel percakapan menunjukkan kebutuhan warga akan informasi praktis dan sumber pembaruan.
            </p>
            {canEdit && (
              <div className="actions">
                <button className="secondary" onClick={() => send({ type: 'save', draft })}>
                  Simpan draf
                </button>
                <button className="primary" onClick={() => send({ type: 'submit', draft })}>
                  Kirim untuk ditinjau
                </button>
              </div>
            )}
            {canReview && (
              <>
                <label>
                  Alasan keputusan
                  <textarea value={note} onChange={e => setNote(e.target.value)} />
                </label>
                <div className="actions">
                  <button className="primary" onClick={() => send({ type: 'approve', note })}>
                    Setujui
                  </button>
                  <button className="secondary" onClick={() => send({ type: 'revise', note })}>
                    Minta revisi
                  </button>
                  <button className="secondary" onClick={() => send({ type: 'reject', note })}>
                    Tolak
                  </button>
                </div>
              </>
            )}
            {role === 'Analis' && record.status === 'Disetujui' && (
              <button className="primary" onClick={() => send({ type: 'prepare', note: '' })}>
                Tandai siap disimulasikan
              </button>
            )}
            {role === 'Analis' && record.status === 'Siap disimulasikan' && (
              <>
                <label>
                  Hasil simulasi
                  <textarea value={note} onChange={e => setNote(e.target.value)} />
                </label>
                <button className="primary" onClick={() => send({ type: 'finish', note })}>
                  Catat hasil simulasi
                </button>
              </>
            )}
            {record.result && (
              <p>
                <strong>Hasil simulasi</strong> · {record.result}
              </p>
            )}
          </div>
        </Panel>
      </div>
      {!!record.history.length && (
        <Panel title="Riwayat dan versi">
          <ol className="timeline">
            {record.history.map((item, i) => (
              <li key={i}>
                <b>{item.status}</b> · {item.actor} · {formatWib(item.at)} {item.note && <p>{item.note}</p>}
              </li>
            ))}
          </ol>
          <div className="records">
            {record.versions.map((version, i) => (
              <details key={i}>
                <summary>Versi {i + 1}</summary>
                <p>{version.narrative}</p>
                <p>{version.alternative}</p>
              </details>
            ))}
          </div>
        </Panel>
      )}
    </>
  );
}
