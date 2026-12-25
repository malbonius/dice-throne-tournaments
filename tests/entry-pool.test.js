import test from 'node:test';
import assert from 'node:assert/strict';
import {heroes,sets,heroById} from '../src/catalogue.js';
import {empty,newTournament,group,validateBackup,validate} from '../src/domain.js';
import {newMatch,blankGame,withGames} from '../src/matches.js';
import {setFormat,fixedProposal,commitFixed} from '../src/formats.js';
import {average,calculateStatistics} from '../src/statistics.js';
import {entryPoolData,defaultPoolConfig,poolEligible,selectEntryPool,generateEntryPool,allocateEntryPool,applyEntryPool,POOL_CRITERIA,GROUP_METHODS,BRACKET_METHODS,bracketOpening,criterionSummary,allocationSummary} from '../src/entry-pool.js';
import {entryPoolController} from '../src/entry-pool-ui.js';
import {groups} from '../src/config-ui.js';
import {prepareBackupMerge} from '../src/backup-merge.js';

const idList=heroes.map(h=>h.id);
const rng=()=>.37;
const A='barbarian',B='moon-elf',C='pyromancer',D='shadow-thief',E='monk',F='paladin',G='ninja',H='treant';
const match=(ids,outcome,date,rated=true)=>withGames(newMatch({entrantIds:ids,rated,allowDraw:true}),[{...blankGame(ids[0]),outcome,playedAt:date}]);
function fixture(){
 const data=empty(),draft=newTournament();draft.name='Generated Cup';data.tournaments.push(draft);
 const t=newTournament();t.name='Previous Cup';t.status='active';t.entrantIds=[A,B,C];t.stages[0].groups=[group('Main group',t.entrantIds)];setFormat(t.stages[0],'roundRobin');
 const s=t.stages[0],g=s.groups[0];
 for(let i=0;i<g.roundCount;i++){commitFixed(t,g,fixedProposal(g,s.format,data.matches),data.matches);data.matches=data.matches.map(m=>m.status!=='completed'?withGames(m,[{...blankGame(),outcome:m.entrantIds.includes(A)?A:m.entrantIds.includes(B)?B:m.entrantIds[0],playedAt:`2026-11-0${i+1}T12:00:00Z`}]):m);}
 t.status='archived';data.tournaments.push(t);
 for(let i=0;i<10;i++){
  const day=String(i+1).padStart(2,'0');
  data.matches.push(match([A,D],A,`2026-12-${day}T08:00:00Z`));
  data.matches.push(match([E,F],i<8?E:F,`2026-12-${day}T09:00:00Z`));
 }
 data.matches.push(match([G,H],G,'2026-12-12T09:00:00Z',false));
 data.matches.push(newMatch({entrantIds:['rogue','druid']}));
 validateBackup(data);return {data,draft,t};
}
const config=(t,over={})=>({...defaultPoolConfig(t),total:2,groupCount:1,minMatches:1,rules:[{criterion:'random',count:null}],...over});
test('catalogue complexity matches a complete 1–6 roster',()=>{
 assert.equal(heroes.length,45);assert.ok(heroes.every(h=>Number.isInteger(h.complexity)&&h.complexity>=1&&h.complexity<=6));assert.equal(heroById.get(A).complexity,1);assert.equal(heroById.get('artificer').complexity,6);
});
test('actual completed match, Elo and archived tournament history drive all rankings without writes',()=>{
 const {data,draft,t}=fixture(),before=structuredClone(data),s=entryPoolData(data,draft.id);
 assert.equal(s.lastTournament.id,t.id);assert.equal(s.rows.get(A).played,12);assert.equal(s.achievements.get(A).titles,1);assert.ok(average(s.achievements.get(A).placement)>average(s.achievements.get(C).placement));
 const choose=(criterion,extra={})=>generateEntryPool(config(draft,{rules:[{criterion,count:null}],...extra}),s,rng);
 assert.equal(choose('eloHigh').ids[0],A);
 assert.equal(choose('eloLow').ids[0],D);
 assert.equal(choose('eloGain').ids[0],A);
 assert.equal(choose('eloLoss').ids[0],D);
 assert.equal(choose('winHigh',{minMatches:5}).ids[0],A);
 assert.equal(choose('winLow',{minMatches:5}).ids[0],D);
 assert.equal(choose('formHigh',{recentWindow:10}).ids[0],A);
 assert.equal(choose('formLow',{recentWindow:10}).ids[0],D);
 assert.equal(choose('playedHigh').ids[0],A);
 assert.ok(choose('playedLow').ids.every(id=>!s.rows.get(id).played));
 assert.ok(choose('unplayed').ids.every(id=>!s.rows.get(id).played));
 assert.ok(choose('inactive').ids.every(id=>!s.rows.get(id).played));
 assert.equal(choose('finishHigh').ids[0],A);
 assert.equal(choose('finishLow').ids[0],C);
 assert.equal(choose('titlesHigh').ids[0],A);
 assert.ok(choose('neverWon').ids.every(id=>s.achievements.get(id).titles===0));
 assert.ok(choose('titlesLow').ids.every(id=>s.achievements.get(id).titles===0));
 assert.ok(choose('enteredHigh').ids.every(id=>s.achievements.get(id).entered===1));
 assert.ok(choose('enteredLow').ids.every(id=>s.achievements.get(id).entered===0));
 assert.ok(choose('absentLast').ids.every(id=>!t.entrantIds.includes(id)));
 assert.equal(choose('eloTarget',{targetElo:s.rows.get(E).rating}).ids[0],E);
 assert.ok(!choose('winHigh',{minMatches:100}).complete);
 assert.ok(!choose('eloGain',{minMatches:100}).complete);
 assert.deepEqual(data,before);
});
test('ordered quotas, strict eligibility, locks, shortages and explicit remainder',()=>{
 const {data,draft}=fixture(),s=entryPoolData(data,draft.id);
 const c=config(draft,{total:6,groupCount:2,setIds:['s1'],locked:[A],excluded:[H],rules:[{criterion:'eloHigh',count:2},{criterion:'unplayed',count:2},{criterion:'random',count:null}]});
 const p=generateEntryPool(c,s,rng);
 assert.equal(p.ids[0],A);assert.equal(p.entries[0].criterion,'locked');
 assert.ok(!p.ids.includes(H));assert.ok(p.ids.every(id=>heroById.get(id).setId==='s1'));
 assert.equal(new Set(p.ids).size,6);assert.equal(p.reports[1].shortfall,2);assert.equal(p.reports[2].requested,3);assert.equal(p.complete,true);
 const strict=generateEntryPool({...c,rules:[{criterion:'eloHigh',count:2},{criterion:'unplayed',count:3}]},s,rng);
 assert.equal(strict.complete,false);
 assert.throws(()=>generateEntryPool({...c,excluded:[A]},s,rng),/locked hero/i);
 assert.throws(()=>generateEntryPool({...c,total:3},s,rng),/group count|exceed/i);
 assert.throws(()=>generateEntryPool({...c,groupCount:4},s,rng),/at least two/i);
 assert.throws(()=>generateEntryPool({...c,locked:[A,A]},s,rng),/valid locked/i);
 assert.equal(poolEligible({...c,ratingMode:'rated'},s).every(id=>s.rows.get(id).ratedPlayed>0),true);
 assert.equal(poolEligible({...c,ratingMode:'unrated'},s).every(id=>s.rows.get(id).ratedPlayed===0),true);
 const provisional=generateEntryPool(config(draft,{ratingMode:'provisional',targetElo:1500,rules:[{criterion:'eloTarget',count:null}]}),s,rng);
 assert.ok(provisional.entries.every(e=>e.detail.includes('provisional')));
});
test('all criteria produce unique eligible entries; closest and mixed pools are intentional',()=>{
 const {data,draft}=fixture(),s=entryPoolData(data,draft.id);
 for(const [criterion] of POOL_CRITERIA.flatMap(([,items])=>items)){
  const p=generateEntryPool(config(draft,{total:6,groupCount:3,rules:[{criterion,count:null}]}),s,rng);
  assert.equal(p.ids.length,new Set(p.ids).size,criterion);assert.ok(p.ids.every(id=>idList.includes(id)),criterion);
  assert.equal(p.complete,p.ids.length===6,criterion);
 }
 const close=generateEntryPool(config(draft,{total:3,rules:[{criterion:'closeElo',count:null}]}),s,rng);
 const ratings=[...s.rows.values()].filter(x=>x.ratedPlayed).map(x=>x.rating).sort((a,b)=>a-b),optimal=Math.min(...ratings.slice(0,-2).map((x,i)=>ratings[i+2]-x));
 assert.equal(Math.max(...close.ids.map(id=>s.rows.get(id).rating))-Math.min(...close.ids.map(id=>s.rows.get(id).rating)),optimal);
 const mixed=generateEntryPool(config(draft,{total:9,groupCount:3,rules:[{criterion:'mixedDifficulty',count:null}]}),s,rng);
 assert.deepEqual([1,2,3].map(k=>mixed.ids.filter(id=>Math.ceil(heroById.get(id).complexity/2)===k).length),[3,3,3]);
 const setsPool=generateEntryPool(config(draft,{total:14,groupCount:2,rules:[{criterion:'balancedSets',count:null}]}),s,rng);
 assert.ok(sets.every(set=>setsPool.ids.filter(id=>heroById.get(id).setId===set.id).length===2));
 const noHistory=entryPoolData(empty(),'new');
 const unseen=generateEntryPool(config(draft,{total:4,rules:[{criterion:'unexplored',count:null}]}),noHistory,rng);
 assert.ok(unseen.complete);
 const absent=generateEntryPool(config(draft,{rules:[{criterion:'absentLast',count:null}]}),noHistory,rng);
 assert.equal(absent.complete,false);assert.ok(absent.reports[0].note);
});
test('each group and bracket allocation has balanced sizes, real schedule and valid saved draft',()=>{
 const {data,draft}=fixture(),s=entryPoolData(data,draft.id),before=structuredClone(data);
 const ids=idList.slice(0,11);
 for(const format of ['swiss','roundRobin','knockout']){
  for(const [method] of (format==='knockout'?BRACKET_METHODS:GROUP_METHODS)){
   const c=config(draft,{total:11,groupCount:3,format,allocation:method,locked:ids,rules:[]});
   const p=generateEntryPool(c,s,rng);assert.ok(p.complete);
   const t=structuredClone(draft);applyEntryPool(t,p);
   assert.deepEqual(t.entrantIds,ids);assert.equal(t.stages[0].format,format);
   if(format!=='knockout'&&method==='manual'){
    assert.deepEqual(t.stages[0].groups.map(g=>g.entrantIds.length),[0,0,0]);assert.ok(validate(t).errors.length);
   }else{
    assert.equal(new Set(p.groups.flat()).size,11);
    if(format==='knockout'){
     const opening=bracketOpening(p.groups[0]);assert.equal(opening.filter(pair=>pair.includes(null)).length,5);
     assert.equal(opening.flat().filter(Boolean).length,11);
     // Standard engine uses exactly these pairings and automatic advances.
     const round=fixedProposal(t.stages[0].groups[0],format,[]);
     assert.deepEqual(round.pairs,opening.filter(pair=>pair.every(Boolean)));
     if(method==='balancedElo')assert.deepEqual(p.groups[0].map(id=>s.rows.get(id).rating),p.groups[0].map(id=>s.rows.get(id).rating).sort((a,b)=>b-a));
    }else assert.deepEqual(p.groups.map(g=>g.length),[4,4,3]);
    assert.deepEqual(validate(t).errors,[]);
   }
   const snapshot={...data,tournaments:data.tournaments.map(x=>x.id===t.id?t:x)};
   assert.doesNotThrow(()=>validateBackup(snapshot));assert.doesNotThrow(()=>prepareBackupMerge(empty(),snapshot));
  }
 }
 assert.deepEqual(data,before);
 assert.throws(()=>applyEntryPool({...draft,status:'active'},generateEntryPool(config(draft),s,rng)),/unplayed initial draft/);
});
test('selection is independent of format and allocation; all option summaries are available',()=>{
 const {data,draft}=fixture(),s=entryPoolData(data,draft.id);
 const c=config(draft,{total:8,groupCount:99,format:'not-a-format',allocation:'not-a-method'});
 const p=selectEntryPool(c,s,rng);assert.equal(p.complete,true);assert.equal(p.ids.length,8);assert.equal(new Set(p.ids).size,8);
 assert.equal('groups' in p,false);assert.equal('format' in p,false);assert.equal('allocation' in p,false);
 assert.throws(()=>generateEntryPool(c,s,rng),/format/);
 for(const [,items] of POOL_CRITERIA)for(const [key] of items)assert.ok(criterionSummary(key,c).length>15,key);
 assert.match(criterionSummary('eloTarget',{targetElo:1625}),/1625/);
 assert.match(criterionSummary('formHigh',{recentWindow:10,minMatches:12}),/last 10.*at least 12/);
 for(const [format,methods] of [['swiss',GROUP_METHODS],['roundRobin',GROUP_METHODS],['knockout',BRACKET_METHODS]])
  for(const [key] of methods)assert.ok(allocationSummary(format,key).length>15,format+' '+key);
 assert.notEqual(allocationSummary('swiss','manual'),allocationSummary('knockout','manual'));
});
test('manual tournament setup also displays contextual allocation help',()=>{
 const t=newTournament();
 const html=groups(t,{ids:[],swap:false,targets:[]});
 assert.match(html,/id="group-allocation-method"[^>]* aria-describedby="group-allocation-help"/);
 assert.ok(html.includes(allocationSummary('swiss','balancedElo')));
 t.stages[0].groups=[group('Bracket',t.entrantIds)];setFormat(t.stages[0],'knockout');
 const bracket=groups(t,{ids:[],swap:false,targets:[]});
 assert.match(bracket,/id="bracket-allocation-method"[^>]* aria-describedby="bracket-allocation-help"/);
 assert.ok(bracket.includes(allocationSummary('knockout','balancedElo')));
});

