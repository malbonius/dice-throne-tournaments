// Qualification is explicit and auditable; stages form a dependency tree.
import {FORMATS,bracketSeedSlots} from './formats.js';
import {standings,groupComplete} from './swiss.js';
const fail=(ok,msg)=>{if(!ok)throw Error(msg);};
export const stageEntrants=s=>s.groups.flatMap(g=>g.entrantIds);
export const latestStage=t=>t.stages.at(-1);
export const childrenOf=(t,s)=>t.stages.filter(x=>x.qualification?.sourceStageId===s.id);
export const stageLocked=(t,s)=>childrenOf(t,s).length>0;
export const remainingEntrants=(t,s)=>stageEntrants(s).filter(id=>!childrenOf(t,s).some(x=>x.qualification.selectedIds.includes(id)));
export const CARRY_MODES=['reset','points','bonus','seeding'];
export const knockoutByePriorities=[
 ['seedOrder','Highest seeds','The highest seeds receive any byes needed to fill the bracket.'],
 ['winners','Group winners, then points','First-place qualifiers get priority. Rank each tier by total points, then Health differential.'],
 ['topTwo','Group top two, then points','First places take priority, then second places, then everyone else. Rank each tier by total points, then Health differential.'],
 ['points','Points and Health differential','Rank all qualifiers for byes by total points, then Health differential.']
];
export function validateKnockoutSeeding(seeding){
 fail(seeding&&typeof seeding.separateWinners==='boolean'&&knockoutByePriorities.some(([id])=>id===seeding.byePriority),
  'Invalid knockout seeding options.');
}
export function qualificationBracketSeeds(records,{byePriority,separateWinners}){
 const slots=bracketSeedSlots(records.length),byeCount=slots.length-records.length;
 let seeds=[...records];
 if(byeCount&&byePriority!=='seedOrder'){
  const tier=({rank})=>byePriority==='winners'?Math.min(rank,2):byePriority==='topTwo'?Math.min(rank,3):0;
  const health=r=>r.healthComplete&&r.played?r.healthDifferential:-Infinity;
  const byes=[...records].sort((a,b)=>tier(a)-tier(b)||b.points-a.points||health(b)-health(a)).slice(0,byeCount);
  const byeIds=new Set(byes.map(r=>r.id));
  seeds=[...byes,...records.filter(r=>!byeIds.has(r.id))];
 }
 if(separateWinners){
  const winnersTogether=[],otherPairs=[];
  for(let i=0;i<slots.length;i+=2){
   const a=slots[i]-1,b=slots[i+1]-1;
   if(a>=seeds.length||b>=seeds.length)continue;
   const winners=Number(seeds[a].rank===1)+Number(seeds[b].rank===1);
   if(winners===2)winnersTogether.push(Math.max(a,b));
   if(winners===0)otherPairs.push(Math.max(a,b));
  }
  // Each swap separates one pair of winners without changing the bye recipients.
  for(const [i,a] of winnersTogether.entries()){
   const b=otherPairs[i];
   if(b===undefined)break;
   [seeds[a],seeds[b]]=[seeds[b],seeds[a]];
  }
 }
 return seeds.map(r=>r.id);
}
export function startingPoints(records,carry){
 if(!carry||!CARRY_MODES.includes(carry.mode)||!Number.isFinite(carry.bonus??0)||(carry.bonus??0)<0)throw Error('Invalid carry-over settings.');
 const max=Math.max(...records.map(r=>r.rank));
 return Object.fromEntries(records.map(r=>[r.id,carry.mode==='points'?r.points:carry.mode==='bonus'?(max-r.rank)*(carry.bonus??0):0]));
}
export function validateAdvancePlan(s,p){
 fail(p&&typeof p.name==='string'&&p.name.trim()&&p.name.length<=120&&p.policy&&['top','bottom','percent','points','wins','manual'].includes(p.policy.mode),'Invalid stage plan.');
 const q=p.policy;fail(Number.isInteger(q.wildcards??0)&&(q.wildcards??0)>=0&&(q.wildcards??0)<=stageEntrants(s).length,'Invalid wildcard count.');
 if(['top','bottom'].includes(q.mode))fail(s.groups.every(g=>Number.isInteger(q.counts?.[g.id])&&q.counts[g.id]>=0&&q.counts[g.id]<=g.entrantIds.length),'Invalid planned quota.');
 if(q.mode==='percent')fail(Number.isFinite(q.percent)&&q.percent>=0&&q.percent<=100,'Invalid planned percentage.');
 if(['points','wins'].includes(q.mode))fail(Number.isFinite(q.threshold)&&(q.mode!=='wins'||Number.isInteger(q.threshold)&&q.threshold>=0),'Invalid planned threshold.');
 fail(Object.hasOwn(FORMATS,p.format??'swiss'),'Invalid planned format.');
 if(p.format==='knockout')fail(['reset','seeding'].includes(p.carry?.mode),'Knockout stages cannot carry points.');
 if(p.knockoutSeeding!==undefined){
  fail(p.format==='knockout','Knockout seeding requires a knockout stage.');
  validateKnockoutSeeding(p.knockoutSeeding);
 }
 startingPoints([{id:'test',rank:1,points:0}],p.carry);
 fail(Number.isInteger(p.rounds)&&p.rounds>=0&&p.rounds<=45&&((p.format??'swiss')==='swiss'||p.rounds===0),'Enter 0 (automatic) or 1–45 planned rounds.');return p;
}
export const stageComplete=(s,m)=>s.groups.length>0&&s.groups.every(g=>groupComplete(g,m));
export const stageMatches=(s,m)=>m.filter(x=>x.context?.stageId===s.id);
export function stageView(t,s=latestStage(t)){
 return {...t,entrantIds:s.qualification?.selectedIds??t.entrantIds,stages:[s],status:stageLocked(t,s)?'archived':s.configurationPending?'draft':t.status};
}
export function qualificationRows(s,m){return s.groups.flatMap(g=>standings(g,s.rules,m,s.rules.crossGroup?s.groups:[g]).map(r=>({...r,groupId:g.id,groupName:g.name,roundCount:g.roundCount,pointsPerRound:r.points/g.roundCount})));}
export function qualificationPlan(s,m,policy){
 fail(stageComplete(s,m),'Complete every group in this stage before qualifying characters.');
 const rows=qualificationRows(s,m),selected=[],ties=[];
 const pick=(rs,n,label,metric)=>{fail(Number.isInteger(n)&&n>=0&&n<=rs.length,'Invalid qualification count for '+label+'.');if(!n)return;if(n===rs.length){selected.push(...rs);return;}const boundary=metric(rs[n-1]),sure=rs.filter(r=>metric(r)<boundary-1e-9),tied=rs.filter(r=>Math.abs(metric(r)-boundary)<1e-9);selected.push(...sure);const slots=n-sure.length;if(tied.length===slots)selected.push(...tied);else ties.push({label,slots,ids:tied.map(r=>r.id)});};
 fail(['top','percent','points','wins','bottom','manual'].includes(policy.mode),'Unknown qualification method.');
 if(policy.mode==='manual')return {rows,selectedIds:[],ties:[]};
 if(policy.mode==='points'||policy.mode==='wins'){fail(Number.isFinite(policy.threshold)&&(policy.mode!=='wins'||Number.isInteger(policy.threshold)&&policy.threshold>=0),'Invalid qualification threshold.');selected.push(...rows.filter(r=>r[policy.mode]>=policy.threshold));}
 else for(const g of s.groups){const rs=rows.filter(r=>r.groupId===g.id);let n=policy.mode==='percent'?Math.ceil(rs.length*policy.percent/100):policy.counts?.[g.id];if(policy.mode==='percent')fail(Number.isFinite(policy.percent)&&policy.percent>=0&&policy.percent<=100,'Enter a percentage from 0 to 100.');if(policy.mode==='bottom')pick([...rs].reverse(),n,g.name,r=>-r.rank);else pick(rs,n,g.name,r=>r.rank);}
 const wild=policy.wildcards??0;fail(Number.isInteger(wild)&&wild>=0,'Invalid wildcard count.');
 if(wild){fail(!ties.length,'Resolve group cutoff ties first (use manual selection to combine with wildcards).');const rest=rows.filter(r=>!selected.includes(r)).sort((a,b)=>b.pointsPerRound-a.pointsPerRound);pick(rest,wild,'Wildcards',r=>-r.pointsPerRound);}
 return {rows,selectedIds:selected.map(r=>r.id),ties};
}
export function resolveQualification(s,m,policy,ids){
 const p=qualificationPlan(s,m,policy),chosen=new Set(ids);fail(Array.isArray(ids)&&chosen.size===ids.length&&ids.length>=2&&ids.every(h=>p.rows.some(r=>r.id===h)),'Select at least two unique eligible characters.');
 if(policy.mode!=='manual'){const allowed=new Set([...p.selectedIds,...p.ties.flatMap(t=>t.ids)]);fail(ids.every(h=>allowed.has(h))&&p.selectedIds.every(h=>chosen.has(h))&&p.ties.every(t=>t.ids.filter(h=>chosen.has(h)).length===t.slots),'Select the required qualifiers and resolve each cutoff tie.');}
 return p.rows.filter(r=>chosen.has(r.id)).map(r=>({id:r.id,groupId:r.groupId,rank:r.rank,points:r.points,wins:r.wins,roundCount:r.roundCount}));
}
