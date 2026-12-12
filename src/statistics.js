// Derived statistics: no stored counters, no rating drift after corrections or deletions.
import {heroes,heroById} from './catalogue.js';
import {seriesResult} from './matches.js';
import {standings,groupComplete} from './swiss.js';
import {stageMatches,childrenOf} from './stages.js';
export const ELO_START=1500,ELO_K=32;
const record=()=>({played:0,wins:0,losses:0,draws:0});
const metric=()=>({sum:0,count:0});
const gameMetrics=()=>({health:metric(),cp:metric(),turns:metric(),minutes:metric(),ultimates:metric()});
const add=(m,v)=>{if(v!==null&&v!==undefined){m.sum+=v;m.count++;}};
export const average=m=>m.count?m.sum/m.count:null;
export const winRate=r=>r.played?r.wins/r.played:null;
export const scoreRate=r=>r.played?(r.wins+r.draws/2)/r.played:null;
function count(r,result){r.played++;r[result]++;}
function fresh(id){return {id,...record(),games:record(),first:record(),second:record(),byOpponent:new Map(),bySet:new Map(),winningHealth:metric(),...gameMetrics(),gameMetricsByResult:{wins:gameMetrics(),losses:gameMetrics()},opponentRating:metric(),recent:[],streak:0,longestWinStreak:0,rating:ELO_START,ratedPlayed:0,ratingHistory:[]};}
export function completionDate(m){return m.games.reduce((max,g)=>Math.max(max,Date.parse(g.playedAt)), -Infinity);}
// Calendar filters use local dates; the end date is inclusive.
export function localDay(timestamp){const d=new Date(timestamp);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
export function completedMatches(matches,filters={}){return matches.filter(m=>m.status==='completed'&&(filters.scope!=='standalone'||!m.context)&&(filters.scope!=='tournament'||m.context)&&(filters.rating!=='rated'||m.rated)&&(filters.rating!=='casual'||!m.rated)&&(!filters.tournamentId||m.context?.tournamentId===filters.tournamentId)&&(!filters.from||localDay(completionDate(m))>=filters.from)&&(!filters.to||localDay(completionDate(m))<=filters.to)).sort((a,b)=>completionDate(a)-completionDate(b)||a.id.localeCompare(b.id));}
const resultFor=(outcome,id)=>outcome==='draw'?'draws':outcome===id?'wins':'losses';
function bucket(map,id){if(!map.has(id))map.set(id,record());return map.get(id);}
export function calculateStatistics(matches,filters={}){
 const rows=new Map(heroes.map(h=>[h.id,fresh(h.id)])), selected=completedMatches(matches,filters);
 for(const m of selected){const [a,b]=m.entrantIds.map(id=>rows.get(id)),outcome=seriesResult(m).outcome,date=completionDate(m);const expected=1/(1+10**((b.rating-a.rating)/400));const delta=ELO_K*((outcome==='draw'?.5:outcome===a.id?1:0)-expected);const ratings=[a.rating,b.rating];
  for(const [i,r] of [a,b].entries()){const other=i?a:b,res=resultFor(outcome,r.id);count(r,res);count(bucket(r.byOpponent,other.id),res);count(bucket(r.bySet,heroById.get(other.id).setId),res);r.recent.push({matchId:m.id,opponentId:other.id,result:res,date,scope:m.context?'tournament':'standalone',rated:m.rated});r.streak=res==='wins'?Math.max(0,r.streak)+1:res==='losses'?Math.min(0,r.streak)-1:0;r.longestWinStreak=Math.max(r.longestWinStreak,r.streak);
   if(m.rated){add(r.opponentRating,ratings[1-i]);r.rating+=i?-delta:delta;r.ratedPlayed++;r.ratingHistory.push({matchId:m.id,date,opponentId:other.id,rating:r.rating,change:i?-delta:delta});}
   for(const g of m.games){
    const gr=resultFor(g.outcome,r.id);
    count(r.games,gr);
    if(g.starterId!==null)count(g.starterId===r.id?r.first:r.second,gr);
    if(gr==='wins')add(r.winningHealth,g.health[i]);
    const resultMetrics=r.gameMetricsByResult[gr];
    for(const [key,value] of Object.entries({health:g.health[i],cp:g.cp[i],turns:g.turns,minutes:g.minutes,ultimates:g.ultimates[i]})){
     add(r[key],value);
     if(resultMetrics)add(resultMetrics[key],value);
    }
   }
  }
 }
 return {rows,selected};
}
// Tournament achievements are deliberately distinct from match filters and match victories.
export function tournamentStatistics(data){const rows=new Map(heroes.map(h=>[h.id,{entered:0,completed:0,qualifications:0,groupWins:0,titles:0,placement:metric()}]));
 for(const t of data.tournaments){if(t.status==='draft')continue;const complete=t.stages.every(s=>!s.configurationPending&&s.groups.length>0&&s.groups.every(g=>groupComplete(g,data.matches)))&&!t.stages.some(s=>s.advancePlan&&!childrenOf(t,s).length);for(const id of t.entrantIds){const r=rows.get(id);r.entered++;if(complete)r.completed++;}
  const terminal=t.stages.filter(s=>!childrenOf(t,s).length);for(const s of t.stages){if(s.qualification)for(const id of s.qualification.selectedIds)rows.get(id).qualifications++;if(s.configurationPending)continue;const m=stageMatches(s,data.matches);for(const g of s.groups){if(!groupComplete(g,m))continue;const ranks=standings(g,s.rules,m,s.rules.crossGroup?s.groups:[g]);
   // Each completed group is one equally weighted sample on a 0–100 scale.
   for(const r of ranks)if(ranks.length>1)add(rows.get(r.id).placement,(ranks.length-r.rank)/(ranks.length-1)*100);
   const winners=ranks.filter(r=>r.rank===1);if(winners.length===1){const r=rows.get(winners[0].id);r.groupWins++;if(complete&&terminal.length===1&&terminal[0]===s&&s.groups.length===1)r.titles++;}}}
 }return rows;
}
export function seedByElo(stage,matches){const {rows}=calculateStatistics(matches);for(const g of stage.groups)g.entrantIds.sort((a,b)=>rows.get(b).rating-rows.get(a).rating);if(stage.format==='swiss')stage.rules.opening='seededHalves';}
