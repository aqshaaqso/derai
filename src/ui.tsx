import type { ReactNode } from 'react';
import { dayAt,dateLabel,num,parties,sentimentLabels,type Mention } from './data';

export type Scope = {party:number; days:number};
export function Panel({title,meta,children,actions,className=''}:{title:string;meta?:string;children:ReactNode;actions?:ReactNode;className?:string}) {
  return <section className={`panel ${className}`}><header className="panel-header"><div><h2>{title}</h2>{meta && <p>{meta}</p>}</div>{actions}</header>{children}</section>;
}
export function PartyPicker({value,onChange,showAll=false}:{value:number|null;onChange:(id:number|null)=>void;showAll?:boolean}) {
  return <label className="context-control">
    <span>Partai / Organisasi</span>
    <select value={value??''} onChange={event=>onChange(event.target.value ? Number(event.target.value) : null)}>
      {showAll&&<option value="">Semua partai</option>}
      {parties.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
  </label>;
}
export function Mentions({items}:{items:Mention[]}) {
  return <div className="records">{items.map(row=><details key={row.id}>
    <summary>{row.medium} · {dateLabel(dayAt(row.day))} · {sentimentLabels[row.sentiment]}</summary>
    <p>{row.text}</p><small>Estimasi jangkauan {num(row.reach)} · {row.id}</small>
  </details>)}{!items.length && <p>Belum ada mention dalam cakupan ini.</p>}</div>;
}
