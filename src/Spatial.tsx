import { useMemo, useState } from 'react';
import geometry from './provinces.json';
import { colors, demographics, num, pct, provinceRanking, provinces, period } from './data';
import { Badge, Callout, Panel } from './ui';

type Point = number[];
const pathFor = (polygon: Point[][]) =>
  polygon
    .map(
      ring =>
        ring.map(([x, y], i) => `${i ? 'L' : 'M'}${((x - 94) * 21).toFixed(1)},${((7 - y) * 24).toFixed(1)}`).join(' ') +
        'Z',
    )
    .join(' ');
const shapes = geometry.features.map(({ properties, geometry: shape }) => {
  const polygons =
    shape.type === 'Polygon' ? [shape.coordinates as Point[][]] : (shape.coordinates as Point[][][]);
  return { id: String(properties.DEMO_ID), name: properties.PROVINSI, path: polygons.map(pathFor).join(' ') };
});
const PAGE_SIZE = 5;
const GENDER_LABELS = ['Laki-laki', 'Perempuan', 'Tidak diketahui'];
const GENDER_COLORS = ['#0875b6', '#e26b9b', '#bfccd7'];

export function Spatial({
  days,
  province,
  onProvince,
}: {
  days: number;
  province: string;
  onProvince: (id: string) => void;
}) {
  const lookup = useMemo(
    () => new Map(provinces.map(p => [p.id, provinceRanking(p.id, days, true)])),
    [days],
  );
  const ranks = lookup.get(province) ?? [];
  const geo = provinces.find(p => p.id === province);
  const audience = useMemo(() => demographics(province, days), [province, days]);
  const count = audience.gender.reduce((a, b) => a + b, 0);
  const legend = Array.from(
    new Map(
      Array.from(lookup.values()).flatMap(rows => (rows[0]?.count ? [[rows[0].id, rows[0]] as const] : [])),
    ).values(),
  ).sort((a, b) => a.id - b.id);
  const provinceLabel = geo?.name ?? 'Pilih provinsi';
  const audienceLabel = `${provinceLabel} · Agregat seluruh partai · ${num(count)} sampel`;

  return (
    <div className="spatial-layout">
      <Callout title="Fitur 2 · Kepatuhan UU PDP & Batasan Instagram Graph API" tone="info">
        Estimasi demografi hanya dibaca dari teks profil (nama, bio, lokasi, gaya bahasa) dan ditampilkan secara{' '}
        <strong>agregat</strong> — <strong>tidak per akun</strong> serta <strong>tanpa foto wajah / data biometrik</strong>.
        Sebanyak <strong>{num(audience.excludedInstagramHashtag)}</strong> unggahan pencarian tagar Instagram tanpa nama
        pengguna di {provinceLabel} otomatis masuk kategori <em>Tidak diketahui</em>.
      </Callout>

      <div className="kpis">
        <div className="panel metric">
          <small>Keyakinan model gender</small>
          <strong>{pct(audience.confidence.gender)}</strong>
          <small>Terkalibrasi · non-biometrik</small>
        </div>
        <div className="panel metric">
          <small>Keyakinan model usia</small>
          <strong>{pct(audience.confidence.age)}</strong>
          <small>Dari bio &amp; gaya bahasa</small>
        </div>
        <div className="panel metric">
          <small>Cakupan lokasi profil</small>
          <strong>{pct(audience.knownLocationRate)}</strong>
          <small>
            {num(audience.knownLocationCount)} / {num(audience.total)} sampel · keyakinan {pct(audience.confidence.location)}
          </small>
        </div>
        <div className="panel metric">
          <small>Tagar IG dikecualikan</small>
          <strong>{num(audience.excludedInstagramHashtag)}</strong>
          <small>{num(audience.eligibleAccounts)} sampel memiliki identitas profil</small>
        </div>
      </div>

      <Panel title="Dominasi Eksposur per Provinsi" meta={`${period(days)} · 38 provinsi Indonesia`} className="map-panel">
        <svg className="country-map" viewBox="0 0 1024 455" role="group" aria-label="Peta 38 provinsi Indonesia">
          {shapes.map(shape => {
            const first = lookup.get(shape.id)?.[0];
            const leader = first?.count ? first : undefined;
            return (
              <path
                key={shape.id}
                d={shape.path}
                fillRule="evenodd"
                fill={leader ? colors[leader.id - 1] : '#b6c4ce'}
                className={shape.id === province ? 'selected' : ''}
                tabIndex={0}
                role="button"
                aria-pressed={shape.id === province}
                aria-label={`${shape.name} · ${leader?.name ?? 'Data belum tersedia'}`}
                onClick={() => onProvince(shape.id)}
                onKeyDown={event => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onProvince(shape.id);
                  }
                }}
              >
                <title>
                  {shape.name} · {leader?.name}
                </title>
              </path>
            );
          })}
        </svg>
        <div className="map-legend" aria-label="Legenda peta">
          {legend.map(p => (
            <span key={p.id}>
              <i className="party-dot" style={{ background: colors[p.id - 1] }} />
              {p.name}
            </span>
          ))}
        </div>
        <small className="map-source">
          Batas wilayah{' '}
          <a href="https://github.com/denyherianto/indonesia-geojson-topojson-maps-with-38-provinces">
            Deny Herianto dan kontributor
          </a>{' '}
          · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
        </small>
      </Panel>
      <div className="province-panel" aria-label={`Statistik ${provinceLabel}`}>
        <PartyRanking key={`${province}-${days}`} title={provinceLabel} ranks={ranks} />
        <GenderChart
          label={audienceLabel}
          counts={[audience.gender[1], audience.gender[0], audience.gender[2]]}
          confidence={audience.confidence.gender}
        />
        <AgeChart label={audienceLabel} counts={audience.age} confidence={audience.confidence.age} />
      </div>
    </div>
  );
}

