import { useMemo, useState } from 'react';
import { media, members, num, partyById, pct, provinces, random, themes } from './data';
import { mapInfluencers } from './analytics';
import { Badge, Callout, Panel, type Scope } from './ui';

export type GraphNode = {
  id: string;
  name: string;
  x: number;
  y: number;
  community: string;
  communityColor: string;
  centrality: number;
};
export type Edge = {
  id: string;
  from: string;
  to: string;
  medium: string;
  interaction: 'Sebutan' | 'Balasan' | 'Kutipan' | 'Repost';
  inferred: boolean;
  relation: string;
};

const communities = [
  { name: 'Inti Organisasi', color: '#0b5da6' },
  { name: 'Koordinasi Wilayah', color: '#167f62' },
  { name: 'Komunitas & Layanan', color: '#a66510' },
  { name: 'Media & Pengamat', color: '#6b47a8' },
];
const interactions: Edge['interaction'][] = ['Sebutan', 'Balasan', 'Kutipan', 'Repost'];

function placeNodes(
  root: { id: string; name: string },
  others: { id: string; name: string }[],
  party: number,
  edgeCounts: Map<string, number>,
): GraphNode[] {
  const maxDeg = Math.max(1, ...edgeCounts.values());
  const makeNode = (item: { id: string; name: string }, x: number, y: number, i: number): GraphNode => {
    const comm = communities[i === 0 ? 0 : (i + party) % communities.length];
    const deg = edgeCounts.get(item.id) ?? 1;
    const centrality = Number(Math.min(100, (deg / maxDeg) * 70 + 18 + random(`c-${party}-${item.id}`) * 12).toFixed(1));
    return { ...item, x, y, community: comm.name, communityColor: comm.color, centrality };
  };
  return [
    makeNode(root, 400, 198, 0),
    ...others.map((person, i) => {
      const angle = ((i + random(`angle-${party}-${person.id}`) * 0.18) * 2 * Math.PI) / others.length - Math.PI / 2;
      return makeNode(
        person,
        Math.round(400 + Math.cos(angle) * 245),
        Math.round(198 + Math.sin(angle) * 124),
        i + 1,
      );
    }),
  ];
}

export function graphData(
  party: number,
  person: boolean,
  targetPerson?: string,
): { nodes: GraphNode[]; edges: Edge[] } {
  if (person) {
    const people = members(party).map(({ id, name }) => ({ id, name }));
    const root = people.find(row => row.id === targetPerson) ?? people[0];
    const edges: Edge[] = people.flatMap((from, i) =>
      people.slice(i + 1).flatMap((to, index) => {
        const j = i + 1 + index;
        const id = `person-${from.id}-${to.id}`;
        const containsRoot = from.id === root.id || to.id === root.id;
        const connected = j === i + 1 || (i === 0 && j === people.length - 1) || random(id) > 0.62;
        return containsRoot && connected
          ? [
              {
                id,
                from: from.id,
                to: to.id,
                medium: media[(party + i + j) % media.length],
                interaction: interactions[(party + i + j) % interactions.length],
                inferred: random(id + '-inference') > 0.72,
                relation: ['Bekerja pada program bersama', 'Berkolaborasi lintas unit', 'Disebut bersama'][
                  ((i + j) * 3 + party + i) % 3
                ],
              },
            ]
          : [];
      }),
    );
    const deg = new Map<string, number>();
    for (const e of edges) {
      deg.set(e.from, (deg.get(e.from) ?? 0) + 1);
      deg.set(e.to, (deg.get(e.to) ?? 0) + 1);
    }
    const endpoints = new Set(edges.flatMap(edge => [edge.from, edge.to]));
    return {
      nodes: placeNodes(
        root,
        people.filter(row => row.id !== root.id && endpoints.has(row.id)),
        party,
        deg,
      ),
      edges,
    };
  }
  const labels = [...themes, 'Forum warga daerah', 'Laporan kegiatan cabang', 'Redaksi media daring'];
  const rawNodes = [{ id: 'target', name: partyById(party).name }, ...labels.map((name, i) => ({ id: `n${i}`, name }))];
  const edges: Edge[] = rawNodes.slice(1).map((node, i) => ({
    id: `graph-${party}-knowledge-${i}`,
    from: i < 3 ? 'target' : `n${i - 3}`,
    to: node.id,
    medium: media[(party + i) % media.length],
    interaction: interactions[(party + i) % interactions.length],
    inferred: i >= 3 && random(`edge-${party}-${i}`) > 0.3,
    relation: ['Berkaitan dengan', 'Dibahas di', 'Didukung oleh'][i % 3],
  }));
  const deg = new Map<string, number>();
  for (const e of edges) {
    deg.set(e.from, (deg.get(e.from) ?? 0) + 1);
    deg.set(e.to, (deg.get(e.to) ?? 0) + 1);
  }
  return { nodes: placeNodes(rawNodes[0], rawNodes.slice(1), party, deg), edges };
}

