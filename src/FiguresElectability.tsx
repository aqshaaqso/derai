import { useMemo, useState } from 'react';
import { colors, dateLabel, num, parties, partyById, pct } from './data';
import {
  competitorElectability,
  defaultFiguresForParty,
  figurePopularity,
  type TrackedFigure,
} from './analytics';
import { appendAudit, rbacCapabilities, readTenantState, writeTenantState } from './tenant';
import { Badge, Callout, Panel, type Scope } from './ui';

export function FiguresElectability({
  scope,
  onAudit,
}: {
  scope: Scope;
  onAudit: () => void;
}) {
  const [tab, setTab] = useState<'figures' | 'electability'>('figures');
  const caps = rbacCapabilities(scope.role);

  const [figures, setFigures] = useState<TrackedFigure[]>(() =>
    readTenantState(scope.tenantId, `figures-${scope.party}`, defaultFiguresForParty(scope.party)),
  );
  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('Tokoh Potensial');
  const [aliasesText, setAliasesText] = useState('');
  const [exclusionsText, setExclusionsText] = useState('');

  // Feature 10 competitor selection (up to 4)
  const defaultCompetitors = [scope.party, 2, 3, 4].filter((v, i, a) => a.indexOf(v) === i).slice(0, 4);
  const [competitors, setCompetitors] = useState<number[]>(defaultCompetitors);

  const ranked = useMemo(() => figurePopularity(figures, scope.days), [figures, scope.days]);
  const elec = useMemo(
    () => competitorElectability(competitors.length ? competitors : [scope.party], scope.days),
    [competitors, scope.days, scope.party],
  );

  const persistFigures = (next: TrackedFigure[], detail: string) => {
    setFigures(next);
    writeTenantState(scope.tenantId, `figures-${scope.party}`, next);
    appendAudit(scope.tenantId, scope.role, 'Kelola daftar tokoh', partyById(scope.party).name, detail);
    onAudit();
  };

  const handleAddFigure = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    const item: TrackedFigure = {
      id: `fig-${scope.party}-${Date.now()}`,
      name: name.trim(),
      roleTitle: roleTitle.trim() || 'Tokoh Potensial',
      partyId: scope.party,
      keywords: [name.trim()],
      aliases: aliasesText.split(',').map(s => s.trim()).filter(Boolean),
      exclusions: exclusionsText.split(',').map(s => s.trim()).filter(Boolean),
    };
    persistFigures([...figures, item], `Menambah tokoh "${item.name}" dengan ${item.exclusions.length} kata pengecualian.`);
    setName('');
    setAliasesText('');
    setExclusionsText('');
  };

  const toggleCompetitor = (id: number) => {
    setCompetitors(prev => {
      if (prev.includes(id)) return prev.length > 1 ? prev.filter(x => x !== id) : prev;
      if (prev.length >= 4) return [...prev.slice(0, 3), id];
      return [...prev, id];
    });
  };

  const firstSeries = elec.series[0];
  const nPts = firstSeries?.points.length ?? 1;

  return (
    <>
      <nav className="tabs" aria-label="Tab tokoh dan elektabilitas">
        <button aria-pressed={tab === 'figures'} onClick={() => setTab('figures')}>
          Popularitas Tokoh Potensial (Fitur 8)
        </button>
        <button aria-pressed={tab === 'electability'} onClick={() => setTab('electability')}>
          Elektabilitas Digital Pesaing (Fitur 10)
        </button>
      </nav>

      {tab === 'figures' ? (
        <>
          <Callout title="Fitur 8 · Indeks Gabungan & Disambiguasi Nama" tone="info">
            Indeks popularitas (0–100) menggabungkan <strong>volume penyebutan (30%)</strong>,{' '}
            <strong>share of voice (20%)</strong>, <strong>engagement (25%)</strong>, dan{' '}
            <strong>sentimen bersih (25%)</strong>. Untuk mencegah salah hitung akibat nama mirip, isi{' '}
            <strong>alias</strong> dan <strong>kata pengecualian</strong> pada setiap tokoh.
          </Callout>

          <Panel
            title={`Peringkat Popularitas Tokoh · ${partyById(scope.party).name}`}
            meta="Data berasal dari modul pengumpulan (F1) dan sentimen bahasa lokal (F13)"
          >
            <div className="scroll-table">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Tokoh</th>
                    <th>Volume</th>
                    <th>Share of Voice</th>
                    <th>Engagement</th>
                    <th>Sentimen (+ / −)</th>
                    <th>Salah hitung disaring</th>
                    <th>Tren 7h</th>
                    <th>Indeks</th>
                  </tr>
                </thead>
                <tbody>
                  {ranked.map((row, idx) => (
                    <tr key={row.fig.id}>
                      <td>{idx + 1}</td>
                      <td>
                        <strong>{row.fig.name}</strong>
                        <br />
                        <small>{row.fig.roleTitle}</small>
                        <div className="tiny-meta">
                          {row.fig.aliases.length > 0 && <span>Alias: {row.fig.aliases.join(', ')}</span>}
                          {row.fig.exclusions.length > 0 && (
                            <span> · Eksklusi: −{row.fig.exclusions.join(', −')}</span>
                          )}
                        </div>
                      </td>
                      <td>{num(row.volume)}</td>
                      <td>{pct(row.shareOfVoice)}</td>
                      <td>{num(row.engagement)}</td>
                      <td>
                        <span className="up">{pct(row.posRate)}</span> /{' '}
                        <span className="down">{pct(row.negRate)}</span>
                      </td>
                      <td>{num(row.filteredAmbiguous)} unggahan</td>
                      <td>
                        <div className="spark-bars" aria-label={`Tren ${row.fig.name}`}>
                          {row.trend.map((v, i) => (
                            <i key={i} style={{ height: `${Math.max(18, v)}%` }} />
                          ))}
                        </div>
                      </td>
                      <td>
                        <strong>{row.compositeIndex}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {caps.canEditTopics && (
              <form className="record form mt" onSubmit={handleAddFigure}>
                <h3>Tambah Tokoh untuk Dipantau</h3>
                <div className="form-grid">
                  <label>
                    Nama tokoh
                    <input
                      required
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="Mis. Bagas Adinata"
                    />
                  </label>
                  <label>
                    Jabatan / keterangan
                    <input
                      value={roleTitle}
                      onChange={e => setRoleTitle(e.target.value)}
                      placeholder="Bakal calon / juru bicara"
                    />
                  </label>
                  <label>
                    Alias / panggilan (pisahkan koma)
                    <input
                      value={aliasesText}
                      onChange={e => setAliasesText(e.target.value)}
                      placeholder="Mas Bagas, B. Adinata"
                    />
                  </label>
                  <label>
                    Kata pengecualian (pisahkan koma)
                    <input
                      value={exclusionsText}
                      onChange={e => setExclusionsText(e.target.value)}
                      placeholder="sinetron, penyanyi, iklan"
                    />
                  </label>
                </div>
                <div className="actions">
                  <button className="primary" type="submit">
                    Tambah tokoh
                  </button>
                </div>
              </form>
            )}
          </Panel>
        </>
      ) : (
        <>
          <Callout title="Label Wajib · Indikator Digital (Bukan Hasil Survei Elektabilitas)" tone="warn">
            Grafik di bawah menampilkan <strong>indikator digital</strong> yang dihitung dari volume, sentimen, dan
            engagement percakapan publik. Hasil deteksi titik perubahan menunjukkan <strong>korelasi</strong> dengan
            klaster narasi &amp; berita pada periode yang sama — <strong>berbeda dari hasil survei elektabilitas</strong>.
          </Callout>

          <Panel
            title="Pilih Partai Pembanding (maks. 4)"
            meta="Klik untuk menambah atau melepas seri perbandingan"
          >
            <div className="chip-picker">
              {parties.slice(0, 12).concat(parties.filter(p => p.id === 14 || p.id === scope.party)).filter((p, i, a) => a.findIndex(x => x.id === p.id) === i).map(p => {
                const active = competitors.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`chip-btn ${active ? 'active' : ''}`}
                    aria-pressed={active}
                    onClick={() => toggleCompetitor(p.id)}
                  >
                    <i className="party-dot" style={{ background: colors[p.id - 1] }} />
                    {p.name}
                  </button>
                );
              })}
            </div>
          </Panel>

          <Panel
            title="Tren Indikator Digital Lintas Pesaing"
            meta={`Indikator digital (skala 0–100) · ${scope.days} hari terakhir`}
            actions={<Badge tone="warn">Indikator Digital · Bukan Survei</Badge>}
          >
            <div className="line-chart" role="img" aria-label="Perbandingan indikator digital pesaing">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                {[16, 34, 52, 70, 88].map(y => (
                  <line key={y} x1="0" x2="100" y1={y} y2={y} />
                ))}
                {elec.series.map(s => (
                  <polyline
                    key={s.partyId}
                    points={s.points
                      .map((pt, i) => `${nPts === 1 ? 50 : 3 + (i / (nPts - 1)) * 94},${88 - (pt.index / 100) * 74}`)
                      .join(' ')}
                    style={{ stroke: colors[s.partyId - 1], strokeWidth: 2.3 }}
                  />
                ))}
              </svg>
            </div>
            <div className="map-legend mt-sm">
              {elec.series.map(s => (
                <span key={s.partyId}>
                  <i className="party-dot" style={{ background: colors[s.partyId - 1] }} />
                  {s.partyName} ({s.latest})
                </span>
              ))}
            </div>
          </Panel>

          <div className="overview-layout">
            <Panel
              title="Deteksi Titik Perubahan & Atribusi Narasi"
              meta="Pergeseran statistik dibandingkan rata-rata 3 hari sebelumnya (korelasi)"
            >
              <div className="records">
                {elec.changePoints.map((cp, idx) => (
                  <article className="record" key={`${cp.partyId}-${idx}`}>
                    <div className="inline-badges">
                      <Badge tone={cp.direction === 'Naik' ? 'ok' : 'danger'}>
                        {cp.direction} {cp.shift >= 0 ? `+${cp.shift}` : cp.shift} poin
                      </Badge>
                      <Badge tone="info">{dateLabel(cp.date)}</Badge>
                    </div>
                    <h3>{cp.partyName}</h3>
                    <p>
                      <strong>Klaster narasi bersamaan:</strong> {cp.clusterCause}
                    </p>
                    <small>{cp.newsRef} · Catatan: korelasi temporal, bukan bukti sebab-akibat langsung.</small>
                  </article>
                ))}
                {!elec.changePoints.length && (
                  <p>Tidak ditemukan titik perubahan signifikan (&ge; 4,5 poin) pada periode terpilih.</p>
                )}
              </div>
            </Panel>

            <Panel
              title="Sandingan Indikator Digital vs Survei Publik"
              meta="Membantu pengguna tidak menyamakan indeks digital dengan elektabilitas survei"
            >
              <div className="scroll-table">
                <table className="compact-table">
                  <thead>
                    <tr>
                      <th>Partai</th>
                      <th>Indikator Digital</th>
                      <th>Perubahan</th>
                      <th>Ref. Survei Publik*</th>
                    </tr>
                  </thead>
                  <tbody>
                    {elec.series.map(s => (
                      <tr key={s.partyId}>
                        <td>
                          <i className="party-dot" style={{ background: colors[s.partyId - 1] }} />{' '}
                          {s.partyName}
                        </td>
                        <td>
                          <strong>{s.latest}</strong>/100
                        </td>
                        <td className={s.change >= 0 ? 'up' : 'down'}>
                          {s.change >= 0 ? `+${s.change}` : s.change}
                        </td>
                        <td>{s.surveyRef}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="tiny-meta mt-sm">
                *Angka survei publik bersifat placeholder simulasi; dalam produksi diisi dari rilis lembaga survei
                terverifikasi yang dipublikasikan.
              </p>
            </Panel>
          </div>
        </>
      )}
    </>
  );
}
