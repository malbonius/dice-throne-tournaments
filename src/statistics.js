// Derived statistics: no stored counters, no rating drift after corrections or deletions.
import {heroes,heroById} from './catalogue.js';
import {seriesResult} from './matches.js';
import {standings,groupComplete} from './swiss.js';
import {stageMatches,childrenOf} from './stages.js';
import {newAbilityStats,accumulateAbilityStats} from './ability-statistics.js';
import {newDefenceStats,accumulateDefenceStats,decodeDefences} from './defence-statistics.js';
import {newFormStats,accumulateFormStats,decodeForms} from './form-statistics.js';
import {newRemovalStats,accumulateRemovalStats,decodeRemovals} from './removal-statistics.js';
import {newMechanicStats,accumulateMechanicStats,decodeMechanics,mechanicCategories,mechanicMetrics} from './mechanic-statistics.js';
import {newEventStats,accumulateEventStats,decodeEventDetail} from './event-statistics.js';
export const TELEMETRY_FIELDS=[...globalThis.DTBridge.telemetryFields,'maxDeficit'];
const telemetryMetrics=()=>Object.fromEntries(TELEMETRY_FIELDS.map(k=>[k,metric()]));
export const ELO_START=1500,ELO_K=32;
const record=()=>({played:0,wins:0,losses:0,draws:0});
const metric=()=>({sum:0,count:0});
const gameMetrics=()=>({health:metric(),cp:metric(),turns:metric(),minutes:metric(),ultimates:metric(),margin:metric(),winningMargin:metric(),losingMargin:metric(),winningOpponentHealth:metric(),ultimateGames:metric()});
const add=(m,v)=>{if(Number.isFinite(v)){m.sum+=v;m.count++;}};
export const average=m=>m.count?m.sum/m.count:null;
export const winRate=r=>r.played?r.wins/r.played:null;
export const scoreRate=r=>r.played?(r.wins+r.draws/2)/r.played:null;
function count(r,result){r.played++;r[result]++;}
const newStreaks=()=>({streak:0,drawStreak:0,unbeatenStreak:0,winlessStreak:0,longestWinStreak:0});
function updateStreaks(streaks,result){
 streaks.streak=result==='wins'?Math.max(0,streaks.streak)+1:result==='losses'?Math.min(0,streaks.streak)-1:0;
 streaks.drawStreak=result==='draws'?streaks.drawStreak+1:0;
 streaks.unbeatenStreak=result==='losses'?0:streaks.unbeatenStreak+1;
 streaks.winlessStreak=result==='wins'?0:streaks.winlessStreak+1;
 streaks.longestWinStreak=Math.max(streaks.longestWinStreak,streaks.streak);
}
export function streakLabel({streak,drawStreak}){
 if(drawStreak)return `${drawStreak}D`;
 if(streak)return `${Math.abs(streak)}${streak>0?'W':'L'}`;
 return '—';
}
function fresh(id){return {id,...record(),games:record(),first:record(),second:record(),byOpponent:new Map(),byOpponentGames:new Map(),bySet:new Map(),byFormat:new Map(),expectedScore:metric(),actualScore:metric(),healthSamples:[],gameSamples:[],telemetry:telemetryMetrics(),turnRates:{},telemetryGames:0,events:newEventStats(),mechanics:newMechanicStats(),forms:newFormStats(),defences:newDefenceStats(),removals:newRemovalStats(),diceFaces:[0,0,0,0,0,0],defensiveFaces:[0,0,0,0,0,0],activationAttempts:[0,0,0,0],telemetryByResult:{wins:telemetryMetrics(),losses:telemetryMetrics(),draws:telemetryMetrics()},healthTrajectories:[],abilityPerformance:newAbilityStats(),abilityBreakdown:new Map(),abilityBreakdownByResult:{wins:new Map(),losses:new Map(),draws:new Map()},winningHealth:metric(),...gameMetrics(),gameMetricsByResult:{wins:gameMetrics(),losses:gameMetrics()},opponentRating:metric(),recent:[],...newStreaks(),gameStreaks:newStreaks(),rating:ELO_START,ratedPlayed:0,ratingHistory:[]};}
export function completionDate(m){return m.games.reduce((max,g)=>Math.max(max,Date.parse(g.playedAt)), -Infinity);}
// Calendar filters use local dates; the end date is inclusive.
export function localDay(timestamp){const d=new Date(timestamp);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
export function completedMatches(matches,filters={}){return matches.filter(m=>m.status==='completed'&&(filters.scope!=='standalone'||!m.context)&&(filters.scope!=='tournament'||m.context)&&(filters.rating!=='rated'||m.rated)&&(filters.rating!=='casual'||!m.rated)&&(!filters.tournamentId||m.context?.tournamentId===filters.tournamentId)&&(!filters.from||localDay(completionDate(m))>=filters.from)&&(!filters.to||localDay(completionDate(m))<=filters.to)).sort((a,b)=>completionDate(a)-completionDate(b)||a.id.localeCompare(b.id));}
const resultFor=(outcome,id)=>outcome==='draw'?'draws':outcome===id?'wins':'losses';
function bucket(map,id){if(!map.has(id))map.set(id,record());return map.get(id);}
// Expectations always use the rating immediately before the historical series,
 // even when the displayed match selection excludes earlier rated series.
function historicalElo(matches){
 const ratings=new Map(heroes.map(h=>[h.id,ELO_START])), history=new Map();
 for(const m of completedMatches(matches)){
  const [a,b]=m.entrantIds, before=[ratings.get(a),ratings.get(b)];
  const p=1/(1+10**((before[1]-before[0])/400));
  history.set(m.id,{before,expected:[p,1-p]});
  if(m.rated){const outcome=seriesResult(m).outcome,delta=ELO_K*((outcome==='draw'?.5:outcome===a?1:0)-p);ratings.set(a,before[0]+delta);ratings.set(b,before[1]-delta);}
 }
 return history;
}
export function historicalExpectations(matches){
 return new Map([...historicalElo(matches)].map(([id,row])=>[id,row.expected]));
}
export const coverage=r=>r.byOpponent.size/(heroes.length-1);
export const initiativeGap=r=>r.first.played&&r.second.played?winRate(r.first)-winRate(r.second):null;
export function rollingForm(r,n=10){return r.recent.map((e,i)=>{const slice=r.recent.slice(Math.max(0,i-n+1),i+1);return {...e,count:slice.length,winRate:slice.filter(d=>d.result==='wins').length/slice.length};});}
export function recentStreaks(rows){
 const rank=(lengthOf,eloOrder=1)=>[...rows.values()].flatMap(r=>{
  const length=lengthOf(r);
  if(length<=0)return [];
  const opponentElo=r.recent.slice(-length).reduce((sum,m)=>sum+m.opponentElo,0)/length;
  return [{id:r.id,length,opponentElo}];
 }).sort((a,b)=>b.length-a.length||eloOrder*(b.opponentElo-a.opponentElo)||heroById.get(a.id).name.localeCompare(heroById.get(b.id).name)).slice(0,3);
 return {wins:rank(r=>r.streak),losses:rank(r=>-r.streak,-1),draws:rank(r=>r.drawStreak),
  unbeaten:rank(r=>r.unbeatenStreak),winless:rank(r=>r.winlessStreak,-1)};
}

const matchupSummaryFields=['primaryDealt','prevented','hpLost','hpGained'];
const statusCategory=mechanicCategories.indexOf('Status effect');
const knownInfliction=mechanicMetrics.indexOf('Inflicted (known grant)');
const deliberateRemoval=globalThis.DTBridge.removalReasons.indexOf('Deliberate removal');
const addToken=(tokens,name,amount)=>tokens.set(name,(tokens.get(name)??0)+amount);

function addTurnRate(rates,key,value,turns){
 if(turns>0&&Number.isFinite(value)){
  const rate=rates[key]??=metric();
  rate.sum+=value;
  rate.count+=turns;
 }
}

function addMatchupInflictions(pair,{names,rows},seat,turns){
 const inflictions=pair.inflictions??={games:0,tokens:new Map()};
 inflictions.games++;
 let total=0;
 for(const [actor,category,token,measure,amount] of rows){
  if(actor!==seat||category!==statusCategory||measure!==knownInfliction)continue;
  addToken(inflictions.tokens,names[token],amount);
  total+=amount;
 }
 addTurnRate(pair.turnRates,'inflicted',total,turns);
}

function addMatchupRemovals(pair,{names,rows},seat,turns){
 const removals=pair.removals??={games:0,own:new Map(),opponent:new Map()};
 removals.games++;
 let own=0,opponent=0;
 for(const [holder,actor,reason,token,,amount] of rows){
  if(actor!==seat||reason!==deliberateRemoval)continue;
  addToken(holder===seat?removals.own:removals.opponent,names[token],amount);
  if(holder===seat)own+=amount;
  else opponent+=amount;
 }
 addTurnRate(pair.turnRates,'ownRemoved',own,turns);
 addTurnRate(pair.turnRates,'opponentRemoved',opponent,turns);
}

export function calculateStatistics(matches,filters={},tournaments=[]){
 const rows=new Map(heroes.map(h=>[h.id,fresh(h.id)])), selected=completedMatches(matches,filters);
 const decoded=new WeakMap(),decodedMechanics=new WeakMap(),decodedRemovals=new WeakMap(),decodedForms=new WeakMap(),decodedDefences=new WeakMap(),decodedCardRolls=new WeakMap(),eloHistory=historicalElo(matches),formats=new Map(tournaments.flatMap(t=>t.stages.map(s=>[s.id,s.format])));
 for(const m of selected){const [a,b]=m.entrantIds.map(id=>rows.get(id)),outcome=seriesResult(m).outcome,date=completionDate(m);const expected=1/(1+10**((b.rating-a.rating)/400));const delta=ELO_K*((outcome==='draw'?.5:outcome===a.id?1:0)-expected);const ratings=[a.rating,b.rating], history=eloHistory.get(m.id);
  for(const [i,r] of [a,b].entries()){const other=i?a:b,res=resultFor(outcome,r.id);count(r,res);count(bucket(r.byOpponent,other.id),res);count(bucket(r.bySet,heroById.get(other.id).setId),res);count(bucket(r.byFormat,m.context?(formats.get(m.context.stageId)??'Unknown tournament format'):'Standalone'),res);if(m.rated){add(r.expectedScore,history.expected[i]);add(r.actualScore,res==='wins'?1:res==='draws'?.5:0);}r.recent.push({matchId:m.id,opponentId:other.id,opponentElo:history.before[1-i],result:res,date,scope:m.context?'tournament':'standalone',rated:m.rated});updateStreaks(r,res);
   if(m.rated){add(r.opponentRating,ratings[1-i]);r.rating+=i?-delta:delta;r.ratedPlayed++;r.ratingHistory.push({matchId:m.id,date,opponentId:other.id,rating:r.rating,change:i?-delta:delta});}
   for(const [gameIndex,g] of m.games.entries()){
    const gr=resultFor(g.outcome,r.id),turns=g.telemetry?.players[i].turnsTaken;
    let pair=r.byOpponentGames.get(other.id);
    if(!pair){pair={...gameMetrics(),winningHealth:metric(),first:record(),second:record(),games:record(),turnRates:{}};r.byOpponentGames.set(other.id,pair);}
    count(pair.games,gr);if(g.starterId!==null)count(g.starterId===r.id?pair.first:pair.second,gr);
    if(gr==='wins')add(pair.winningHealth,g.health[i]);
    for(const [k,v] of Object.entries({turns:g.turns,minutes:g.minutes,health:g.health[i],cp:g.cp[i],ultimates:g.ultimates[i],ultimateGames:Number.isFinite(g.ultimates[i])?Number(g.ultimates[i]>0):null}))add(pair[k],v);
    r.gameSamples.push({id:m.id+':'+gameIndex,date:Date.parse(g.playedAt),opponentId:other.id,scope:m.context?'tournament':'standalone',result:gr,health:g.health[i],margin:Number.isFinite(g.health[i])&&Number.isFinite(g.health[1-i])?g.health[i]-g.health[1-i]:null,cp:g.cp[i],turns:g.turns,minutes:g.minutes});
    if(g.telemetryDefences&&!g.telemetryExcluded){
     let d=decodedDefences.get(g);if(!d){d=decodeDefences(g.telemetryDefences,m.entrantIds);if(g.telemetryDefenceFrequency)d.frequency=globalThis.DTBridge.decodeDefenceFrequency(g.telemetryDefenceFrequency,g.telemetryDefences,m.entrantIds);decodedDefences.set(g,d);}accumulateDefenceStats(r.defences,d,i,gr);
    }
    if(g.telemetryForms&&!g.telemetryExcluded){
     let d=decodedForms.get(g);if(!d){d=decodeForms(g.telemetryForms,m.entrantIds);decodedForms.set(g,d);}accumulateFormStats(r.forms,d,i,r.id,gr);
    }
    if(g.telemetryRemovals&&!g.telemetryExcluded){
     let d=decodedRemovals.get(g);if(!d){d=decodeRemovals(g.telemetryRemovals);decodedRemovals.set(g,d);}
     accumulateRemovalStats(r.removals,d,i,g.telemetry.players[i].turnsTaken,gr,r.id);
     addMatchupRemovals(pair,d,i,turns);
    }
    if(g.telemetryMechanics&&!g.telemetryExcluded){
     let d=decodedMechanics.get(g);if(!d){d=decodeMechanics(g.telemetryMechanics,g.telemetryReductions);decodedMechanics.set(g,d);}
     accumulateMechanicStats(r.mechanics,d,i,g.telemetry.players[i].turnsTaken,gr,r.id);
     addMatchupInflictions(pair,d,i,turns);
    }
    if(g.telemetryDetail&&!g.telemetryExcluded){
     let d=decoded.get(g);if(!d){d=decodeEventDetail(g.telemetryDetail);decoded.set(g,d);}
     let cardRolls=null;if(g.telemetryCardRolls){cardRolls=decodedCardRolls.get(g);if(!cardRolls){cardRolls=globalThis.DTBridge.decodeCardRolls(g.telemetryCardRolls);decodedCardRolls.set(g,cardRolls);}}
     const values=accumulateEventStats(r.events,d,i,{cardRolls,mechanicsCovered:!!g.telemetryMechanics,removalsCovered:!!g.telemetryRemovals,id:m.id+':'+gameIndex,date:Date.parse(g.playedAt),opponentId:other.id,outcome:gr,turns:g.telemetry.players[i].turnsTaken});
     const combat=pair.combat??={};
     add(combat.opponentDealt??=metric(),values.opponentDealt);
     addTurnRate(pair.turnRates,'opponentDealt',values.opponentDealt,turns);
     for(const key of ['opponentDealt','rerollsCaused','changesCaused','specialCards'])addTurnRate(r.turnRates,key,values[key],turns);
    }
    if(g.telemetry&&!g.telemetryExcluded){
     const t=g.telemetry,p=t.players[i];r.telemetryGames++;
     const combat=pair.combat??={};
     for(const k of matchupSummaryFields){
      add(combat[k]??=metric(),p[k]);
      addTurnRate(pair.turnRates,k,p[k],turns);
     }
     accumulateAbilityStats(r.abilityPerformance,r.id,p,i,gr,decoded.get(g),decodedMechanics.get(g));
     for(const k of TELEMETRY_FIELDS){const value=k==='maxDeficit'?t.maxDeficit[i]:p[k];add(r.telemetry[k],value);add(r.telemetryByResult[gr][k],value);addTurnRate(r.turnRates,k,value,turns);}
     p.offensiveFaces.forEach((n,j)=>r.diceFaces[j]+=n);p.defensiveFaces.forEach((n,j)=>r.defensiveFaces[j]+=n);p.activationAttempts.forEach((n,j)=>r.activationAttempts[j]+=n);
     for(const [name,declared,activated,failed] of p.abilities){for(const map of [r.abilityBreakdown,r.abilityBreakdownByResult[gr]]){const row=map.get(name)??[0,0,0];row[0]+=declared;row[1]+=activated;row[2]+=failed;map.set(name,row);}}
     r.healthTrajectories.push({id:m.id+':'+gameIndex,date:Date.parse(g.playedAt),opponentId:other.id,outcome:gr,truncated:t.truncated,timeline:t.timeline.map(row=>[row[0],row[1+i],row[2-i]])});
    }
    count(r.games,gr);
    if(g.starterId!==null)count(g.starterId===r.id?r.first:r.second,gr);
    if(gr==='wins')add(r.winningHealth,g.health[i]);
    const signed=Number.isFinite(g.health[i])&&Number.isFinite(g.health[1-i])?g.health[i]-g.health[1-i]:null;
    if(signed!==null)r.healthSamples.push({result:gr,margin:signed,health:g.health[i],opponentHealth:g.health[1-i],date:Date.parse(g.playedAt),opponentId:other.id});
    const recorded={margin:signed,winningMargin:gr==='wins'&&signed!==null?signed:null,losingMargin:gr==='losses'&&signed!==null?-signed:null,winningOpponentHealth:gr==='losses'?g.health[1-i]:null,ultimateGames:Number.isFinite(g.ultimates[i])?Number(g.ultimates[i]>0):null};
    const resultMetrics=r.gameMetricsByResult[gr];
    for(const [key,value] of Object.entries({health:g.health[i],cp:g.cp[i],turns:g.turns,minutes:g.minutes,ultimates:g.ultimates[i],...recorded})){
     add(r[key],value);
     if(resultMetrics)add(resultMetrics[key],value);
    }
   }
  }
 }
 // Games from overlapping series can interleave by date even when the series finish in order.
 for(const r of rows.values()){
  for(const game of [...r.gameSamples].sort((a,b)=>a.date-b.date))updateStreaks(r.gameStreaks,game.result);
 }
 return {rows,selected};
}
// Tournament achievements are deliberately distinct from match filters and match victories.
export function tournamentStatistics(data){const rows=new Map(heroes.map(h=>[h.id,{entered:0,completed:0,qualifications:0,groupWins:0,groupsCompleted:0,titles:0,placement:metric()}]));
 for(const t of data.tournaments){if(t.status==='draft')continue;const complete=t.stages.every(s=>!s.configurationPending&&s.groups.length>0&&s.groups.every(g=>groupComplete(g,data.matches)))&&!t.stages.some(s=>s.advancePlan&&!childrenOf(t,s).length);for(const id of t.entrantIds){const r=rows.get(id);r.entered++;if(complete)r.completed++;}
  const terminal=t.stages.filter(s=>!childrenOf(t,s).length);for(const s of t.stages){if(s.qualification)for(const id of s.qualification.selectedIds)rows.get(id).qualifications++;if(s.configurationPending)continue;const m=stageMatches(s,data.matches);for(const g of s.groups){if(!groupComplete(g,m))continue;const ranks=standings(g,s.rules,m,s.rules.crossGroup?s.groups:[g]);
   // Each completed group is one equally weighted sample on a 0–100 scale.
   for(const r of ranks){rows.get(r.id).groupsCompleted++;if(ranks.length>1)add(rows.get(r.id).placement,(ranks.length-r.rank)/(ranks.length-1)*100);}
   const winners=ranks.filter(r=>r.rank===1);if(winners.length===1){const r=rows.get(winners[0].id);r.groupWins++;if(complete&&terminal.length===1&&terminal[0]===s&&s.groups.length===1)r.titles++;}}}
 }return rows;
}
export function seedByElo(stage,matches){const {rows}=calculateStatistics(matches);for(const g of stage.groups)g.entrantIds.sort((a,b)=>rows.get(b).rating-rows.get(a).rating);if(stage.format==='swiss')stage.rules.opening='seededHalves';}

// Swiss pairing preference is separate from allocation. Keep the historical
// opening enum so old backups and older readers still understand the pairing style.
export const OPENING_CHOICES=[
 ['random','Random','Randomise the first round within each group. Subsequent rounds follow Swiss standings.'],
 ['eloHalves','Elo seeded — top half vs bottom half','Rank each group by all-time rated Elo at finalisation, then favour top-half vs bottom-half opening opponents.'],
 ['eloAdjacent','Elo seeded — similar-strength opponents','Rank each group by all-time rated Elo at finalisation, then favour opponents next to each other in that order.'],
 ['seededHalves','Allocation order — top half vs bottom half','Keep the current group order as the seeds, then favour top-half vs bottom-half opening opponents.'],
 ['seededAdjacent','Allocation order — adjacent opponents','Keep the current group order as the seeds, then favour adjacent opening opponents.']
];
export function openingChoice(r){
 return r.openingSeedSource==='elo'&&r.opening==='seededHalves'?'eloHalves':r.openingSeedSource==='elo'&&r.opening==='seededAdjacent'?'eloAdjacent':r.opening;
}
export function setOpeningChoice(r,choice){
 if(!OPENING_CHOICES.some(([id])=>id===choice))throw Error('Invalid opening pairing method.');
 if(choice==='eloHalves'||choice==='eloAdjacent'){
  r.opening=choice==='eloHalves'?'seededHalves':'seededAdjacent';r.openingSeedSource='elo';
 }else{r.opening=choice;delete r.openingSeedSource;}
}
export function finaliseOpeningSeeds(stage,matches){
 if(stage.format!=='swiss'||stage.rules.openingSeedSource!=='elo'||stage.rules.opening==='random')return;
 if(stage.groups.some(g=>g.rounds.length))throw Error('A stage with fixtures cannot be reseeded.');
 const {rows}=calculateStatistics(matches);
 for(const g of stage.groups){
  // Keep the pre-seeding allocation order so a reopened, untouched draft can
  // switch back to allocation-order pairings without scrambling its seeds.
  g.preEloOrder=[...g.entrantIds];
  g.entrantIds.sort((a,b)=>rows.get(b).rating-rows.get(a).rating);
 }
}
export function restoreOpeningAllocation(stage){
 for(const g of stage.groups){
  if(Array.isArray(g.preEloOrder)&&g.preEloOrder.length===g.entrantIds.length&&new Set(g.preEloOrder).size===g.entrantIds.length&&g.preEloOrder.every(id=>g.entrantIds.includes(id)))g.entrantIds=[...g.preEloOrder];
  delete g.preEloOrder;
 }
}
