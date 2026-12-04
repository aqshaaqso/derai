import { useEffect, useMemo, useRef, useState } from 'react';
import {
  goals,
  idr,
  members,
  num,
  partyById,
  period,
  provinceRanking,
  provinces,
  random,
  signed,
} from './data';
import {
  computeMemberKpis,
  defaultKpiWeights,
  defaultRegistrationsForParty,
  type KpiWeights,
  type MemberRegistration,
} from './analytics';
import { appendAudit, rbacCapabilities, readTenantState, writeTenantState } from './tenant';
import { Badge, Callout, Panel, type Scope } from './ui';

type Member = ReturnType<typeof members>[number];
type Program = Member['activities'][number];

export function Organization({
  scope,
  member,
  onPerson,
  onAudit,
}: {
  scope: Scope;
  member: Member;
  onPerson: (id: string) => void;
  onAudit: () => void;
}) {
  const caps = rbacCapabilities(scope.role);
  const [weights, setWeights] = useState<KpiWeights>(() =>
    readTenantState(scope.tenantId, 'kpiWeights', defaultKpiWeights),
  );
  const [registrations, setRegistrations] = useState<Record<string, MemberRegistration>>(() =>
    readTenantState(
      scope.tenantId,
      `memberReg-${scope.party}`,
      defaultRegistrationsForParty(scope.party),
    ),
  );
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);

  const kpiRows = useMemo(
    () => computeMemberKpis(scope.party, weights, registrations),
    [scope.party, weights, registrations],
  );
  const consentedCount = kpiRows.filter(r => r.reg.consentGiven).length;
  const totalXCostIdr = kpiRows.reduce((s, r) => s + r.monthlyXCostIdr, 0);
  const scoredRows = kpiRows.filter(r => r.kpiScore !== null);
  const avgKpi = scoredRows.length
    ? (scoredRows.reduce((s, r) => s + (r.kpiScore ?? 0), 0) / scoredRows.length).toFixed(1)
    : '—';

  const updateWeights = (next: KpiWeights) => {
    setWeights(next);
    writeTenantState(scope.tenantId, 'kpiWeights', next);
  };

  const saveRegistration = (reg: MemberRegistration, memberName: string) => {
    const next = { ...registrations, [reg.memberId]: reg };
    setRegistrations(next);
    writeTenantState(scope.tenantId, `memberReg-${scope.party}`, next);
    appendAudit(
      scope.tenantId,
      scope.role,
      reg.consentGiven ? 'Simpan persetujuan UU PDP anggota' : 'Cabut persetujuan anggota',
      memberName,
      `Meta: ${reg.metaConnected ? 'Terhubung' : 'Belum'} · X: ${reg.xEnabled ? reg.xHandle : 'Nonaktif'}`,
    );
    onAudit();
    setEditingMemberId(null);
  };

  const editingRow = kpiRows.find(r => r.row.id === editingMemberId);

  return (
    <>
      <Callout title="Fitur 9 · Persetujuan (Consent) UU PDP & Koneksi Akun Anggota" tone="info">
        Sesuai <strong>UU PDP</strong>, organisasi wajib memperoleh <strong>persetujuan tertulis anggota</strong> sebelum
        memantau kinerja digital pribadinya. Anggota tanpa persetujuan disembunyikan skor KPI-nya. Akun Instagram &amp;
        Facebook harus berjenis <strong>Bisnis/Kreator</strong> lewat login Meta; pemantauan akun X menambah biaya baca
        pay-per-use (~US$0,005/post read).
      </Callout>

      <div className="kpis">
        <div className="panel metric">
          <small>Anggota berpersetujuan</small>
          <strong>
            {consentedCount} / {kpiRows.length}
          </strong>
          <small>Wajib consent UU PDP</small>
        </div>
        <div className="panel metric">
          <small>Rata-rata skor KPI</small>
          <strong>{avgKpi} / 100</strong>
          <small>Hanya anggota yang menyetujui</small>
        </div>
        <div className="panel metric">
          <small>Koneksi Meta Bisnis/Kreator</small>
          <strong>
            {kpiRows.filter(r => r.reg.metaConnected).length} / {kpiRows.length}
          </strong>
          <small>IG Business &amp; FB Page</small>
        </div>
        <div className="panel metric">
          <small>Estimasi biaya X API anggota</small>
          <strong>{idr(totalXCostIdr)}/bln</strong>
          <small>Tambahan pay-per-use per akun</small>
        </div>
      </div>

      <Panel
        title="Bobot Skor KPI Organisasi"
        meta={
          caps.canEditWeights
            ? `Total bobot saat ini: ${weights.activity + weights.reach + weights.alignment}% (otomatis dinormalisasi)`
            : 'Hanya Admin Tenant yang dapat mengubah bobot KPI'
        }
      >
        <div className="form-grid">
          <label>
            Konsistensi aktivitas: <strong>{weights.activity}%</strong>
            <input
              type="range"
              min={0}
              max={100}
              disabled={!caps.canEditWeights}
              value={weights.activity}
              onChange={e => updateWeights({ ...weights, activity: Number(e.target.value) })}
            />
          </label>
          <label>
            Jangkauan / eksposur: <strong>{weights.reach}%</strong>
            <input
              type="range"
              min={0}
              max={100}
              disabled={!caps.canEditWeights}
              value={weights.reach}
              onChange={e => updateWeights({ ...weights, reach: Number(e.target.value) })}
            />
          </label>
          <label>
            Kontribusi kampanye / keselarasan: <strong>{weights.alignment}%</strong>
            <input
              type="range"
              min={0}
              max={100}
              disabled={!caps.canEditWeights}
              value={weights.alignment}
              onChange={e => updateWeights({ ...weights, alignment: Number(e.target.value) })}
            />
          </label>
        </div>
      </Panel>

      <Panel
        title="Dasbor KPI & Keselarasan Kegiatan Anggota"
        meta={`${partyById(scope.party).name} · Urutan jabatan tertinggi · Profil fiktif`}
      >
        <div className="scroll-table">
          <table>
            <thead>
              <tr>
                <th>Nama</th>
                <th>Jabatan &amp; Unit</th>
                <th>Persetujuan UU PDP</th>
                <th>Akun Terhubung</th>
                <th>Kegiatan Selaras</th>
                <th>Perubahan Eksposur</th>
                <th>Skor KPI</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {kpiRows.map(({ row, reg, kpiScore, monthlyXCostIdr }) => (
                <tr key={row.id} className={row.id === member.id ? 'active' : ''}>
                  <th scope="row">
                    <button
                      className="text-button"
                      aria-pressed={row.id === member.id}
                      onClick={() => onPerson(row.id)}
                    >
                      {row.name}
                    </button>
                  </th>
                  <td>
                    {row.job}
                    <br />
                    <small>{row.unit}</small>
                  </td>
                  <td>
                    <Badge tone={reg.consentGiven ? 'ok' : 'warn'}>
                      {reg.consentGiven ? 'Disetujui' : 'Menunggu consent'}
                    </Badge>
                  </td>
                  <td>
                    <small>
                      {reg.xEnabled ? `X (${reg.xHandle})` : 'X nonaktif'} ·{' '}
                      {reg.metaConnected ? 'Meta OK' : 'Meta belum'}
                      {monthlyXCostIdr > 0 && (
                        <>
                          <br />~{idr(monthlyXCostIdr)}/bln
                        </>
                      )}
                    </small>
                  </td>
                  <td>
                    {row.aligned} / {row.activities.length}
                  </td>
                  <td className={(row.change ?? 0) >= 0 ? 'up' : 'down'}>
                    {!reg.consentGiven
                      ? 'Terlindungi'
                      : row.change == null
                        ? 'Pembanding belum tersedia'
                        : signed(row.change)}
                  </td>
                  <td>
                    <strong>{kpiScore != null ? kpiScore : '—'}</strong>
                  </td>
                  <td>
                    <button
                      className="secondary"
                      disabled={!caps.canManageConsent}
                      onClick={() => setEditingMemberId(row.id)}
                    >
                      Daftar / Consent
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {editingRow && (
        <ConsentModal
          member={editingRow.row}
          initial={editingRow.reg}
          onClose={() => setEditingMemberId(null)}
          onSave={next => saveRegistration(next, editingRow.row.name)}
        />
      )}

      <Programs key={member.id} member={member} />
      <Candidates partyId={scope.party} days={scope.days} />
    </>
  );
}

function ConsentModal({
  member,
  initial,
  onClose,
  onSave,
}: {
  member: Member;
  initial: MemberRegistration;
  onClose: () => void;
  onSave: (next: MemberRegistration) => void;
}) {
  const [form, setForm] = useState<MemberRegistration>(initial);
  const estCost = form.consentGiven && form.xEnabled ? Math.round(member.estimatedXReadsMonthly * 0.005 * 17_700) : 0;

  return (
    <Panel
      title={`Registrasi Akun & Persetujuan UU PDP · ${member.name}`}
      meta={`${member.job} · ${member.unit}`}
      actions={
        <button className="secondary" onClick={onClose}>
          Tutup
        </button>
      }
    >
      <div className="form">
        <div className="form-grid">
          <label>
            Handle X anggota
            <input
              value={form.xHandle}
              onChange={e => setForm({ ...form, xHandle: e.target.value })}
            />
          </label>
          <label>
            Instagram Bisnis/Kreator (via Meta Login)
            <input
              value={form.igBusinessHandle}
              onChange={e => setForm({ ...form, igBusinessHandle: e.target.value })}
              placeholder="@akun_bisnis"
            />
          </label>
          <label>
            Halaman Facebook (opsional)
            <input
              value={form.fbPageName}
              onChange={e => setForm({ ...form, fbPageName: e.target.value })}
              placeholder="Halaman Resmi Anggota"
            />
          </label>
        </div>
        <label className="check">
          <input
            type="checkbox"
            checked={form.metaConnected}
            onChange={e => setForm({ ...form, metaConnected: e.target.checked })}
          />
          Akun Instagram/Facebook Bisnis/Kreator telah ditautkan via login resmi Meta
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={form.xEnabled}
            onChange={e => setForm({ ...form, xEnabled: e.target.checked })}
          />
          Aktifkan pembacaan unggahan X (±{num(member.estimatedXReadsMonthly)} read/bln · {idr(estCost)}/bln)
        </label>
        <label className="check consent-box">
          <input
            type="checkbox"
            checked={form.consentGiven}
            onChange={e =>
              setForm({
                ...form,
                consentGiven: e.target.checked,
                consentAt: e.target.checked ? new Date().toISOString() : null,
              })
            }
          />
          <span>
            <strong>Persetujuan UU PDP:</strong> Anggota menyatakan setuju secara sadar agar unggahan publik dan metrik
            kinerja digital akun terdaftarnya dipantau untuk penghitungan KPI internal organisasi, dan dapat mencabut
            persetujuan sewaktu-waktu.
          </span>
        </label>
        <div className="actions">
          <button className="primary" onClick={() => onSave(form)}>
            Simpan registrasi &amp; consent
          </button>
          <button className="secondary" onClick={onClose}>
            Batal
          </button>
        </div>
      </div>
    </Panel>
  );
}

function Programs({ member }: { member: Member }) {
  const [program, setProgram] = useState<Program | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (program && !dialog.current?.open) dialog.current?.showModal();
  }, [program]);
  return (
    <Panel
      title={`Program ${member.name}`}
      meta={`${member.job} · ${member.unit} · ${member.aligned} dari ${member.activities.length} kegiatan selaras`}
    >
      <p>
        Estimasi eksposur konten terkait program berubah dari <strong>{num(member.before)}</strong> menjadi{' '}
        <strong>{num(member.after)}</strong>. Pembanding {period(30, true)} dan {period(30)}.
      </p>
      <div className="program-grid">
        {member.activities.map(activity => (
          <button
            className="program-card"
            type="button"
            key={activity.id}
            aria-label={`Lihat detail program ${activity.name}`}
            onClick={event => {
              trigger.current = event.currentTarget;
              setProgram(activity);
            }}
          >
            <span className={`program-status ${activity.aligned ? 'match' : ''}`}>
              {activity.aligned ? 'Selaras' : 'Belum selaras'}
            </span>
            <strong>{activity.name}</strong>
            <span className="program-goal">{activity.goal}</span>
            <span className="program-open">
              Lihat detail program <span aria-hidden="true">→</span>
            </span>
          </button>
        ))}
      </div>
      <dialog
        className="program-dialog"
        ref={dialog}
        aria-labelledby="program-title"
        onClose={() => {
          setProgram(null);
          trigger.current?.focus();
        }}
      >
        {program && (
          <>
            <div className="program-dialog-head">
              <span className={`program-status ${program.aligned ? 'match' : ''}`}>
                {program.aligned ? 'Selaras' : 'Belum selaras'}
              </span>
              <button
                type="button"
                className="secondary"
                onClick={() => dialog.current?.close()}
                autoFocus
              >
                Tutup
              </button>
            </div>
            <h2 id="program-title">{program.name}</h2>
            <p>
              {member.name} · {member.unit} · Data simulasi
            </p>
            <dl>
              <dt>Tujuan pusat</dt>
              <dd>{program.goal}</dd>
              <dt>Bukti penilaian</dt>
              <dd>{program.evidence}</dd>
              <dt>ID program</dt>
              <dd>{program.id}</dd>
            </dl>
          </>
        )}
      </dialog>
    </Panel>
  );
}

