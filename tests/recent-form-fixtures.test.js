import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,group,newTournament,validateBackup} from '../src/domain.js';
import {blankGame,newMatch,withGames} from '../src/matches.js';
import {commitCrossRound,commitRound,proposeCrossRound,proposeRound} from '../src/swiss.js';
import {fixtureQueue} from '../src/sequence.js';
import {fixtureShortcuts,tournamentView} from '../src/swiss-ui.js';
import {calculateStatistics,recentStreaks} from '../src/statistics.js';
import {globalSubject} from '../src/statistics-pages.js';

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
 assert.equal((html.match(/data-stats-action="hero"/g)??[]).length,5);

 const later=[...matches,result(['barbarian','ninja'],'barbarian',7),result(['monk','paladin'],'draw',8)];
 const updated=recentStreaks(calculateStatistics(later,{rating:'casual'}).rows);
 assert.deepEqual(updated.wins.map(r=>[r.id,r.length]),[['barbarian',2],['moon-elf',1]]);
 assert.ok(!updated.wins.some(r=>r.id==='monk'||r.id==='paladin'));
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
 assert.match(shortcuts,/Group 1 \(1\)/);
 const overview=tournamentView(t,data.matches,null,null,{shortcuts});
 assert.ok(overview.indexOf('Next fixture')<overview.indexOf('data-action="group-open"'));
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
 for(const g of s.groups)assert.ok(queue.groups.get(g.id).some(m=>m.id===shared.id));
});
