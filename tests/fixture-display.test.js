import test from 'node:test';
import assert from 'node:assert/strict';
import {newTournament,group} from '../src/domain.js';
import {proposeRound,commitRound,proposeCrossRound,commitCrossRound} from '../src/swiss.js';
import {setFormat,fixedProposal,commitFixed} from '../src/formats.js';
import {blankGame,withGames,reviseMatch} from '../src/matches.js';
import {tournamentView} from '../src/swiss-ui.js';
function setup(n=8,format='swiss'){
 const t=newTournament();t.name='Fixture display';t.status='active';t.entrantIds=t.entrantIds.slice(0,n);
 const s=t.stages[0],g=group('Main',t.entrantIds);g.roundCount=2;s.groups=[g];setFormat(s,format);if(format==='swiss')g.roundCount=2;return {t,s,g,m:[]};
}
function add(x){const {t,s,g,m}=x;return s.format==='swiss'?commitRound(t,g,proposeRound(g,s.rules,m),m):commitFixed(t,g,fixedProposal(g,s.format,m),m);}
function play(m,n=1){return withGames(m,Array.from({length:n},()=>({...blankGame(),outcome:m.entrantIds[0],playedAt:'2026-11-29T22:00:00Z'})));}
const render=x=>tournamentView(x.t,x.m,x.g.id,null);
const id=m=>`data-id="${m.id}"`;
test('unplayed fixtures first; pending gold and completed green in one closed history',()=>{
 const x=setup();x.s.rules.bestOf=3;add(x);x.m[0]=play(x.m[0],2);x.m[1]=reviseMatch(x.m[1],{status:'postponed'});x.m[2]=play(x.m[2]);
 const before=JSON.stringify(x),html=render(x),split=html.indexOf('<details class="panel fixture-history">');assert.ok(split>0);const active=html.slice(0,split),history=html.slice(split);
 assert.ok(active.indexOf(id(x.m[3]))<active.indexOf(id(x.m[1])));assert.ok(active.indexOf(id(x.m[3]))<active.indexOf(id(x.m[2])));
 assert.match(active,/fixture-status-unplayed">Unplayed/);assert.match(active,/fixture-status-pending">Postponed/);assert.match(active,/fixture-status-pending">In progress/);
 assert.match(history,/Completed matches \(1\)/);assert.match(history,/fixture-status-completed">Completed · .* wins/);assert.ok(history.includes(id(x.m[0])));assert.ok(!active.includes(id(x.m[0])));assert.equal(JSON.stringify(x),before);
});
test('all previous rounds and current results grouped together, with bye metadata and unique fixtures',()=>{
 const x=setup(5);add(x);x.m=x.m.map(m=>play(m));add(x);x.m[2]=play(x.m[2]);const html=render(x),i=html.indexOf('<details class="panel fixture-history">'),history=html.slice(i);
 assert.match(history,/Completed matches \(3\)/);assert.match(history,/Round 2/);assert.match(history,/Round 1/);assert.match(history,/Bye \(/);assert.match(html.slice(0,i),/Bye \(/);assert.equal((html.match(/<details class="panel fixture-history"/g)||[]).length,1);for(const m of x.m)assert.equal(html.split(id(m)).length,2);
 x.m[3]=play(x.m[3]);assert.match(render(x),/<details class="panel fixture-history" open>/);
});
test('round-robin uses new history but knockout remains bracket-only',()=>{
 const x=setup(4,'roundRobin');add(x);x.m[0]=play(x.m[0]);assert.match(render(x),/fixture-history/);assert.match(render(x),/fixture-status-unplayed/);
 const y=setup(4,'knockout');add(y);y.m[0]=play(y.m[0]);const html=render(y);assert.match(html,/bracket-winner/);assert.doesNotMatch(html,/fixture-history|fixture-status/);
});
test('cross-group completed fixture appears once per group in collapsed history',()=>{
 const x=setup(6);x.s.groups=[group('A',x.t.entrantIds.slice(0,3)),group('B',x.t.entrantIds.slice(3))];x.s.groups.forEach(g=>g.roundCount=2);x.s.rules.crossGroup=true;
 commitCrossRound(x.t,proposeCrossRound(x.t,x.m),x.m);const i=x.m.findIndex(m=>m.context.crossGroupId);x.m[i]=play(x.m[i]);for(const g of x.s.groups){const html=tournamentView(x.t,x.m,g.id,null),history=html.slice(html.indexOf('<details class="panel fixture-history">'));assert.match(history,/Cross-group/);assert.equal(history.split(id(x.m[i])).length,2);assert.equal(html.split(id(x.m[i])).length,2);}
});
