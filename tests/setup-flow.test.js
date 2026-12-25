import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,newTournament,group,validateBackup,cloneConfiguration,addStage,saveAdvancePlan} from '../src/domain.js';
import {newMatch,blankGame,withGames} from '../src/matches.js';
import {proposeRound,commitRound} from '../src/swiss.js';
import {OPENING_CHOICES,openingChoice,setOpeningChoice,finaliseOpeningSeeds,restoreOpeningAllocation,calculateStatistics} from '../src/statistics.js';
import {scoring,groups,review} from '../src/config-ui.js';
import {setFormat,configureBracket,fixedProposal,commitFixed} from '../src/formats.js';
import {qualificationBracketSeeds,stageView} from '../src/stages.js';
import {qualificationPanel} from '../src/stage-ui.js';

const A='barbarian',B='moon-elf',C='pyromancer',D='shadow-thief',E='monk',F='paladin',G='ninja',H='treant';
const match=(ids,outcome,rated=true)=>withGames(newMatch({entrantIds:ids,rated}),[{...blankGame(),outcome,playedAt:'2026-12-12T09:00:00Z'}]);
function fixture(){
 const d=empty(),t=newTournament();t.name='Seed test';
 t.entrantIds=[D,C,B,A,H,G,F,E];t.stages[0].groups=[group('One',[D,C,B,A]),group('Two',[H,G,F,E])];d.tournaments.push(t);
 d.matches=[match([A,D],A),match([B,C],B),match([A,B],A),match([E,H],E),match([F,G],F),match([H,E],H,false)];
 return {d,t,s:t.stages[0]};
}
const pairs=p=>p.pairs.map(ids=>[...ids].sort().join('|')).sort();
const expected=arr=>arr.map(ids=>ids.sort().join('|')).sort();

