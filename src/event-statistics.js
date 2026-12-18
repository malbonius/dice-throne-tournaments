// Phase 4 analytics are derived exclusively from validated completed game detail.
import './integration.js';
const bridge=globalThis.DTBridge;
export const DICE_KINDS=Object.freeze(['Offensive roll','Offensive reroll','Initial defence','Supplementary roll','Reactive reroll','Deterministic change']);
export const CP_KINDS=Object.freeze(['Gained','Base card cost','Dice / roll payment','Other voluntary payment','Forced loss']);
export const CARD_KINDS=Object.freeze(['Drawn from deck','Played normally','Sold','Discarded','Retrieved','Searched / added to hand','Installed upgrade','Returned to deck','Stored separately','Released from store','Discarded from deck','Recycled discard to deck','Revealed','Spell cast','Reject drawn','Reject used','Reject discarded','Reject deck recycled']);
export const DAMAGE_KINDS=Object.freeze(['Primary','Return','Side','Upkeep','Health transfer']);
export const DETAIL_FIELDS=Object.freeze({
 natural:'Natural dice rolled',supplementary:'Supplementary dice rolled',reactive:'Reactive rerolls of own dice',rerollsCaused:'Reactive rerolls caused',changed:'Own dice changed non-randomly',changesCaused:'Non-random changes caused',opponentDealt:'Attributed damage dealt to opponent',opponentReceived:'Attributed damage received from opponent',selfDamage:'Self-inflicted damage',unknownDamage:'Damage with ambiguous source',hpDealt:'Attributed opponent HP removed',hpReceived:'Attributed HP lost to opponent',healthSteal:'Health transferred from opponent',specialCards:'Special card movements',diceCP:'CP spent directly on dice / roll effects',forcedCP:'Forced CP lost',unknownDice:'Unattributed natural dice (match-wide)'
});
const metric=()=>({sum:0,count:0});
const metrics=()=>Object.fromEntries(Object.keys(DETAIL_FIELDS).map(k=>[k,metric()]));
const faceArray=()=>[0,0,0,0,0,0];
export function newEventStats(){return {games:0,metrics:metrics(),byResult:{wins:metrics(),losses:metrics(),draws:metrics()},naturalFaces:faceArray(),facesByKind:[faceArray(),faceArray(),faceArray(),faceArray(),faceArray()],damage:new Map(),components:new Map(),cards:new Map(),cp:new Map(),histories:[]};}
function group(map,key,values){const row=map.get(key)??values.map(()=>0);values.forEach((n,i)=>row[i]+=n);map.set(key,row);}
export function accumulateEventStats(out,d,seat,meta){
 out.games++;const values=Object.fromEntries(Object.keys(DETAIL_FIELDS).map(k=>[k,0]));
 for(const [turn,kind,owner,actor,before,after] of d.dice){
  if(kind!==5&&owner===2)values.unknownDice++;
  if(kind!==5&&owner===seat){values.natural++;out.naturalFaces[after-1]++;out.facesByKind[kind][after-1]++;}
  if(kind===3&&owner===seat)values.supplementary++;
  if(kind===4){if(owner===seat)values.reactive++;if(actor===seat)values.rerollsCaused++;}
  if(kind===5){if(owner===seat)values.changed++;if(actor===seat)values.changesCaused++;}
 }
 for(const [victim,owner,kind,source,gross,resolved,hpLost,events] of d.damage){
  const label=d.sources[source],att=owner===seat,vic=victim===seat;
  if(kind===4){if(att&&!vic)values.healthSteal+=resolved;}
  else{
   if(att&&!vic){values.opponentDealt+=resolved;values.hpDealt+=hpLost;}
   if(vic&&owner===1-seat){values.opponentReceived+=resolved;values.hpReceived+=hpLost;}
   if(vic&&att)values.selfDamage+=resolved;
   if(vic&&owner===2)values.unknownDamage+=resolved;
  }
  if(vic||att)group(out.damage,JSON.stringify([vic?(att?'Self':owner===2?'Source unknown':'Received'):'Dealt',DAMAGE_KINDS[kind],label]),[gross,resolved,hpLost,events]);
 }
 for(const [victim,owner,kind,source,gross] of d.components)if(victim===seat||owner===seat)group(out.components,JSON.stringify([victim===seat?(owner===seat?'Self':owner===2?'Source unknown':'Received'):'Dealt',DAMAGE_KINDS[kind],d.sources[source]]),[gross]);
 for(const [owner,kind,id,n,source] of d.cards)if(owner===seat){group(out.cards,JSON.stringify([kind,id,d.sources[source]]),[n]);if(kind>=4)values.specialCards+=n;}
 for(const [owner,kind,source,amount,count] of d.cp)if(owner===seat){group(out.cp,JSON.stringify([CP_KINDS[kind],d.sources[source]]),[amount,count]);if(kind===2)values.diceCP+=amount;if(kind===4)values.forcedCP+=amount;}
 for(const [key,value] of Object.entries(values)){out.metrics[key].sum+=value;out.metrics[key].count++;out.byResult[meta.outcome][key].sum+=value;out.byResult[meta.outcome][key].count++;}
 out.histories.push({...meta,seat,detail:d});
 return values;
}
export function decodeEventDetail(detail){return bridge.decodeDetail(detail);}
