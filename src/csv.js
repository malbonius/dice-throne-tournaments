// Read-only CSV projections of authoritative records. No persistent counters.
import {heroById,heroes} from './catalogue.js';
import {seriesResult} from './matches.js';
import {standings,groupComplete} from './swiss.js';
import {stageMatches} from './stages.js';
import {calculateStatistics,tournamentStatistics,winRate,average,completionDate} from './statistics.js';
const name=id=>id==='draw'?'Draw':heroById.get(id)?.name??id??'';
// Prevent spreadsheet formula execution for arbitrary user-entered names/notes.
export function csvCell(value){if(value===null||value===undefined)return '';let s=String(value);if(typeof value==='string'&&/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(s))s="'"+s;return /[",\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;}
export function csvText(headers,rows){return '\uFEFF'+[headers,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n';}
const common=['Match ID','Source','Tournament ID','Tournament','Stage ID','Stage','Group ID','Group','Other group ID','Other group','Round','Character A ID','Character A','Character B ID','Character B','Rated','Best of','Status'];
function contextRow(data,m){const c=m.context,t=data.tournaments.find(t=>t.id===c?.tournamentId),s=t?.stages.find(s=>s.id===c?.stageId),g=s?.groups.find(g=>g.id===c?.groupId),other=s?.groups.find(g=>g.id===c?.crossGroupId);return [m.id,c?'Tournament':'Standalone',c?.tournamentId,t?.name,c?.stageId,s?.name,c?.groupId,g?.name,c?.crossGroupId,other?.name,g?.rounds.find(r=>r.id===c?.roundId)?.number,m.entrantIds[0],name(m.entrantIds[0]),m.entrantIds[1],name(m.entrantIds[1]),m.rated,m.bestOf,m.status];}
const metric=(r,k)=>[average(r[k]),r[k].count];
export const CSV_TYPES={matches:'Match records',games:'Individual game records',standings:'Tournament standings / knockout ranks',byes:'Byes and automatic advances',statistics:'Character statistics',matchups:'Head-to-head records'};
export function exportCSV(data,type,{scope='all',filters={},set='',opponentSet='',heroIds,opponentIds}={}){
 if(!Object.hasOwn(CSV_TYPES,type))throw Error('Unknown CSV export type.');
 const tournaments=data.tournaments.filter(t=>scope==='all'||scope===t.id),matches=data.matches.filter(m=>scope==='all'||(scope==='standalone'?!m.context:m.context?.tournamentId===scope));
 if(type==='matches'||type==='games'){
  const rows=[];for(const m of matches){const base=contextRow(data,m),r=seriesResult(m);if(type==='matches')rows.push([...base,r.complete?name(r.outcome):'',r.complete?r.outcome:'',...r.wins,r.draws,m.startingHealth[0],m.startingHealth[1],name(m.starterId),m.allowDraw,m.createdAt,m.updatedAt,r.complete?new Date(completionDate(m)).toISOString():'',m.notes]);else for(const [i,g] of m.games.entries())rows.push([...base,i+1,name(g.outcome),g.outcome,name(g.starterId),g.playedAt,...g.health,...g.cp,...g.ultimates,g.turns,g.minutes,g.notes]);}
  return csvText([...common,...(type==='matches'?['Outcome','Outcome ID','Games won A','Games won B','Games drawn','Starting health A','Starting health B','Planned starter','Draws allowed','Created at','Updated at','Completed at','Match notes']:['Game number','Outcome','Outcome ID','Starter','Played at','Final health A','Final health B','Final CP A','Final CP B','Ultimates A','Ultimates B','Turns','Minutes','Game notes'])],rows);
 }
 if(type==='standings'||type==='byes'){
  const head=['Tournament ID','Tournament','Stage ID','Stage','Format','Group ID','Group'];const rows=[];
  for(const t of tournaments)for(const s of t.stages)for(const g of s.groups){const base=[t.id,t.name,s.id,s.name,s.format,g.id,g.name],ms=stageMatches(s,data.matches),ko=s.format==='knockout';if(type==='byes'){for(const r of g.rounds){for(const id of ko?(r.advanceIds??[]):(r.byeId?[r.byeId]:[]))rows.push([...base,r.number,id,name(id),ko?'Automatic advance':'Bye',ko?null:s.rules.bye]);}continue;}
   for(const r of standings(g,s.rules,ms,s.rules.crossGroup?s.groups:[g]))rows.push([...base,groupComplete(g,ms)?'Final':'Provisional',g.rounds.length,g.roundCount,r.id,name(r.id),r.rank,r.played,r.wins,r.losses,r.draws,ko?null:r.byes,ko?null:s.rules.startingPoints?.[r.id]??0,ko?null:r.points,ko?null:r.buchholz,ko?null:r.medianBuchholz,ko?null:r.sonnebornBerger,ko?null:r.opponentWinRate*100,ko?null:r.gameDifferential,ko||!r.healthComplete?null:r.healthDifferential,ko?'':(s.rules.tiebreakers??[]).join(' > ')]);
  }
  return csvText([...head,...(type==='byes'?['Round','Character ID','Character','Type','Points']:['Ranking status','Generated rounds','Planned rounds','Character ID','Character','Rank','Played','Wins','Losses','Draws','Byes','Starting points','Points','Buchholz','Median Buchholz','Sonneborn-Berger','Opponent win rate (%)','Game differential','Health differential','Configured tiebreaker order'])],rows);
 }
 const {rows}=calculateStatistics(matches,filters),global=calculateStatistics(data.matches),ach=tournamentStatistics(data),chosen=heroes.filter(h=>(!set||h.setId===set)&&(!heroIds||heroIds.includes(h.id)));
 if(type==='matchups')return csvText(['Character ID','Character','Opponent ID','Opponent','Played','Wins','Losses','Draws','Win rate (%)'],chosen.flatMap(h=>[...rows.get(h.id).byOpponent]
  .filter(([id])=>(!opponentSet||heroById.get(id)?.setId===opponentSet)&&(!opponentIds||opponentIds.includes(id)))
  .map(([id,r])=>[h.id,h.name,id,name(id),r.played,r.wins,r.losses,r.draws,winRate(r)*100])));
 const metrics=['winningHealth','health','cp','turns','minutes','ultimates'];return csvText(['Character ID','Character','Set ID','Played','Wins','Losses','Draws','Win rate (%)','Games played','Games won','Games lost','Games drawn','First starter games','First starter wins','Second starter games','Second starter wins','Current streak (signed)','Longest winning streak',...metrics.flatMap(k=>[k+' average',k+' samples']),'All-time Elo','All-time rated matches','All-time tournaments entered','All-time tournaments completed','All-time advancements','All-time group/stage wins','All-time titles','All-time average group finish (%)','All-time completed group samples'],chosen.map(h=>{const r=rows.get(h.id),g=global.rows.get(h.id),a=ach.get(h.id);return [h.id,h.name,h.setId,r.played,r.wins,r.losses,r.draws,r.played?winRate(r)*100:null,r.games.played,r.games.wins,r.games.losses,r.games.draws,r.first.played,r.first.wins,r.second.played,r.second.wins,r.streak,r.longestWinStreak,...metrics.flatMap(k=>metric(r,k)),g.ratedPlayed?g.rating:null,g.ratedPlayed,a.entered,a.completed,a.qualifications,a.groupWins,a.titles,...metric(a,'placement')];}));
}
export function downloadCSV(csv,filename){const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