export type GraphTab = 'knowledge' | 'person' | 'influencer';

export function Graph({
  scope,
  mode,
  onMode,
  targetPerson,
  onPerson,
}: {
  scope: Scope;
  mode: GraphTab;
  onMode: (next: GraphTab) => void;
  targetPerson: string;
  onPerson: (id: string) => void;
}) {
  const [selected, setSelected] = useState('');
  const [mediumFilter, setMediumFilter] = useState<string>('Semua');
  const [interactionFilter, setInteractionFilter] = useState<string>('Semua');
  const person = mode === 'person';

  const base = useMemo(
    () => graphData(scope.party, person, targetPerson),
    [scope.party, person, targetPerson],
  );
  const edges = base.edges.filter(
    e =>
      (mediumFilter === 'Semua' || e.medium === mediumFilter) &&
      (interactionFilter === 'Semua' || e.interaction === interactionFilter),
  );
  const visibleNodeIds = new Set([base.nodes[0].id, ...edges.flatMap(e => [e.from, e.to])]);
  const nodes = base.nodes.filter(n => visibleNodeIds.has(n.id));
  const root = base.nodes[0];
  const node = (id: string) => base.nodes.find(row => row.id === id)!;
  const selectedNode = nodes.find(row => row.id === selected) ?? root;
  const direct = edges.filter(edge => edge.from === root.id || edge.to === root.id);
  const inspect = edges.find(edge => edge.id === selected);
  const links = inspect
    ? [inspect]
    : edges.filter(edge => edge.from === selectedNode.id || edge.to === selectedNode.id);

  const communityCount = new Set(nodes.map(n => n.community)).size;
  const stats = [
    ['Simpul aktif / indeks', `${nodes.length} / ${num(18_420 + scope.party * 310)}`],
    ['Relasi interaksi', `${edges.length} unik`],
    ['Komunitas terdeteksi', `${communityCount} kelompok`],
    ['Sentralitas pusat', `${root.centrality} / 100`],
  ];

  function keyAction(event: React.KeyboardEvent, id: string) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setSelected(id);
    }
  }

  return (
    <>
      <nav className="tabs" aria-label="Mode graf dan influencer">
        <button aria-pressed={mode === 'knowledge'} onClick={() => { setSelected(''); onMode('knowledge'); }}>
          Knowledge Graph (Fitur 3)
        </button>
        <button aria-pressed={mode === 'person'} onClick={() => { setSelected(''); onMode('person'); }}>
          Person Graph (Fitur 3)
        </button>
        <button aria-pressed={mode === 'influencer'} onClick={() => onMode('influencer')}>
          Pemetaan Influencer &amp; KOL (Fitur 14)
        </button>
      </nav>

      {mode === 'influencer' ? (
        <InfluencerPanel scope={scope} />
      ) : (
        <>
          <Callout title="Optimasi Produksi & Batasan Relasi MVP (Fitur 3)" tone="info">
            Graf dibentuk khusus dari <strong>relasi interaksi</strong> (sebutan, balasan, kutipan, repost) — tanpa
            menarik daftar pengikut agar menghemat kuota baca X API. Instagram &amp; Facebook hanya menyumbang relasi
            dari akun resmi milik klien. Query disiapkan dengan pemangkasan <em>top-k</em> komunitas untuk volume
            puluhan ribu simpul.
          </Callout>

          <div className="toolbar">
            <label>
              Filter kanal
              <select value={mediumFilter} onChange={e => setMediumFilter(e.target.value)}>
                <option value="Semua">Semua kanal</option>
                {media.map(m => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Jenis interaksi
              <select value={interactionFilter} onChange={e => setInteractionFilter(e.target.value)}>
                <option value="Semua">Semua interaksi</option>
                {interactions.map(item => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <p className="muted-inline">
              Relasi langsung: <strong>{direct.length}</strong> · Inferensi:{' '}
              <strong>{edges.filter(e => e.inferred).length}</strong> · Latensi query simulasi: <strong>42 ms</strong>
            </p>
          </div>

          <div className="kpis graph-kpis">
            {stats.map(([label, value]) => (
              <div className="panel metric" key={label}>
                <small>{label}</small>
                <strong>{value}</strong>
              </div>
            ))}
          </div>

          <div className="graph-layout">
            <Panel
              title={person ? 'Jaringan Antarorang' : 'Jaringan Isu dan Kegiatan'}
              meta={`Pusat jaringan · ${root.name} · Warna menunjukkan komunitas`}
              className="graph-canvas-panel"
            >
              <svg className="network" viewBox="0 0 800 390" role="group" aria-label="Graf relasi interaktif">
                {edges.map(edge => {
                  const a = node(edge.from);
                  const b = node(edge.to);
                  return (
                    <g
                      key={edge.id}
                      tabIndex={0}
                      role="button"
                      aria-label={`${a.name} · ${edge.relation} · ${b.name}`}
                      onClick={() => setSelected(edge.id)}
                      onKeyDown={event => keyAction(event, edge.id)}
                    >
                      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeWidth="15" stroke="transparent" />
                      <line
                        className={`edge ${edge.inferred ? 'inferred' : ''} ${selected === edge.id ? 'active' : ''}`}
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                      />
                    </g>
                  );
                })}
                {nodes.map(n => (
                  <g
                    className={`graph-node ${n.id === (selected || root.id) ? 'active' : ''}`}
                    key={n.id}
                    tabIndex={0}
                    role="button"
                    aria-label={`${n.name}, sentralitas ${n.centrality}`}
                    onClick={() => setSelected(n.id)}
                    onKeyDown={event => keyAction(event, n.id)}
                    transform={`translate(${n.x},${n.y})`}
                  >
                    <circle
                      r={n.id === root.id ? 20 : 12 + Math.round((n.centrality / 100) * 5)}
                      style={{
                        stroke: n.communityColor,
                        fill: n.id === (selected || root.id) ? n.communityColor : '#eef6fc',
                      }}
                    />
                    <text y="34" textAnchor="middle">
                      {n.name}
                    </text>
                  </g>
                ))}
              </svg>
              <div className="map-legend graph-legend">
                {communities.map(c => (
                  <span key={c.name}>
                    <i className="party-dot" style={{ background: c.color }} />
                    {c.name}
                  </span>
                ))}
                <span className="muted-inline">· Garis putus-putus = inferensi</span>
              </div>
            </Panel>
            <Panel
              title={inspect ? 'Detail Relasi' : selectedNode.name}
              meta={
                inspect
                  ? `${inspect.interaction} · ${inspect.medium}`
                  : `${selectedNode.community} · Sentralitas ${selectedNode.centrality}/100`
              }
              className="graph-detail-panel"
            >
              <div className="graph-detail-scroll" tabIndex={0} role="region" aria-label="Bukti relasi">
                {person && !inspect && selectedNode.id !== root.id && (
                  <button className="secondary" onClick={() => onPerson(selectedNode.id)}>
                    Jadikan pusat jaringan
                  </button>
                )}
                <div className="records">
                  {links.map(edge => {
                    const evidence = edge.inferred
                      ? `Sinyal interaksi (${edge.interaction}) pada ${edge.medium} menunjukkan kemunculan bersama ${node(edge.from).name} dan ${node(edge.to).name}.`
                      : `Catatan API ${edge.medium} (${edge.interaction}) merekam interaksi ${node(edge.from).name} dan ${node(edge.to).name}.`;
                    return (
                      <details key={edge.id} open={!!inspect || undefined}>
                        <summary>
                          {node(edge.from).name} → {node(edge.to).name}
                        </summary>
                        <p>
                          {edge.relation} · {edge.interaction} · {edge.medium} ·{' '}
                          {edge.inferred ? 'Inferensi' : 'Relasi tercatat'}
                        </p>
                        <p>{evidence}</p>
                        <small>{edge.id}</small>
                      </details>
                    );
                  })}
                </div>
                {!links.length && <p>Tidak ada relasi untuk kombinasi filter ini.</p>}
              </div>
            </Panel>
          </div>
        </>
      )}
    </>
  );
}

function InfluencerPanel({ scope }: { scope: Scope }) {
  const [provinceFilter, setProvinceFilter] = useState('');
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const parsedTopic = topicFilter === 'all' ? null : Number(topicFilter);
  const data = useMemo(
    () => mapInfluencers(scope.party, scope.days, provinceFilter, parsedTopic),
    [scope.party, scope.days, provinceFilter, parsedTopic],
  );

  return (
    <>
      <Callout title="Fitur 14 · Cakupan Lokasi Profil Influencer" tone="warn">
        Banyak akun publik tidak mencantumkan lokasi pada profil. Peta per wilayah hanya mencakup akun yang lokasinya
        dapat dikenali: <strong>{pct(data.locationCoverage)}</strong> dari {data.totalEvaluated} kandidat KOL terpetakan
        (cakupan lokasi mention keseluruhan: <strong>{pct(data.mentionLocCoverage)}</strong>).
      </Callout>

      <div className="kpis">
        <div className="panel metric">
          <small>Kandidat KOL dievaluasi</small>
          <strong>{data.totalEvaluated} akun</strong>
          <small>Tampil: {data.items.length} akun</small>
        </div>
        <div className="panel metric">
          <small>Cakupan lokasi akun</small>
          <strong>{pct(data.locationCoverage)}</strong>
          <small>{data.locatedCount} akun berlokasi valid</small>
        </div>
        <div className="panel metric">
          <small>Skor pengaruh tertinggi</small>
          <strong>{data.items[0] ? `${data.items[0].influenceScore}/100` : '—'}</strong>
          <small>{data.items[0]?.handle ?? 'Ubah filter wilayah'}</small>
        </div>
        <div className="panel metric">
          <small>Bobot skor pengaruh</small>
          <strong>45 / 30 / 25%</strong>
          <small>Sentralitas / Jangkauan / Interaksi</small>
        </div>
      </div>

      <Panel
        title={`Pemetaan Influencer & Pemimpin Opini · ${partyById(scope.party).name}`}
        meta="Gabungan skor sentralitas graf (Fitur 3), jangkauan, dan engagement sebagai calon mitra komunikasi"
      >
        <div className="toolbar">
          <label>
            Topik
            <select value={topicFilter} onChange={e => setTopicFilter(e.target.value)}>
              <option value="all">Semua topik</option>
              {themes.map((t, i) => (
                <option key={t} value={String(i)}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label>
            Wilayah (Provinsi)
            <select value={provinceFilter} onChange={e => setProvinceFilter(e.target.value)}>
              <option value="">Semua (termasuk tanpa lokasi)</option>
              {[...provinces]
                .sort((a, b) => a.name.localeCompare(b.name, 'id'))
                .map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </label>
        </div>
        <div className="scroll-table">
          <table>
            <thead>
              <tr>
                <th>Akun</th>
                <th>Kanal</th>
                <th>Wilayah</th>
                <th>Topik &amp; Komunitas</th>
                <th>Sentralitas</th>
                <th>Jangkauan</th>
                <th>Interaksi</th>
                <th>Sikap</th>
                <th>Skor</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map(row => (
                <tr key={row.id}>
                  <td>
                    <strong>{row.name}</strong>
                    <br />
                    <small>{row.handle}</small>
                  </td>
                  <td>{row.medium}</td>
                  <td>
                    {row.provinceId ? row.provinceName : <Badge tone="neutral">Tanpa lokasi</Badge>}
                  </td>
                  <td>
                    {row.topicTitle}
                    <br />
                    <small>{row.community}</small>
                  </td>
                  <td>{row.centrality}</td>
                  <td>{num(row.reach)}</td>
                  <td>{num(row.engagement)}</td>
                  <td>
                    <Badge
                      tone={
                        row.sentimentBias === 'Positif'
                          ? 'ok'
                          : row.sentimentBias === 'Kritis'
                            ? 'danger'
                            : 'neutral'
                      }
                    >
                      {row.sentimentBias}
                    </Badge>
                  </td>
                  <td>
                    <strong>{row.influenceScore}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!data.items.length && (
          <p>Belum ada influencer dengan lokasi profil teridentifikasi untuk provinsi dan topik ini.</p>
        )}
      </Panel>
    </>
  );
}
