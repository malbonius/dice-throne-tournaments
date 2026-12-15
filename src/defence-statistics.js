// A separate view of defence outcomes, not additional combat totals.
import './integration.js';
const bridge=globalThis.DTBridge;
export const defenceMetrics=bridge.defenceMetrics;
export const decodeDefences=(packet,heroes)=>bridge.decodeDefences(packet,heroes);
const empty=()=>({games:0,rows:new Map()});
export const newDefenceStats=()=>({...empty(),byResult:{wins:empty(),losses:empty(),draws:empty()}});
export const defenceResult=(stats,result)=>stats.byResult[result]??stats;
export const defenceKey=(form,name)=>JSON.stringify([form,name]);
const makeRow=(form,name)=>({form,name,games:0,values:Array(defenceMetrics.length).fill(0),preventionSample:0,preventionSuccess:0,preventionGames:0});
function accumulate(out,d,seat){
 out.games++;
 for(const [s,form,index,...values] of d.rows){
  if(s!==seat)continue;
  const name=d.names[index],key=defenceKey(form,name),row=out.rows.get(key)??makeRow(form,name);
  row.games++;if(d.frequency!==undefined){row.preventionGames++;row.preventionSample+=values[2];row.preventionSuccess+=d.frequency.find(x=>x[0]===seat&&x[1]===form&&x[2]===index)?.[3]??0;}values.forEach((v,i)=>row.values[i]+=v);out.rows.set(key,row);
 }
}
export function accumulateDefenceStats(out,d,seat,result){accumulate(out,d,seat);accumulate(out.byResult[result],d,seat);}
export function defenceFormName(hero,form){return form?bridge.boardFormNames[hero]?.[form-1]??'Unknown form':'';}
export function sumDefences(rows,form=0,name='All defensive abilities'){
 const total=makeRow(form,name);
 for(const row of rows){row.values.forEach((n,i)=>total.values[i]+=n);total.preventionSample+=row.preventionSample??0;total.preventionSuccess+=row.preventionSuccess??0;total.preventionGames+=row.preventionGames??0;}
 return total;
}
export function defenceFormRows(out,hero){
 return (bridge.boardFormNames[hero]??[]).map((name,i)=>sumDefences([...out.rows.values()].filter(r=>r.form===i+1),i+1,name));
}
export const defenceIndexes=Object.freeze({started:0,resolved:1,settled:2,generated:3,damage:4,prevented:5,healed:6,cp:7,drawn:8,own:9,opponent:10,mechanic:11,stolen:12,blocked:13,noOutcome:14});
export function defenceRate(row,i){
 // Return/prevention require settled attacks, immediate effects require a
 // resolved defence. Never convert missing denominator to zero.
 const denominator=row.values[[4,5,14].includes(i)?2:1];
 return denominator?row.values[i]/denominator:null;
}
export function defenceCombined(row){return row.values[2]?(row.values[4]+row.values[5])/row.values[2]:null;}
