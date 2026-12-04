import { useState } from 'react';
import {
  dayAt,
  dateLabel,
  emotionLabels,
  issues,
  languageCodes,
  languageLabels,
  media,
  mentionsByParty,
  num,
  parties,
  period,
  pct,
  platformSpecs,
  sentimentLabels,
  signed,
  summary,
  type Issue,
  type Mention,
} from './data';
import { detectCrisisAnomalies, forecastIssueTrend, narrativeClusters } from './analytics';
import { Badge, Mentions, Panel, type Scope } from './ui';

const groupings = ['Harian', 'Mingguan', 'Bulanan'] as const;
type Grouping = (typeof groupings)[number];
const decimal = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });

export function Overview({
  scope,
  detail,
  onParty,
  onBack,
  onIssue,
  onNavigate,
}: {
  scope: Scope;
  detail: boolean;
  onParty: (id: number) => void;
  onBack: () => void;
  onIssue: (issue: Issue) => void;
  onNavigate: (page: string) => void;
}) {
  return detail ? (
    <PartyDetail
      key={`${scope.party}-${scope.days}`}
      scope={scope}
      onBack={onBack}
      onIssue={onIssue}
      onNavigate={onNavigate}
    />
  ) : (
    <PartyDirectory days={scope.days} onParty={onParty} onNavigate={onNavigate} />
  );
}

