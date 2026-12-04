import { useMemo, useState } from 'react';
import {
  dateLabel,
  media,
  num,
  partyById,
  pct,
  platformSpecs,
  sentimentLabels,
  type Medium,
} from './data';
import {
  countUniqueInstagramHashtags,
  defaultRssSources,
  defaultTopics,
  onlineNewsFeed,
  type MonitoredTopic,
  type RssSource,
} from './analytics';
import {
  appendAudit,
  rbacCapabilities,
  readTenantState,
  tenantById,
  writeTenantState,
} from './tenant';
import { Badge, Callout, Panel, type Scope } from './ui';

export function IngestionNews({
  scope,
  onAudit,
}: {
  scope: Scope;
  onAudit: () => void;
}) {
  const [tab, setTab] = useState<'connectors' | 'news'>('connectors');
  const tenant = tenantById(scope.tenantId);
  const caps = rbacCapabilities(scope.role);

  const [topics, setTopics] = useState<MonitoredTopic[]>(() =>
    readTenantState(scope.tenantId, 'topics', defaultTopics),
  );
  const [sources, setSources] = useState<RssSource[]>(() =>
    readTenantState(scope.tenantId, 'rssSources', defaultRssSources),
  );

  // Add topic form state
  const [topicName, setTopicName] = useState('');
  const [keywordsText, setKeywordsText] = useState('');
  const [hashtagsText, setHashtagsText] = useState('');
  const [schedule, setSchedule] = useState(30);
  const [shared, setShared] = useState(tenant.sharedTopicsEnabled);
  const [selectedPlatforms, setSelectedPlatforms] = useState<Medium[]>([
    'X',
    'YouTube',
    'Threads',
    'Instagram',
    'Berita daring',
  ]);
  const [topicError, setTopicError] = useState('');

  // Add RSS source form state
  const [rssName, setRssName] = useState('');
  const [rssUrl, setRssUrl] = useState('');
  const [rssType, setRssType] = useState<RssSource['type']>('RSS Portal');
  const [rssPaywall, setRssPaywall] = useState(false);

  const maxIgHashtags = tenant.quotas.igBusinessAccounts * 30;
  const usedIgHashtags = countUniqueInstagramHashtags(topics);
  const totalSpam = topics.reduce((s, t) => s + t.spamFiltered, 0);
  const totalDedup = topics.reduce((s, t) => s + t.duplicatesRemoved, 0);

  const news = useMemo(
    () => onlineNewsFeed(scope.party, scope.days, sources),
    [scope.party, scope.days, sources],
  );

  const persistTopics = (next: MonitoredTopic[], detail: string) => {
    setTopics(next);
    writeTenantState(scope.tenantId, 'topics', next);
    appendAudit(scope.tenantId, scope.role, 'Kelola topik pemantauan', tenant.code, detail);
    onAudit();
  };

  const persistSources = (next: RssSource[], detail: string) => {
    setSources(next);
    writeTenantState(scope.tenantId, 'rssSources', next);
    appendAudit(scope.tenantId, scope.role, 'Kelola sumber RSS berita', tenant.code, detail);
    onAudit();
  };

  const handleAddTopic = (event: React.FormEvent) => {
    event.preventDefault();
    setTopicError('');
    if (!topicName.trim()) return;
    if (topics.length >= tenant.quotas.maxTopics) {
      setTopicError(`Kuota maksimal ${tenant.quotas.maxTopics} topik untuk ${tenant.name} sudah penuh.`);
      return;
    }
    const keywords = keywordsText.split(',').map(s => s.trim()).filter(Boolean);
    const hashtags = hashtagsText
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
      .map(h => (h.startsWith('#') ? h : `#${h}`));
    const candidate: MonitoredTopic = {
      id: `top-${Date.now()}`,
      name: topicName.trim(),
      keywords: keywords.length ? keywords : [topicName.trim().toLowerCase()],
      hashtags,
      platforms: selectedPlatforms.length ? selectedPlatforms : ['X', 'Berita daring'],
      scheduleMinutes: schedule,
      sharedAcrossTenants: shared,
      active: true,
      baselineDays: 0,
      spamFiltered: 0,
      duplicatesRemoved: 0,
    };
    const projectedIg = countUniqueInstagramHashtags([candidate, ...topics]);
    if (projectedIg > maxIgHashtags) {
      setTopicError(
        `Melebihi batas Instagram Graph API: ${projectedIg} / ${maxIgHashtags} hashtag unik per 7 hari (${tenant.quotas.igBusinessAccounts} akun bisnis).`,
      );
      return;
    }
    persistTopics([candidate, ...topics], `Menambah topik "${candidate.name}".`);
    setTopicName('');
    setKeywordsText('');
    setHashtagsText('');
  };

  const handleAddRss = (event: React.FormEvent) => {
    event.preventDefault();
    if (!rssName.trim() || !rssUrl.trim()) return;
    const item: RssSource = {
      id: `rss-${Date.now()}`,
      name: rssName.trim(),
      feedUrl: rssUrl.trim(),
      type: rssType,
      paywalled: rssPaywall,
      active: true,
      articles7d: 0,
      dedupRemoved: 0,
    };
    persistSources([item, ...sources], `Menambah feed "${item.name}".`);
    setRssName('');
    setRssUrl('');
    setRssPaywall(false);
  };

  return (
    <>
      <nav className="tabs" aria-label="Tab pengumpulan data dan berita">
        <button aria-pressed={tab === 'connectors'} onClick={() => setTab('connectors')}>
          Konektor API &amp; Topik (Fitur 1)
        </button>
        <button aria-pressed={tab === 'news'} onClick={() => setTab('news')}>
          Media Daring &amp; RSS (Fitur 15)
        </button>
      </nav>

      {tab === 'connectors' ? (
        <>
          <Callout title="Kebijakan API Resmi · Tanpa Scraping (Fitur 1)" tone="ok">
            DERAI <strong>tidak menggunakan scraping</strong> karena melanggar ketentuan platform dan berisiko pemblokiran.
            Setiap klien menghubungkan akun Instagram Business &amp; Halaman Facebook miliknya (kuota{' '}
            <strong>30 hashtag unik / akun bisnis / 7 hari</strong>). Cakupan IG/FB publik yang lebih luas tersedia sebagai{' '}
            <strong>add-on data berlisensi</strong> ({tenant.licensedAddonEnabled ? 'Aktif pada tenant ini' : 'Belum diaktifkan'}).
          </Callout>

          <div className="kpis">
            <div className="panel metric">
              <small>Kuota topik tenant</small>
              <strong>
                {topics.length} / {tenant.quotas.maxTopics}
              </strong>
              <small>{topics.filter(t => t.active).length} topik aktif terjadwal</small>
            </div>
            <div className="panel metric">
              <small>Hashtag unik IG (7 hari)</small>
              <strong>
                {usedIgHashtags} / {maxIgHashtags}
              </strong>
              <small>{tenant.quotas.igBusinessAccounts} akun Instagram Business × 30</small>
            </div>
            <div className="panel metric">
              <small>Kuota X API bulanan</small>
              <strong>
                {num(tenant.quotas.xPostReadsUsed)} / {num(tenant.quotas.xPostReadsMonthly)}
              </strong>
              <small>Pay-per-use · batas platform 3 jt/bln</small>
            </div>
            <div className="panel metric">
              <small>Spam &amp; duplikat tersaring</small>
              <strong>{num(totalSpam + totalDedup)}</strong>
              <small>
                {num(totalSpam)} spam · {num(totalDedup)} duplikat
              </small>
            </div>
          </div>

          <Panel
            title="Cakupan & Batasan 6 Konektor Resmi"
            meta="Pengajuan App Review Meta & audit kuota YouTube dijadwalkan sejak minggu pertama"
          >
            <div className="scroll-table">
              <table>
                <thead>
                  <tr>
                    <th>Platform</th>
                    <th>Akses Resmi</th>
                    <th>Cakupan Data</th>
                    <th>Batasan Utama</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {platformSpecs.map(spec => (
                    <tr key={spec.medium}>
                      <td>
                        <strong>{spec.medium}</strong>
                        <br />
                        <small>{spec.costModel}</small>
                      </td>
                      <td>{spec.accessType}</td>
                      <td>{spec.scope}</td>
                      <td>
                        {spec.limit}
                        <br />
                        <small>{spec.complianceNote}</small>
                      </td>
                      <td>
                        <Badge tone={spec.reviewStatus.startsWith('Aktif') ? 'ok' : 'warn'}>
                          {spec.reviewStatus}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel
            title={`Topik & Penjadwalan Penarikan · ${tenant.name}`}
            meta="Berbagi data antarklien aktif untuk topik publik yang sama agar menekan biaya X API"
          >
            <div className="records">
              {topics.map(t => (
                <article className="record row" key={t.id}>
                  <div>
                    <div className="inline-badges">
                      <Badge tone={t.active ? 'ok' : 'neutral'}>{t.active ? 'Aktif' : 'Dijeda'}</Badge>
                      <Badge tone="info">Tiap {t.scheduleMinutes} mnt</Badge>
                      {t.sharedAcrossTenants && <Badge tone="ok">Shared pool antarklien</Badge>}
                      <Badge tone={t.baselineDays >= 28 ? 'ok' : 'warn'}>
                        Data dasar {t.baselineDays} hari {t.baselineDays < 14 ? '(ambang manual)' : ''}
                      </Badge>
                    </div>
                    <h3>{t.name}</h3>
                    <p>
                      <strong>Kata kunci:</strong> {t.keywords.join(', ')}
                      {t.hashtags.length ? ` · Hashtag IG: ${t.hashtags.join(', ')}` : ''}
                    </p>
                    <small>
                      Kanal: {t.platforms.join(', ')} · Tersaring: {num(t.spamFiltered)} spam,{' '}
                      {num(t.duplicatesRemoved)} duplikat
                    </small>
                  </div>
                  {caps.canEditTopics && (
                    <div className="actions">
                      <button
                        className="secondary"
                        onClick={() =>
                          persistTopics(
                            topics.map(row => (row.id === t.id ? { ...row, active: !row.active } : row)),
                            `${t.active ? 'Menjeda' : 'Mengaktifkan'} topik "${t.name}".`,
                          )
                        }
                      >
                        {t.active ? 'Jeda' : 'Aktifkan'}
                      </button>
                      <button
                        className="secondary"
                        onClick={() =>
                          persistTopics(
                            topics.filter(row => row.id !== t.id),
                            `Menghapus topik "${t.name}".`,
                          )
                        }
                      >
                        Hapus
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>

            {caps.canEditTopics && (
              <form className="record form mt" onSubmit={handleAddTopic}>
                <h3>Tambah Topik Pemantauan</h3>
                {topicError && (
                  <p className="error" role="alert">
                    {topicError}
                  </p>
                )}
                <div className="form-grid">
                  <label>
                    Nama topik
                    <input
                      required
                      value={topicName}
                      onChange={e => setTopicName(e.target.value)}
                      placeholder="Mis. Subsidi pangan & harga beras"
                    />
                  </label>
                  <label>
                    Kata kunci (pisahkan koma)
                    <input
                      value={keywordsText}
                      onChange={e => setKeywordsText(e.target.value)}
                      placeholder="harga beras, pangan daerah, operasi pasar"
                    />
                  </label>
                  <label>
                    Hashtag Instagram (pisahkan koma)
                    <input
                      value={hashtagsText}
                      onChange={e => setHashtagsText(e.target.value)}
                      placeholder="#HargaPangan, #OperasiPasar"
                    />
                  </label>
                  <label>
                    Jadwal penarikan
                    <select value={schedule} onChange={e => setSchedule(Number(e.target.value))}>
                      <option value={15}>Setiap 15 menit</option>
                      <option value={30}>Setiap 30 menit</option>
                      <option value={60}>Setiap 60 menit</option>
                    </select>
                  </label>
                </div>
                <div className="checkbox-row">
                  {media.map(m => (
                    <label className="check" key={m}>
                      <input
                        type="checkbox"
                        checked={selectedPlatforms.includes(m)}
                        onChange={e =>
                          setSelectedPlatforms(prev =>
                            e.target.checked ? [...prev, m] : prev.filter(item => item !== m),
                          )
                        }
                      />
                      {m}
                    </label>
                  ))}
                </div>
                <label className="check">
                  <input type="checkbox" checked={shared} onChange={e => setShared(e.target.checked)} />
                  Izinkan berbagi hasil pengambilan data publik antarklien untuk topik identik (hemat biaya X API)
                </label>
                <div className="actions">
                  <button className="primary" type="submit">
                    Simpan topik
                  </button>
                </div>
              </form>
            )}
          </Panel>

          <Panel
            title="Akun Bisnis & Resmi Terhubung"
            meta="Digunakan untuk kuota hashtag Instagram, Halaman Facebook, dan strategi konten (Fitur 6)"
          >
            <div className="scroll-table">
              <table>
                <thead>
                  <tr>
                    <th>Platform</th>
                    <th>Handle / Nama</th>
                    <th>Jenis Akun</th>
                    <th>Riwayat Data</th>
                    <th>Status Koneksi</th>
                  </tr>
                </thead>
                <tbody>
                  {tenant.connectedAccounts.map((acc, i) => (
                    <tr key={`${acc.platform}-${i}`}>
                      <td>{acc.platform}</td>
                      <td>
                        <strong>{acc.handle}</strong> {acc.verified && <Badge tone="ok">Terverifikasi</Badge>}
                      </td>
                      <td>{acc.accountType}</td>
                      <td>{acc.historyMonths} bulan</td>
                      <td>
                        <Badge tone={acc.status === 'Terhubung' ? 'ok' : 'warn'}>{acc.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      ) : (
        <>
          <Callout title="Fitur 15 · Kepatuhan Hak Cipta & Artikel Berbayar" tone="info">
            DERAI mengambil berita melalui <strong>RSS portal berita resmi</strong> dan <strong>Google News</strong>.
            Artikel berbayar (<em>paywall</em>) tidak dibaca penuh. Untuk menghormati hak cipta, sistem hanya menyimpan{' '}
            <strong>judul, ringkasan, tanggal, sentimen, klaster, dan tautan sumber</strong> — bukan salinan utuh artikel.
          </Callout>

          <div className="kpis">
            <div className="panel metric">
              <small>Artikel media daring</small>
              <strong>{num(news.newsCount)}</strong>
              <small>{partyById(scope.party).name}</small>
            </div>
            <div className="panel metric">
              <small>Percakapan media sosial</small>
              <strong>{num(news.socialCount)}</strong>
              <small>Pembanding periode sama</small>
            </div>
            <div className="panel metric">
              <small>Rasio medsos : berita</small>
              <strong>
                {news.newsCount ? `${(news.socialCount / news.newsCount).toFixed(1)} : 1` : '—'}
              </strong>
              <small>Intensitas resonansi publik</small>
            </div>
            <div className="panel metric">
              <small>Feed RSS aktif</small>
              <strong>
                {sources.filter(s => s.active).length} / {sources.length}
              </strong>
              <small>{num(sources.reduce((s, r) => s + r.dedupRemoved, 0))} duplikat dihapus</small>
            </div>
          </div>

          <Panel
            title="Perbandingan Media Daring vs Media Sosial per Topik"
            meta="Menyandingkan pemberitaan redaksi dan percakapan media sosial pada topik yang sama"
          >
            <div className="scroll-table">
              <table>
                <thead>
                  <tr>
                    <th>Topik</th>
                    <th>Volume Berita (RSS)</th>
                    <th>Negatif Berita</th>
                    <th>Volume Medsos</th>
                    <th>Negatif Medsos</th>
                    <th>Selisih Nada</th>
                  </tr>
                </thead>
                <tbody>
                  {news.comparison.map(row => {
                    const gap = row.socialNegShare - row.newsNegShare;
                    return (
                      <tr key={row.topic}>
                        <td>
                          <strong>{row.title}</strong>
                        </td>
                        <td>{num(row.newsCount)} artikel</td>
                        <td>{pct(row.newsNegShare)}</td>
                        <td>{num(row.socialCount)} unggahan</td>
                        <td>{pct(row.socialNegShare)}</td>
                        <td className={gap > 0.05 ? 'down' : 'up'}>
                          {gap >= 0 ? `Medsos lebih kritis (+${pct(gap)})` : `Berita lebih kritis (${pct(gap)})`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>

          <div className="overview-layout">
            <Panel
              title="Ringkasan Berita Terbaru (Tautan Sumber)"
              meta="Terintegrasi dengan modul sentimen (F13) & klaster narasi (F12)"
            >
              <div className="records">
                {news.items.map(item => (
                  <article className="record" key={item.id}>
                    <div className="inline-badges">
                      <Badge tone="info">{item.sourceName}</Badge>
                      <Badge
                        tone={
                          item.sentiment === 0 ? 'ok' : item.sentiment === 2 ? 'danger' : 'neutral'
                        }
                      >
                        {sentimentLabels[item.sentiment]}
                      </Badge>
                      {item.paywalled && <Badge tone="warn">Paywall · metadata saja</Badge>}
                    </div>
                    <h3>{item.headline}</h3>
                    <p>{item.summaryOnly}</p>
                    <small>
                      {dateLabel(item.date)} · Klaster: {item.clusterTitle} ·{' '}
                      <a href={item.sourceUrl} target="_blank" rel="noreferrer">
                        Buka sumber asli ↗
                      </a>
                    </small>
                  </article>
                ))}
                {!news.items.length && <p>Aktifkan minimal satu sumber RSS untuk melihat berita.</p>}
              </div>
            </Panel>

            <Panel title="Direktori Sumber RSS & Google News" meta="Kelola feed portal nasional">
              <div className="records">
                {sources.map(src => (
                  <article className="record row" key={src.id}>
                    <div>
                      <strong>{src.name}</strong>{' '}
                      <Badge tone={src.type === 'Google News' ? 'info' : 'neutral'}>{src.type}</Badge>
                      {src.paywalled && <Badge tone="warn">Paywall</Badge>}
                      <p className="mono-small">{src.feedUrl}</p>
                      <small>
                        {num(src.articles7d)} artikel/7h · {num(src.dedupRemoved)} duplikat dihapus
                      </small>
                    </div>
                    {caps.canEditTopics && (
                      <button
                        className="secondary"
                        onClick={() =>
                          persistSources(
                            sources.map(r => (r.id === src.id ? { ...r, active: !r.active } : r)),
                            `${src.active ? 'Menjeda' : 'Mengaktifkan'} RSS "${src.name}".`,
                          )
                        }
                      >
                        {src.active ? 'Jeda' : 'Aktifkan'}
                      </button>
                    )}
                  </article>
                ))}
              </div>
              {caps.canEditTopics && (
                <form className="record form mt" onSubmit={handleAddRss}>
                  <h3>Tambah Feed RSS</h3>
                  <label>
                    Nama portal
                    <input
                      required
                      value={rssName}
                      onChange={e => setRssName(e.target.value)}
                      placeholder="Mis. Pikiran Rakyat Jabar"
                    />
                  </label>
                  <label>
                    URL RSS / Google News
                    <input
                      required
                      type="url"
                      value={rssUrl}
                      onChange={e => setRssUrl(e.target.value)}
                      placeholder="https://contoh-portal.id/rss"
                    />
                  </label>
                  <label>
                    Jenis feed
                    <select
                      value={rssType}
                      onChange={e => setRssType(e.target.value as RssSource['type'])}
                    >
                      <option>RSS Portal</option>
                      <option>Google News</option>
                    </select>
                  </label>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={rssPaywall}
                      onChange={e => setRssPaywall(e.target.checked)}
                    />
                    Portal berbayar (ambil metadata RSS saja)
                  </label>
                  <button className="primary" type="submit">
                    Tambah sumber
                  </button>
                </form>
              )}
            </Panel>
          </div>
        </>
      )}
    </>
  );
}