test('controller establishes pool first, retains exact membership in allocation and saves only a fresh complete final preview',async()=>{
 const {data,draft}=fixture(),events={},root={addEventListener:(k,fn)=>events[k]=fn,querySelectorAll:()=>[]};let writes=0,renderCount=0,current=data,savedIds;
 const ui=entryPoolController({root,getData:()=>current,getTournament:()=>draft,isActive:()=>true,refresh:()=>renderCount++,apply:async(id,p)=>{assert.equal(id,draft.id);writes++;savedIds=p.ids;applyEntryPool(draft,p);return true;}});
 const click=(action,extra={})=>events.click({target:{closest:()=>({dataset:{entryPoolAction:action,...extra}})}});
 const change=(field,value,checked=false,extra={})=>events.change({target:{dataset:{entryPoolField:field,...extra},value:String(value),checked}});
 const selectedNames=html=>[...html.matchAll(/class="pool-selected-row"><div>(.*?) <strong>/g)].map(m=>m[1]);
 assert.match(ui.render(draft),/Automatic entry pool/);
 await click('open');let html=ui.render(draft);
 assert.match(html,/Step 1 · Establish your pool/);assert.match(html,/Selection quotas/);assert.match(html,/Balanced strengths/);
 assert.match(html,/Choose at random from the remaining eligible heroes/);
 assert.doesNotMatch(html,/data-entry-pool-field="(?:format|groupCount|allocation)"/);
 change('criterion','eloTarget',false,{index:0});change('targetElo',1625);
 assert.match(ui.render(draft),/Elo is closest to 1625/);
 change('criterion','random',false,{index:0});change('total',8);await click('generate');html=ui.render(draft);
 assert.match(html,/Preview · 8 \/ 8 entrants/);assert.match(html,/Confirm pool &amp; continue/);
 assert.doesNotMatch(html,/Group allocation preview|data-entry-pool-action="apply"/);assert.equal(writes,0);assert.equal(draft.entrantIds.length,45);
 const picks=[...html.matchAll(/data-entry-pool-action="lock-preview"[^>]*data-id="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(picks.length,8);await click('lock-preview',{id:picks[0]});await click('lock-preview',{id:picks[1]});
 assert.match(ui.render(draft),/2 locked/);assert.match(ui.render(draft),/Generate a fresh preview/);
 await click('confirm-pool');assert.match(ui.render(draft),/Step 1/);
 await click('generate');html=ui.render(draft);assert.ok(html.includes('data-id="'+picks[0]+'"')&&html.includes('data-id="'+picks[1]+'"'));
 const names=selectedNames(html);
 await click('confirm-pool');html=ui.render(draft);assert.match(html,/Step 2 · Allocate groups or seeds/);
 assert.match(html,/8 entrants confirmed/);assert.deepEqual(selectedNames(html),names);
 assert.doesNotMatch(html,/data-entry-pool-field="(?:criterion|total|quota)"/);
 assert.doesNotMatch(html,/data-entry-pool-action="apply"/);
 await click('apply');assert.equal(writes,0);
 change('groupCount',2);change('allocation','balancedElo');assert.match(ui.render(draft),/snake seeding/);
 await click('reallocate');html=ui.render(draft);assert.match(html,/Group 1 · 4 heroes/);assert.match(html,/Apply pool and allocation/);
 assert.deepEqual(selectedNames(html),names);assert.equal(writes,0);
 await click('back-to-pool');assert.deepEqual(selectedNames(ui.render(draft)),names);
 await click('confirm-pool');assert.match(ui.render(draft),/Group allocation preview/);
 change('groupCount',5);await click('reallocate');assert.match(ui.render(draft),/at least two entrants/);assert.deepEqual(selectedNames(ui.render(draft)),names);
 change('groupCount',2);change('format','knockout');assert.doesNotMatch(ui.render(draft),/data-entry-pool-field="groupCount"/);
 change('allocation','manual');await click('reallocate');assert.match(ui.render(draft),/Seed order \(8\)/);
 await click('seed-down',{index:0});assert.deepEqual(selectedNames(ui.render(draft)),names);
 change('format','roundRobin');change('groupCount',2);change('allocation','sets');await click('reallocate');
 assert.match(ui.render(draft),/Group 1 · 4 heroes/);assert.deepEqual(selectedNames(ui.render(draft)),names);assert.equal(writes,0);
 current={...data};await click('apply');assert.equal(writes,0);assert.match(ui.render(draft),/fresh complete pool|Local records changed/);
 await click('back-to-pool');await click('generate');await click('confirm-pool');await click('reallocate');await click('apply');
 assert.equal(writes,1);assert.equal(draft.entrantIds.length,8);assert.equal(draft.stages[0].format,'roundRobin');assert.equal(draft.stages[0].groups.length,2);
 assert.deepEqual(draft.entrantIds,savedIds);assert.ok(savedIds.includes(picks[0])&&savedIds.includes(picks[1]));assert.match(ui.render(draft),/Automatic entry pool/);assert.ok(renderCount>0);
});

test('all supported pool sizes and feasible group counts allocate every selected character exactly once',()=>{
 const s=entryPoolData(empty(),'none');
 for(let n=2;n<=45;n++){
  const ids=idList.slice(0,n);
  for(const [allocation] of BRACKET_METHODS){
   const seeds=allocateEntryPool(ids,{format:'knockout',allocation},s,rng)[0];
   assert.equal(seeds.length,n);assert.deepEqual(new Set(seeds),new Set(ids));
   assert.equal(bracketOpening(seeds).filter(p=>p.includes(null)).length,2**Math.ceil(Math.log2(n))-n);
  }
  for(let groupCount=1;groupCount<=Math.floor(n/2);groupCount++)for(const [allocation] of GROUP_METHODS){
   const bins=allocateEntryPool(ids,{format:'swiss',groupCount,allocation},s,rng);
   assert.equal(bins.length,groupCount);
   if(allocation==='manual')assert.ok(bins.every(g=>g.length===0));
   else{assert.equal(bins.flat().length,n);assert.deepEqual(new Set(bins.flat()),new Set(ids));assert.ok(bins.every(g=>g.length>=2));assert.ok(Math.max(...bins.map(g=>g.length))-Math.min(...bins.map(g=>g.length))<=1);}
  }
 }
});

test('locking a generated hero credits its original fixed quota; unlock restores it',async()=>{
 const {data,draft}=fixture(),events={},root={addEventListener:(k,fn)=>events[k]=fn,querySelectorAll:()=>[]};
 const ui=entryPoolController({root,getData:()=>data,getTournament:()=>draft,isActive:()=>true,refresh(){},apply:async()=>{throw Error('Preview must not save');}});
 const click=(action,extra={})=>events.click({target:{closest:()=>({dataset:{entryPoolAction:action,...extra}})}});
 const change=(field,value,checked=false,extra={})=>events.change({target:{dataset:{entryPoolField:field,...extra},value:String(value),checked}});
 await click('open');change('total',4);change('groupCount',2);
 change('remaining',1,false,{index:0}); // all 4 places are now a fixed quota
 await click('generate');
 const picks=[...ui.render(draft).matchAll(/data-entry-pool-action="lock-preview"[^>]*data-id="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(picks.length,4);
 for(const id of picks)await click('lock-preview',{id});
 assert.match(ui.render(draft),/4 locked \+ 0 fixed = 4 \/ 4/);
 await click('generate');assert.match(ui.render(draft),/Preview · 4 \/ 4 entrants/);
 await click('unlock-preview',{id:picks[0]});
 assert.match(ui.render(draft),/3 locked \+ 1 fixed = 4 \/ 4/);
 await click('generate');assert.match(ui.render(draft),/Preview · 4 \/ 4 entrants/);
});

test('least-paired allocation still reduces repeats once all possible pairs have played',()=>{
 const data=empty(),ids=[A,B,C,D];
 for(const [a,b,n] of [[A,B,1],[C,D,1],[A,C,5],[A,D,6],[B,C,8],[B,D,7]]){
  for(let i=0;i<n;i++)data.matches.push(match([a,b],a,'2026-12-24T10:00:00Z',false));
 }
 const result=allocateEntryPool(ids,{format:'swiss',groupCount:2,allocation:'unexplored'},entryPoolData(data),rng);
 assert.deepEqual(result.map(g=>g.slice().sort().join('|')).sort(),[
  [A,B].sort().join('|'),[C,D].sort().join('|')
 ].sort());
 assert.match(groups(newTournament()),/Least-paired match-ups/);
});
