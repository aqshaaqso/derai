import { parties } from './catalog';
import geometry from './provinces.json';

export { parties, catalogueSource } from './catalog';
export const provinces = geometry.features.map(feature => ({ id:String(feature.properties.DEMO_ID), name:feature.properties.PROVINSI }));
export const dateLabel = (iso:string) => new Intl.DateTimeFormat('id-ID',{dateStyle:'medium', timeZone:'UTC'}).format(new Date(iso));
export const num = (n:number) => n.toLocaleString('id-ID');
export const pct = (n:number) => n.toLocaleString('id-ID',{style:'percent',maximumFractionDigits:1});
export const signed = (n:number) => (n > 0 ? '+' : '') + pct(n);
export const media = ['Berita daring','X','Instagram','YouTube'] as const;
export const sentimentLabels = ['Positif','Netral','Negatif'] as const;
export const emotionLabels = ['Senang','Netral','Terkejut','Marah','Sedih','Khawatir'] as const;
const emotionBySentiment = [
  [0,0,0,2], // Senang atau terkejut
  [1,1,1,2], // Netral atau terkejut
  [3,3,4,5], // Marah, sedih, atau khawatir
];
export const goals = ['Menjaring aspirasi warga', 'Melaporkan capaian program', 'Memperluas layanan komunitas'];
export const themes = ['Tindak lanjut aspirasi','Transparansi jadwal program','Akses layanan komunitas'];
export const dayMs = 86_400_000;
const end = Date.UTC(2026,10,17);
export const dayAt = (day:number) => new Date(end - (day+1)*dayMs).toISOString().slice(0,10);
export function period(days:number, previous = false) {
  const start = previous ? days : 0;
  return `${dateLabel(dayAt(start + days - 1))} – ${dateLabel(dayAt(start))}`;
}
export function random(text:string) {
  let seed = 2166136261;
  for (const char of text) seed = Math.imul(seed ^ char.charCodeAt(0),16777619);
  seed ^= seed >>> 15;
  seed = Math.imul(seed,2246822519);
  return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296;
}
export const colors = ['#bb8c18','#8a4b21','#cb3542','#e4b934','#007995','#be5d25','#266ecc','#754db5','#894f66','#ee9244','#786744','#317b9d','#a56dba','#1749aa','#f07178','#566cba','#197c55','#338976','#a86b90','#454563','#862d48','#6b951e','#aa7d4c','#607f91'];
export const partyById = (id:number) => parties.find(party=>party.id===id)!;
export type Mention = {id:string; party:number; province:string; day:number; medium:typeof media[number]; reach:number; sentiment:number; emotion:number; topic:number; text:string};
const posts = new Map<string,Mention>();
for (const [index, province] of provinces.entries()) {
  const regionalLeader = index % 7 === 0 ? 14 : [1,2,3,4,5,8,12][index % 7];
  for (const party of parties) {
    if (party.local && province.id !== '11') continue;
    for (let day=0; day<60; day++) {
      const key = `${party.id}-${province.id}-${day}`;
      const count = 1 + Math.floor(random(key)*3) + (party.id === regionalLeader ? 4 : 0);
      for (let item=0; item<count; item++) {
        const id = `m-${key}-${item}`;
        const topic = (item + day + party.id) % themes.length;
        const surge = topic === 0 && day < 12;
        const sentiment = surge && item % 2 === 0 ? 2 : Math.floor(random(id+'sentiment')*3);
        const options = emotionBySentiment[sentiment];
        const emotion = options[Math.floor(random(id+'emotion')*options.length)];
        const text = sentiment === 2
          ? `Akun demo meminta penjelasan tentang ${themes[topic].toLowerCase()} dari ${party.name} di ${province.name}.`
          : `Catatan demo membahas ${themes[topic].toLowerCase()} dari ${party.name} di ${province.name}.`;
        posts.set(id,{id,party:party.id,province:province.id,day,topic,sentiment,emotion,text,medium:media[(item+day)%media.length],
          reach:Math.round((80+random(id+'reach')*900)*(party.id === regionalLeader ? 2 : 1)*(surge ? 1.65 : 1))});
      }
    }
  }
}
export const mentions = [...posts.values()];
export type Metrics = {count:number; exposure:number; sentiments:number[]; emotions:number[]; delta:number|null};
const metrics = new Map<string,Metrics>();
export function summary(party:number, days:number, province=''):Metrics {
  const key = `${party}/${days}/${province}`;
  const cached = metrics.get(key);
  if(cached) return cached;
  let count=0, exposure=0, prior=0;
  const sentiments=[0,0,0];
  const emotions=emotionLabels.map(()=>0);
  for(const post of mentions) {
    if(post.party!==party || (province && post.province!==province)) continue;
    if(post.day<days) {
      count++;
      exposure+=post.reach;
      sentiments[post.sentiment]++;
      emotions[post.emotion]++;
    } else if(post.day<days*2) prior+=post.reach;
  }
  const result = {count,exposure,sentiments,emotions,delta:prior ? (exposure-prior)/prior : null};
  metrics.set(key,result);
  return result;
}
export function provinceRanking(province:string, days:number, includeUnobserved=false) {
  return parties.map(party=>({...party,...summary(party.id,days,province)}))
    .filter(row=>includeUnobserved||row.count>0).sort((a,b)=>b.exposure-a.exposure || a.id-b.id);
}
export function demographics(province:string, days:number) {
  const gender=[0,0,0], age=[0,0,0,0,0,0];
  for (const post of mentions) {
    if(post.province!==province || post.day>=days) continue;
    const g=random(post.id+'gender'), a=random(post.id+'age');
    gender[g < .39 ? 0 : g < .9 ? 1 : 2]++;
    age[Math.min(5,Math.floor(Math.pow(a, 1.4)*6))]++;
  }
  return {gender,age};
}
const givenNames = ['Ari','Nila','Raka','Tara','Maya','Damar'];
const surnames = ['Naratama','Abimaya','Sewandari','Adikara','Prabasari','Arunika','Desantara','Wirasena'];
const memberNames = givenNames.flatMap(given => surnames.map(last => `${given} ${last}`));
const memberRows = new Map<number,ReturnType<typeof buildMembers>>();
export function members(party:number) {
  const existing = memberRows.get(party);
  if (existing) return existing;
  const rows = buildMembers(party);
  memberRows.set(party,rows);
  return rows;
}
const jobs = ['Ketua Umum','Sekretaris Jenderal','Ketua Bidang','Ketua Wilayah','Ketua Cabang','Anggota'];
function buildMembers(party:number) {
  const posts = mentions.filter(post => post.party === party);
  return jobs.map((job,index)=>{
    const id=`member-${party}-${index}`;
    const activities=Array.from({length:3+Math.floor(random(id)*6)},(_,i)=>{
      const activityId=`${id}-${i}`;
      const aligned=random(activityId)>.27;
      return {id:activityId,name:`${themes[(i+index)%3]} · Kegiatan ${i+1}`,goal:goals[(i+index)%3],aligned,
        evidence:aligned ? 'Laporan simulasi mencatat hasil yang sesuai dengan target kegiatan pusat.' : 'Laporan simulasi belum menunjukkan hasil yang memenuhi indikator pusat.'};
    });
    const activityPosts = posts.filter(post => Math.floor(random(post.id+'activity')*jobs.length) === index);
    const before = activityPosts.filter(post => post.day>=30).reduce((sum,post)=>sum+post.reach,0);
    const after = activityPosts.filter(post => post.day<30).reduce((sum,post)=>sum+post.reach,0);
    return {id,name:memberNames[(index+party*7)%memberNames.length],job,unit:index<3?'Pusat':index===3?'Provinsi':index===4?'Kabupaten/Kota':'Cabang',
      activities, aligned:activities.filter(a=>a.aligned).length,before,after,change:before ? (after-before)/before : null};
  });
}
export function issues(party:number,days:number) {
  return themes.map((title,topic)=>{
    const all = mentions.filter(post=>post.party===party && post.topic===topic && post.sentiment===2 && post.day<2*days);
    const current = all.filter(post=>post.day<days).sort((a,b)=>a.day-b.day || a.id.localeCompare(b.id));
    const prior=all.length-current.length;
    const counts=media.map(name=>({name,count:current.filter(post=>post.medium===name).length})).sort((a,b)=>b.count-a.count);
    return {id:`issue-${party}-${topic}`,party,title,problem:`Percakapan simulasi mempertanyakan ${title.toLowerCase()}.`,count:current.length,delta:prior ? (current.length-prior)/prior : null,channel:counts[0].name,posts:current.slice(0,3)};
  }).sort((a,b)=>b.count-a.count);
}
export type Issue = ReturnType<typeof issues>[number];
