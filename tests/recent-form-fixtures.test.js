import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,group,newTournament,validateBackup} from '../src/domain.js';
import {blankGame,newMatch,withGames} from '../src/matches.js';
import {commitCrossRound,commitRound,proposeCrossRound,proposeRound} from '../src/swiss.js';
import {fixtureQueue,fixtureForShortcut} from '../src/sequence.js';
import {fixtureShortcuts,tournamentView} from '../src/swiss-ui.js';
import {calculateStatistics,recentStreaks,streakLabel} from '../src/statistics.js';
import {globalSubject} from '../src/statistics-pages.js';
import {exportCSV} from '../src/csv.js';

function result(heroes,outcome,day,rated=false){
 const match=newMatch({entrantIds:heroes,rated,allowDraw:true});
 return withGames(match,[{...blankGame(),outcome,playedAt:`2026-12-${String(day).padStart(2,'0')}T12:00:00Z`}]);
}

test('recent streaks use filtered completed matches and historical pre-match opponent Elo',()=>{
 const matches=[
  result(['barbarian','moon-elf'],'barbarian',1,true),
  result(['barbarian','monk'],'monk',3),
  result(['moon-elf','paladin'],'paladin',4),
  result(['shadow-thief','moon-elf'],'moon-elf',5),
  result(['pyromancer','barbarian'],'barbarian',6),
 ];
 const stats=calculateStatistics(matches,{rating:'casual'});
 const ranked=recentStreaks(stats.rows);
 assert.deepEqual(ranked.wins.map(r=>[r.id,r.length,r.opponentElo]),[
  ['monk',1,1516],['barbarian',1,1500],['moon-elf',1,1500],
 ]);
 assert.deepEqual(ranked.losses.map(r=>[r.id,r.length,r.opponentElo]),[
  ['shadow-thief',1,1484],['pyromancer',1,1516],
 ]);
 const html=globalSubject(stats,null,{tab:'recent'});
 assert.match(html,/Top 3 · win streaks/);
 assert.match(html,/Bottom 3 · loss streaks/);
 assert.match(html,/Avg opponent Elo 1,516/);
 assert.match(html,/Unbeaten and winless runs/);
 assert.doesNotMatch(html,/<strong>\d+D<\/strong>/);

 const later=[...matches,result(['barbarian','ninja'],'barbarian',7),result(['monk','paladin'],'draw',8)];
 const updated=recentStreaks(calculateStatistics(later,{rating:'casual'}).rows);
 assert.deepEqual(updated.wins.map(r=>[r.id,r.length]),[['barbarian',2],['moon-elf',1]]);
 assert.ok(!updated.wins.some(r=>r.id==='monk'||r.id==='paladin'));
 assert.deepEqual(updated.draws.map(r=>[r.id,r.length]),[['monk',1],['paladin',1]]);
 assert.match(globalSubject(calculateStatistics(later),null,{tab:'recent'}),/<strong>1D<\/strong>/);
});

test('draws extend unbeaten and winless runs and match and game streaks use their own chronological results',()=>{
 const hero='barbarian',opponent='monk',ids=[hero,opponent];
 const game=(day,outcome)=>({...blankGame(),outcome,playedAt:`2026-12-0${day}T12:00:00Z`});
 const series=withGames(newMatch({entrantIds:ids,bestOf:3}),[game(1,hero),game(5,hero)]);
 const matches=[series,result(ids,'draw',2),result(ids,opponent,3),result(ids,'draw',6),result(ids,'draw',7)];
 const stats=calculateStatistics(matches),r=stats.rows.get(hero);
 assert.equal(streakLabel(r),'2D');
 assert.equal(r.unbeatenStreak,3);
 assert.equal(r.winlessStreak,2);
 assert.equal(r.longestWinStreak,1);
 assert.deepEqual(r.gameStreaks,{streak:0,drawStreak:2,unbeatenStreak:3,winlessStreak:2,longestWinStreak:1});
 const earlier=calculateStatistics(matches,{to:'2026-12-05'}).rows.get(hero);
 assert.equal(streakLabel(earlier.gameStreaks),'1W');
 assert.equal(earlier.gameStreaks.longestWinStreak,1);
 const statsThroughLoss=calculateStatistics(matches,{to:'2026-12-03'});
 assert.equal(streakLabel(statsThroughLoss.rows.get(hero)),'1L');
 assert.equal(statsThroughLoss.rows.get(hero).winlessStreak,2);
 assert.equal(statsThroughLoss.rows.get(hero).unbeatenStreak,0);
 assert.ok(recentStreaks(stats.rows).unbeaten.some(row=>row.id===hero&&row.length===3));
 const [,row]=exportCSV({...empty(),matches},'statistics',{heroIds:[hero]}).trim().split('\r\n');
 assert.deepEqual(row.split(',').slice(-6),['2D','3','2','2D','3','2']);
});

