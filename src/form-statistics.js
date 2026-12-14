// Board forms are a second view of covered match outcomes, not extra combat
// counters. Do not merge them into mechanic/source totals.
import './integration.js';
const b=globalThis.DTBridge;
export const boardFormNames=b.boardFormNames,formMetrics=b.formMetrics;
export const abilityFormMetrics=['Abilities declared','Abilities activated','Failed declarations'];
export const formMetricOrder=[...formMetrics,...abilityFormMetrics];
const empty=()=>({games:0,rows:new Map(),changes:new Map()});
export function newFormStats(){return {...empty(),byResult:{wins:empty(),losses:empty(),draws:empty()}};}
export const formResult=(stats,result)=>stats.byResult[result]??stats;
export const decodeForms=(packet,heroes)=>b.decodeForms(packet,heroes);
export const formKey=index=>JSON.stringify(['board-form',index]);
export const formComparisonKey='board-forms';
const rowFor=(out,index,name)=>{let row=out.rows.get(index);if(!row){row={index,name,games:0,totals:{},abilities:new Map()};out.rows.set(index,row);}return row;};
const add=(totals,key,n)=>{totals[key]=(totals[key]??0)+n;};
function collect(out,d,seat,hero){
 const names=boardFormNames[hero];if(!names)return;
 out.games++;
 for(const [s,index,metric,amount] of d.rows){
  if(s!==seat)continue;
  const row=rowFor(out,index,names[index]),key=formMetrics[metric];add(row.totals,key,amount);
  if(key==='Game turns in form')row.games++;
 }
 for(const [s,index,n,declared,activated,failed] of d.abilities){
  if(s!==seat)continue;
  const row=rowFor(out,index,names[index]),name=d.names[n],count=row.abilities.get(name)??[0,0,0];
  [declared,activated,failed].forEach((v,i)=>{count[i]+=v;add(row.totals,abilityFormMetrics[i],v);});row.abilities.set(name,count);
 }
 for(const [s,from,to,count] of d.changes)if(s===seat){
  const key=JSON.stringify([from,to]);out.changes.set(key,(out.changes.get(key)??0)+count);
 }
}
export function accumulateFormStats(out,d,seat,hero,result){
 if(!Object.hasOwn(boardFormNames,hero))return;
 collect(out,d,seat,hero);collect(out.byResult[result],d,seat,hero);
}
export const formEntries=(out,hero)=>(boardFormNames[hero]??[]).map((name,index)=>out.rows.get(index)??{index,name,games:0,totals:{},abilities:new Map()});
export function formTransitions(out,hero){
 const names=boardFormNames[hero]??[];
 return [...out.changes].map(([key,count])=>{const [from,to]=JSON.parse(key);return {from,to,fromName:names[from],toName:names[to],count};}).sort((a,b)=>a.from-b.from||a.to-b.to);
}
export function formValue(row,metric,unit='total'){
 if(!row?.games)return null;
 const value=row.totals[metric]??0;
 if(unit==='total')return value;
 const denominator=unit==='turn'?row.totals['Game turns in form']:row.games;
 return denominator?value/denominator:null;
}
