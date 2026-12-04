import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Overview } from './Overview';
import { Spatial } from './Spatial';
import { Organization } from './Organization';
import { ResponsePage } from './ResponsePage';
import { Graph } from './Graph';
import { members,partyById,provinces,type Issue } from './data';
import { PartyPicker } from './ui';
import './styles.css';

const pages = [
  ['Ringkasan','M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'],
  ['Spasial','m3 6 5-3 8 3 5-3v15l-5 3-8-3-5 3Z M8 3v15 M16 6v15'],
  ['Analisis Partai/Organisasi','M4 20V10h4v10 M10 20V4h4v16 M16 20v-7h4v7'],
  ['Usulan & Persetujuan','M5 3h14v18H5z M8 12l3 3 5-6'],
  ['Knowledge Graph','M6 5h.01 M18 6h.01 M12 18h.01 M6 5l12 1-6 12L6 5Z'],
  ['Person Graph','M4 21a8 8 0 0 1 16 0 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z'],
] as const;
type Page=typeof pages[number][0];
const captions:Record<Page,string>={
  'Ringkasan':'Mention, eksposur, dan sentimen setiap partai.',
  'Spasial':'Bandingkan eksposur dan profil audiens di 38 provinsi.',
  'Analisis Partai/Organisasi':'Telusuri kegiatan anggota, keselarasan dengan tujuan pusat, dan rekomendasi tokoh.',
  'Usulan & Persetujuan':'Periksa isu negatif dan tinjau draf respons bersama peninjau.',
  'Knowledge Graph':'Jelajahi hubungan isu, kegiatan, dan sumber per partai.',
  'Person Graph':'Jelajahi hubungan antarorang untuk partai dan orang yang dipilih.',
};
function App() {
  const [view,setView]=useState<Page>('Ringkasan');
  const [detail,setDetail]=useState(false);
  const [party,setParty]=useState(14);
  const [days,setDays]=useState(30);
  const [personId,setPersonId]=useState<string|null>(null);
  const [province,setProvince]=useState('11');
  const [sidebar,setSidebar]=useState(false);
  const [active,setActive]=useState<Issue|null>(null);
  const go=(page:Page)=>{setView(page);setSidebar(false);window.scrollTo(0,0);};
  const select=(issue:Issue|null)=>{
    setActive(issue);
    if(issue)setParty(issue.party);
    window.scrollTo(0,0);
  };
  const scope={party,days};
  const people=members(party);
  const selectedPerson=people.find(row=>row.id===personId)??people[0];
  const selectParty=(id:number|null)=>{
    if (id!==null) {
      setParty(id);
      setPersonId(null);
    }
    if(view==='Ringkasan') setDetail(id!==null);
    if(view==='Usulan & Persetujuan') setActive(null);
    window.scrollTo(0,0);
  };
  const showPerson=view==='Analisis Partai/Organisasi'||view==='Person Graph';
  const showGraph=view==='Knowledge Graph'||view==='Person Graph';
  const list=view==='Ringkasan'&&!detail;
  return <div className="shell">
    <a href="#content" className="skip">Lewati ke konten</a>
    {sidebar&&<button className="shade" aria-label="Tutup menu" onClick={()=>setSidebar(false)}/>}
    <aside className={`sidebar ${sidebar?'open':''}`}>
      <div className="brand"><span aria-hidden="true" className="brand-mark"><i/><i/><i/></span><div><strong>DERAI</strong><small>INTELLIGENCE SYSTEM</small></div></div>
      <p className="nav-label">DASHBOARD DEMO</p>
      <nav aria-label="Navigasi dashboard">{pages.map(([name,icon])=><button key={name} aria-current={name===view?'page':undefined} onClick={()=>{if(name==='Ringkasan')setDetail(false);if(name==='Usulan & Persetujuan')setActive(null);go(name);}}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon}/></svg>{name}</button>)}</nav>
      <div className="sidebar-note"><i/> Data simulasi</div>
    </aside>
    <main className={showGraph?'graph-page':undefined}>
      <header className="topbar"><button className="secondary menu-toggle" aria-label="Menu" aria-expanded={sidebar} onClick={()=>setSidebar(!sidebar)}>☰ <span>Menu</span></button>
        {view==='Spasial' ? <label className="context-control"><span>Provinsi</span>
          <select value={province} onChange={event=>setProvince(event.target.value)}>{[...provinces].sort((a,b)=>a.name.localeCompare(b.name,'id')).map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select>
        </label> : <PartyPicker value={list?null:party} onChange={selectParty} showAll={view==='Ringkasan'}/>}
        {showPerson&&<label className="context-control person-control"><span>Orang</span><select value={selectedPerson.id} onChange={event=>setPersonId(event.target.value)}>
          {people.map(row=><option value={row.id} key={row.id}>{row.name}</option>)}
        </select></label>}
        <label className="period-control">Periode<select value={days} onChange={e=>setDays(Number(e.target.value))}><option value="7">7 hari</option><option value="14">14 hari</option><option value="30">30 hari</option></select></label>
      </header>
      <div id="content" className={`content ${view==='Spasial'?'spatial-content':showGraph?'graph-content':''}`}>
        <header className="page-head">
          <div className="page-kicker"><span>DERAI / {view.toUpperCase()}</span><span className="demo-label">Data simulasi</span></div>
          <h1>{list?'Pusat Analisis Partai':view}</h1>
          {view==='Ringkasan'&&detail ? <p>Partai / Organisasi aktif <strong>{partyById(party).name}</strong></p> : <p>{captions[view]}</p>}
        </header>
        {view==='Ringkasan'&&<Overview scope={scope} detail={detail} onParty={selectParty} onBack={()=>{setDetail(false);window.scrollTo(0,0);}}
          onIssue={issue=>{select(issue);go('Usulan & Persetujuan');}}/>}
        {view==='Spasial'&&<Spatial days={days} province={province} onProvince={setProvince}/>}
        {view==='Analisis Partai/Organisasi'&&<Organization scope={scope} member={selectedPerson} onPerson={setPersonId} key={party}/>}
        {view==='Usulan & Persetujuan'&&<ResponsePage scope={scope} active={active} onSelect={select}/>}
        {showGraph&&<Graph key={`${view}-${party}-${view==='Person Graph'?selectedPerson.id:''}`} scope={scope} person={view==='Person Graph'} targetPerson={selectedPerson.id} onPerson={setPersonId}/>}
      </div>
    </main>
  </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
