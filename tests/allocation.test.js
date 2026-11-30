import test from 'node:test';
import assert from 'node:assert/strict';
import {newTournament,move,swapGroupEntrants,validate,empty,validateBackup} from '../src/domain.js';
import {groups} from '../src/config-ui.js';
import {setFormat,syncFormat,configureBracket} from '../src/formats.js';

test('manual swap preserves group sizes, seed positions, membership and backup validity',()=>{
 const t=newTournament(),[a,b]=t.stages[0].groups;
 const x=a.entrantIds[1],y=b.entrantIds[3]; t.name='Test';
 swapGroupEntrants(t,x,y);
 assert.equal(a.entrantIds[1],y);assert.equal(b.entrantIds[3],x);
 assert.equal(a.entrantIds.length,8);assert.equal(b.entrantIds.length,8);
 assert.deepEqual(t.stages[0].groups.flatMap(g=>g.entrantIds).sort(),[...t.entrantIds].sort());
 assert.deepEqual(validate(t).errors,[]);const d=empty();d.tournaments.push(t);assert.doesNotThrow(()=>validateBackup(JSON.parse(JSON.stringify(d))));
});
test('swap with unassigned character and reject invalid exchanges without mutation',()=>{
 const t=newTournament(),[a,b]=t.stages[0].groups,x=a.entrantIds[0],y=b.entrantIds[0];move(t,y,'');swapGroupEntrants(t,x,y);
 assert.equal(a.entrantIds[0],y);assert.ok(!t.stages[0].groups.some(g=>g.entrantIds.includes(x)));
 const old=JSON.stringify(t);assert.throws(()=>swapGroupEntrants(t,y,y));assert.throws(()=>swapGroupEntrants(t,y,a.entrantIds[1]));assert.throws(()=>swapGroupEntrants(t,y,'fake'));assert.equal(JSON.stringify(t),old);
});
test('allocation controls expose every selected hero exactly once, selected state and eligible destinations',()=>{
 const t=newTournament(),[a,b]=t.stages[0].groups,x=a.entrantIds[0],y=b.entrantIds[0];move(t,y,'');
 const html=groups(t,{hero:x});assert.equal((html.match(/data-action="allocate-hero"/g)||[]).length,45);assert.ok(html.includes('Unassigned (1)'));assert.ok(html.includes(`data-id="${x}" aria-pressed="true"`));assert.ok(html.includes('Destination group'));assert.equal((html.match(/data-action="allocate-move"/g)||[]).length,6);
 const swap=groups(t,{hero:x,swap:true});assert.ok(swap.includes('Tap a character in another group to swap.'));assert.ok(!swap.includes('data-action="allocate-move"'));assert.ok(!swap.includes('id="allocation-target"'));assert.ok(swap.includes(`data-id="${y}" aria-pressed="false"`));
});
test('round-robin recalculates moved group round counts and knockout hides allocation',()=>{
 const t=newTournament(),[a,b]=t.stages[0].groups;setFormat(t.stages[0],'roundRobin');move(t,a.entrantIds[0],b.id);syncFormat(t.stages[0]);assert.equal(a.roundCount,7);assert.equal(b.roundCount,9);assert.ok(groups(t).includes('9 scheduled rounds'));setFormat(t.stages[0],'knockout');configureBracket(t.stages[0],t.entrantIds);assert.ok(!groups(t).includes('allocate-hero'));
});
