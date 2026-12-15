// Derived only from completed, non-excluded games. Numerators and denominators
// are joined before aggregation, never divided by unrelated historical plays.
import {ultimateNames,upgradeAliases} from './ability-catalogue.js';
import {defenceResult,defenceRate,defenceCombined,defenceFormName,defenceKey} from './defence-statistics.js';
const scope=()=>({games:0,turns:0,rows:new Map()});
export const newAbilityStats=()=>({...scope(),byResult:{wins:scope(),losses:scope(),draws:scope()}});
export const abilityResult=(out,result)=>out.byResult[result]??out;
const category=globalThis.DTBridge.mechanicCategories.indexOf('Offensive ability (combined)');
const metrics=globalThis.DTBridge.mechanicMetrics;
const metricNames=['Damage dealt','Health restored','CP gained'];
const newSample=()=>({amount:0,activations:0,games:0});
const abilityRow=name=>({name,declared:0,activated:0,failed:0,games:0,activatedGames:0,outcomes:Object.fromEntries(metricNames.map(m=>[m,newSample()]))});
export const isUltimate=(hero,name)=>(ultimateNames[hero]??[]).includes(name);
const unknown=name=>name==='Other abilities'||name==='Unknown';
function matchSource(hero,label,active){
 // An exact declaration wins only when there is no competing active alias.
 const candidates=[...new Set([label,...(upgradeAliases[hero]?.[label]??[])])].filter(n=>active.has(n));
 return candidates.length===1?{name:candidates[0],candidates}:{name:null,candidates};
}
function gameAttribution(hero,player,seat,detail,mechanics){
 const active=new Set(player.abilities.filter(([,d,a])=>a>0).map(([n])=>n));
 const observed=Object.fromEntries(metricNames.map(m=>[m,new Map()]));
 const uncertain=Object.fromEntries(metricNames.map(m=>[m,new Set()]));
 // Event ledger records settled primary damage including explicit zero results.
 // The mechanic ledger can recover older positive source data but is not added
 // to the same event source a second time.
 const perSource=new Map();
 for(const [victim,owner,kind,s,gross,resolved] of detail?.damage??[])if(owner===seat&&victim===1-seat&&kind===0){
  const label=detail.sources[s];perSource.set(label,(perSource.get(label)??0)+resolved);
 }
 for(const [p,c,n,m,amount] of mechanics?.rows??[])if(p===seat&&c===category&&metricNames.includes(metrics[m])){
  const label=mechanics.names[n],metric=metrics[m];
  if(metric==='Damage dealt'&&perSource.has(label))continue;
  if(metric==='Damage dealt')perSource.set(label,amount);
  else credit(metric,label,amount);
 }
 for(const [label,amount] of perSource)credit('Damage dealt',label,amount);
 function credit(metric,label,amount){
  const match=matchSource(hero,label,active);
  if(match.name&&!unknown(match.name))observed[metric].set(match.name,(observed[metric].get(match.name)??0)+amount);
  else for(const candidate of match.candidates.length?match.candidates:active)uncertain[metric].add(candidate);
 }
 return {observed,uncertain,detailCovered:!!detail,healingCovered:!!mechanics,cpCovered:!!mechanics?.names.includes('Coverage: direct offensive CP v1')};
}
function accumulate(out,player,data){
 out.games++;out.turns+=player.turnsTaken;
 for(const [name,declared,activated,failed] of player.abilities){
  if(unknown(name)||!declared&&!activated&&!failed)continue;
  const row=out.rows.get(name)??abilityRow(name);row.declared+=declared;row.activated+=activated;row.failed+=failed;row.games++;if(activated)row.activatedGames++;
  if(activated)for(const metric of metricNames){
   const {observed,uncertain,detailCovered,healingCovered,cpCovered}=data;
   // Primary damage is supported by the event ledger; named healing by
   // the mechanic ledger. Only explicit legacy CP or newly covered direct
   // CP can be compared. Ambiguous identities never contribute a rate.
   const covered=observed[metric].has(name)||metric==='Damage dealt'&&detailCovered||metric==='Health restored'&&healingCovered||metric==='CP gained'&&cpCovered;
   if(!covered||uncertain[metric].has(name))continue;
   const m=row.outcomes[metric];m.amount+=observed[metric].get(name)??0;m.activations+=activated;m.games++;
  }
  out.rows.set(name,row);
 }
}
export function accumulateAbilityStats(out,hero,player,seat,result,detail,mechanics){
 const data=gameAttribution(hero,player,seat,detail,mechanics);
 accumulate(out,player,data);accumulate(out.byResult[result],player,data);
}
const ratio=(n,d)=>d?n/d:null;
const count=(label,key,sampleKey=key)=>({label,value:r=>r[key],sample:r=>r[sampleKey],games:r=>r.coverage.games,unit:'total'});
const rate=(label,value,sample,games=r=>r.coverage.games,unit='number')=>({label,value,sample,games,unit});
const sourceRate=(label,key)=>rate(label,r=>ratio(r.outcomes[key].amount,r.outcomes[key].activations),r=>r.outcomes[key].activations,r=>r.outcomes[key].games);
const sourceTotal=(label,key)=>rate(label,r=>r.outcomes[key].activations?r.outcomes[key].amount:null,r=>r.outcomes[key].activations,r=>r.outcomes[key].games,'total');
const common={
 declared:count('Declarations','declared'),activated:count('Activations','activated'),
 failed:count('Failed declarations','failed','declared'),
 success:rate('Activation success rate (%)',r=>ratio(100*r.activated,r.declared),r=>r.declared,undefined,'percent'),
 failure:rate('Failure rate (%)',r=>ratio(100*r.failed,r.declared),r=>r.declared,undefined,'percent'),
 damage:sourceRate('Primary damage per activation','Damage dealt'),
 heal:sourceRate('Attributed healing per activation','Health restored'),
 cp:sourceRate('Direct attributed CP per activation','CP gained'),
 damageTotal:sourceTotal('Total attributed primary damage','Damage dealt'),
 healTotal:sourceTotal('Total attributed healing','Health restored'),
 cpTotal:sourceTotal('Total direct attributed CP','CP gained')
};
export const offensiveMetrics={
 damage:common.damage,perTurn:rate('Activations per own turn',r=>ratio(r.activated,r.coverage.turns),r=>r.activated),
 success:common.success,heal:common.heal,cp:common.cp,damageTotal:common.damageTotal,healTotal:common.healTotal,cpTotal:common.cpTotal,
 declared:common.declared,activated:common.activated,failed:common.failed,failure:common.failure
};
export const ultimateMetrics={
 perGame:rate('Activations per covered game',r=>ratio(r.activated,r.coverage.games),r=>r.activated),
 gameRate:rate('Covered games with activation (%)',r=>ratio(100*r.activatedGames,r.coverage.games),r=>r.activated,undefined,'percent'),
 damage:common.damage,heal:common.heal,cp:common.cp,activated:common.activated,success:common.success,failed:common.failed,damageTotal:common.damageTotal
};
const defenceValue=(label,i)=>rate(label,r=>defenceRate(r,i),r=>r.values[[4,5,14].includes(i)?2:1],r=>r.games);
const defenceTotal=(label,i)=>rate(label,r=>r.values[i],r=>r.values[[4,5,14].includes(i)?2:1],r=>r.games,'total');
export const defensiveMetrics={
 prevention:defenceValue('Damage prevented per settled defence',5),
 return:defenceValue('Return damage per settled defence',4),
 preventionFrequency:rate('Settled defences with prevention (%)',r=>ratio(100*r.preventionSuccess,r.preventionSample),r=>r.preventionSample,r=>r.preventionGames,'percent'),
 combined:rate('Return damage + prevention per settled defence',defenceCombined,r=>r.values[2],r=>r.games),
 heal:defenceValue('Healing per resolved defence',6),cp:defenceValue('CP gained per resolved defence',7),
 own:defenceValue('Own status gains per resolved defence',9),opponent:defenceValue('Opponent status gains per resolved defence',10),
 cards:defenceValue('Cards drawn per resolved defence',8),stolen:defenceValue('Health stolen per resolved defence',12),
 noOutcome:rate('Settled defences with no recorded outcome (%)',r=>ratio(100*r.values[14],r.values[2]),r=>r.values[2],r=>r.games,'percent'),
 started:rate('Defence rolls started',r=>r.values[0],r=>r.values[0],r=>r.games,'total'),
 resolved:rate('Defences resolved',r=>r.values[1],r=>r.values[1],r=>r.games,'total'),
 settled:rate('Attacks settled',r=>r.values[2],r=>r.values[2],r=>r.games,'total'),
 preventTotal:defenceTotal('Total damage prevented',5),returnTotal:defenceTotal('Total return damage dealt',4)
};
export const performanceMetrics={offensive:offensiveMetrics,defensive:defensiveMetrics,ultimate:ultimateMetrics};
export function performanceRows(hero,state,type){
 if(type==='defensive'){
  const out=defenceResult(hero.defences,state.mechanicResult);
  return [...out.rows.values()].map(r=>({...r,hero:hero.id,key:defenceKey(r.form,r.name),formName:defenceFormName(hero.id,r.form),coverage:out}));
 }
 const out=abilityResult(hero.abilityPerformance,state.mechanicResult);
 return [...out.rows.values()].filter(r=>isUltimate(hero.id,r.name)===(type==='ultimate')).map(r=>({...r,hero:hero.id,key:r.name,coverage:out}));
}
export function metricSamples(rows,type){
 const definitions=performanceMetrics[type];
 return Object.entries(definitions).filter(([key,d])=>rows.some(r=>Number.isFinite(d.value(r))&&d.sample(r)>0)
  // Zero is meaningful in a comparison, but all-zero outcome criteria add
  // clutter when none of this selection has the relevant effect.
  &&(!['heal','cp','own','opponent','cards','stolen','healTotal','cpTotal'].includes(key)||rows.some(r=>d.value(r)>0)));
}
export function rankAbilities(rows,type,key,minimum=1,minGames=1){
 const d=performanceMetrics[type][key];if(!d)return [];
 return rows.map(r=>({...r,value:d.value(r),sample:d.sample(r),metricGames:d.games(r)})).filter(r=>Number.isFinite(r.value)&&r.sample>=minimum&&r.metricGames>=minGames)
  .sort((a,b)=>b.value-a.value||b.sample-a.sample||a.name.localeCompare(b.name)||a.hero.localeCompare(b.hero)||String(a.key).localeCompare(String(b.key)));
}