function PartyRanking({ title, ranks }: { title: string; ranks: ReturnType<typeof provinceRanking> }) {
  const [page, setPage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(ranks.length / PAGE_SIZE));
  const offset = page * PAGE_SIZE;
  return (
    <Panel
      title="Peringkat Partai"
      meta={`${title} · ${ranks.length} partai · Urutan eksposur`}
      className="summary-panel ranking-panel"
    >
      <div className="summary-inner">
        <ol className="ranking" start={offset + 1}>
          {ranks.slice(offset, offset + PAGE_SIZE).map(p => (
            <li key={p.id}>
              <i className="party-dot" style={{ background: colors[p.id - 1] }} />
              <span>
                <strong>{p.name}</strong>
                <small>{num(p.count)} mention</small>
              </span>
              <b title="Estimasi eksposur">{num(p.exposure)}</b>
            </li>
          ))}
        </ol>
        {!ranks.length && <p>Belum ada mention di provinsi ini.</p>}
        <nav className="ranking-pages" aria-label="Halaman peringkat partai">
          <button className="secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>
            Sebelumnya
          </button>
          <span role="status">
            {page + 1} / {totalPages}
          </span>
          <button className="secondary" disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>
            Berikutnya
          </button>
        </nav>
      </div>
    </Panel>
  );
}

function GenderChart({
  label,
  counts,
  confidence,
}: {
  label: string;
  counts: number[];
  confidence: number;
}) {
  const total = counts.reduce((a, b) => a + b, 0);
  const shares = counts.map(count => (total ? count / total : 0));
  const cut1 = shares[0] * 100;
  const cut2 = (shares[0] + shares[1]) * 100;
  const background = total
    ? `conic-gradient(${GENDER_COLORS[0]} 0 ${cut1}%, ${GENDER_COLORS[1]} ${cut1}% ${cut2}%, ${GENDER_COLORS[2]} ${cut2}% 100%)`
    : '#dce5ed';
  return (
    <Panel
      title="Statistik Gender"
      meta={label}
      className="summary-panel demographic-panel"
      actions={<Badge tone="ok">Keyakinan {pct(confidence)}</Badge>}
    >
      <div className="gender-chart summary-inner">
        <div className="gender-donut" style={{ background }} aria-hidden="true">
          <div>
            <b>{total ? '100%' : '—'}</b>
            <small>Agregat</small>
          </div>
        </div>
        <ul className="gender-legend">
          {GENDER_LABELS.map((name, i) => (
            <li key={name}>
              <i className="party-dot" style={{ background: GENDER_COLORS[i] }} />
              <span>{name}</span>
              <b>{total ? pct(shares[i]) : '—'}</b>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

function AgeChart({
  label,
  counts,
  confidence,
}: {
  label: string;
  counts: number[];
  confidence: number;
}) {
  const total = counts.reduce((a, b) => a + b, 0);
  const labels = ['18–24', '25–34', '35–44', '45–54', '55+'];
  return (
    <Panel
      title="Statistik Kelompok Usia"
      meta={label}
      className="summary-panel demographic-panel"
      actions={<Badge tone="ok">Keyakinan {pct(confidence)}</Badge>}
    >
      <div className="summary-inner age-body">
        <div className="age-chart" role="group" aria-label="Distribusi usia">
          {labels.map((name, i) => (
            <div className="age-column" key={name}>
              <strong>{total ? pct(counts[i] / total) : '—'}</strong>
              <div className="age-plot" aria-hidden="true">
                <i style={{ height: `${total ? (counts[i] / total) * 100 : 0}%` }} />
              </div>
              <span>{name}</span>
            </div>
          ))}
        </div>
        <p className="unknown-age">
          Tidak diketahui (termasuk tagar IG tanpa username) <strong>{total ? pct(counts[5] / total) : '—'}</strong>
        </p>
      </div>
    </Panel>
  );
}
