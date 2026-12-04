// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { demographics,issues,members,mentions,parties,provinceRanking,provinces,summary } from './data';
import { graphData } from './Graph';
import { commit,newCase,readCases } from './responses';

afterEach(()=>sessionStorage.clear());

it('shares consistent counts, exposure and audience data across views',()=>{
  expect(parties).toHaveLength(24);
  expect(new Set(provinces.map(p=>p.id)).size).toBe(38);
  expect(new Set(mentions.map(post=>post.id)).size).toBe(mentions.length);
  for(const id of ['11','18']){
    const ranking=provinceRanking(id,30);
    expect(ranking.length).toBeGreaterThanOrEqual(10);
    expect(ranking[0].exposure).toBeGreaterThanOrEqual(ranking[1].exposure);
    expect(ranking.find(p=>p.id===14)?.exposure).toBe(summary(14,30,id).exposure);
    const total=ranking.reduce((n,row)=>n+row.count,0);
    expect(demographics(id,30).gender.reduce((a,b)=>a+b,0)).toBe(total);
    expect(demographics(id,30).age.reduce((a,b)=>a+b,0)).toBe(total);
  }
  const current=mentions.filter(p=>p.party===14&&p.day<30).reduce((n,p)=>n+p.reach,0);
  const past=mentions.filter(p=>p.party===14&&p.day>=30).reduce((n,p)=>n+p.reach,0);
  expect(summary(14,30)).toMatchObject({exposure:current,delta:(current-past)/past});
});

it('validates review roles and retains revisions and outcome',()=>{
  const entry=newCase(issues(14,30)[0]);
  const pending=commit(entry,'Analis',{type:'submit',draft:entry.draft});
  expect(()=>commit(entry,'Analis',{type:'submit',draft:entry.draft})).toThrow();
  expect(()=>commit(pending,'Analis',{type:'approve',note:''})).toThrow();
  expect(()=>commit(pending,'Peninjau',{type:'reject',note:'  '})).toThrow();
  expect(()=>commit(pending,'Peninjau',{type:'revise',note:''})).toThrow();
  const revision=commit(pending,'Peninjau',{type:'revise',note:'Perjelas jadwal'});
  const resubmit=commit(revision,'Analis',{type:'submit',draft:{...entry.draft,alternative:'Jadwal dan rujukan'}});
  const approved=commit(resubmit,'Peninjau',{type:'approve',note:''});
  const prepared=commit(approved,'Analis',{type:'prepare',note:''});
  commit(prepared,'Analis',{type:'finish',note:'Simulasi ditinjau'});
  expect(readCases()[0]).toMatchObject({status:'Selesai',result:'Simulasi ditinjau'});
  expect(readCases()[0].versions).toHaveLength(2);
  const other=newCase(issues(14,30)[1]);
  const review=commit(other,'Analis',{type:'submit',draft:other.draft});
  expect(commit(review,'Peninjau',{type:'reject',note:'Bukti kurang'}).status).toBe('Ditolak');
});

it('creates consistent fictional members and graph relations per party',()=>{
  expect(members(14)[0].job).toBe('Ketua Umum');
  expect(members(14).every(m=>m.aligned<=m.activities.length)).toBe(true);
  expect(graphData(14,true)).toEqual(graphData(14,true));
  expect(graphData(14,true)).not.toEqual(graphData(2,true));
  expect(graphData(14,true)).not.toEqual(graphData(14,false));
});

it('centers Person Graph on the selected member and contains only their related people',()=>{
  const people=members(14);
  const target=people[3];
  const graph=graphData(14,true,target.id);
  expect(graph.nodes[0]).toMatchObject({id:target.id,name:target.name,x:400,y:198});
  expect(graph.edges.length).toBeGreaterThan(0);
  expect(graph.edges.every(edge=>edge.from===target.id||edge.to===target.id)).toBe(true);
  expect(graph.nodes.every(node=>people.some(row=>row.id===node.id&&row.name===node.name))).toBe(true);
  expect(graph.nodes.length).toBe(graph.edges.length+1);
});

it('includes all parties in paginated spatial results, with unobserved local parties after observed results',()=>{
  const ranking=provinceRanking('18',30,true);
  expect(ranking).toHaveLength(parties.length);
  expect(ranking[0].id).toBe(provinceRanking('18',30)[0].id);
  for (const row of ranking.slice(-6)) expect(row).toMatchObject({local:true,count:0,exposure:0});
});

it('categorizes each observed mention into one sentiment and one simulated emotion',()=>{
  const result=summary(14,30);
  expect(result.count).toBeGreaterThan(0);
  expect(result.sentiments.reduce((sum,count)=>sum+count,0)).toBe(result.count);
  expect(result.emotions.reduce((sum,count)=>sum+count,0)).toBe(result.count);
  expect(result.emotions.filter(Boolean).length).toBeGreaterThan(3);
});
