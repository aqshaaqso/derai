import type { Issue } from './data';
export type Role = 'Analis'|'Peninjau';
export type Status = 'Draf'|'Menunggu tinjauan'|'Perlu revisi'|'Ditolak'|'Disetujui'|'Siap disimulasikan'|'Selesai';
export type Draft = {narrative:string; alternative:string};
export type Case = {
  issue:Issue; status:Status; draft:Draft; versions:Draft[]; result:string;
  history:{actor:Role; status:Status; at:string; note:string}[];
};
type Command = {type:'save'|'submit';draft:Draft}|{type:'approve'|'revise'|'reject'|'prepare'|'finish';note:string};
const key='derai.demo-party.responses.v1';
let fallback:Case[]=[];
let memoryOnly=false;
export function readCases():Case[] {
  if(memoryOnly) return fallback;
  try { return JSON.parse(sessionStorage.getItem(key)??'[]') as Case[]; }
  catch { return fallback; }
}
export function newCase(issue:Issue):Case {
  return {issue,status:'Draf',versions:[],history:[],result:'',draft:{
    narrative:`Kami mencatat pertanyaan mengenai ${issue.title.toLowerCase()}. Tim akan memeriksa catatan program dan menyampaikan pembaruan status berdasarkan temuan yang terverifikasi.`,
    alternative:`Pembaruan layanan · jadwal dan cara memantau ${issue.title.toLowerCase()}.`,
  }};
}
export function commit(entry:Case,role:Role,command:Command) {
  const all=readCases();
  const current=structuredClone(all.find(row=>row.issue.id===entry.issue.id)??entry);
  const editable=['Draf','Perlu revisi'].includes(current.status);
  const demand=(valid:boolean,message:string)=>{if(!valid) throw new Error(message);};
  let note='';
  switch(command.type) {
    case 'save':
    case 'submit':
      demand(role==='Analis'&&editable,'Hanya analis yang dapat menyunting draf dan mengirim revisi.');
      current.draft=command.draft;
      if(command.type==='submit'){
        demand(Object.values(command.draft).every(value=>!!value.trim()),'Isi narasi dan topik alternatif.');
        current.versions.push({...command.draft});
        current.status='Menunggu tinjauan';
      }
      break;
    case 'approve':
    case 'revise':
    case 'reject':
      demand(role==='Peninjau'&&current.status==='Menunggu tinjauan','Keputusan memerlukan peninjau dan draf yang sudah diajukan.');
      note=command.note.trim();
      demand(command.type==='approve'||!!note,'Isi alasan keputusan.');
      current.status=command.type==='approve'?'Disetujui':command.type==='revise'?'Perlu revisi':'Ditolak';
      break;
    case 'prepare':
      demand(role==='Analis'&&current.status==='Disetujui','Tanggapan memerlukan persetujuan sebelum simulasi.');
      current.status='Siap disimulasikan';
      break;
    case 'finish':
      demand(role==='Analis'&&current.status==='Siap disimulasikan','Tandai draf siap disimulasikan terlebih dahulu.');
      note=command.note.trim();
      demand(!!note,'Isi hasil simulasi.');
      current.result=note;
      current.status='Selesai';
      break;
  }
  current.history.push({actor:role,status:current.status,at:new Date().toISOString(),note});
  fallback=[current,...all.filter(row=>row.issue.id!==current.issue.id)];
  try{sessionStorage.setItem(key,JSON.stringify(fallback));}
  catch{memoryOnly=true;}
  return current;
}
