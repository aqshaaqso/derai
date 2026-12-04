import { useEffect, useRef, useState } from 'react';
import { goals,members,num,partyById,period,provinceRanking,provinces,random,signed } from './data';
import { Panel,type Scope } from './ui';

type Member = ReturnType<typeof members>[number];
type Program = Member['activities'][number];

export function Organization({scope,member,onPerson}:{scope:Scope;member:Member;onPerson:(id:string)=>void}) {
  const rows=members(scope.party);
  return <>
    <Panel title="Anggota dan keselarasan kegiatan" meta={partyById(scope.party).name+' · Urutan jabatan tertinggi · Profil fiktif'}>
      <div className="scroll-table"><table><thead><tr>{['Nama','Jabatan','Unit','Jumlah kegiatan','Kegiatan selaras','Perubahan eksposur teramati'].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{rows.map(row=><tr key={row.id} className={row.id===member.id?'active':''}><th scope="row"><button className="text-button" aria-pressed={row.id===member.id} onClick={()=>onPerson(row.id)}>{row.name}</button></th>
          <td>{row.job}</td><td>{row.unit}</td><td>{row.activities.length}</td><td>{row.aligned} / {row.activities.length}</td><td className={(row.change??0)>=0?'up':'down'}>{row.change==null?'Pembanding belum tersedia':signed(row.change)}</td></tr>)}</tbody></table></div>
    </Panel>
    <Programs key={member.id} member={member}/>
    <Candidates days={scope.days}/>
  </>;
}

function Programs({member}:{member:Member}) {
  const [program,setProgram]=useState<Program|null>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(program && !dialog.current?.open) dialog.current?.showModal();
  },[program]);
  return <Panel title={`Program ${member.name}`} meta={`${member.job} · ${member.unit} · ${member.aligned} dari ${member.activities.length} kegiatan selaras`}>
    <p>Estimasi eksposur konten terkait program berubah dari <strong>{num(member.before)}</strong> menjadi <strong>{num(member.after)}</strong>. Pembanding {period(30,true)} dan {period(30)}.</p>
    <div className="program-grid">{member.activities.map(activity=><button className="program-card" type="button" key={activity.id} aria-label={`Lihat detail program ${activity.name}`}
      onClick={event=>{trigger.current=event.currentTarget;setProgram(activity);}}>
      <span className={`program-status ${activity.aligned?'match':''}`}>{activity.aligned?'Selaras':'Belum selaras'}</span>
      <strong>{activity.name}</strong><span className="program-goal">{activity.goal}</span>
      <span className="program-open">Lihat detail program <span aria-hidden="true">→</span></span>
    </button>)}</div>
    <dialog className="program-dialog" ref={dialog} aria-labelledby="program-title" onClose={()=>{setProgram(null);trigger.current?.focus();}}>
      {program&&<>
        <div className="program-dialog-head"><span className={`program-status ${program.aligned?'match':''}`}>{program.aligned?'Selaras':'Belum selaras'}</span>
          <button type="button" className="secondary" onClick={()=>dialog.current?.close()} autoFocus>Tutup</button></div>
        <h2 id="program-title">{program.name}</h2><p>{member.name} · {member.unit} · Data simulasi</p>
        <dl><dt>Tujuan pusat</dt><dd>{program.goal}</dd><dt>Bukti penilaian</dt><dd>{program.evidence}</dd><dt>ID program</dt><dd>{program.id}</dd></dl>
      </>}
    </dialog>
  </Panel>;
}

function Candidates({days}:{days:number}) {
  const [regional,setRegional]=useState(false);
  const [onlyGap,setOnlyGap]=useState(true);
  const [province,setProvince]=useState('18');
  const options=provinces.map(row=>({...row,rank:provinceRanking(row.id,days).findIndex(p=>p.id===14)+1})).filter(row=>!onlyGap||row.rank>1).sort((a,b)=>a.name.localeCompare(b.name,'id'));
  const selected=options.find(row=>row.id===province)??options[0];
  return <Panel title="Rekomendasi Tokoh · Partai Demokrat" meta="Profil fiktif · Estimasi tambahan eksposur simulasi">
    <div className="toolbar embedded">
      <label>Cakupan<select value={regional?'regional':'national'} onChange={e=>setRegional(e.target.value==='regional')}><option value="national">Nasional</option><option value="regional">Provinsi</option></select></label>
      {regional&&<><label>Provinsi<select value={selected?.id??''} onChange={e=>setProvince(e.target.value)}>{options.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label className="check"><input type="checkbox" checked={onlyGap} onChange={e=>setOnlyGap(e.target.checked)}/>Wilayah yang belum didominasi</label></>}
    </div>
    {regional&&<p>{selected? `Peringkat Demokrat di ${selected.name} · #${selected.rank}`:'Tidak ada provinsi yang cocok.'}</p>}
    {(!regional||selected)&&<div className="candidate-grid">{['Laras Maheswari','Bagas Adinata','Nara Daneswari'].map((name,i)=>{
      const gain=700+Math.floor(random(name+(regional?selected.id:'national'))*(regional?5300:23000));
      return <article className="record" key={name}><h3>{name}</h3><strong className="up">+{num(gain)} estimasi eksposur</strong>
        <p><b>Keselarasan</b> · {goals[i]}.</p>
        <details><summary>Bukti pengalaman simulasi</summary><p>{['Memfasilitasi forum warga serta mendokumentasikan masukan peserta.','Menyusun laporan capaian dan membuka sesi peninjauan program.','Mengelola kegiatan layanan bersama komunitas lintas daerah.'][i]}</p></details>
      </article>;})}</div>}
  </Panel>;
}