function PartyDirectory({
  days,
  onParty,
  onNavigate,
}: {
  days: number;
  onParty: (id: number) => void;
  onNavigate: (page: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'national' | 'local'>('all');
  const filtered = parties
    .filter(row => {
      if (filter === 'national' && row.local) return false;
      if (filter === 'local' && !row.local) return false;
      return row.name.toLowerCase().includes(query.trim().toLowerCase());
    })
    .map(party => ({ party, data: summary(party.id, days) }))
    .sort((a, b) => b.data.exposure - a.data.exposure || a.party.id - b.party.id);

  const totalMentions = filtered.reduce((s, r) => s + r.data.count, 0);
  const totalExposure = filtered.reduce((s, r) => s + r.data.exposure, 0);

  return (
    <>
      <div className="kpis">
        <SummaryMetric label="Entitas terpantau" value={`${parties.length} partai`} note="Peserta Pemilu 2024 · KPU 552/2022" />
        <SummaryMetric label="Total mention" value={num(totalMentions)} note={`${period(days)} · 6 kanal resmi`} />
        <SummaryMetric label="Total estimasi eksposur" value={num(totalExposure)} note="Agregat jangkauan konten" />
        <SummaryMetric label="Cakupan fitur MVP" value="17 fitur" note="Multi-tenant · API resmi tanpa scraping" />
      </div>
      <div className="directory-head">
        <label>
          Cari partai
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Nama partai" />
        </label>
        <div className="series-options" aria-label="Filter jenis partai">
          {(
            [
              ['all', 'Semua (24)'],
              ['national', 'Nasional (18)'],
              ['local', 'Lokal Aceh (6)'],
            ] as const
          ).map(([key, label]) => (
            <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
              {label}
            </button>
          ))}
        </div>
        <div className="directory-links">
          <button className="secondary" onClick={() => onNavigate('Sumber Data & Berita')}>
            Konektor API Resmi →
          </button>
          <button className="secondary" onClick={() => onNavigate('Admin Tenant')}>
            Matriks 17 Fitur →
          </button>
        </div>
      </div>
      <div className="party-grid">
        {filtered.map(({ party, data }) => (
          <article className="party-card panel" key={party.id}>
            <div className="party-card-top">
              <span className="catalog-type">{party.local ? 'Lokal Aceh' : 'Nasional'}</span>
              <span>{period(days)}</span>
            </div>
            <div className="card-identity">
              <span className="summary-icon" aria-hidden="true">
                <TargetIcon />
              </span>
              <h3>{party.name}</h3>
            </div>
            <dl className="card-values">
              <div>
                <dt>Mention</dt>
                <dd>{num(data.count)}</dd>
              </div>
              <div>
                <dt>Estimasi eksposur</dt>
                <dd>{num(data.exposure)}</dd>
              </div>
              <div>
                <dt>Sentimen</dt>
                <dd className="card-sentiment">
                  {data.sentiments.map((count, i) => (
                    <span key={i} title={sentimentLabels[i]}>
                      <i className={`sentiment-dot sentiment-${i}`} />
                      <span className="sr-only">{sentimentLabels[i]} </span>
                      {data.count ? pct(count / data.count) : '—'}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
            <button
              className="primary open-intelligence"
              aria-label={`Buka intelligence ${party.name}`}
              onClick={() => onParty(party.id)}
            >
              Buka intelligence <span aria-hidden="true">→</span>
            </button>
          </article>
        ))}
      </div>
      {!filtered.length && <p>Partai yang sesuai dengan pencarian belum ditemukan.</p>}
    </>
  );
}

function TargetIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function SummaryMetric({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="panel metric summary-metric">
      <div>
        <small>{label}</small>
        <span className="summary-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="m12 3 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" />
          </svg>
        </span>
      </div>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}

function bucketMentions(posts: Mention[], days: number, grouping: Grouping) {
  const buckets = new Map<string, { start: string; end: string; posts: Mention[] }>();
  for (let offset = days - 1; offset >= 0; offset--) {
    const date = dayAt(offset);
    const day = new Date(date + 'T00:00:00Z');
    if (grouping === 'Mingguan') day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
    const key = grouping === 'Bulanan' ? date.slice(0, 7) : day.toISOString().slice(0, 10);
    const bucket = buckets.get(key) ?? { start: date, end: date, posts: [] };
    bucket.end = date;
    buckets.set(key, bucket);
  }
  for (const post of posts) {
    const date = dayAt(post.day);
    for (const bucket of buckets.values()) {
      if (bucket.start <= date && date <= bucket.end) {
        bucket.posts.push(post);
        break;
      }
    }
  }
  return [...buckets.values()];
}

function PartyDetail({
  scope,
  onBack,
  onIssue,
  onNavigate,
}: {
  scope: Scope;
  onBack: () => void;
  onIssue: (issue: Issue) => void;
  onNavigate: (page: string) => void;
}) {
  const [grouping, setGrouping] = useState<Grouping>('Harian');
  const [active, setActive] = useState<number | null>(null);
  const { party, days } = scope;
  const stats = summary(party, days);
  const emotions = emotionLabels
    .map((label, i) => ({ label, count: stats.emotions[i] }))
    .filter(row => row.count > 0)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'id'));
  const posts = (mentionsByParty.get(party) ?? []).filter(m => m.day < days);
  const buckets = bucketMentions(posts, days, grouping);
  const channels = media
    .map(name => ({
      name,
      count: posts.filter(post => post.medium === name).length,
      spec: platformSpecs.find(s => s.medium === name)!,
    }))
    .sort((a, b) => b.count - a.count);
  const max = Math.max(1, ...buckets.map(bucket => bucket.posts.length));
  const shown = active == null ? posts : buckets[active].posts;
  const latest = posts.filter(post => post.day === 0).length;
  const previous = posts.filter(post => post.day === 1).length;
  const growth = previous ? (latest - previous) / previous : null;
  const byDate = [...shown].sort((a, b) => a.day - b.day || b.reach - a.reach);
  const axes = buckets.map((bucket, i) => ({
    x: buckets.length === 1 ? 50 : 3 + (i / (buckets.length - 1)) * 94,
    y: 86 - (bucket.posts.length / max) * 67,
    label:
      bucket.start === bucket.end
        ? dateLabel(bucket.start)
        : `${dateLabel(bucket.start)} – ${dateLabel(bucket.end)}`,
  }));
  const axisLabels = axes.filter(
    (_, i) => i === axes.length - 1 || i % Math.max(1, Math.ceil(axes.length / 6)) === 0,
  );
  const anomaly = detectCrisisAnomalies(party, days);
  const topCluster = narrativeClusters(party, days)[0];
  const fc = forecastIssueTrend(party, 7);
  const nextDayFc = fc.forecast[0];

  return (
    <>
      <div className="toolbar">
        <button className="secondary" onClick={onBack}>
          ← Daftar partai
        </button>
        <button className="secondary" onClick={() => onNavigate('Krisis & Prediksi')}>
          {anomaly.alerts.length} peringatan anomali
        </button>
        <button className="secondary" onClick={() => onNavigate('Agen & Strategi')}>
          Buat draf laporan agen →
        </button>
      </div>
      <div className="kpis">
        <SummaryMetric label="Total mention" value={num(stats.count)} note={period(days)} />
        <SummaryMetric label="Estimasi eksposur" value={num(stats.exposure)} note={`Interaksi ${num(stats.engagement)}`} />
        <SummaryMetric
          label="Perubahan eksposur"
          value={stats.delta == null ? '—' : signed(stats.delta)}
          note={stats.delta == null ? 'Pembanding belum tersedia' : period(days, true)}
        />
        <SummaryMetric
          label="Velocity"
          value={`${decimal.format(stats.count / (days * 24))} mention/jam`}
          note="Rata-rata pada periode terpilih"
        />
      </div>
      <section className="growth-banner" aria-label="Pertumbuhan percakapan">
        <div>
          <small>Pertumbuhan obrolan</small>
          <strong>{growth == null ? 'Pembanding belum tersedia' : signed(growth)}</strong>
        </div>
        <p>
          <b>{num(latest)}</b> mention hari terakhir · <b>{num(previous)}</b> hari sebelumnya · Proyeksi besok{' '}
          <b>
            {num(nextDayFc.volumeLow)}–{num(nextDayFc.volumeHigh)}
          </b>{' '}
          mention · Klaster utama: <b>{topCluster?.title ?? '—'}</b>
        </p>
      </section>
      <div className="quick-intel-strip">
        <button className="intel-chip" onClick={() => onNavigate('Narasi & Sentimen')}>
          <span>Bahasa lokal &amp; slang (F13)</span>
          <strong>
            {languageCodes
              .map(c => `${languageLabels[c].split(' ').pop()}: ${stats.count ? pct(stats.languages[c] / stats.count) : '0%'}`)
              .join(' · ')}
          </strong>
        </button>
        <button className="intel-chip" onClick={() => onNavigate('Krisis & Prediksi')}>
          <span>Peringatan dini (F11)</span>
          <strong>
            {anomaly.alerts.length ? `${anomaly.alerts.length} hari melampaui ambang` : 'Pola harian normal'}
          </strong>
        </button>
        <button className="intel-chip" onClick={() => onNavigate('Tokoh & Elektabilitas')}>
          <span>Indikator digital (F10)</span>
          <strong>Bandingkan pesaing &amp; titik perubahan →</strong>
        </button>
      </div>
      <div className="summary-chart-grid">
        <Panel
          title="Dinamika Percakapan"
          meta={period(days)}
          className="summary-panel"
          actions={
            <div className="series-options" aria-label="Agregasi percakapan">
              {groupings.map(item => (
                <button
                  key={item}
                  aria-pressed={item === grouping}
                  onClick={() => {
                    setGrouping(item);
                    setActive(null);
                  }}
                >
                  {item}
                </button>
              ))}
            </div>
          }
        >
          <div className="line-chart" role="group" aria-label="Tren mention">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {[16, 34, 52, 70, 88].map(y => (
                <line key={y} x1="0" x2="100" y1={y} y2={y} />
              ))}
              <polyline points={axes.map(({ x, y }) => `${x},${y}`).join(' ')} />
            </svg>
            {axes.map((point, i) => (
              <button
                className="trend-point"
                key={buckets[i].start}
                style={{ left: `${point.x}%`, top: `${point.y}%` }}
                aria-pressed={i === active}
                title={`${point.label} · ${num(buckets[i].posts.length)} mention`}
                aria-label={`${point.label}, ${num(buckets[i].posts.length)} mention`}
                onClick={() => setActive(i)}
              />
            ))}
          </div>
          <div className="chart-dates" aria-hidden="true">
            {axisLabels.map(point => (
              <span key={point.label}>{point.label}</span>
            ))}
          </div>
          {active != null && (
            <a className="chart-selection" href="#summary-mentions">
              {axes[active].label} · {num(shown.length)} mention · Lihat sampel ↓
            </a>
          )}
        </Panel>

        <Panel
          title="Distribusi 6 Kanal Resmi"
          meta={`${num(stats.count)} mention · X, YouTube, Threads, IG, FB & RSS`}
          className="summary-panel"
        >
          <div className="platform-series">
            {channels.map(({ name, count, spec }) => (
              <div className="channel" key={name}>
                <span>
                  {name}{' '}
                  <Badge tone={spec.costModel === 'Berbayar' ? 'warn' : 'neutral'}>
                    {spec.keywordSearch ? 'Kata kunci' : name === 'Instagram' ? 'Tagar/Bisnis' : 'Halaman klien'}
                  </Badge>
                </span>
                <b>{num(count)}</b>
                <progress aria-label={name} value={count} max={Math.max(1, channels[0].count)} />
              </div>
            ))}
          </div>
        </Panel>
      </div>
      <div className="summary-secondary-grid">
        <Panel
          title="Mention Terkait"
          meta={active != null ? axes[active].label : 'Sampel mention terbaru lintas bahasa'}
          className="summary-panel"
        >
          <div
            className="summary-inner summary-scroll"
            id="summary-mentions"
            tabIndex={0}
            role="region"
            aria-label="Daftar mention terkait"
          >
            {active != null && (
              <button className="secondary" onClick={() => setActive(null)}>
                Tampilkan mention terbaru
              </button>
            )}
            <Mentions items={byDate.slice(0, 6)} />
          </div>
        </Panel>
        <Panel
          title="Sentimen & Emosi"
          meta={`${num(stats.count)} sentimen (ID/Jawa/Sunda/slang)`}
          className="summary-panel"
        >
          <div className="summary-scroll" tabIndex={0} role="region" aria-label="Distribusi sentimen dan emosi">
            <div className="sentiment-tiles">
              {[0, 2, 1].map(i => {
                const count = stats.sentiments[i];
                return (
                  <div className={`sentiment-tile sentiment-${i}`} key={i}>
                    <small>{sentimentLabels[i]}</small>
                    <strong>{stats.count ? pct(count / stats.count) : '—'}</strong>
                    <small>{num(count)} mention</small>
                  </div>
                );
              })}
            </div>
            <ul className="emotion-list">
              {emotions.map(row => (
                <li key={row.label}>
                  <span>{row.label}</span>
                  <strong>{num(row.count)}</strong>
                </li>
              ))}
            </ul>
            {!emotions.length && <p className="summary-inner">Belum ada data emosi.</p>}
          </div>
        </Panel>
        <Panel
          title="Countermeasure Playbook"
          meta="Isu negatif pada periode terpilih"
          className="summary-panel"
        >
          <div
            className="playbook-issues summary-scroll"
            tabIndex={0}
            role="region"
            aria-label="Daftar tindakan playbook"
          >
            {issues(party, days).map(issue => (
              <article className="record row" key={issue.id}>
                <div>
                  <h3>{issue.title}</h3>
                  <p>
                    {num(issue.count)} mention negatif · {issue.channel}
                  </p>
                </div>
                <button className="primary" onClick={() => onIssue(issue)}>
                  Ajukan tanggapan
                </button>
              </article>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}