test('five opening methods preserve legacy enum and are reversible before finalisation',()=>{
 const {s}=fixture(),original=s.groups.map(g=>[...g.entrantIds]);
 for(const [id,label,help] of OPENING_CHOICES){
  setOpeningChoice(s.rules,id);
  assert.equal(openingChoice(s.rules),id);
  assert.ok(['random','seededHalves','seededAdjacent'].includes(s.rules.opening));
  assert.ok(help.length>30);
  assert.deepEqual(s.groups.map(g=>g.entrantIds),original);
 }
 assert.equal(s.rules.openingSeedSource,undefined);
 assert.throws(()=>setOpeningChoice(s.rules,'invalid'),/Invalid/);
});
test('Elo seeded halves and adjacent use all-time rated Elo, not cross-group allocation',()=>{
 for(const choice of ['eloHalves','eloAdjacent']){
  const {d,t,s}=fixture(),original=s.groups.map(g=>[...g.entrantIds]),history=structuredClone(d.matches);
  setOpeningChoice(s.rules,choice);
  validateBackup(d);
  const ratings=calculateStatistics(d.matches).rows;
  finaliseOpeningSeeds(s,d.matches);t.status='active';
  for(const [i,g] of s.groups.entries()){
   const sorted=[...original[i]].sort((a,b)=>ratings.get(b).rating-ratings.get(a).rating);
   assert.deepEqual(g.entrantIds,sorted);assert.deepEqual(g.preEloOrder,original[i]);
   const [a,b,c,e]=sorted;
   const proposal=proposeRound(g,s.rules,[],{rng:()=>.1});
   assert.deepEqual(pairs(proposal),expected(choice==='eloHalves'?[[a,c],[b,e]]:[[a,b],[c,e]]));
  }
  assert.deepEqual(d.matches,history);
  validateBackup(JSON.parse(JSON.stringify(d)));
  const template=cloneConfiguration(t);
  assert.deepEqual(template.stages[0].groups.map(g=>g.entrantIds),original);
  assert.equal(openingChoice(template.stages[0].rules),choice);
  restoreOpeningAllocation(s);t.status='draft';
  assert.deepEqual(s.groups.map(g=>g.entrantIds),original);
  assert.ok(s.groups.every(g=>g.preEloOrder===undefined));
  setOpeningChoice(s.rules,'seededAdjacent');finaliseOpeningSeeds(s,d.matches);
  assert.deepEqual(s.groups.map(g=>g.entrantIds),original);
 }
});
test('equal Elo and legacy allocation-order rules retain current order; non-Swiss formats are untouched',()=>{
 const {d,s}=fixture(),original=s.groups.map(g=>[...g.entrantIds]);
 setOpeningChoice(s.rules,'eloHalves');finaliseOpeningSeeds(s,[]);
 assert.deepEqual(s.groups.map(g=>g.entrantIds),original);
 restoreOpeningAllocation(s);
 setOpeningChoice(s.rules,'seededHalves');finaliseOpeningSeeds(s,d.matches);
 assert.deepEqual(s.groups.map(g=>g.entrantIds),original);
 assert.equal(openingChoice({opening:'seededHalves'}),'seededHalves');
 setOpeningChoice(s.rules,'eloAdjacent');setFormat(s,'roundRobin');finaliseOpeningSeeds(s,d.matches);
 assert.deepEqual(s.groups.map(g=>g.entrantIds),original);
});
test('invalid optional Elo seed preference is rejected and old backups still load',()=>{
 const {d,s}=fixture();
 validateBackup(d);
 s.rules.openingSeedSource='invalid';
 assert.throws(()=>validateBackup(d),/stage rules/);
});
test('review exposes opening, byes, repeats, tiebreaks; knockout has one consolidated seed control',()=>{
 const {t,s}=fixture();setOpeningChoice(s.rules,'eloAdjacent');
 const rules=scoring(t),summary=review(t),allocation=groups(t);
 for(const [id,label] of OPENING_CHOICES){assert.ok(rules.includes('value="'+id+'"'));assert.ok(rules.includes(label));}
 assert.match(rules,/id="opening-policy-help"/);
 assert.doesNotMatch(rules,/Seed groups by Elo/);
 assert.match(summary,/Elo seeded — similar-strength opponents/);
 assert.match(summary,/Repeat opponents/);assert.match(summary,/Tiebreakers/);assert.match(summary,/Bye adjustment/);
 assert.doesNotMatch(allocation,/data-action="random-groups"/);
 assert.match(allocation,/data-action="allocate-groups"/);
 setFormat(s,'knockout');configureBracket(s,t.entrantIds);
 const bracket=groups(t);
 assert.match(bracket,/value="balancedElo"/);assert.match(bracket,/value="random"/);
 assert.doesNotMatch(bracket,/data-action="shuffle-bracket"|data-action="elo-seed"/);
 assert.doesNotMatch(scoring(t),/id="opening-policy"/);
});

test('qualification-based seeding overrides inherited Elo preference on a later stage',()=>{
 const {d,t,s}=fixture();
 setOpeningChoice(s.rules,'eloHalves');finaliseOpeningSeeds(s,d.matches);
 t.status='active';
 for(const g of s.groups){
  g.roundCount=1;
  commitRound(t,g,proposeRound(g,s.rules,d.matches),d.matches);
 }
 d.matches=d.matches.map(m=>m.context&&m.status!=='completed'?withGames(m,[{...blankGame(),outcome:m.entrantIds[0],playedAt:'2026-12-13T12:00:00Z'}]):m);
 const child=addStage(t,d.matches,{mode:'manual'},[A,B,E,F],'Final',{sourceId:s.id,carry:{mode:'seeding',bonus:0},rounds:1});
 assert.equal(child.rules.openingSeedSource,undefined);
 assert.equal(openingChoice(child.rules),'seededHalves');
 const order=[...child.groups[0].entrantIds];
 finaliseOpeningSeeds(child,d.matches);
 assert.deepEqual(child.groups[0].entrantIds,order);
 validateBackup(d);
});

