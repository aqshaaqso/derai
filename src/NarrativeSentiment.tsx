import { useMemo, useState } from 'react';
import {
  languageLabels,
  num,
  partyById,
  pct,
  sentimentLabels,
  type LanguageCode,
} from './data';
import {
  classifyRegionalSentiment,
  defaultSlangGlossary,
  emptyClusterOverrides,
  evaluationBenchmark1000,
  languageSentimentBreakdown,
  narrativeClusters,
  type ClusterOverrides,
  type SlangEntry,
} from './analytics';
import { appendAudit, rbacCapabilities, readTenantState, writeTenantState } from './tenant';
import { Badge, Callout, Mentions, Panel, type Scope } from './ui';

export function NarrativeSentiment({
  scope,
  onAudit,
}: {
  scope: Scope;
  onAudit: () => void;
}) {
  const [tab, setTab] = useState<'clusters' | 'sentiment'>('clusters');
  const caps = rbacCapabilities(scope.role);

  // Feature 12 state
  const [overrides, setOverrides] = useState<ClusterOverrides>(() =>
    readTenantState(scope.tenantId, `clusters-${scope.party}`, emptyClusterOverrides),
  );
  const [renameDraft, setRenameDraft] = useState<Record<string, string>>({});
  const [mergeTarget, setMergeTarget] = useState<Record<string, string>>({});

  // Feature 13 state
  const [glossary, setGlossary] = useState<SlangEntry[]>(() =>
    readTenantState(scope.tenantId, 'slangGlossary', defaultSlangGlossary),
  );
  const [testText, setTestText] = useState(
    'Mantul banget sih programnya, tapi warga nungguin jadwalnya malah gaje terus.',
  );
  const [poTarget, setPoTarget] = useState(80);
  const [termQuery, setTermQuery] = useState('');
  const [newTerm, setNewTerm] = useState('');
  const [newLang, setNewLang] = useState<LanguageCode>('slang');
  const [newMeaning, setNewMeaning] = useState('');
  const [newPolarity, setNewPolarity] = useState<SlangEntry['polarity']>('Negatif');

  const clusters = useMemo(
    () => narrativeClusters(scope.party, scope.days, overrides),
    [scope.party, scope.days, overrides],
  );
  const langRows = useMemo(
    () => languageSentimentBreakdown(scope.party, scope.days),
    [scope.party, scope.days],
  );
  const testResult = useMemo(
    () => classifyRegionalSentiment(testText, glossary),
    [testText, glossary],
  );

  const updateOverrides = (next: ClusterOverrides, detail: string) => {
    setOverrides(next);
    writeTenantState(scope.tenantId, `clusters-${scope.party}`, next);
    appendAudit(scope.tenantId, scope.role, 'Kurasi klaster narasi', partyById(scope.party).name, detail);
    onAudit();
  };

  const handleRename = (id: string) => {
    const val = (renameDraft[id] ?? '').trim();
    if (!val) return;
    updateOverrides(
      { ...overrides, renames: { ...overrides.renames, [id]: val } },
      `Mengganti nama klaster ${id} menjadi "${val}".`,
    );
    setRenameDraft({ ...renameDraft, [id]: '' });
  };

  const handleMerge = (sourceId: string) => {
    const targetId = mergeTarget[sourceId];
    if (!targetId || targetId === sourceId) return;
    updateOverrides(
      { ...overrides, merges: { ...overrides.merges, [sourceId]: targetId } },
      `Menggabungkan klaster ${sourceId} ke ${targetId}.`,
    );
  };

  const handleResetClusters = () => {
    updateOverrides(emptyClusterOverrides, 'Mengembalikan klaster narasi ke hasil awal embedding.');
  };

  const handleAddGlossary = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newTerm.trim() || !newMeaning.trim()) return;
    const item: SlangEntry = {
      id: `sl-${Date.now()}`,
      term: newTerm.trim().toLowerCase(),
      language: newLang,
      meaning: newMeaning.trim(),
      polarity: newPolarity,
    };
    const next = [item, ...glossary];
    setGlossary(next);
    writeTenantState(scope.tenantId, 'slangGlossary', next);
    appendAudit(scope.tenantId, scope.role, 'Tambah kamus slang', item.term, `${item.language} (${item.polarity})`);
    onAudit();
    setNewTerm('');
    setNewMeaning('');
  };

  const filteredGlossary = glossary.filter(
    g =>
      g.term.toLowerCase().includes(termQuery.trim().toLowerCase()) ||
      g.meaning.toLowerCase().includes(termQuery.trim().toLowerCase()),
  );
  const meetsPoTarget = evaluationBenchmark1000.overallAccuracy * 100 >= poTarget;

  return (
    <>
      <nav className="tabs" aria-label="Tab narasi dan sentimen lokal">
        <button aria-pressed={tab === 'clusters'} onClick={() => setTab('clusters')}>
          Klaster Narasi Otomatis (Fitur 12)
        </button>
        <button aria-pressed={tab === 'sentiment'} onClick={() => setTab('sentiment')}>
          Sentimen Bahasa Daerah &amp; Slang (Fitur 13)
        </button>
      </nav>

      {tab === 'clusters' ? (
        <>
          <Callout title="Fitur 12 · Embedding Multibahasa + Ringkasan LLM" tone="info">
            Ribuan unggahan dipetakan menjadi vektor dengan model embedding multibahasa siap pakai (mendukung Bahasa
            Indonesia &amp; daerah), dikelompokkan otomatis, lalu diringkas LLM. Untuk mengatasi klaster kecil atau
            campuran, <strong>Analis/Admin dapat mengganti nama dan menggabungkan klaster</strong>.
          </Callout>

          <div className="toolbar">
            <Badge tone="info">{clusters.length} klaster aktif</Badge>
            {(Object.keys(overrides.merges).length > 0 || Object.keys(overrides.renames).length > 0) &&
              caps.canEditClusters && (
                <button className="secondary" onClick={handleResetClusters}>
                  Reset pengelompokan awal
                </button>
              )}
          </div>

          <div className="cluster-grid">
            {clusters.map(cl => {
              const otherClusters = clusters.filter(o => o.id !== cl.id);
              const pos = cl.size ? cl.sentiments[0] / cl.size : 0;
              const neu = cl.size ? cl.sentiments[1] / cl.size : 0;
              const neg = cl.size ? cl.sentiments[2] / cl.size : 0;
              return (
                <Panel
                  key={cl.id}
                  title={cl.title}
                  meta={`${num(cl.size)} unggahan (${pct(cl.share)}) · Kohesi ${pct(cl.cohesion)}${
                    cl.originalIds.length > 1 ? ` · Gabungan ${cl.originalIds.length} klaster` : ''
                  }`}
                >
                  <div className="stacked-bar" role="img" aria-label={`Positif ${pct(pos)}, Netral ${pct(neu)}, Negatif ${pct(neg)}`}>
                    <i style={{ width: `${pos * 100}%`, background: '#167f62' }} />
                    <i style={{ width: `${neu * 100}%`, background: '#71869b' }} />
                    <i style={{ width: `${neg * 100}%`, background: '#bb4454' }} />
                  </div>
                  <div className="inline-badges mt-sm">
                    <Badge tone="ok">Positif {pct(pos)}</Badge>
                    <Badge tone="neutral">Netral {pct(neu)}</Badge>
                    <Badge tone="danger">Negatif {pct(neg)}</Badge>
                  </div>
                  <p>{cl.summaryText}</p>
                  <p className="keywords">
                    {cl.keywords.map(kw => (
                      <span key={kw}>#{kw}</span>
                    ))}
                  </p>
                  {caps.canEditClusters && (
                    <div className="cluster-controls">
                      <div className="inline-action-form">
                        <input
                          aria-label={`Nama baru untuk ${cl.title}`}
                          placeholder="Ganti nama klaster..."
                          value={renameDraft[cl.id] ?? ''}
                          onChange={e => setRenameDraft({ ...renameDraft, [cl.id]: e.target.value })}
                        />
                        <button className="secondary" onClick={() => handleRename(cl.id)}>
                          Simpan nama
                        </button>
                      </div>
                      {otherClusters.length > 0 && (
                        <div className="inline-action-form">
                          <select
                            aria-label={`Gabungkan ${cl.title} ke klaster`}
                            value={mergeTarget[cl.id] ?? ''}
                            onChange={e => setMergeTarget({ ...mergeTarget, [cl.id]: e.target.value })}
                          >
                            <option value="">Gabungkan ke klaster...</option>
                            {otherClusters.map(o => (
                              <option key={o.id} value={o.id}>
                                {o.title}
                              </option>
                            ))}
                          </select>
                          <button
                            className="secondary"
                            disabled={!mergeTarget[cl.id]}
                            onClick={() => handleMerge(cl.id)}
                          >
                            Gabung
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                  <Mentions items={cl.samples.slice(0, 2)} />
                </Panel>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <Callout title="Fitur 13 · Sentimen Indonesia, Jawa, Sunda & Bahasa Gaul" tone="info">
            Menggunakan klasifikasi LLM <em>few-shot</em> dengan bantuan kamus slang lokal — tanpa melatih model khusus
            dari nol pada MVP. Akurasi diuji pada <strong>1.000 teks berlabel</strong> internal sebelum go-live; jika di
            bawah target Product Owner, pelatihan model khusus dijadwalkan pada rilis berikutnya.
          </Callout>

          <Panel
            title={`Distribusi Sentimen per Bahasa · ${partyById(scope.party).name}`}
            meta="Deteksi bahasa otomatis pada percakapan periode terpilih"
          >
            <div className="scroll-table">
              <table>
                <thead>
                  <tr>
                    <th>Bahasa / Varietas</th>
                    <th>Volume</th>
                    <th>Pangsa</th>
                    <th>Positif</th>
                    <th>Netral</th>
                    <th>Negatif</th>
                  </tr>
                </thead>
                <tbody>
                  {langRows.map(row => (
                    <tr key={row.code}>
                      <td>
                        <strong>{languageLabels[row.code]}</strong>
                      </td>
                      <td>{num(row.count)}</td>
                      <td>{pct(row.share)}</td>
                      <td className="up">{row.count ? pct(row.sentiments[0] / row.count) : '—'}</td>
                      <td>{row.count ? pct(row.sentiments[1] / row.count) : '—'}</td>
                      <td className="down">{row.count ? pct(row.sentiments[2] / row.count) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <div className="overview-layout">
            <Panel
              title="Uji Klasifikasi Sentimen Lokal & Sarkasme"
              meta="Simulasi pipeline LLM + kamus slang (tanpa mengirim PII)"
            >
              <div className="form">
                <label>
                  Teks contoh (Indonesia, Jawa, Sunda, atau slang)
                  <textarea value={testText} onChange={e => setTestText(e.target.value)} />
                </label>
                <div className="actions">
                  <button
                    className="secondary"
                    onClick={() =>
                      setTestText('Matur nuwun, program layanan ing kutha wis apik banget lan jelas.')
                    }
                  >
                    Contoh Jawa (+)
                  </button>
                  <button
                    className="secondary"
                    onClick={() =>
                      setTestText('Punten min, kumaha ieu jadwalna? Lieur nungguan teu aya beja.')
                    }
                  >
                    Contoh Sunda (−)
                  </button>
                  <button
                    className="secondary"
                    onClick={() =>
                      setTestText('Hebat banget sih, janji sat-set tapi malah zonk dan omdo terus.')
                    }
                  >
                    Contoh Sarkasme
                  </button>
                </div>
                <div className="status-line">
                  <div className="inline-badges">
                    <Badge
                      tone={
                        testResult.label === 'Positif'
                          ? 'ok'
                          : testResult.label === 'Negatif'
                            ? 'danger'
                            : 'neutral'
                      }
                    >
                      {testResult.label}
                    </Badge>
                    <Badge tone="info">{languageLabels[testResult.detectedLanguage]}</Badge>
                    <Badge tone="neutral">Keyakinan {pct(testResult.confidence)}</Badge>
                    {testResult.sarcasmDetected && <Badge tone="warn">Indikasi sarkasme</Badge>}
                  </div>
                  <p>
                    Istilah kamus terdeteksi:{' '}
                    {testResult.matchedTerms.length
                      ? testResult.matchedTerms.map(t => `"${t.term}" (${t.meaning})`).join(', ')
                      : 'Tidak ada (mengandalkan leksikon umum).'}
                  </p>
                </div>
              </div>
            </Panel>

            <Panel
              title="Evaluasi Set 1.000 Teks Berlabel"
              meta={`Terakhir diuji ${evaluationBenchmark1000.lastRunDate} · ${evaluationBenchmark1000.method}`}
            >
              <div className="toolbar">
                <label>
                  Target akurasi Product Owner: <strong>{poTarget}%</strong>
                  <input
                    type="range"
                    min={70}
                    max={92}
                    value={poTarget}
                    onChange={e => setPoTarget(Number(e.target.value))}
                  />
                </label>
                <Badge tone={meetsPoTarget ? 'ok' : 'warn'}>
                  {meetsPoTarget ? 'Memenuhi target MVP' : 'Perlu fine-tune rilis berikutnya'}
                </Badge>
              </div>
              <div className="kpis kpis-3">
                <div className="record">
                  <small>Akurasi total</small>
                  <br />
                  <strong>{pct(evaluationBenchmark1000.overallAccuracy)}</strong>
                </div>
                <div className="record">
                  <small>Macro-F1</small>
                  <br />
                  <strong>{pct(evaluationBenchmark1000.macroF1)}</strong>
                </div>
                <div className="record">
                  <small>Subset sarkasme</small>
                  <br />
                  <strong>{pct(evaluationBenchmark1000.sarcasmSubsetAccuracy)}</strong>
                </div>
              </div>
              <div className="scroll-table mt-sm">
                <table className="compact-table">
                  <thead>
                    <tr>
                      <th>Bahasa</th>
                      <th>Sampel</th>
                      <th>Akurasi</th>
                      <th>F1</th>
                    </tr>
                  </thead>
                  <tbody>
                    {evaluationBenchmark1000.byLanguage.map(row => (
                      <tr key={row.code}>
                        <td>{languageLabels[row.code]}</td>
                        <td>{row.samples}</td>
                        <td>{pct(row.accuracy)}</td>
                        <td>{pct(row.f1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <details className="mt-sm">
                <summary>Matriks kebingungan (1.000 teks)</summary>
                <table className="compact-table mt-sm">
                  <thead>
                    <tr>
                      <th>Aktual \ Prediksi</th>
                      {sentimentLabels.map(l => (
                        <th key={l}>{l}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {evaluationBenchmark1000.confusionMatrix.map((row, rIdx) => (
                      <tr key={rIdx}>
                        <th>{sentimentLabels[rIdx]}</th>
                        {row.map((val, cIdx) => (
                          <td key={cIdx}>
                            {rIdx === cIdx ? <strong>{val}</strong> : val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </Panel>
          </div>

          <Panel
            title={`Kamus Slang & Ungkapan Daerah (${glossary.length} entri)`}
            meta="Digunakan sebagai konteks prompt LLM untuk meningkatkan akurasi sentimen lokal"
          >
            <div className="toolbar">
              <label>
                Cari istilah
                <input
                  value={termQuery}
                  onChange={e => setTermQuery(e.target.value)}
                  placeholder="Mis. matur nuwun, lieur, mantul"
                />
              </label>
            </div>
            <div className="scroll-table">
              <table>
                <thead>
                  <tr>
                    <th>Istilah</th>
                    <th>Bahasa</th>
                    <th>Arti</th>
                    <th>Polaritas</th>
                    <th>Catatan</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGlossary.map(g => (
                    <tr key={g.id}>
                      <td>
                        <strong>{g.term}</strong>
                      </td>
                      <td>{languageLabels[g.language]}</td>
                      <td>{g.meaning}</td>
                      <td>
                        <Badge
                          tone={
                            g.polarity === 'Positif'
                              ? 'ok'
                              : g.polarity === 'Negatif'
                                ? 'danger'
                                : 'neutral'
                          }
                        >
                          {g.polarity}
                        </Badge>
                      </td>
                      <td>{g.sarcasmProne ? 'Sering dipakai sarkastis' : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {caps.canEditGlossary && (
              <form className="record form mt" onSubmit={handleAddGlossary}>
                <h3>Tambah Istilah Kamus</h3>
                <div className="form-grid">
                  <label>
                    Istilah / frasa
                    <input
                      required
                      value={newTerm}
                      onChange={e => setNewTerm(e.target.value)}
                      placeholder="Mis. ora mudeng"
                    />
                  </label>
                  <label>
                    Bahasa
                    <select
                      value={newLang}
                      onChange={e => setNewLang(e.target.value as LanguageCode)}
                    >
                      <option value="jv">Bahasa Jawa</option>
                      <option value="su">Bahasa Sunda</option>
                      <option value="slang">Bahasa Gaul / Slang</option>
                      <option value="id">Bahasa Indonesia</option>
                    </select>
                  </label>
                  <label>
                    Makna
                    <input
                      required
                      value={newMeaning}
                      onChange={e => setNewMeaning(e.target.value)}
                      placeholder="tidak paham"
                    />
                  </label>
                  <label>
                    Polaritas default
                    <select
                      value={newPolarity}
                      onChange={e => setNewPolarity(e.target.value as SlangEntry['polarity'])}
                    >
                      <option>Positif</option>
                      <option>Netral</option>
                      <option>Negatif</option>
                    </select>
                  </label>
                </div>
                <div className="actions">
                  <button className="primary" type="submit">
                    Tambah ke kamus
                  </button>
                </div>
              </form>
            )}
          </Panel>
        </>
      )}
    </>
  );
}
