// Phase 5: aggregate only games with their own complete mechanic packet.
import './integration.js';
import {collectStatusDirections,isArmourEffect,armourNames} from './status-statistics.js';
const bridge=globalThis.DTBridge;
export const mechanicCategories=bridge.mechanicCategories,mechanicMetrics=Object.freeze([...bridge.mechanicMetrics,'Damage reduced','Own attack damage reduced']);
export const reductionMetric=metric=>metric==='Damage reduced'||metric==='Own attack damage reduced';
export const reductionEffect=name=>bridge.reductionKinds.includes(name);
const counts=()=>({games:0,turns:0});
const empty=()=>({games:0,turns:0,rows:new Map(),statusRows:new Map(),armourOwn:counts(),armourReceived:counts(),armourStock:new Map(),windShearPrevention:counts(),tokenAudit:counts(),reductionCoverage:counts()});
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
// Metrics whose attribution changed. Historic named totals remain visible;
 // rates divide only audited outcomes by games with complete new instrumentation.
const bonus='Bonus damage (nominal)',prevent='Damage prevented',nominal='Prevention (nominal)',cp='CP gained',draw='Cards drawn';
const auditMetrics={
 'Skyward':['Damage dealt','Damage received','Damage received (owner unknown)','Self damage',prevent,nominal,bonus,'Roll attempts','Roll successes'],
 'Chi':[nominal],'Retribution':[bonus],'Vibranium Suit':[prevent,nominal],'Force Field':[prevent],'RPS':[prevent,nominal,bonus],'Shadows':[prevent],
 'Bolsterate':[prevent,nominal],'Punchify':[bonus],'Cleansitude':['Health restored'],
 'Ionic Energy (1)':[bonus],'Ionic Energy (2)':[bonus],'Crackle':[bonus],'Flame Blast':[bonus],
 'Rage':[bonus,draw],'Blood Power':[bonus,draw],'Strength of the Mountain':[bonus],'Strength of the Ocean':[cp],
 'Prey':[bonus],'Grim Pursuit':[bonus],'Sneak Attack':[bonus],'Reload':[bonus],'Cosmic Ray':[bonus],'Back Strike':[bonus],
 'Kinetic Energy':[bonus],'Targeted':[bonus],'Focus Fire':[bonus],'Bounty':[bonus],
 'Guard Break':['Roll attempts','Roll successes'],'Influence':['Roll attempts lost'],'Tactical Advantage':[cp,draw],
 'Combo':['Extra roll phases'],'Déjà Vu':['Extra roll phases'],'Glide':['Extra roll phases'],
 'Charged Gem':[cp],'Acuity':[cp],'Bag of Tricks':[cp],'Cloudy!':['Damage dealt','Damage received','Self damage','Damage received (owner unknown)'],
 'Invulnerability!':[prevent],'Astonishing Recovery':['Health restored']
};
export const auditedTokenMetric=(name,metric)=>Object.hasOwn(auditMetrics,name)&&auditMetrics[name].includes(metric);
export function mechanicMetricAmount(row,metric,unit='game'){
 if(!Object.hasOwn(row?.totals??{},metric))return null;
 return unit!=='total'&&auditedTokenMetric(row.name,metric)?row.auditTotals?.[metric]??0:row.totals[metric];
}
function collect(out,d,seat,turns,hero){
 out.hero=hero;
 if(d.reductionCovered)addCoverage(out.reductionCoverage,turns);
 if(d.names.includes('Coverage: Wind Shear prevention v1'))addCoverage(out.windShearPrevention,turns);
 const audited=d.names.includes('Coverage: token outcome audit v1');
 if(audited)addCoverage(out.tokenAudit,turns);
 // Correct only unambiguous historical labels, retaining raw saved packets.
 const status=mechanicCategories.indexOf('Status effect'),mixed=mechanicCategories.indexOf('Mixed / unclassified'),heroCat=mechanicCategories.indexOf('Hero mechanic');
 const names=[...d.names],index=name=>{let i=names.indexOf(name);if(i<0){i=names.length;names.push(name);}return i;};
 d={names,rows:d.rows.map(row=>{
  const [p,c,n,m,amount,count]=row,name=d.names[n],metric=mechanicMetrics[m];
  if(c===status&&name==='Charged Gem'&&metric==='Health restored')return [p,status,index('Sun Marked'),m,amount,count];
  if(['Damage dealt','Damage received','Damage received (owner unknown)','Self damage'].includes(metric)){
   if(c===mixed&&name==='Wind Shear')return [p,status,n,m,amount,count];
   if(c===mixed&&name==='Terrorize')return [p,status,index('Dreadful'),m,amount,count];
   if(c===heroCat&&name==='Nanobot'||c===status&&name==='Nanites')return [p,status,index('Nanite'),m,amount,count];
  }
  return row;
 })};
 d=prepareArmour(out,d,seat,turns,hero);
 collectStatusDirections(out,d,seat,hero,mechanicCategories,mechanicMetrics,audited);
 out.games++;out.turns+=turns;
 const seen=new Set(),seenMetric=new Set();
 for(const [p,c,n,m,amount,count] of d.rows){
  if(p!==seat)continue;
  const category=mechanicCategories[c],name=d.names[n],metric=mechanicMetrics[m],key=JSON.stringify([category,name]);
  const r=out.rows.get(key)??{category,name,games:0,totals:{},events:{},metricGames:{},auditTotals:{},auditMetricGames:{}};
  r.totals[metric]=(r.totals[metric]??0)+amount;r.events[metric]=(r.events[metric]??0)+count;const meter=JSON.stringify([key,metric]);if(audited)r.auditTotals[metric]=(r.auditTotals[metric]??0)+amount;if(!seenMetric.has(meter)){r.metricGames[metric]=(r.metricGames[metric]??0)+1;if(audited)r.auditMetricGames[metric]=(r.auditMetricGames[metric]??0)+1;seenMetric.add(meter);}
  if(!seen.has(key)){r.games++;seen.add(key);}
  out.rows.set(key,r);
 }
}
export function accumulateMechanicStats(out,d,seat,turns,result,hero){collect(out,d,seat,turns,hero);collect(out.byResult[result],d,seat,turns,hero);}
// Project the single recorded ledger to two distinct perspectives. The
// original mechanic packet and wire metric indices are never modified.
export function decodeMechanics(m, reductions){
 const d=bridge.decodeMechanics(m);
 if(reductions===undefined)return d;
 const names=[...d.names],rows=[...d.rows],cat=mechanicCategories.indexOf('Status effect');
 const index=name=>{let i=names.indexOf(name);if(i<0){i=names.length;names.push(name);}return i;};
 for(const [attacker,kind,amount,count] of bridge.decodeReductions(reductions)){
  const n=index(bridge.reductionKinds[kind]);
  rows.push([attacker,cat,n,mechanicMetrics.indexOf('Own attack damage reduced'),amount,count]);
  rows.push([1-attacker,cat,n,mechanicMetrics.indexOf('Damage reduced'),amount,count]);
 }
 return {names,rows,reductionCovered:true};
}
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
 if(reductionMetric(metric))return out.reductionCoverage;
 if(auditedTokenMetric(row?.name,metric))return out.tokenAudit;
 if(row?.name==='Wind Shear'&&['Damage prevented','Prevention (nominal)'].includes(metric))return out.windShearPrevention;
 if(!isArmourEffect(row?.name))return out;
 if(['Starting stock','Ending stock'].includes(metric))return out.armourStock.get(stockKey(armourSlot(row.name),metric))??counts();
 return metric==='Damage received'||metric==='Damage received (owner unknown)'?out.armourReceived:out.armourOwn;
}
export const mechanicMetricGames=(row,metric,unit='game')=>auditedTokenMetric(row?.name,metric)?(unit==='total'?row?.metricGames?.[metric]:row?.auditMetricGames?.[metric])??0:(reductionMetric(metric)||isArmourEffect(row?.name)||row?.name==='Wind Shear')?row.metricGames?.[metric]??0:row?.games??0;
export function heroMechanicEntries(out){
 const rows=new Map([...out.rows.entries()].filter(([,r])=>r.category==='Hero mechanic'));
 for(const r of out.statusRows.values())if(r.direction==='own'&&isArmourEffect(r.name)||out.hero==='artificer'&&r.direction==='inflicted'&&r.name==='Nanite')
   rows.set(rowKey('Status effect',r.name),{...r,category:'Status effect'});
 return rows;
}

