// Read-only card analytics. Actor-scoped dice and reason-specific token
// outcomes use the card's exact identity; historical unknowns remain unknown.
import {mechanicResult,rowKey,auditedTokenMetric} from './mechanic-statistics.js';
import {removalResult} from './removal-statistics.js';
import {statusKey} from './status-statistics.js';

export const movementUses=c=>c.counts['Played normally']??0;
const add=(target,source)=>{for(const [k,v] of Object.entries(source??{}))target[k]=(target[k]??0)+v;};
const addFaces=(a,b)=>b.forEach((v,i)=>a[i]+=v);
const faces=()=>Array(7).fill(0);
const fresh=()=>({counts:{},games:new Set(),users:0,playGames:0,mechanicPlays:0,rollCoveredPlays:0,removalPlays:0,
 initial:faces(),rerollFaces:faces(),final:faces(),rerolls:0,changes:0,ownDiceRerolls:0,opponentDiceRerolls:0,
 auditGames:0,rollsResolved:0,rollsModified:0,receivedRerolls:0,receivedChanges:0,mechanicGames:0,rollGames:0,removalGames:0,
 baseCP:0,basePayments:0,coveredBaseCP:0,outcomes:{},removals:{},tokens:new Map()});
export function cardEffectiveness(r,state,c){
 const a=fresh();a.counts={...c.counts};a.games=new Set(c.games);a.users=Number(movementUses(c)>0||(c.counts['Spell cast']??0)>0||(c.counts['Reject used']??0)>0);
 const result=state.mechanicResult??'combined';
 const mechanic=mechanicResult(r.mechanics,result),rem=removalResult(r.removals,result);
 const row=mechanic.rows.get(rowKey('Card',c.label)),remRow=rem.sourceRows.get(statusKey('removed-source',c.label));
 if(row&&!c.special){a.outcomes={...row.totals};if(Object.keys(row.totals).some(k=>auditedTokenMetric(c.label,k)))a.auditGames=mechanic.tokenAudit.games;}
 if(remRow&&!c.special){a.removals={...remRow.totals};a.tokens=new Map([...remRow.breakdown].map(([key,v])=>[key,[...v]]));}
 for(const h of r.events.histories){
  if(result!=='combined'&&h.outcome!==result)continue;
  const moves=h.detail.cards.filter(([seat,kind,id,,s])=>seat===h.seat&&id===c.id&&h.detail.sources[s]===c.label&&(kind>=14)===c.special);
  if(!moves.length||c.special)continue;
  const played=moves.filter(([,k])=>k===1).reduce((n,row)=>n+row[3],0);
  if(played)a.playGames++;
  if(h.mechanicsCovered){a.mechanicGames++;a.mechanicPlays+=played;}
  if(h.removalsCovered){a.removalGames++;a.removalPlays+=played;}
  if(h.cardRolls!=null){a.rollGames++;a.rollCoveredPlays+=played;}
  for(const [seat,kind,s,amount,count] of h.detail.cp)if(seat===h.seat&&kind===1&&h.detail.sources[s]===c.label){a.baseCP+=amount;a.basePayments+=count;if(h.mechanicsCovered)a.coveredBaseCP+=amount;}
  // Match the ID or exact source label, and require an actual play/cast.
  // Numeric sources are scoped by actor; the same ID in an opponent's
  // different deck must never contribute to this card.
  if(!played&&!moves.some(([,k])=>k===13))continue;
  for(const [,kind,owner,actor,,after,,s] of h.detail.dice){
   const src=h.detail.sources[s];
   if(actor!==h.seat||!(src==='Card '+c.id||src===c.label))continue;
   if(kind===3)a.initial[after-1]++;
   if(kind===4){a.rerolls++;a.rerollFaces[after-1]++;if(owner===h.seat)a.ownDiceRerolls++;else if(owner===1-h.seat)a.opponentDiceRerolls++;}
   if(kind===5)a.changes++;
  }
  for(const [seat,id,rerolls,changes,...final] of h.cardRolls??[])if(seat===h.seat&&id===c.id){
   a.rollsResolved++;a.receivedRerolls+=rerolls;a.receivedChanges+=changes;if(rerolls)a.rollsModified++;addFaces(a.final,final);
  }
 }
 return a;
}
export function combineCardEffects(rows){
 const a=fresh();
 for(const x of rows){
  for(const k of Object.keys(a))if(typeof a[k]==='number')a[k]+=x[k];
  add(a.counts,x.counts);add(a.outcomes,x.outcomes);add(a.removals,x.removals);
  for(const key of x.games)a.games.add(key);
  for(const k of ['initial','rerollFaces','final'])addFaces(a[k],x[k]);
  for(const [key,v] of x.tokens){const prev=a.tokens.get(key)??[0,0];a.tokens.set(key,[prev[0]+v[0],prev[1]+v[1]]);}
 }
 return a;
}
export const cardOutcomeMetrics=['CP gained','Cards drawn','Damage dealt','Health restored','Damage prevented','Damage received','Self damage','Damage received (owner unknown)','Bonus damage (nominal)','Prevention (nominal)','Extra roll phases','Roll attempts lost','Health transferred out','Health transferred in','Statuses removed','Roll attempts','Roll successes','Abilities blocked'];
export const cardDiceMetrics=['Supplementary dice rolled','Dice rerolled by card','Dice changed by card','Card rolls resolved','Rerolls on card roll','Changes on card roll','Card rolls rerolled (%)'];
export function cardEffectValue(a,metric){
 if(Object.hasOwn(a.counts,metric))return a.counts[metric];
 if(metric==='Base CP cost')return a.basePayments?a.baseCP:null;
 if(metric==='CP gained per covered play')return a.mechanicPlays&&Object.hasOwn(a.outcomes,'CP gained')?a.outcomes['CP gained']/a.mechanicPlays:null;
 if(metric==='Supplementary dice rolled')return a.initial.reduce((n,v)=>n+v,0)||null;
 if(metric==='Dice rerolled by card')return a.rerolls||null;
 if(metric==='Dice changed by card')return a.changes||null;
 if(metric==='Card rolls resolved')return a.rollsResolved||null;
 if(metric==='Rerolls on card roll')return a.rollsResolved?a.receivedRerolls:null;
 if(metric==='Changes on card roll')return a.rollsResolved?a.receivedChanges:null;
 if(metric==='Card rolls rerolled (%)')return a.rollsResolved?100*a.rollsModified/a.rollsResolved:null;
 return a.outcomes[metric]??a.removals[metric]??null;
}