function tournament(sizes,{crossGroup=false,bestOf=1,roundCount=1}={}){
 const data=empty(),t=newTournament(),s=t.stages[0];
 t.name='Test tournament';t.status='active';
 t.entrantIds=t.entrantIds.slice(0,sizes.reduce((a,b)=>a+b,0));
 let index=0;
 s.groups=sizes.map((size,i)=>{
  const g=group(`Group ${i+1}`,t.entrantIds.slice(index,index+size));
  index+=size;g.roundCount=roundCount;return g;
 });
 Object.assign(s.rules,{crossGroup,bestOf});
 data.tournaments.push(t);
 return {data,t,s};
}

test('fixture shortcuts prioritise ready series in the earliest round and omit postponed or locked fixtures',()=>{
 const {data,t,s}=tournament([4,4],{bestOf:3,roundCount:2});
 const [a,b]=s.groups;
 for(const g of s.groups)commitRound(t,g,proposeRound(g,s.rules,data.matches),data.matches);
 const first=data.matches.find(m=>m.id===a.rounds[0].matchIds[0]);
 const started=data.matches.find(m=>m.id===b.rounds[0].matchIds[1]);
 data.matches=data.matches.map(m=>m.id===started.id?withGames(m,[{
  ...blankGame(),outcome:m.entrantIds[0],playedAt:'2026-12-16T12:00:00Z',
 }]):m.id===first.id?{...m,status:'postponed'}:m);
 validateBackup(data);
 const queue=fixtureQueue(t,s,data.matches);
 assert.equal(queue.all[0].id,started.id);
 assert.deepEqual(queue.groups.get(a.id).map(m=>m.id),[a.rounds[0].matchIds[1]]);
 assert.equal(queue.groups.get(b.id)[0].id,started.id);
 const shortcuts=fixtureShortcuts(s,queue);
 assert.match(shortcuts,/Next fixture/);
 assert.match(shortcuts,/Random fixture/);
 assert.match(shortcuts,/Open next in group/);
 assert.match(shortcuts,/data-action="fixture-group-random"[^>]*>Random fixture in group/);
 assert.equal(fixtureForShortcut(queue,'fixture-group',b.id).id,started.id);
 assert.equal(fixtureForShortcut(queue,'fixture-group-random',a.id,()=>.99).id,a.rounds[0].matchIds[1]);
 assert.equal(fixtureForShortcut(queue,'fixture-group-random',b.id,()=>.99).id,b.rounds[0].matchIds[0]);
 assert.equal(fixtureForShortcut(queue,'fixture-group-random','missing',()=>.5),undefined);
 assert.ok(queue.all.includes(fixtureForShortcut(queue,'fixture-random',undefined,()=>.99)));
 assert.match(shortcuts,/Group 1 \(1\)/);
 const overview=tournamentView(t,data.matches,null,null,{shortcuts});
 assert.ok(overview.indexOf('Next fixture')<overview.indexOf('data-action="group-open"'));
 assert.match(overview,/0 \/ 8 matches completed/);
 assert.deepEqual(fixtureQueue({...t,status:'archived'},s,data.matches).all,[]);
 assert.deepEqual(fixtureQueue({...t,stages:[s,{dependencies:[s.id]}]},s,data.matches).all,[]);

 for(const [i,m] of data.matches.entries()){
  if(m.context.groupId!==a.id)continue;
  const game={...blankGame(),outcome:m.entrantIds[0],playedAt:'2026-12-16T12:00:00Z'};
  data.matches[i]=withGames(m,[game,game]);
 }
 commitRound(t,a,proposeRound(a,s.rules,data.matches),data.matches);
 const later=fixtureQueue(t,s,data.matches);
 assert.deepEqual(later.all.slice(0,2).map(m=>m.context.groupId),[b.id,b.id]);
 assert.deepEqual(later.all.slice(2).map(m=>m.context.roundId),[a.rounds[1].id,a.rounds[1].id]);
 assert.match(tournamentView(t,data.matches,null,null),/2 \/ 8 matches completed/);
});

test('a shared cross-group fixture appears once overall and is reachable from either group',()=>{
 const {data,t}=tournament([3,3],{crossGroup:true});
 commitCrossRound(t,proposeCrossRound(t,data.matches),data.matches);
 const [s]=t.stages;
 validateBackup(data);
 const shared=data.matches.find(m=>m.context.crossGroupId);
 assert.ok(shared);
 const queue=fixtureQueue(t,s,data.matches);
 assert.equal(queue.all.filter(m=>m.id===shared.id).length,1);
 for(const g of s.groups){
  const pool=queue.groups.get(g.id);
  const index=pool.findIndex(m=>m.id===shared.id);
  assert.ok(index>=0);
  assert.equal(fixtureForShortcut(queue,'fixture-group-random',g.id,()=>(index+.5)/pool.length).id,shared.id);
 }
 data.matches=data.matches.map(m=>m.id===shared.id
  ?withGames(m,[{...blankGame(),outcome:m.entrantIds[0],playedAt:'2026-12-16T12:00:00Z'}]):m);
 assert.match(tournamentView(t,data.matches,null,null),/1 \/ 3 matches completed/);
});
