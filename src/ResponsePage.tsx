import { useState } from 'react';
import { issues,num,signed,type Issue } from './data';
import { commit,newCase,readCases,type Case,type Role } from './responses';
import { Mentions,Panel,type Scope } from './ui';

export function ResponsePage({scope,active,onSelect}:{scope:Scope;active:Issue|null;onSelect:(issue:Issue|null)=>void}) {
  const [role,setRole]=useState<Role>('Analis');
  const [tab,setTab]=useState('Isu negatif');
  const [entries,setEntries]=useState(readCases);
  const record=active&&(entries.find(row=>row.issue.id===active.id)??newCase(active));
  const rows=tab==='Isu negatif'?issues(scope.party,scope.days):entries
    .filter(row=>tab==='Riwayat'||row.status==='Menunggu tinjauan').map(row=>row.issue);
  return <>
    <div className="toolbar">
      <label>Peran demo<select value={role} onChange={e=>{setRole(e.target.value as Role);if(!active)setTab(e.target.value==='Peninjau'?'Menunggu tinjauan':'Isu negatif');}}><option>Analis</option><option>Peninjau</option></select></label>
      {active&&<button className="secondary" onClick={()=>onSelect(null)}>← Daftar isu</button>}
    </div>
    {record?<ResponseDetail key={`${record.issue.id}-${record.history.length}-${role}`} record={record} role={role} onChange={changed=>setEntries(prev=>[changed,...prev.filter(row=>row.issue.id!==changed.issue.id)])}/>:
      <Panel title="Pemantauan isu negatif" meta="Percakapan dan tindakan simulasi">
        <nav className="tabs" aria-label="Daftar isu">{['Isu negatif','Menunggu tinjauan','Riwayat'].map(item=><button key={item} aria-pressed={item===tab} onClick={()=>setTab(item)}>{item}</button>)}</nav>
        <div className="records">{rows.map(issue=><article className="record row" key={issue.id}><div><h3>{issue.title}</h3><p>{issue.problem}</p><small>{num(issue.count)} mention · {issue.channel} · {issue.delta==null?'Pembanding belum tersedia':signed(issue.delta)+' vs periode sebelumnya'} · {entries.find(row=>row.issue.id===issue.id)?.status??'Isu baru'}</small><Mentions items={issue.posts.slice(0,1)}/></div>
          <button className="primary" onClick={()=>onSelect(issue)}>Buka isu</button></article>)}</div>
        {!rows.length&&<p>Belum ada usulan pada tab ini.</p>}
      </Panel>}
  </>;
}
function ResponseDetail({record,role,onChange}:{record:Case;role:Role;onChange:(row:Case)=>void}) {
  const [draft,setDraft]=useState(record.draft);
  const [note,setNote]=useState('');
  const [error,setError]=useState('');
  const send=(command:Parameters<typeof commit>[2])=>{try{onChange(commit(record,role,command));}catch(e){setError(e instanceof Error?e.message:'Perubahan gagal disimpan.');}};
  const canEdit=role==='Analis'&&['Draf','Perlu revisi'].includes(record.status);
  const canReview=role==='Peninjau'&&record.status==='Menunggu tinjauan';
  return <>
    <div className="status-line" role="status"><b>{record.status}</b> · {record.issue.title}</div>
    {error&&<p className="error" role="alert">{error}</p>}
    <div className="overview-layout">
      <Panel title="Temuan dan bukti" meta={`${num(record.issue.count)} mention negatif · ${record.issue.channel}`}><p>{record.issue.problem}</p><Mentions items={record.issue.posts}/></Panel>
      <Panel title="Draf respons" meta="Peragaan di dashboard">
        <div className="form">
          <label>Narasi tanggapan<textarea readOnly={!canEdit} value={draft.narrative} onChange={e=>setDraft({...draft,narrative:e.target.value})}/></label>
          <p>Dasar tanggapan · Pertanyaan dalam sampel unggahan menunjukkan perlunya memperjelas status program.</p>
          <label>Topik alternatif<textarea readOnly={!canEdit} value={draft.alternative} onChange={e=>setDraft({...draft,alternative:e.target.value})}/></label>
          <p>Dasar topik · Sampel percakapan menunjukkan kebutuhan warga akan informasi praktis dan sumber pembaruan.</p>
          {canEdit&&<div className="actions"><button className="secondary" onClick={()=>send({type:'save',draft})}>Simpan draf</button><button className="primary" onClick={()=>send({type:'submit',draft})}>Kirim untuk ditinjau</button></div>}
          {canReview&&<><label>Alasan keputusan<textarea value={note} onChange={e=>setNote(e.target.value)}/></label><div className="actions">
            <button className="primary" onClick={()=>send({type:'approve',note})}>Setujui</button><button className="secondary" onClick={()=>send({type:'revise',note})}>Minta revisi</button><button className="secondary" onClick={()=>send({type:'reject',note})}>Tolak</button>
          </div></>}
          {role==='Analis'&&record.status==='Disetujui'&&<button className="primary" onClick={()=>send({type:'prepare',note:''})}>Tandai siap disimulasikan</button>}
          {role==='Analis'&&record.status==='Siap disimulasikan'&&<><label>Hasil simulasi<textarea value={note} onChange={e=>setNote(e.target.value)}/></label><button className="primary" onClick={()=>send({type:'finish',note})}>Catat hasil simulasi</button></>}
          {record.result&&<p><strong>Hasil simulasi</strong> · {record.result}</p>}
        </div>
      </Panel>
    </div>
    {!!record.history.length&&<Panel title="Riwayat dan versi">
      <ol className="timeline">{record.history.map((item,i)=><li key={i}><b>{item.status}</b> · {item.actor} · {new Date(item.at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})} WIB {item.note&&<p>{item.note}</p>}</li>)}</ol>
      <div className="records">{record.versions.map((version,i)=><details key={i}><summary>Versi {i+1}</summary><p>{version.narrative}</p><p>{version.alternative}</p></details>)}</div>
    </Panel>}
  </>;
}
