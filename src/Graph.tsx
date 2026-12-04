import { useState } from 'react';
import { media, members, partyById, random, themes } from './data';
import { Panel, type Scope } from './ui';

type GraphNode = {id:string;name:string;x:number;y:number};
type Edge = {id:string;from:string;to:string;medium:string;inferred:boolean;relation:string};

function placeNodes(root:{id:string;name:string}, others:{id:string;name:string}[], party:number) {
  return [{...root,x:400,y:198},...others.map((person,i)=>{
    const angle=(i+random(`angle-${party}-${person.id}`)*.18)*2*Math.PI/others.length-Math.PI/2;
    return {...person,x:Math.round(400+Math.cos(angle)*245),y:Math.round(198+Math.sin(angle)*124)};
  })];
}

export function graphData(party:number,person:boolean,targetPerson?:string):{nodes:GraphNode[];edges:Edge[]} {
  if (person) {
    const people=members(party).map(({id,name})=>({id,name}));
    const root=people.find(row=>row.id===targetPerson)??people[0];
    const edges=people.flatMap((from,i)=>people.slice(i+1).flatMap((to,index)=>{
      const j=i+1+index;
      const id=`person-${from.id}-${to.id}`;
      const containsRoot=from.id===root.id || to.id===root.id;
      const connected=j===i+1 || (i===0 && j===people.length-1) || random(id)>.62;
      return containsRoot&&connected ? [{
        id,from:from.id,to:to.id,medium:media[(party+i+j)%media.length],
        inferred:random(id+'-inference')>.72,
        relation:['Bekerja pada program bersama','Berkolaborasi lintas unit','Disebut bersama'][((i+j)*3+party+i)%3],
      }] : [];
    }));
    const endpoints=new Set(edges.flatMap(edge=>[edge.from,edge.to]));
    return {nodes:placeNodes(root,people.filter(row=>row.id!==root.id&&endpoints.has(row.id)),party),edges};
  }
  const labels=[...themes,'Forum warga demo','Laporan kegiatan demo','Redaksi demo'];
  const nodes=placeNodes({id:'target',name:partyById(party).name},labels.map((name,i)=>({id:`n${i}`,name})),party);
  const edges=nodes.slice(1).map((node,i)=>({
    id:`graph-${party}-knowledge-${i}`,
    from:i<3?'target':`n${i-3}`,to:node.id,medium:media[(party+i)%media.length],
    inferred:i>=3&&random(`edge-${party}-${i}`)>.3,
    relation:['Berkaitan dengan','Dibahas di','Didukung oleh'][i%3],
  }));
  return {nodes,edges};
}

export function Graph({scope,person,targetPerson,onPerson}:{scope:Scope;person:boolean;targetPerson:string;onPerson:(id:string)=>void}) {
  const [selected,setSelected]=useState('');
  const {nodes,edges}=graphData(scope.party,person,targetPerson);
  const root=nodes[0];
  const node=(id:string)=>nodes.find(row=>row.id===id)!;
  const selectedNode=nodes.find(row=>row.id===selected)??root;
  const direct=edges.filter(edge=>edge.from===root.id||edge.to===root.id);
  const inspect=edges.find(edge=>edge.id===selected);
  const links=inspect?[inspect]:edges.filter(edge=>edge.from===selectedNode.id||edge.to===selectedNode.id);
  const otherMetrics=person?[['Relasi tercatat',edges.filter(edge=>!edge.inferred).length]]:[['Relasi langsung',direct.length]];
  const stats=[['Simpul dalam jaringan',nodes.length],['Relasi unik',edges.length],...otherMetrics,['Relasi inferensi',edges.filter(edge=>edge.inferred).length]];
  function keyAction(event:React.KeyboardEvent, id:string) {
    if(event.key==='Enter'||event.key===' '){event.preventDefault();setSelected(id);}
  }
  return <>
    <div className="kpis graph-kpis">{stats.map(([label,value])=><div className="panel metric" key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
    <div className="graph-layout">
      <Panel title={person?'Jaringan Antarorang':'Jaringan Isu dan Kegiatan'} meta={`Pusat jaringan · ${root.name} · Data simulasi`} className="graph-canvas-panel">
        <svg className="network" viewBox="0 0 800 390" role="group" aria-label="Graf relasi interaktif">
          {edges.map(edge=>{const a=node(edge.from),b=node(edge.to);return <g key={edge.id} tabIndex={0} role="button" aria-label={`${a.name} · ${edge.relation} · ${b.name}`}
            onClick={()=>setSelected(edge.id)} onKeyDown={event=>keyAction(event,edge.id)}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeWidth="15" stroke="transparent"/><line className={`edge ${edge.inferred?'inferred':''} ${selected===edge.id?'active':''}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y}/>
          </g>;})}
          {nodes.map(n=><g className={`graph-node ${n.id===(selected||root.id)?'active':''}`} key={n.id} tabIndex={0} role="button" aria-label={n.name}
            onClick={()=>setSelected(n.id)} onKeyDown={event=>keyAction(event,n.id)} transform={`translate(${n.x},${n.y})`}>
            <circle r={n.id===root.id?18:13}/><text y="33" textAnchor="middle">{n.name}</text>
          </g>)}
        </svg>
        <p className="muted">Garis putus-putus menunjukkan inferensi.</p>
      </Panel>
      <Panel title={inspect?'Detail Relasi':selectedNode.name} meta="Bukti simulasi" className="graph-detail-panel">
        <div className="graph-detail-scroll" tabIndex={0} role="region" aria-label="Bukti relasi">
        {person&&!inspect&&selectedNode.id!==root.id&&<button className="secondary" onClick={()=>onPerson(selectedNode.id)}>Jadikan pusat jaringan</button>}
        <div className="records">{links.map(edge=>{
          const evidence = edge.inferred
            ? `Sinyal simulasi pada ${edge.medium} menunjukkan kemunculan bersama ${node(edge.from).name} dan ${node(edge.to).name}.`
            : `Catatan simulasi pada ${edge.medium} mencatat ${node(edge.from).name} dan ${node(edge.to).name} dalam konteks relasi ini.`;
          return <details key={edge.id} open={!!inspect||undefined}><summary>{node(edge.from).name} → {node(edge.to).name}</summary>
            <p>{edge.relation} · {edge.medium} · {edge.inferred?'Inferensi':'Relasi tercatat'}</p><p>{evidence}</p><small>{edge.id}</small>
          </details>;
        })}</div>
        {!links.length&&<p>Tidak ada relasi untuk pilihan ini.</p>}
        </div>
      </Panel>
    </div>
  </>;
}
