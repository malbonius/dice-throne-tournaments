// Phase 5: aggregate only games with their own complete mechanic packet.
import './integration.js';
import {collectStatusDirections,isArmourEffect,armourNames} from './status-statistics.js';
const bridge=globalThis.DTBridge;
export const mechanicCategories=bridge.mechanicCategories,mechanicMetrics=bridge.mechanicMetrics;
const counts=()=>({games:0,turns:0});
const empty=()=>({games:0,turns:0,rows:new Map(),statusRows:new Map(),armourOwn:counts(),armourReceived:counts(),armourStock:new Map()});
export function newMechanicStats(){return {...empty(),byResult:{wins:empty(),losses:empty(),draws:empty()}};}
const addCoverage=(entry,turns)=>{entry.games++;entry.turns+=turns;};
const stockKey=(slot,metric)=>JSON.stringify([slot,metric]);
const armourSlot=name=>name.endsWith('Helmet')?'Helmet':'Shield';
const legacyTier=name=>name==='Helmet tier'||name==='Shield tier';
// New packets include all six starting-stock rows, even when never equipped.
// They mark complete armour-outcome coverage without extending the v1 wire
// format. Old numeric tier rows contain exact endpoint values only.
function prepareArmour(out,d,seat,turns,hero){
 const sourceRows=d.rows,category=mechanicCategories.indexOf('Status effect'),heroCategory=mechanicCategories.indexOf('Hero mechanic');
 const tracked=p=>armourNames.every(name=>sourceRows.some(([s,c,n,m])=>s===p&&c===category&&d.names[n]===name&&m===0));
 const own=tracked(seat),opponent=tracked(1-seat);
 if(own)addCoverage(out.armourOwn,turns);
 if(opponent)addCoverage(out.armourReceived,turns);
 const names=[...d.names],index=name=>{let i=names.indexOf(name);if(i<0){i=names.length;names.push(name);}return i;};
 const rows=sourceRows.filter(([,c,n])=>!(c===heroCategory&&legacyTier(d.names[n])));
 if(hero==='forgemaster'){
  for(const slot of ['Helmet','Shield']){
   const old=sourceRows.filter(([p,c,n,m])=>p===seat&&c===heroCategory&&d.names[n]===slot+' tier'&&m<2);
   for(const metric of [0,1])if(own||old.some(r=>r[3]===metric)){
    const key=stockKey(slot,mechanicMetrics[metric]),coverage=out.armourStock.get(key)??counts();
    addCoverage(coverage,turns);out.armourStock.set(key,coverage);
   }
   // Only exact historical beginning/end tiers can be recovered. Never infer
   // the sequence of crafts or damage from a former numeric tier aggregate.
   if(!own)for(const row of old){
    const tier=row[4];if(tier<0||tier>3)continue;
    for(let i=1;i<=3;i++){
     const observed=old.some(r=>r[4]===i);
     if(observed)rows.push([seat,category,index(['Gold','Diamond','Ultimanium'][i-1]+' '+slot),row[3],Number(tier===i),1]);
    }
   }
  }
 }
 // The mandatory zero endpoint rows are coverage evidence, not evidence of
 // an unused piece. Keep only materials with an actual recorded measurement.
 const present=new Set(rows.filter(([,c,n,,amount])=>c===category&&isArmourEffect(names[n])&&amount>0).map(([p,,n])=>JSON.stringify([p,n])));
 return {names,rows:rows.filter(([p,c,n])=>c!==category||!isArmourEffect(names[n])||present.has(JSON.stringify([p,n])))};
}
function collect(out,d,seat,turns,hero){
 d=prepareArmour(out,d,seat,turns,hero);
 collectStatusDirections(out,d,seat,hero,mechanicCategories,mechanicMetrics);
 out.games++;out.turns+=turns;
 const seen=new Set();
 for(const [p,c,n,m,amount,count] of d.rows){
  if(p!==seat)continue;
  const category=mechanicCategories[c],name=d.names[n],metric=mechanicMetrics[m],key=JSON.stringify([category,name]);
  const r=out.rows.get(key)??{category,name,games:0,totals:{},events:{},metricGames:{}};
  r.totals[metric]=(r.totals[metric]??0)+amount;r.events[metric]=(r.events[metric]??0)+count;r.metricGames[metric]=(r.metricGames[metric]??0)+1;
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

export function mechanicMetricCoverage(out,row,metric){
 if(!isArmourEffect(row?.name))return out;
 if(['Starting stock','Ending stock'].includes(metric))return out.armourStock.get(stockKey(armourSlot(row.name),metric))??counts();
 return metric==='Damage received'||metric==='Damage received (owner unknown)'?out.armourReceived:out.armourOwn;
}
export const mechanicMetricGames=(row,metric)=>isArmourEffect(row?.name)?row.metricGames?.[metric]??0:row?.games??0;
export function heroMechanicEntries(out){
 const rows=new Map([...out.rows.entries()].filter(([,r])=>r.category==='Hero mechanic'));
 for(const r of out.statusRows.values())if(r.direction==='own'&&isArmourEffect(r.name))
   rows.set(rowKey('Status effect',r.name),{...r,category:'Status effect'});
 return rows;
}
