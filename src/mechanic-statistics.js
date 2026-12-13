// Phase 5: aggregate only games with their own complete mechanic packet.
import './integration.js';
import {collectStatusDirections} from './status-statistics.js';
const bridge=globalThis.DTBridge;
export const mechanicCategories=bridge.mechanicCategories,mechanicMetrics=bridge.mechanicMetrics;
const empty=()=>({games:0,turns:0,rows:new Map(),statusRows:new Map()});
export function newMechanicStats(){return {...empty(),byResult:{wins:empty(),losses:empty(),draws:empty()}};}
function collect(out,d,seat,turns,hero){
 collectStatusDirections(out,d,seat,hero,mechanicCategories,mechanicMetrics);
 out.games++;out.turns+=turns;
 const seen=new Set();
 for(const [p,c,n,m,amount,count] of d.rows){
  if(p!==seat)continue;
  const category=mechanicCategories[c],name=d.names[n],metric=mechanicMetrics[m],key=JSON.stringify([category,name]);
  const r=out.rows.get(key)??{category,name,games:0,totals:{},events:{}};
  r.totals[metric]=(r.totals[metric]??0)+amount;r.events[metric]=(r.events[metric]??0)+count;
  if(!seen.has(key)){r.games++;seen.add(key);}
  out.rows.set(key,r);
 }
}
export function accumulateMechanicStats(out,d,seat,turns,result,hero){collect(out,d,seat,turns,hero);collect(out.byResult[result],d,seat,turns,hero);}
export const decodeMechanics=m=>bridge.decodeMechanics(m);
export const mechanicResult=(stats,result)=>stats.byResult[result]??stats;
export function sourceComparison(stats){
 const result=new Map();
 for(const r of stats.rows.values()){
  const totals=result.get(r.category)??{};
  for(const k of ['Damage dealt','Damage received','Damage received (owner unknown)','Self damage','Health restored','Damage prevented'])totals[k]=(totals[k]??0)+(r.totals[k]??0);
  result.set(r.category,totals);
 }
 return mechanicCategories.filter(k=>result.has(k)).map(category=>({category,totals:result.get(category)}));
}
export const rowKey=(category,name)=>JSON.stringify([category,name]);
export function mechanicUtilisation(row){
 // Shared grants and confirmed spends cover different paths, and starting
 // stock/direct grants may exist. Do not present their quotient as a rate.
 const attempts=row?.totals['Roll attempts']??0;
 return attempts?(row.totals['Roll successes']??0)/attempts:null;
}