function Candidates({ partyId, days }: { partyId: number; days: number }) {
  const [regional, setRegional] = useState(false);
  const [onlyGap, setOnlyGap] = useState(true);
  const [province, setProvince] = useState('18');
  const partyName = partyById(partyId).name;
  const options = provinces
    .map(row => ({
      ...row,
      rank: provinceRanking(row.id, days).findIndex(p => p.id === partyId) + 1,
    }))
    .filter(row => row.rank > 0 && (!onlyGap || row.rank > 1))
    .sort((a, b) => a.name.localeCompare(b.name, 'id'));
  const selected = options.find(row => row.id === province) ?? options[0];

  return (
    <Panel
      title={`Rekomendasi Tokoh · ${partyName}`}
      meta="Dinamis mengikuti partai aktif · Profil fiktif · Estimasi tambahan eksposur simulasi"
    >
      <div className="toolbar embedded">
        <label>
          Cakupan
          <select
            value={regional ? 'regional' : 'national'}
            onChange={e => setRegional(e.target.value === 'regional')}
          >
            <option value="national">Nasional</option>
            <option value="regional">Provinsi</option>
          </select>
        </label>
        {regional && (
          <>
            <label>
              Provinsi
              <select value={selected?.id ?? ''} onChange={e => setProvince(e.target.value)}>
                {options.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={onlyGap}
                onChange={e => setOnlyGap(e.target.checked)}
              />
              Wilayah yang belum didominasi
            </label>
          </>
        )}
      </div>
      {regional && (
        <p>
          {selected
            ? `Peringkat ${partyName} di ${selected.name} · #${selected.rank}`
            : 'Tidak ada provinsi yang cocok.'}
        </p>
      )}
      {(!regional || selected) && (
        <div className="candidate-grid">
          {['Laras Maheswari', 'Bagas Adinata', 'Nara Daneswari'].map((name, i) => {
            const gain =
              700 +
              Math.floor(
                random(`${partyId}-${name}-${regional ? selected.id : 'national'}`) *
                  (regional ? 5300 : 23000),
              );
            return (
              <article className="record" key={name}>
                <h3>{name}</h3>
                <strong className="up">+{num(gain)} estimasi eksposur</strong>
                <p>
                  <b>Keselarasan</b> · {goals[i]}.
                </p>
                <details>
                  <summary>Bukti pengalaman simulasi</summary>
                  <p>
                    {
                      [
                        'Memfasilitasi forum warga serta mendokumentasikan masukan peserta.',
                        'Menyusun laporan capaian dan membuka sesi peninjauan program.',
                        'Mengelola kegiatan layanan bersama komunitas lintas daerah.',
                      ][i]
                    }
                  </p>
                </details>
              </article>
            );
          })}
        </div>
      )}
    </Panel>
  );
}