// Global mechanic comparisons use a single comparable measure at a time.
// Stocks, balance units and board-form IDs are not effectiveness measures.
export const mechanicPerformanceMetrics={
 outcomes:[
  ['Damage dealt','Settled damage dealt'],['Damage prevented','Damage prevented'],['Health restored','Health restored'],
  ['CP gained','CP gained'],['Cards drawn','Cards drawn'],['Health transferred in','Health transferred in'],
  ['Health transferred out','Health transferred out'],['Abilities blocked','Abilities blocked'],
  ['Inflicted (known grant)','Known effects inflicted'],['Statuses removed','Statuses removed'],
  ['Dice rerolled','Dice rerolled'],['Extra roll phases','Extra roll phases'],['Roll attempts lost','Roll attempts lost'],
  ['Damage received','Damage received'],['Self damage','Self damage']
 ],
 nominal:[['Bonus damage (nominal)','Nominal damage bonuses'],['Prevention (nominal)','Nominal prevention']],
 activity:[['Roll success rate','Roll success rate (%)'],['Roll attempts','Roll attempts'],['Roll successes','Roll successes'],
  ['Confirmed spends','Confirmed resource units spent'],['Observed increase','Observed resource units gained'],
  ['Observed decrease','Observed resource units lost'],['Shared grants','Recorded resource grants (units)']]
};
export const mechanicPerformanceKey=(hero,key)=>JSON.stringify([hero,key]);
const ratio=(amount,count)=>count?amount/count:null;
export function mechanicPerformanceValue(out,row,metric,unit='game'){
 const rate=metric==='Roll success rate';
 const audited=auditedTokenMetric(row.name,metric)||rate&&(auditedTokenMetric(row.name,'Roll attempts')||auditedTokenMetric(row.name,'Roll successes'));
 if(rate){
  const totals=audited?row.auditTotals:row.totals,attempts=totals?.['Roll attempts']??0;
  if(!attempts)return null;
  const coverage=audited?out.tokenAudit:mechanicMetricCoverage(out,row,'Roll attempts');
  if(!coverage.games)return null;
  return {value:100*(totals?.['Roll successes']??0)/attempts,amount:totals?.['Roll successes']??0,attempts,coverage,
   metricGames:(audited?row.auditMetricGames:row.metricGames)?.['Roll attempts']??0,audited};
 }
 const amount=mechanicMetricAmount(row,metric,unit);
 if(amount===null)return null;
 const coverage=audited&&unit==='total'?out:mechanicMetricCoverage(out,row,metric);
 if(!coverage.games)return null;
 const value=unit==='total'?amount:unit==='turn'?ratio(amount,coverage.turns):ratio(amount,coverage.games);
 if(!Number.isFinite(value))return null;
 return {value,amount,coverage,metricGames:(audited&&unit!=='total'?row.auditMetricGames:row.metricGames)?.[metric]??0,audited};
}
export function mechanicPerformanceRows(entries,metric,unit='game',{minimum=1,minRolls=1}={}){
 const rows=[];
 for(const {r,out} of entries)for(const [key,row] of heroMechanicEntries(out)){
  const sample=mechanicPerformanceValue(out,row,metric,unit);
  if(!sample||sample.coverage.games<minimum||metric==='Roll success rate'&&sample.attempts<minRolls)continue;
  rows.push({id:r.id,key:mechanicPerformanceKey(r.id,key),sourceKey:key,name:row.name,...sample});
 }
 return rows.sort((a,b)=>b.value-a.value||b.metricGames-a.metricGames||b.coverage.games-a.coverage.games||a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
}