test('advancing to knockout can prioritise group winners for byes and use Health to break ties',()=>{
 const d=empty(),t=newTournament(),s=t.stages[0];
 Object.assign(t,{name:'Qualifiers',status:'active',entrantIds:[A,B,C,D,E,F]});
 d.tournaments.push(t);
 s.groups=[group('One',[A,B,C]),group('Two',[D,E,F])];
 setFormat(s,'roundRobin');
 for(const g of s.groups)for(let round=0;round<g.roundCount;round++){
  commitFixed(t,g,fixedProposal(g,s.format,d.matches),d.matches);
  d.matches=d.matches.map(m=>{
   if(m.status==='completed')return m;
   const winner=g.entrantIds.find(id=>m.entrantIds.includes(id));
   return withGames(m,[{...blankGame(),outcome:winner,playedAt:'2026-12-25T10:00:00Z',
    health:m.entrantIds.map(id=>id===winner?(g===s.groups[0]?7:17):0)}]);
  });
 }
 const knockoutSeeding={byePriority:'winners',separateWinners:true};
 const policy={mode:'manual'},carry={mode:'seeding',bonus:0};
 saveAdvancePlan(t,s.id,{name:'Final',policy,carry,rounds:0,format:'knockout',knockoutSeeding});
 const html=qualificationPanel(s,d.matches,policy,null,null,'Final',{format:'knockout',carry,knockoutSeeding});
 assert.match(html,/Keep group winners apart in the opening round/);
 assert.match(html,/value="winners" selected/);
 const child=addStage(t,d.matches,policy,t.entrantIds,'Final',{sourceId:s.id,format:'knockout',carry,knockoutSeeding});
 const bracket=child.groups[0];
 assert.deepEqual(bracket.entrantIds.slice(0,2),[D,A]);
 assert.deepEqual(new Set(fixedProposal(bracket,'knockout',[]).advanceIds),new Set([A,D]));
 assert.match(groups(stageView(t,child)),/Opening round[\s\S]*Shadow Thief · Bye/);
 validateBackup(JSON.parse(JSON.stringify(d)));
});

test('knockout seeding separates as many opening winner pairs as possible without displacing byes',()=>{
 const records=[A,B,C,D,E,F,G,H].map((id,i)=>({
  id,rank:[1,2,2,1,1,3,2,1][i],points:[4,7,5,4,4,9,6,4][i],
  played:2,healthComplete:i!==1,healthDifferential:i===1?90:i
 }));
 const opening=selection=>fixedProposal(group('Bracket',selection),'knockout',[]);
 const seeds=(byePriority,separateWinners,rows=records)=>qualificationBracketSeeds(rows,{byePriority,separateWinners});
 const rank=id=>records.find(row=>row.id===id).rank;
 assert.ok(opening(seeds('seedOrder',false)).pairs.some(pair=>pair.every(id=>rank(id)===1)));
 assert.ok(opening(seeds('seedOrder',true)).pairs.every(pair=>pair.some(id=>rank(id)!==1)));
 const topTwo=records.slice(0,6).map(row=>({...row,rank:[A,D].includes(row.id)?1:row.rank===1?2:row.rank}));
 assert.deepEqual(seeds('winners',true,topTwo).slice(0,2),[D,A]);
 const few=topTwo.filter(row=>row.id!==E);
 assert.deepEqual(seeds('topTwo',true,few).slice(0,3),[D,A,B]);
 assert.deepEqual(seeds('points',true,few).slice(0,3),[F,B,C]);
 const samePoints=few.map(row=>({...row,points:3}));
 assert.deepEqual(seeds('points',false,samePoints).slice(0,3),[F,D,C]);
 const crowded=records.map((row,i)=>({...row,rank:i<5?1:2}));
 const protectedPairs=opening(seeds('seedOrder',true,crowded)).pairs;
 assert.equal(protectedPairs.filter(pair=>pair.every(id=>crowded.find(row=>row.id===id).rank===1)).length,1);
});
